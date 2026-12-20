import { AuthModule } from '../auth/auth.module';
import { Body, Controller, Get, Module, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "EDITOR")
class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("review-queue/jobs")
  async queue(@Query("take") take = "20") {
    const data = await this.prisma.job.findMany({
      where: { status: "PENDING_REVIEW" },
      include: { company: { select: { nameFa: true, badge: true } }, city: { select: { nameFa: true } } },
      orderBy: { createdAt: "asc" },
      take: Number(take) || 20,
    });
    return { data };
  }

  @Patch("jobs/:id/approve")
  async approve(@Param("id") id: string) {
    const data = await this.prisma.job.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    return { data };
  }

  @Patch("jobs/:id/reject")
  async reject(@Param("id") id: string, @Body() body: any) {
    const data = await this.prisma.job.update({ where: { id }, data: { status: "REJECTED", rejectReason: body.reason || null } });
    return { data };
  }

  @Get("stats")
  async stats() {
    const [jobs, seekers, companies, applications] = await Promise.all([
      this.prisma.job.count(),
      this.prisma.seekerProfile.count(),
      this.prisma.company.count(),
      this.prisma.application.count(),
    ]);
    return { data: { jobs, seekers, companies, applications } };
  }
}

@Module({ imports: [AuthModule], controllers: [AdminController] })
export class AdminModule {}


