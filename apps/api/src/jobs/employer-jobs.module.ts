import { BadRequestException, Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles';
import { AuthModule } from '../auth/auth.module';
import { normalizeFa } from '../common/normalize-fa';

@Controller('jobs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EMPLOYER', 'ADMIN')
class EmployerJobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const company = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    if (!company) throw new BadRequestException('NO_COMPANY');
    const b = body || {};

    const title = String(b.title ?? '').trim();
    const description = String(b.description ?? '').trim();
    if (title.length < 3 || title.length > 120) throw new BadRequestException('INVALID_TITLE');
    if (description.length < 20 || description.length > 8000) throw new BadRequestException('INVALID_DESCRIPTION');

    const categoryId = Number(b.categoryId);
    if (!Number.isInteger(categoryId) || !(await this.prisma.jobCategory.findUnique({ where: { id: categoryId } }))) throw new BadRequestException('INVALID_CATEGORY');

    let cityId: number | null = null;
    if (b.cityId !== undefined && b.cityId !== null && b.cityId !== '') {
      cityId = Number(b.cityId);
      if (!Number.isInteger(cityId) || !(await this.prisma.city.findUnique({ where: { id: cityId } }))) throw new BadRequestException('INVALID_CITY');
    }

    const workType = b.workType ?? 'FULL_TIME';
    const remoteType = b.remoteType ?? 'ONSITE';
    if (!['FULL_TIME', 'PART_TIME', 'PROJECT', 'FREELANCE', 'INTERNSHIP'].includes(workType)) throw new BadRequestException('INVALID_WORK_TYPE');
    if (!['ONSITE', 'HYBRID', 'REMOTE'].includes(remoteType)) throw new BadRequestException('INVALID_REMOTE_TYPE');

    const num = (v: any) => (v === undefined || v === null || v === '' ? null : Number(v));
    const salaryMin = num(b.salaryMin);
    const salaryMax = num(b.salaryMax);
    for (const n of [salaryMin, salaryMax]) if (n !== null && (!Number.isInteger(n) || n < 0 || n > 10_000_000_000)) throw new BadRequestException('INVALID_SALARY');
    if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) throw new BadRequestException('INVALID_SALARY');

    const rawSkills: any[] = Array.isArray(b.skills) ? b.skills.slice(0, 15) : [];
    const skills = new Map<number, { skillId: number; required: boolean; minLevel: number }>();
    for (const s of rawSkills) {
      const skillId = Number(s?.skillId);
      const minLevel = s?.minLevel === undefined ? 1 : Number(s.minLevel);
      if (!Number.isInteger(skillId) || !Number.isInteger(minLevel) || minLevel < 1 || minLevel > 5) throw new BadRequestException('INVALID_SKILL');
      skills.set(skillId, { skillId, required: s?.required !== false, minLevel });
    }
    if (skills.size) {
      const found = await this.prisma.skill.count({ where: { id: { in: [...skills.keys()] }, isApproved: true } });
      if (found !== skills.size) throw new BadRequestException('INVALID_SKILL');
    }

    // banned-word filter (discrimination / spam / scam) on everything the employer wrote
    const text = normalizeFa(`${title} ${description} ${b.requirements ?? ''} ${b.benefits ?? ''}`);
    const banned = await this.prisma.bannedWord.findMany({ select: { normalized: true } });
    const hit = banned.find((w: { normalized: string }) => w.normalized && text.includes(w.normalized));
    if (hit) throw new BadRequestException({ message: 'BANNED_WORD', word: hit.normalized });

    const slug = `${normalizeFa(title).replace(/\s+/g, '-')}-${Date.now()}`;
    const data = await this.prisma.job.create({
      data: {
        companyId: company.id,
        createdById: req.user.sub,
        title,
        titleNormalized: normalizeFa(title),
        slug,
        description,
        requirements: b.requirements ? String(b.requirements).trim().slice(0, 4000) : null,
        benefits: b.benefits ? String(b.benefits).trim().slice(0, 4000) : null,
        categoryId,
        cityId,
        workType,
        remoteType,
        salaryMin,
        salaryMax,
        salaryHidden: b.salaryHidden === true,
        status: 'PENDING_REVIEW',
        skills: { create: [...skills.values()] },
      },
    });
    return { data };
  }
}

@Controller('employer/jobs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EMPLOYER', 'ADMIN')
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

