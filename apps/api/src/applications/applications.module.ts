import { AuthModule } from "../auth/auth.module";
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, Body, Controller, Get, Module, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles";
import { computeMatch } from "../matching/score";

const STATUSES = ["SUBMITTED", "VIEWED", "SHORTLISTED", "INTERVIEW", "REJECTED", "HIRED", "WITHDRAWN"];
const STAFF = ["ADMIN", "EDITOR"];

/** Builds computeMatch inputs the same way for the preview and for the real application. */
function matchFor(profile: any, job: any) {
  return computeMatch(
    {
      skills: new Map<number, number>(profile.skills.map((s: any) => [s.skillId, s.level])),
      cityId: profile.cityId ?? null,
      remotePreference: (profile.remotePreference as any) ?? "ANY",
      workTypes: profile.workTypes ?? [],
      expectedSalaryMin: profile.expectedSalaryMin ?? null,
    },
    {
      skills: job.skills.map((s: any) => ({ skillId: s.skillId, required: s.required, minLevel: s.minLevel })),
      cityId: job.cityId ?? null,
      remoteType: job.remoteType as any,
      workType: job.workType,
      salaryMax: job.salaryMax ?? null,
      salaryHidden: job.salaryHidden,
    },
  );
}

@Controller("applications")
@UseGuards(JwtAuthGuard, RolesGuard)
class ApplicationsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Match preview shown on the job page before applying. Same formula as apply(). */
  @Roles("SEEKER", "ADMIN")
  @Get("jobs/:jobId/match")
  async match(@Req() req: any, @Param("jobId") jobId: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId }, include: { skills: { include: { skill: { select: { nameFa: true } } } } } });
    if (!job || job.status !== "PUBLISHED" || job.deletedAt) throw new NotFoundException("JOB_NOT_FOUND");
    const profile = await this.prisma.seekerProfile.findUnique({ where: { userId: req.user.sub }, include: { skills: true } });
    if (!profile) return { data: { hasProfile: false, skillsCount: 0 } };
    const result = matchFor(profile, job);
    const have = new Map<number, number>(profile.skills.map((s) => [s.skillId, s.level]));
    const lacking = job.skills
      .filter((s) => s.required && (have.get(s.skillId) ?? 0) < s.minLevel)
      .map((s) => ({ skillId: s.skillId, name: s.skill.nameFa, minLevel: s.minLevel, level: have.get(s.skillId) ?? 0 }));
    const applied = !!(await this.prisma.application.findUnique({ where: { jobId_seekerId: { jobId, seekerId: profile.id } }, select: { id: true } }));
    return { data: { hasProfile: true, skillsCount: profile.skills.length, score: result.score, lacking, applied } };
  }

  @Roles("SEEKER", "ADMIN")
  @Post("jobs/:jobId/apply")
  async apply(@Req() req: any, @Param("jobId") jobId: string, @Body() body: any) {
    const profile = await this.prisma.seekerProfile.findUnique({
      where: { userId: req.user.sub },
      include: { skills: true },
    });
    if (!profile) throw new BadRequestException("PROFILE_REQUIRED");
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { skills: true },
    });
    if (!job || job.status !== "PUBLISHED") throw new NotFoundException("JOB_NOT_FOUND");
    const dup = await this.prisma.application.findUnique({ where: { jobId_seekerId: { jobId, seekerId: profile.id } } });
    if (dup) throw new ConflictException("ALREADY_APPLIED");

    const result = matchFor(profile, job);

    const data = await this.prisma.application.create({
      data: {
        jobId,
        seekerId: profile.id,
        coverLetter: body.coverLetter || null,
        matchScore: result.score,
        matchBreakdown: result.breakdown as any,
      },
    });
    return { data, match: result };
  }

  @Roles("SEEKER", "ADMIN")
  @Get("me")
  async mine(@Req() req: any) {
    const profile = await this.prisma.seekerProfile.findUnique({ where: { userId: req.user.sub } });
    if (!profile) return { data: [] };
    const data = await this.prisma.application.findMany({
      where: { seekerId: profile.id },
      include: { job: { select: { title: true, slug: true, company: { select: { nameFa: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return { data };
  }

  /** Employer: applicants of one of their own jobs, best match first. */
  @Roles("EMPLOYER", "ADMIN", "EDITOR")
  @Get("jobs/:jobId/applicants")
  async applicants(@Req() req: any, @Param("jobId") jobId: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId }, include: { company: { select: { ownerId: true } } } });
    if (!job) throw new NotFoundException("JOB_NOT_FOUND");
    if (job.company.ownerId !== req.user.sub && !STAFF.includes(req.user.role)) throw new ForbiddenException("FORBIDDEN");
    const data = await this.prisma.application.findMany({
      where: { jobId, status: { not: "WITHDRAWN" } },
      include: { seeker: { select: { id: true, fullName: true, headline: true, city: { select: { nameFa: true } } } } },
      orderBy: [{ matchScore: "desc" }, { createdAt: "asc" }],
    });
    return { data };
  }

  @Patch(":id/status")
  async status(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    const next = body?.status as string;
    if (!STATUSES.includes(next)) throw new BadRequestException("INVALID_STATUS");
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { seeker: { select: { userId: true } }, job: { select: { title: true, company: { select: { ownerId: true } } } } },
    });
    if (!app) throw new NotFoundException("APPLICATION_NOT_FOUND");
    const uid = req.user.sub;
    const isSeeker = app.seeker.userId === uid;
    const isEmployer = app.job.company.ownerId === uid;
    const isStaff = STAFF.includes(req.user.role);
    // seeker may only withdraw; employer (job owner) may set any non-WITHDRAWN status
    const allowed = isStaff || (isEmployer && next !== "WITHDRAWN") || (isSeeker && next === "WITHDRAWN");
    if (!allowed) throw new ForbiddenException("FORBIDDEN");
    if (app.status === next) return { data: app };
    const [data] = await this.prisma.$transaction([
      this.prisma.application.update({ where: { id }, data: { status: next as any } }),
      this.prisma.applicationEvent.create({ data: { applicationId: id, fromStatus: app.status, toStatus: next as any, actorId: uid } }),
      // tell the seeker when someone else (employer/staff) changes their application
      ...(isSeeker
        ? []
        : [this.prisma.notification.create({ data: { userId: app.seeker.userId, type: "APPLICATION_STATUS", payload: { applicationId: id, jobTitle: app.job.title, status: next } } })]),
    ]);
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [ApplicationsController] })
export class ApplicationsModule {}
