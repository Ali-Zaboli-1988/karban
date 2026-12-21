import { AuthModule } from '../auth/auth.module';
import { BadRequestException, Body, ConflictException, Controller, Get, Module, NotFoundException, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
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
      where: { status: "PENDING_REVIEW", deletedAt: null },
      select: {
        id: true, title: true, description: true, requirements: true, workType: true, remoteType: true,
        salaryMin: true, salaryMax: true, salaryHidden: true, createdAt: true,
        company: { select: { nameFa: true, badge: true, verificationStatus: true } },
        city: { select: { nameFa: true } },
        category: { select: { nameFa: true } },
        skills: { select: { required: true, minLevel: true, skill: { select: { nameFa: true } } } },
      },
      orderBy: { createdAt: "asc" },
      take: Math.min(Number(take) || 20, 50),
    });
    return { data };
  }

  @Patch("jobs/:id/approve")
  async approve(@Req() req: any, @Param("id") id: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job || job.deletedAt) throw new NotFoundException("JOB_NOT_FOUND");
    if (job.status !== "PENDING_REVIEW") throw new ConflictException("NOT_PENDING");
    const [data] = await this.prisma.$transaction([
      this.prisma.job.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date(), rejectReason: null } }),
      this.prisma.company.update({ where: { id: job.companyId }, data: { approvedJobsCount: { increment: 1 } } }),
      this.prisma.notification.create({ data: { userId: job.createdById, type: "JOB_APPROVED", payload: { jobId: id, title: job.title, slug: job.slug } } }),
      this.prisma.auditLog.create({ data: { actorId: req.user.sub, action: "job.approve", entity: "Job", entityId: id, ip: req.ip ?? null } }),
    ]);
    return { data };
  }

  @Patch("jobs/:id/reject")
  async reject(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    const reason = String(body?.reason ?? "").trim();
    if (reason.length < 3 || reason.length > 500) throw new BadRequestException("REASON_REQUIRED");
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job || job.deletedAt) throw new NotFoundException("JOB_NOT_FOUND");
    if (job.status !== "PENDING_REVIEW") throw new ConflictException("NOT_PENDING");
    const [data] = await this.prisma.$transaction([
      this.prisma.job.update({ where: { id }, data: { status: "REJECTED", rejectReason: reason } }),
      this.prisma.notification.create({ data: { userId: job.createdById, type: "JOB_REJECTED", payload: { jobId: id, title: job.title, reason } } }),
      this.prisma.auditLog.create({ data: { actorId: req.user.sub, action: "job.reject", entity: "Job", entityId: id, meta: { reason }, ip: req.ip ?? null } }),
    ]);
    return { data };
  }

  @Get("stats")
  async stats() {
    const [jobs, pending, seekers, companies, applications] = await Promise.all([
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: "PENDING_REVIEW", deletedAt: null } }),
      this.prisma.seekerProfile.count(),
      this.prisma.company.count(),
      this.prisma.application.count(),
    ]);
    return { data: { jobs, pending, seekers, companies, applications } };
  }
}

@Module({ imports: [AuthModule], controllers: [AdminController] })
export class AdminModule {}
