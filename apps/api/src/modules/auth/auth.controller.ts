import {
  Controller, Post, Body, Get, UseGuards,
  HttpCode, HttpStatus, Request, Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, IsEnum, IsOptional } from 'class-validator';
import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import type { UserRole } from '@hireos/types';

// ── DTOs ──

export class RegisterDto {
  @IsEmail()   email:    string;
  @IsString()  name:     string;
  @MinLength(8) password: string;
  @IsEnum(['CANDIDATE', 'EMPLOYER']) role: UserRole;
}

export class LoginDto {
  @IsEmail()   email:    string;
  @IsString()  password: string;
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
    private config:  ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const hashed = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email:    dto.email,
        name:     dto.name,
        password: hashed,
        role:     dto.role,
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    // Create profile based on role
    if (dto.role === 'CANDIDATE') {
      await this.prisma.candidateProfile.create({ data: { userId: user.id } });
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    await this.saveSession(user.id, tokens.refreshToken);

    return { user, ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.password) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) throw new UnauthorizedException('Account suspended');

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    await this.saveSession(user.id, tokens.refreshToken);

    const { password: _, ...safeUser } = user;
    return { user: safeUser, ...tokens };
  }

  async refresh(dto: RefreshTokenDto) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken: dto.refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) await this.prisma.session.delete({ where: { id: session.id } });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokens = await this.generateTokens(
      session.user.id, session.user.email, session.user.role,
    );
    await this.prisma.session.update({
      where: { id: session.id },
      data: { token: tokens.accessToken, refreshToken: tokens.refreshToken },
    });

    const { password: _, ...safeUser } = session.user;
    return { user: safeUser, ...tokens };
  }

  async logout(refreshToken: string) {
    await this.prisma.session.deleteMany({ where: { refreshToken } });
    return { success: true };
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, name: true, role: true,
        avatarUrl: true, emailVerified: true, lastLoginAt: true, createdAt: true,
        candidate: {
          select: { id: true, headline: true, skills: true, resumeUrl: true, openToWork: true },
        },
      },
    });
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };
    const secret  = this.config.getOrThrow<string>('JWT_SECRET');
    const exp     = this.config.get<string>('JWT_EXPIRES_IN', '7d');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, { secret, expiresIn: '15m' }),
      this.jwt.signAsync(payload, { secret, expiresIn: exp }),
    ]);

    return { accessToken, refreshToken, expiresAt: Date.now() + 15 * 60 * 1000 };
  }

  private async saveSession(userId: string, refreshToken: string) {
    const exp = this.config.get<string>('JWT_EXPIRES_IN', '7d');
    const days = parseInt(exp) || 7;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    // Clean old sessions (keep latest 5)
    const sessions = await this.prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: 4,
    });
    if (sessions.length) {
      await this.prisma.session.deleteMany({ where: { id: { in: sessions.map(s => s.id) } } });
    }

    const accessToken = await this.jwt.signAsync(
      { sub: userId },
      { secret: this.config.getOrThrow('JWT_SECRET'), expiresIn: '15m' },
    );

    await this.prisma.session.create({
      data: { userId, token: accessToken, refreshToken, expiresAt },
    });
  }
}

// ── Controller ──

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register new user (candidate or employer)' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email/password' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and invalidate refresh token' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  // @UseGuards(JwtAuthGuard) — add when guard is wired
  me(@Request() req: any) {
    return this.auth.me(req.user?.sub || req.body.userId);
  }
}
