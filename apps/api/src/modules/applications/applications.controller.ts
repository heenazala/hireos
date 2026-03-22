import {
  Controller, Get, Post, Patch, Body, Param, Query, Request, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  IsString, IsOptional, IsEnum, IsUrl,
} from 'class-validator';
import {
  Injectable, NotFoundException, ConflictException, ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import type { ParsedResume } from '@hireos/types';

// ── DTOs ──

export class CreateApplicationDto {
  @IsString()            jobId:        string;
  @IsOptional() @IsString()  coverLetter?: string;
  @IsOptional() @IsUrl()     resumeUrl?:   string;
}

export class UpdateApplicationStatusDto {
  @IsEnum(['APPLIED','SCREENING','SHORTLISTED','INTERVIEW','TECHNICAL_TEST','OFFER','HIRED','REJECTED','WITHDRAWN'])
  status: string;

  @IsOptional() @IsString() note?: string;
}

export class ApplicationQueryDto {
  @IsOptional() @IsString() jobId?:     string;
  @IsOptional() @IsString() status?:    string;
  @IsOptional() @IsString() sortBy?:    string;
  @IsOptional() @IsEnum(['asc','desc']) sortOrder?: string;
  @IsOptional() page?:     number;
  @IsOptional() pageSize?: number;
}

// ── Service ──

@Injectable()
export class ApplicationsService {
  constructor(
    private prisma: PrismaService,
    private ai:     AiService,
  ) {}

  // Candidate applies to a job
  async apply(dto: CreateApplicationDto, candidateId: string) {
    const [job, candidate] = await Promise.all([
      this.prisma.job.findUnique({ where: { id: dto.jobId } }),
      this.prisma.candidateProfile.findUnique({ where: { id: candidateId } }),
    ]);

    if (!job) throw new NotFoundException('Job not found');
    if (job.status !== 'ACTIVE') throw new ForbiddenException('Job is not accepting applications');
    if (!candidate) throw new NotFoundException('Candidate profile not found');

    const existing = await this.prisma.application.findUnique({
      where: { jobId_candidateId: { jobId: dto.jobId, candidateId } },
    });
    if (existing) throw new ConflictException('Already applied to this job');

    // Run AI match in background
    const application = await this.prisma.application.create({
      data: {
        jobId:       dto.jobId,
        candidateId,
        coverLetter: dto.coverLetter,
        resumeUrl:   dto.resumeUrl || candidate.resumeUrl || undefined,
        status:      'APPLIED',
      },
      include: { job: { include: { company: true } } },
    });

    // Async AI match scoring
    this.computeMatchScore(application.id, candidate, job).catch(e =>
      console.error('Match scoring failed:', e),
    );

    // Update job application count
    await this.prisma.job.update({
      where: { id: dto.jobId },
      data: { applicationCount: { increment: 1 } },
    });

    return application;
  }

  // Compute and store AI match score
  private async computeMatchScore(
    applicationId: string,
    candidate: any,
    job: any,
  ) {
    try {
      const parsed = (candidate.resumeParsed || {}) as ParsedResume;
      const profile = {
        ...parsed,
        skills: candidate.skills,
        experienceYears: candidate.experienceYears,
      };

      const match = await this.ai.matchResumeToJob(
        profile as ParsedResume,
        job.description,
        job.requirements,
        job.skills,
      );

      await this.prisma.application.update({
        where: { id: applicationId },
        data: {
          matchScore: match.score,
          aiNotes: `Strengths: ${match.strengths.join(', ')}. Gaps: ${match.gaps.join(', ')}. ${match.recommendation}`,
        },
      });
    } catch (e) {
      console.error('AI match scoring failed:', e);
    }
  }

  // Get applications for employer (pipeline view)
  async findByCompany(companyId: string, query: ApplicationQueryDto) {
    const { jobId, status, page = 1, pageSize = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const where = {
      job: { companyId },
      ...(jobId  && { jobId }),
      ...(status && { status: status as any }),
    };

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          job:       { select: { id: true, title: true, slug: true } },
          candidate: {
            include: {
              user: { select: { id: true, name: true, email: true, avatarUrl: true } },
            },
          },
        },
        orderBy: sortBy === 'matchScore'
          ? { matchScore: sortOrder as any }
          : { [sortBy]: sortOrder },
        skip:  (page - 1) * pageSize,
        take:  pageSize,
      }),
      this.prisma.application.count({ where }),
    ]);

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  // Get candidate's own applications
  async findByCandidate(candidateId: string, query: ApplicationQueryDto) {
    const { status, page = 1, pageSize = 20 } = query;

    const where = {
      candidateId,
      ...(status && { status: status as any }),
    };

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          job: {
            include: {
              company: { select: { id: true, name: true, logoUrl: true } },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip:  (page - 1) * pageSize,
        take:  pageSize,
      }),
      this.prisma.application.count({ where }),
    ]);

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  // Employer updates application status
  async updateStatus(id: string, dto: UpdateApplicationStatusDto, companyId: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { job: true },
    });
    if (!app) throw new NotFoundException();
    if (app.job.companyId !== companyId) throw new ForbiddenException();

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        status:     dto.status as any,
        ...(dto.status === 'HIRED'    && { hiredAt:    new Date() }),
        ...(dto.status === 'REJECTED' && { rejectedAt: new Date() }),
        updatedAt: new Date(),
      },
    });

    // Log status change history
    await this.prisma.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatus:    app.status as any,
        toStatus:      dto.status as any,
        note:          dto.note,
      },
    });

    return updated;
  }

  // Get pipeline stages with counts (Kanban view)
  async getPipelineSummary(jobId: string) {
    const stages = [
      'APPLIED','SCREENING','SHORTLISTED','INTERVIEW','TECHNICAL_TEST','OFFER','HIRED','REJECTED',
    ];

    const counts = await Promise.all(
      stages.map(status =>
        this.prisma.application.count({ where: { jobId, status: status as any } })
      ),
    );

    return stages.reduce((acc, stage, i) => {
      acc[stage] = counts[i];
      return acc;
    }, {} as Record<string, number>);
  }

  async findOne(id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        job: { include: { company: true } },
        candidate: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
            workExperiences: true,
            educations: true,
          },
        },
        interviews:    true,
        testSubmissions: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!app) throw new NotFoundException();
    return app;
  }
}

// ── Controller ──

@ApiTags('applications')
@Controller({ path: 'applications', version: '1' })
export class ApplicationsController {
  constructor(private apps: ApplicationsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply to a job (candidate)' })
  apply(@Body() dto: CreateApplicationDto, @Request() req: any) {
    const candidateId = req.user?.candidateId || req.body.candidateId;
    return this.apps.apply(dto, candidateId);
  }

  @Get('company')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all applications for company (employer)' })
  findByCompany(@Query() query: ApplicationQueryDto, @Request() req: any) {
    return this.apps.findByCompany(req.user?.companyId || req.body.companyId, query);
  }

  @Get('candidate')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my applications (candidate)' })
  findByCandidate(@Query() query: ApplicationQueryDto, @Request() req: any) {
    return this.apps.findByCandidate(req.user?.candidateId || req.body.candidateId, query);
  }

  @Get('pipeline/:jobId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get pipeline stage counts (kanban)' })
  pipeline(@Param('jobId') jobId: string) {
    return this.apps.getPipelineSummary(jobId);
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get application detail' })
  findOne(@Param('id') id: string) {
    return this.apps.findOne(id);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update application status (employer)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
    @Request() req: any,
  ) {
    return this.apps.updateStatus(id, dto, req.user?.companyId || req.body.companyId);
  }
}
