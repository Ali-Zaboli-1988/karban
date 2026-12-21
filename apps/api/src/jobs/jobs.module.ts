import { Controller, Get, Module, NotFoundException, Param, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeFa } from '../common/normalize-fa';
import { Prisma } from '@prisma/client';

const hideSalary = <T extends { salaryHidden: boolean; salaryMin: number | null; salaryMax: number | null }>(j: T): T =>
  j.salaryHidden ? { ...j, salaryMin: null, salaryMax: null } : j;

@Controller('jobs')
class JobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('category') category?: string,
    @Query('workType') workType?: string,
    @Query('remote') remote?: string,
    @Query('salaryMin') salaryMin?: string,
    @Query('featured') featured?: string,
    @Query('sort') sort?: string,
    @Query('take') take = '20',
    @Query('cursor') cursor?: string,
  ) {
    const tokens = normalizeFa(q).split(' ').filter(Boolean).slice(0, 6);
    const tokenFilters: Prisma.JobWhereInput[] = tokens.map((t) => ({
      OR: [
        { titleNormalized: { contains: t, mode: 'insensitive' } },
        { description: { contains: t, mode: 'insensitive' } },
        { company: { nameNormalized: { contains: t, mode: 'insensitive' } } },
        { category: { nameFa: { contains: t } } },
        { skills: { some: { skill: { nameNormalized: { contains: t, mode: 'insensitive' } } } } },
      ],
    }));
    const minPay = Number(salaryMin);
    const where: Prisma.JobWhereInput = {
      status: 'PUBLISHED',
      deletedAt: null,
      ...(tokenFilters.length ? { AND: tokenFilters } : {}),
      ...(city ? { city: { slug: city } } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(workType ? { workType: workType as any } : {}),
      ...(remote ? { remoteType: remote as any } : {}),
      // salary filter never matches jobs whose salary is hidden (would leak it)
      ...(minPay > 0 ? { salaryHidden: false, salaryMax: { gte: minPay } } : {}),
      ...(featured === 'true' ? { isFeatured: true } : {}),
    };

    const orderBy: Prisma.JobOrderByWithRelationInput[] =
      sort === 'salary'
        ? [{ salaryMax: 'desc' }, { publishedAt: 'desc' }]
        : sort === 'oldest'
          ? [{ publishedAt: 'asc' }]
          : [{ isFeatured: 'desc' }, { publishedAt: 'desc' }];

    const limit = Math.min(Number(take) || 20, 50);

    const data = await this.prisma.job.findMany({
      where,
      orderBy,
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true, slug: true, title: true, workType: true, remoteType: true,
        salaryMin: true, salaryMax: true, salaryHidden: true,
        publishedAt: true, isFeatured: true,
        company: { select: { nameFa: true, slug: true, badge: true } },
        city: { select: { nameFa: true, slug: true } },
      },
    });

    return {
      data: data.map(hideSalary),
      meta: { count: data.length, nextCursor: data.length === limit ? data[data.length - 1].id : null },
    };
  }

  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const job = await this.prisma.job.findFirst({
      where: { slug, status: 'PUBLISHED', deletedAt: null },
      include: {
        company: { select: { nameFa: true, nameEn: true, slug: true, badge: true, website: true, description: true } },
        city: true, category: true, skills: { include: { skill: true } },
      },
    });
    if (!job) throw new NotFoundException('JOB_NOT_FOUND');
    return { data: hideSalary(job) };
  }
}

@Module({ controllers: [JobsController] })
export class JobsModule {}