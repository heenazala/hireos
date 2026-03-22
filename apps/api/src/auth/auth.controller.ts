import {
  Controller, Post, Body, Get, UseGuards,
  Request, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, IsEnum, IsOptional } from 'class-validator';
import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

// ── DTOs ──
export class RegisterDto {
  @IsEmail()    email: string;
  @IsString() @MinLength(8)  password: string;
  @IsString()   name: string;
  @IsEnum(UserRole) role: UserRole;
  @IsString() @IsOptional() companyName?: string;
}

export class LoginDto {
  @IsEmail()    email: string;
  @IsString()   password: string;
}

export class RefreshTokenDto {
  @IsString() refreshToken: string;
}

// ── Service ──
@Injectable()
export class AuthService {
  constructor(
    private prisma:  PrismaService,
    private jwt:     JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const hash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email:        dto.email,
        passwordHash: hash,
        name:         dto.name,
        role:         dto.role,
        status:       'ACTIVE', // auto-verify for now; send email in prod
      },
    });

    // Create profile based on role
    if (dto.role === 'CANDIDATE') {
      await this.prisma.candidateProfile.create({ data: { userId: user.id } });
    } else if (dto.role === 'EMPLOYER') {
      // Create or find company
      let company = dto.companyName
        ? await this.prisma.company.create({
            data: {
              name: dto.companyName,
              slug: dto.companyName.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now(),
            },
          })
        : null;
      if (company) {
        await this.prisma.employerProfile.create({
          data: { userId: user.id, companyId: company.id, isAdmin: true },
        });
      }
    }

    return this.generateTokens(user.id, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (user.status !== 'ACTIVE') throw new UnauthorizedException('Account suspended');

    await this.prisma.user.update({
      where: { id: user.id },
      data:  { lastLoginAt: new Date() },
    });

    return this.generateTokens(user.id, user.email, user.role);
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    return this.generateTokens(session.user.id, session.user.email, session.user.role);
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, name: true, role: true,
        avatarUrl: true, status: true, createdAt: true,
        candidateProfile: { select: { id: true, headline: true } },
        employerProfile:  { select: { id: true, companyId: true, company: { select: { id: true, name: true, logoUrl: true } } } },
      },
    });
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };

    const accessToken  = this.jwt.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwt.sign(payload, { expiresIn: '7d' });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Upsert session
    await this.prisma.session.upsert({
      where:  { refreshToken },
      create: { userId, token: accessToken, refreshToken, expiresAt },
      update: { token: accessToken, expiresAt },
    });

    return { accessToken, refreshToken, expiresAt: expiresAt.getTime() };
  }
}

// ── Controller ──
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login and get tokens' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user' })
  me(@Request() req: any) {
    return this.authService.me(req.user.sub);
  }
}
