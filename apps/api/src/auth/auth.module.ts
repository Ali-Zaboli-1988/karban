import { Body, ConflictException, Controller, ForbiddenException, Ip, Module, NotFoundException, Post, Res, Req, UnauthorizedException } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { IsOptional, IsIn, IsString, Length, Matches } from 'class-validator';
import { Request, Response } from 'express';
import { randomUUID, createHash } from 'crypto';
import { OtpService } from './otp.service';
import { PrismaService } from '../prisma/prisma.service';

class OtpRequestDto {
  @Matches(/^(\+98|0)?9\d{9}$/, { message: 'INVALID_MOBILE' }) mobile!: string;
  @IsIn(['REGISTER', 'LOGIN', 'VERIFY_MOBILE', 'RESET']) purpose!: 'REGISTER' | 'LOGIN' | 'VERIFY_MOBILE' | 'RESET';
}
class OtpVerifyDto {
  @Matches(/^(\+98|0)?9\d{9}$/, { message: 'INVALID_MOBILE' }) mobile!: string;
  @IsString() @Length(6, 6) code!: string;
  /** Only used when the account is created by this verification; existing users keep their role. */
  @IsOptional() @IsIn(['SEEKER', 'EMPLOYER']) accountType?: 'SEEKER' | 'EMPLOYER';
}

const ACCESS_TTL = '15m';
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function normalizeMobile(m: string) {
  const digits = m.replace(/\D/g, '');
  const local = digits.startsWith('98') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
  return `+98${local}`;
}

@Controller('auth')
class AuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('otp/request')
  request(@Body() dto: OtpRequestDto, @Ip() ip: string) {
    return this.otp.request(dto.mobile, dto.purpose, ip);
  }

  @Post('otp/verify')
  async verify(@Body() dto: OtpVerifyDto, @Res({ passthrough: true }) res: Response) {
    const mobileRaw = await this.otp.verify(dto.mobile, dto.code);
    const mobile = normalizeMobile(mobileRaw);

    // One mobile number = one account = one role. accountType is sent only by the "register" tab.
    let user = await this.prisma.user.findUnique({ where: { mobile } });
    if (!user) {
      if (!dto.accountType) throw new NotFoundException('ACCOUNT_NOT_FOUND');
      user = await this.prisma.user.create({
        data: {
          mobile,
          role: dto.accountType,
          status: 'ACTIVE',
          mobileVerifiedAt: new Date(),
          trustLevel: 1,
        },
      });
    } else {
      if (user.status !== 'ACTIVE') throw new ForbiddenException('ACCOUNT_DISABLED');
      if (dto.accountType && dto.accountType !== user.role) throw new ConflictException('ACCOUNT_TYPE_MISMATCH');
      if (!user.mobileVerifiedAt || user.trustLevel < 1) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { mobileVerifiedAt: user.mobileVerifiedAt ?? new Date(), trustLevel: Math.max(user.trustLevel, 1) },
        });
      }
    }

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role, trustLevel: user.trustLevel },
      { secret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret', expiresIn: ACCESS_TTL },
    );

    const refreshToken = randomUUID() + '.' + randomUUID();
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const familyId = randomUUID();

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        familyId,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    res.cookie('karban_refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: REFRESH_TTL_MS,
      path: '/',
    });

    return { accessToken, user: { id: user.id, mobile: user.mobile, role: user.role, trustLevel: user.trustLevel } };
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Ip() ip: string) {
    const raw = req.cookies?.['karban_refresh'];
    if (!raw) throw new UnauthorizedException('NO_REFRESH');
    const tokenHash = createHash('sha256').update(raw).digest('hex');
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!record) throw new UnauthorizedException('INVALID_REFRESH');
    if (record.revokedAt) {
      // reuse of a rotated token => assume theft, kill the whole family
      await this.prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      throw new UnauthorizedException('REFRESH_REUSED');
    }
    if (record.expiresAt < new Date()) throw new UnauthorizedException('INVALID_REFRESH');

    const user = await this.prisma.user.findUnique({ where: { id: record.userId } });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('USER_NOT_FOUND');

    const next = randomUUID() + '.' + randomUUID();
    await this.prisma.$transaction([
      this.prisma.refreshToken.update({ where: { id: record.id }, data: { revokedAt: new Date() } }),
      this.prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: createHash('sha256').update(next).digest('hex'),
          familyId: record.familyId,
          userAgent: req.headers['user-agent']?.slice(0, 255) ?? null,
          ip,
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
      }),
    ]);
    res.cookie('karban_refresh', next, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: REFRESH_TTL_MS,
      path: '/',
    });

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role, trustLevel: user.trustLevel },
      { secret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret', expiresIn: ACCESS_TTL },
    );
    return { accessToken };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw = req.cookies?.['karban_refresh'];
    if (raw) {
      const tokenHash = createHash('sha256').update(raw).digest('hex');
      const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
      if (record) {
        await this.prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
    }
    res.clearCookie('karban_refresh', { path: '/' });
    return { ok: true };
  }
}

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    }),
  ],
  controllers: [AuthController],
  providers: [OtpService],
  exports: [OtpService, JwtModule],
})
export class AuthModule {}
