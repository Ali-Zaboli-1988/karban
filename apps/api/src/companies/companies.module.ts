import { AuthModule } from '../auth/auth.module';
import { BadRequestException, ConflictException, Body, Controller, Get, Module, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles";
import { normalizeFa } from "../common/normalize-fa";

const EDITABLE = ["nameFa", "nameEn", "size", "foundedYear", "website", "description", "cityId", "address", "isIndividual", "categoryId"] as const;
function pick(body: any) {
  const out: any = {};
  for (const k of EDITABLE) if (body && body[k] !== undefined) out[k] = body[k];
  return out;
}

@Controller("companies")
class CompaniesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("me")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("EMPLOYER", "ADMIN")
  async me(@Req() req: any) {
    const company = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    return { data: company };
  }

  @Put("me")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("EMPLOYER", "ADMIN")
  async upsert(@Req() req: any, @Body() body: any) {
    const existing = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    const fields = pick(body);
    if (fields.nameFa) fields.nameNormalized = normalizeFa(fields.nameFa);
    let data;
    if (existing) {
      data = await this.prisma.company.update({ where: { id: existing.id }, data: fields });
    } else {
      if (!fields.nameFa) throw new BadRequestException("NAME_REQUIRED");
      const slug = typeof body.slug === "string" && /^[a-z0-9-]{3,60}$/.test(body.slug) ? body.slug : `company-${Date.now()}`;
      if (await this.prisma.company.findUnique({ where: { slug } })) throw new ConflictException("SLUG_TAKEN");
      data = await this.prisma.company.create({ data: { ...fields, slug, ownerId: req.user.sub } });
    }
    return { data };
  }

  @Get(":slug")
  async publicOne(@Param("slug") slug: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: { city: true, jobs: { where: { status: "PUBLISHED", deletedAt: null }, select: { id: true, title: true, slug: true } } },
    });
    return { data: company };
  }
}

@Module({ imports: [AuthModule], controllers: [CompaniesController] })
export class CompaniesModule {}


