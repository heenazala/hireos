import {
  Controller, Get, Post, Put, Patch, Delete,
  Body, Param, Query, UseGuards, Request,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import {
  IsString, IsEnum, IsOptional, IsNumber, IsArray,
  IsDateString, Min, Max,
} from 'class-validator';
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { Prisma } from '@prisma/client';
import slugify from 'slugify';
import type { JobFilters } from '@hireos/types';

// ── DTOs ──

export class CreateJobDto {
  @IsString()  title:            string;
  @IsString()  description:      string;
  @IsString()  requirements:     string;
  @IsString()  responsibilities: string;
  @IsArray()   skills:           string[];
  @IsEnum(['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','FREELANCE'])
               type:             string;
  @IsEnum(['ONSITE','REMOTE','HYBRID'])
               mode:             string;
  @IsEnum(['ENTRY','MID','SENIOR','LEAD','EXECUTIVE'])
               experienceLevel:  string;
  @IsOptional() @IsString()   location?:   string;
  @IsOptional() @IsNumber()   salaryMin?:  number;
  @IsOptional() @IsNumber()   salaryMax?:  number;
  @IsOptional() @IsString()   currency?:   string;
  @IsOptional() @IsDateString() deadline?: string;
  @IsOptional() @IsString()   status?:     string;
}

export class UpdateJobDto extends CreateJobDto {}

export class JobQueryDto {
  @IsOptional() @IsString()  search?:         string;
  @IsOptional() @IsString()  type?:           string;
  @IsOptional() @IsString()  mode?:           string;
  @IsOptional() @IsString()  experienceLevel?: string;
  @IsOptional() @IsNumber() @Min(0) salaryMin?: number;
  @IsOptional() @IsNumber() @Min(0) salaryMax?: number;
  @IsOptional() @IsString()  location?:       string;
  @IsOptional() @IsString()  status?:         string;
  @IsOptional() @IsNumber() @Min(1)     page?:     number;
  @IsOptional() @IsNumber() @Min(1) @Max(100) pageSize?: number;
  @IsOptional() @IsString()  sortBy?:         string;
  @IsOptional() @IsEnum(['asc','desc']) sortOrder?: string;
}

// ── Service ──

@Injectable()
export class JobsService {
  constructor(
    private prisma: PrismaService,
    private ai:     AiService,
  ) {}

  async findAll(query: JobQueryDto & { companyId?: string }) {
    const {
      search, type, mode, experienceLevel,
      salaryMin, salaryMax, location, status,
      page = 1, pageSize = 20, sortBy = 'createdAt', sortOrder = 'desc',
      companyId,
    } = query;

    const where: Prisma.JobWhereInput = {
      ...(companyId ? { companyId } : { status: status || 'ACTIVE' }),
      ...(search && {
        OR: [
          { title:       { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { skills:      { hasSome: [search] } },
        ],
      }),
      ...(type            && { type:            type as any }),
      ...(mode            && { mode:            mode as any }),
      ...(experienceLevel && { experienceLevel: experienceLevel as any }),
      ...(location        && { location: { contains: location, mode: 'insensitive' } }),
      ...(salaryMin       && { salaryMax: { gte: salaryMin } }),
      ...(salaryMax       && { salaryMin: { lte: salaryMax } }),
    };

    const [data, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        include: {
          company: {
            select: { id: true, name: true, logoUrl: true, industry: true, location: true },
          },
          _count: { select: { applications: true } },
        },
        orderBy: { [sortBy]: sortOrder },
        skip:  (page - 1) * pageSize,
        take:  pageSize,
      }),
      this.prisma.job.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        company: true,
        codingTests: { include: { test: { select: { id: true, title: true, difficulty: true, duration: true } } } },
        _count: { select: { applications: true, savedBy: true } },
      },
    });
    if (!job) throw new NotFoundException('Job not found');

    // Increment view count
    await this.prisma.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });
    return job;
  }

  async create(dto: CreateJobDto, companyId: string) {
    const slug = slugify(`${dto.title}-${Date.now()}`, { lower: true, strict: true });

    const job = await this.prisma.job.create({
      data: {
        ...dto,
        companyId,
        slug,
        currency: dto.currency || 'USD',
        type:            dto.type as any,
        mode:            dto.mode as any,
        status:          (dto.status || 'DRAFT') as any,
        experienceLevel: dto.experienceLevel as any,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      },
      include: { company: { select: { id: true, name: true, logoUrl: true } } },
    });

    return job;
  }

  async update(id: string, dto: Partial<UpdateJobDto>, companyId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.companyId !== companyId) throw new ForbiddenException();

    return this.prisma.job.update({
      where: { id },
      data: {
        ...dto,
        type:            dto.type as any,
        mode:            dto.mode as any,
        status:          dto.status as any,
        experienceLevel: dto.experienceLevel as any,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        updatedAt: new Date(),
      },
    });
  }

  async remove(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.companyId !== companyId) throw new ForbiddenException();
    return this.prisma.job.delete({ where: { id } });
  }

  // AI: Generate optimized JD
  async optimizeJd(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { company: true },
    });
    if (!job) throw new NotFoundException();
    if (job.companyId !== companyId) throw new ForbiddenException();

    const optimized = await this.ai.generateJobDescription({
      title:           job.title,
      company:         job.company.name,
      skills:          job.skills,
      experienceLevel: job.experienceLevel,
      type:            job.type,
      mode:            job.mode,
      rawDescription:  job.description,
    });

    return this.prisma.job.update({
      where: { id },
      data: {
        aiOptimized:     true,
        aiOptimizedJd:   optimized.description,
        requirements:    optimized.requirements    || job.requirements,
        responsibilities: optimized.responsibilities || job.responsibilities,
      },
    });
  }

  // Get jobs with AI match scores for a candidate
  async getRecommendedJobs(candidateId: string, limit = 10) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { id: candidateId },
    });
    if (!candidate) return [];

    const jobs = await this.prisma.job.findMany({
      where: { status: 'ACTIVE', skills: { hasSome: candidate.skills } },
      take: limit,
      include: { company: { select: { id: true, name: true, logoUrl: true } } },
    });

    return jobs;
  }
}

// ── Controller ──

@ApiTags('jobs')
@Controller({ path: 'jobs', version: '1' })
export class JobsController {
  constructor(private jobs: JobsService) {}

  @Get()
  @ApiOperation({ summary: 'List/search jobs (public)' })
  findAll(@Query() query: JobQueryDto) {
    return this.jobs.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job detail (public)' })
  findOne(@Param('id') id: string) {
    return this.jobs.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create job (employer)' })
  create(@Body() dto: CreateJobDto, @Request() req: any) {
    const companyId = req.user?.companyId || req.body.companyId;
    return this.jobs.create(dto, companyId);
  }

  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update job (employer)' })
  update(@Param('id') id: string, @Body() dto: UpdateJobDto, @Request() req: any) {
    return this.jobs.update(id, dto, req.user?.companyId || req.body.companyId);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete job (employer)' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.jobs.remove(id, req.user?.companyId || req.body.companyId);
  }

  @Post(':id/optimize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'AI-optimize job description' })
  optimizeJd(@Param('id') id: string, @Request() req: any) {
    return this.jobs.optimizeJd(id, req.user?.companyId || req.body.companyId);
  }
}
