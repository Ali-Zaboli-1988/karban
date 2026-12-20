import { AuthModule } from "../auth/auth.module";
import { Body, Controller, Get, Module, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { computeMatch } from "../matching/score";

@Controller("applications")
@UseGuards(JwtAuthGuard)
class ApplicationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("jobs/:jobId/apply")
  async apply(@Req() req: any, @Param("jobId") jobId: string, @Body() body: any) {
    const profile = await this.prisma.seekerProfile.findUniqueOrThrow({
      where: { userId: req.user.sub },
      include: { skills: true },
    });
    const job = await this.prisma.job.findUniqueOrThrow({
      where: { id: jobId },
      include: { skills: true },
    });

    const result = computeMatch(
      {
        skills: new Map(profile.skills.map((s) => [s.skillId, s.level])),
        cityId: profile.cityId ?? null,
        remotePreference: (profile.remotePreference as any) ?? "ANY",
        workTypes: profile.workTypes ?? [],
        expectedSalaryMin: profile.expectedSalaryMin ?? null,
      },
      {
        skills: job.skills.map((s) => ({ skillId: s.skillId, required: s.required, minLevel: s.minLevel })),
        cityId: job.cityId ?? null,
        remoteType: job.remoteType as any,
        workType: job.workType,
        salaryMax: job.salaryMax ?? null,
        salaryHidden: job.salaryHidden,
      },
    );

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

  @Get("me")
  async mine(@Req() req: any) {
    const profile = await this.prisma.seekerProfile.findUniqueOrThrow({ where: { userId: req.user.sub } });
    const data = await this.prisma.application.findMany({
      where: { seekerId: profile.id },
      include: { job: { select: { title: true, slug: true, company: { select: { nameFa: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return { data };
  }

  @Patch(":id/status")
  async status(@Param("id") id: string, @Body() body: any) {
    const data = await this.prisma.application.update({ where: { id }, data: { status: body.status } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [ApplicationsController] })
export class ApplicationsModule {}
