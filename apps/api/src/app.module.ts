import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { JobsModule } from './jobs/jobs.module';

/**
 * Module map (see docs/ANCHOR.md §5). Implemented now: prisma, health, auth (OTP skeleton), jobs (read endpoints).
 * TODO modules (empty folders intentionally not created): seekers, companies, applications, messages, search,
 * matching (logic in src/matching), notifications, payments, moderation, support, reception, admin, files, audit.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    JobsModule,
  ],
})
export class AppModule {}
