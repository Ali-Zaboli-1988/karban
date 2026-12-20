import { BadRequestException, HttpException, Injectable } from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

const OTP_TTL_MS = 2 * 60_000;
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_10_MIN = 3;

export const toE164 = (raw: string): string => {
  const d = raw.replace(/[^\d+]/g, '').replace(/^\+?98/, '').replace(/^0/, '');
  if (!/^9\d{9}$/.test(d)) throw new BadRequestException('INVALID_MOBILE');
  return `+98${d}`;
};
const hash = (mobile: string, code: string) => createHash('sha256').update(`${process.env.OTP_PEPPER ?? 'dev'}:${mobile}:${code}`).digest('hex');

/** OTP issue/verify. SMS delivery is a TODO (queue job `sms.send`). In dev the code is logged. */
@Injectable()
export class OtpService {
  constructor(private readonly prisma: PrismaService) {}

  async request(rawMobile: string, purpose: 'REGISTER' | 'LOGIN' | 'VERIFY_MOBILE' | 'RESET', ip?: string) {
    const mobile = toE164(rawMobile);
    const since = new Date(Date.now() - 10 * 60_000);
    const recent = await this.prisma.otpCode.count({ where: { mobile, createdAt: { gte: since } } });
    if (recent >= MAX_REQUESTS_PER_10_MIN) throw new HttpException('OTP_RATE_LIMITED', 429);
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.otpCode.create({ data: { mobile, codeHash: hash(mobile, code), purpose, expiresAt: new Date(Date.now() + OTP_TTL_MS), ip } });
    if (process.env.NODE_ENV !== 'production') console.log(`[dev] OTP for ${mobile}: ${code}`);
    // TODO: enqueue SMS via BullMQ → Kavenegar/Melipayamak
    return { ok: true, expiresInSeconds: OTP_TTL_MS / 1000 };
  }

  async verify(rawMobile: string, code: string): Promise<string> {
    const mobile = toE164(rawMobile);
    const rec = await this.prisma.otpCode.findFirst({ where: { mobile, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } });
    if (!rec) throw new BadRequestException('OTP_EXPIRED');
    if (rec.attempts >= MAX_ATTEMPTS) throw new HttpException('OTP_LOCKED', 429);
    if (rec.codeHash !== hash(mobile, code)) {
      await this.prisma.otpCode.update({ where: { id: rec.id }, data: { attempts: { increment: 1 } } });
      throw new BadRequestException('OTP_INVALID');
    }
    await this.prisma.otpCode.update({ where: { id: rec.id }, data: { usedAt: new Date() } });
    return mobile;
  }
}
