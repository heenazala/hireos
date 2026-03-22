import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, UseGuards, Request, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { IsString, IsEnum, IsOptional, IsNumber, IsArray, IsDateString } from 'class-validator';
import { Transform } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { JobType, JobMode, JobStatus, ExperienceLevel } from '@prisma/client';

// ── DTOs ──
export class CreateJobDto {
  @IsString()  title: string;
  @IsString()  description: string;
  @IsString() @IsOptional()  requirements?: string;
  @IsString() @IsOptional()  responsibilities?: string;
  @IsArray()  @IsOptional()  skills?: string[];
  @IsEnum(JobType) @IsOptional()  type?: JobType;
  @IsEnum(JobMode) @IsOptional()  mode?: JobMode;
  @IsEnum(ExperienceLevel) @IsOptional()  experienceLevel?: ExperienceLevel;
  @IsNumber() @IsOptional()  salaryMin?: number;
  @IsNumber() @IsOptional()  salaryMax?: number;
  @IsString() @IsOptional()  currency?: string;
  @IsString() @IsOptional()  location?: string;
  @IsDateString() @IsOptional()  deadline?: string;
  @IsOptional()  generateWithAI?: boolean;
  @IsString() @IsOptional()  aiNotes?: string;
}

export class UpdateJobDto extends CreateJobDto {
  @IsEnum(JobStatus) @IsOptional()  status?: JobStatus;
}

export class JobFiltersDto {
  @IsString() @IsOptional()  search?: string;
  @IsOptional()  type?: JobType | JobType[];
  @IsOptional()  mode?: JobMode | JobMode[];
  @IsOptional()  experienceLevel?: ExperienceLevel | ExperienceLevel[];
  @IsNumber() @Transform(({ value }) => Number(value)) @IsOptional()  salaryMin?: number;
  @IsNumber() @Transform(({ value }) => Number(value)) @IsOptional()  salaryMax?: number;
  @IsString() @IsOptional()  location?: string;
  @IsString() @IsOptional()  companyId?: string;
  @IsNumber() @Transform(({ value }) => Number(value)) @IsOptional()  page?: number = 1;
  @IsNumber() @Transform(({ value }) => Number(value)) @IsOptional()  pageSize?: number = 20;
  @IsString() @IsOptional()  sortBy?: string = 'createdAt';
  @IsString() @IsOptional()  sortOrder?: 'asc' | 'desc' = 'desc';
}

// ── Service ──
@Injectable()
export class JobsService {
  constructor(
    private prisma: PrismaService,
    private ai:     AiService,
  ) {}

  async findAll(filters: JobFiltersDto, includeAll = false) {
    const { page = 1, pageSize = 20, search, type, mode, experienceLevel,
            salaryMin, salaryMax, location, companyId, sortBy = 'createdAt', sortOrder = 'desc' } = filters;

    const where: any = {
      ...(includeAll ? {} : { status: 'ACTIVE' }),
      ...(companyId && { companyId }),
      ...(search && {
        OR: [
          { title:       { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(type && { type: Array.isArray(type) ? { in: type } : type }),
      ...(mode && { mode: Array.isArray(mode) ? { in: mode } : mode }),
      ...(experienceLevel && { experienceLevel: Array.isArray(experienceLevel) ? { in: experienceLevel } : experienceLevel }),
      ...(location && { location: { contains: location, mode: 'insensitive' } }),
      ...(salaryMin && { salaryMax: { gte: salaryMin } }),
      ...(salaryMax && { salaryMin: { lte: salaryMax } }),
    };

    const [total, data] = await Promise.all([
      this.prisma.job.count({ where }),
      this.prisma.job.findMany({
        where,
        skip:    (page - 1) * pageSize,
        take:    pageSize,
        orderBy: { [sortBy]: sortOrder },
        include: {
          company: {
            select: { id: true, name: true, logoUrl: true, industry: true, location: true },
          },
          _count: { select: { applications: true } },
        },
      }),
    ]);

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({
      where:   { id },
      include: {
        company: true,
        codingTests: { include: { test: { select: { id: true, title: true, difficulty: true, duration: true } } } },
        _count:  { select: { applications: true } },
      },
    });
    if (!job) throw new NotFoundException('Job not found');

    // Increment view count
    await this.prisma.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });

    return job;
  }

  async create(dto: CreateJobDto, companyId: string) {
    let aiDescription: any = null;

    if (dto.generateWithAI) {
      const company = await this.prisma.company.findUnique({ where: { id: companyId } });
      aiDescription = await this.ai.generateJobDescription({
        title:           dto.title,
        company:         company?.name || '',
        industry:        company?.industry || '',
        skills:          dto.skills || [],
        experienceLevel: dto.experienceLevel || 'MID',
        type:            dto.type || 'FULL_TIME',
        mode:            dto.mode || 'ONSITE',
        notes:           dto.aiNotes,
      });
    }

    const slug = `${dto.title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

    return this.prisma.job.create({
      data: {
        companyId,
        title:            dto.title,
        slug,
        description:      aiDescription?.description || dto.description,
        requirements:     aiDescription?.requirements || dto.requirements,
        responsibilities: aiDescription?.responsibilities || dto.responsibilities,
        skills:           [...(dto.skills || []), ...(aiDescription?.suggestedSkills || [])],
        type:             dto.type || 'FULL_TIME',
        mode:             dto.mode || 'ONSITE',
        status:           'DRAFT',
        experienceLevel:  dto.experienceLevel || 'MID',
        salaryMin:        dto.salaryMin,
        salaryMax:        dto.salaryMax,
        currency:         dto.currency || 'USD',
        location:         dto.location,
        deadline:         dto.deadline ? new Date(dto.deadline) : undefined,
        aiJobDescription: aiDescription ? JSON.stringify(aiDescription) : undefined,
      },
      include: { company: { select: { id: true, name: true, logoUrl: true } } },
    });
  }

  async update(id: string, dto: UpdateJobDto, companyId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.companyId !== companyId) throw new ForbiddenException('Not your job');

    return this.prisma.job.update({
      where: { id },
      data: {
        ...dto,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      },
    });
  }

  async delete(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.companyId !== companyId) throw new ForbiddenException('Not your job');

    return this.prisma.job.update({
      where: { id },
      data:  { status: 'CLOSED' },
    });
  }

  async getStats(companyId: string) {
    const [total, active, draft, closed, totalApplications] = await Promise.all([
      this.prisma.job.count({ where: { companyId } }),
      this.prisma.job.count({ where: { companyId, status: 'ACTIVE' } }),
      this.prisma.job.count({ where: { companyId, status: 'DRAFT' } }),
      this.prisma.job.count({ where: { companyId, status: 'CLOSED' } }),
      this.prisma.application.count({ where: { job: { companyId } } }),
    ]);
    return { total, active, draft, closed, totalApplications };
  }
}

// ── Controller ──
@ApiTags('Jobs')
@Controller('jobs')
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Get()
  @ApiOperation({ summary: 'List jobs with filters' })
  findAll(@Query() filters: JobFiltersDto) {
    return this.jobsService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job detail' })
  findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create job (employer only)' })
  create(@Body() dto: CreateJobDto, @Request() req: any) {
    return this.jobsService.create(dto, req.user.companyId);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update job' })
  update(@Param('id') id: string, @Body() dto: UpdateJobDto, @Request() req: any) {
    return this.jobsService.update(id, dto, req.user.companyId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Close/delete job' })
  delete(@Param('id') id: string, @Request() req: any) {
    return this.jobsService.delete(id, req.user.companyId);
  }

  @Get('stats/company')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get company job stats' })
  getStats(@Request() req: any) {
    return this.jobsService.getStats(req.user.companyId);
  }
}
