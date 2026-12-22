import { AuthModule } from '../auth/auth.module';
import { Prisma } from "@prisma/client";
import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Module, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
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

const STAFF_ROLES = ["ADMIN", "EDITOR", "SUPPORT", "OFFICE"];
const STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"];
const ALL_ROLES = ["SEEKER", "EMPLOYER", ...STAFF_ROLES];

function toE164(raw: string): string | null {
  const d = String(raw ?? "").replace(/\D/g, "");
  const local = d.startsWith("98") ? d.slice(2) : d.startsWith("0") ? d.slice(1) : d;
  return /^9\d{9}$/.test(local) ? `+98${local}` : null;
}

/** User management: ADMIN only (EDITOR can use the review queue but not this). */
@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
class AdminUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: any, @Query("q") q = "", @Query("role") role = "", @Query("take") take = "50") {
    const term = String(q).trim();
    const digits = term.replace(/\D/g, "").replace(/^(98|0)/, "");
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(ALL_ROLES.includes(role) ? { role: role as any } : {}),
      ...(term
        ? {
            OR: [
              ...(digits.length >= 3 ? [{ mobile: { contains: digits } }] : []),
              { seekerProfile: { fullName: { contains: term, mode: "insensitive" as const } } },
              { ownedCompanies: { some: { nameFa: { contains: term } } } },
            ],
          }
        : {}),
    };
    const rows = await this.prisma.user.findMany({
      where,
      select: {
        id: true, mobile: true, role: true, status: true, isSeed: true, lastLoginAt: true, createdAt: true,
        seekerProfile: { select: { fullName: true } },
        ownedCompanies: { select: { nameFa: true }, take: 1 },
      },
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      take: Math.min(Number(take) || 50, 100),
    });
    const data = rows.map((u) => ({
      id: u.id, mobile: u.mobile, role: u.role, status: u.status, isSeed: u.isSeed, lastLoginAt: u.lastLoginAt, createdAt: u.createdAt,
      name: u.seekerProfile?.fullName || u.ownedCompanies[0]?.nameFa || null,
    }));
    return { data, meta: { me: req.user.sub } };
  }

  /** Staff accounts are created here, never by self-registration. */
  @Post()
  async createStaff(@Req() req: any, @Body() body: any) {
    const mobile = toE164(body?.mobile);
    if (!mobile) throw new BadRequestException("INVALID_MOBILE");
    if (!STAFF_ROLES.includes(body?.role)) throw new BadRequestException("INVALID_ROLE");
    if (await this.prisma.user.findUnique({ where: { mobile } })) throw new ConflictException("MOBILE_EXISTS");
    const [data] = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({ data: { mobile, role: body.role, status: "ACTIVE", mobileVerifiedAt: new Date(), trustLevel: 1 } });
      const a = await tx.auditLog.create({ data: { actorId: req.user.sub, action: "user.create_staff", entity: "User", entityId: u.id, meta: { role: body.role }, ip: req.ip ?? null } });
      return [u, a] as const;
    });
    return { data: { id: data.id, mobile: data.mobile, role: data.role } };
  }

  /** Only staff roles can be changed; seekers/employers keep one role per phone for life. */
  @Patch(":id/role")
  async setRole(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    if (id === req.user.sub) throw new ForbiddenException("CANNOT_MODIFY_SELF");
    if (!STAFF_ROLES.includes(body?.role)) throw new BadRequestException("INVALID_ROLE");
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target || target.deletedAt) throw new NotFoundException("USER_NOT_FOUND");
    if (!STAFF_ROLES.includes(target.role)) throw new ConflictException("ROLE_LOCKED");
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { role: body.role } }),
      this.prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.prisma.auditLog.create({ data: { actorId: req.user.sub, action: "user.set_role", entity: "User", entityId: id, meta: { from: target.role, to: body.role }, ip: req.ip ?? null } }),
    ]);
    return { ok: true };
  }

  @Patch(":id/status")
  async setStatus(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    if (id === req.user.sub) throw new ForbiddenException("CANNOT_MODIFY_SELF");
    if (!STATUSES.includes(body?.status)) throw new BadRequestException("INVALID_STATUS");
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target || target.deletedAt) throw new NotFoundException("USER_NOT_FOUND");
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { status: body.status } }),
      ...(body.status !== "ACTIVE" ? [this.prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })] : []),
      this.prisma.auditLog.create({ data: { actorId: req.user.sub, action: "user.set_status", entity: "User", entityId: id, meta: { from: target.status, to: body.status }, ip: req.ip ?? null } }),
    ]);
    return { ok: true };
  }
}

@Module({ imports: [AuthModule], controllers: [AdminController, AdminUsersController] })
export class AdminModule {}
