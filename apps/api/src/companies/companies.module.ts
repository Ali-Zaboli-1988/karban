import { AuthModule } from '../auth/auth.module';
import { Body, Controller, Get, Module, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("companies")
class CompaniesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(":slug")
  async publicOne(@Param("slug") slug: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: { city: true, jobs: { where: { status: "PUBLISHED", deletedAt: null }, select: { id: true, title: true, slug: true } } },
    });
    return { data: company };
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: any) {
    const company = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    return { data: company };
  }

  @Put("me")
  @UseGuards(JwtAuthGuard)
  async upsert(@Req() req: any, @Body() body: any) {
    const existing = await this.prisma.company.findFirst({ where: { ownerId: req.user.sub } });
    const data = existing
      ? await this.prisma.company.update({ where: { id: existing.id }, data: body })
      : await this.prisma.company.create({ data: { ...body, ownerId: req.user.sub, slug: body.slug || `company-${Date.now()}` } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [CompaniesController] })
export class CompaniesModule {}


