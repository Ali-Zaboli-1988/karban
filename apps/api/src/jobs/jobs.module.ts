import { Controller, Get, Module, NotFoundException, Param, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeFa } from '../common/normalize-fa';

@Controller('jobs')
class JobsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Public listing. TODO: replace q-filter with Meilisearch; add cursor pagination + more filters. */
  @Get()
  async list(@Query('q') q?: string, @Query('city') city?: string, @Query('category') category?: string, @Query('take') take = '20') {
    const nq = normalizeFa(q);
    const data = await this.prisma.job.findMany({
      where: {
        status: 'PUBLISHED', deletedAt: null,
        ...(nq ? { titleNormalized: { contains: nq } } : {}),
        ...(city ? { city: { slug: city } } : {}),
        ...(category ? { category: { slug: category } } : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
      take: Math.min(Number(take) || 20, 50),
      select: { id: true, slug: true, title: true, workType: true, remoteType: true, salaryMin: true, salaryMax: true, salaryHidden: true, publishedAt: true, isFeatured: true,
        company: { select: { nameFa: true, slug: true, badge: true } }, city: { select: { nameFa: true, slug: true } } },
    });
    return { data };
  }

  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const job = await this.prisma.job.findFirst({ where: { slug, status: 'PUBLISHED', deletedAt: null }, include: { company: true, city: true, category: true, skills: { include: { skill: true } } } });
    if (!job) throw new NotFoundException('JOB_NOT_FOUND');
    return { data: job };
  }
}
@Module({ controllers: [JobsController] })
export class JobsModule {}
