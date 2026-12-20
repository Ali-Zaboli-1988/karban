import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthModule } from '../auth/auth.module';
import { normalizeFa } from '../common/normalize-fa';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
class EmployerJobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const company = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    if (!company) return { error: 'NO_COMPANY' };
    const slug = `${normalizeFa(body.title || 'job').replace(/\s+/g, '-')}-${Date.now()}`;
    const data = await this.prisma.job.create({
      data: {
        companyId: company.id,
        createdById: req.user.sub,
        title: body.title || '',
        titleNormalized: normalizeFa(body.title || ''),
        slug,
        description: body.description || '',
        categoryId: Number(body.categoryId) || 1,
        workType: body.workType || 'FULL_TIME',
        remoteType: body.remoteType || 'ONSITE',
        status: 'PENDING_REVIEW',
      },
    });
    return { data };
  }
}

@Controller('employer/jobs')
@UseGuards(JwtAuthGuard)
class MyJobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async mine(@Req() req: any) {
    const company = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    if (!company) return { data: [] };
    const data = await this.prisma.job.findMany({
      where: { companyId: company.id, deletedAt: null },
      select: { id: true, title: true, slug: true, status: true, rejectReason: true, publishedAt: true, createdAt: true, viewCount: true, applyCount: true },
      orderBy: { createdAt: 'desc' },
    });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [EmployerJobsController, MyJobsController] })
export class EmployerJobsModule {}

