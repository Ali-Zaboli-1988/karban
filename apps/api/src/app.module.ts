import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { JobsModule } from './jobs/jobs.module';
import { EmployerJobsModule } from './jobs/employer-jobs.module';
import { SearchModule } from './search/search.module';
import { SeekersModule } from './seekers/seekers.module';
import { CompaniesModule } from './companies/companies.module';
import { ApplicationsModule } from './applications/applications.module';
import { MessagesModule } from './messages/messages.module';
import { AdminModule } from './admin/admin.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FilesModule } from './files/files.module';
import { ModerationModule } from './moderation/moderation.module';
import { PaymentsModule } from './payments/payments.module';
import { SupportModule } from './support/support.module';
import { ReceptionModule } from './reception/reception.module';
import { CatalogModule } from './common/catalog.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    JobsModule,
    EmployerJobsModule,
    SearchModule,
    SeekersModule,
    CompaniesModule,
    ApplicationsModule,
    MessagesModule,
    AdminModule,
    NotificationsModule,
    FilesModule,
    ModerationModule,
    PaymentsModule,
    SupportModule,
    ReceptionModule,
    CatalogModule,
  ],
})
export class AppModule {}













