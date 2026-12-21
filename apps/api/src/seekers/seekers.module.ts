import { AuthModule } from '../auth/auth.module';
import { BadRequestException, Body, Controller, Delete, Get, Module, Param, ParseIntPipe, Post, Put, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles";

@Controller("seekers")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SEEKER", "ADMIN")
class SeekersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("me")
  async me(@Req() req: any) {
    const profile = await this.prisma.seekerProfile.findUnique({
      where: { userId: req.user.sub },
      include: { city: true, skills: { include: { skill: true } }, experiences: true, educations: true },
    });
    return { data: profile };
  }

  @Put("me")
  async update(@Req() req: any, @Body() body: any) {
    const b = body || {};
    const data: any = {};
    if (b.fullName !== undefined) {
      const n = String(b.fullName).trim();
      if (n.length < 2 || n.length > 80) throw new BadRequestException("INVALID_NAME");
      data.fullName = n;
    }
    if (b.headline !== undefined) data.headline = String(b.headline).trim().slice(0, 120);
    if (b.bio !== undefined) data.bio = String(b.bio).trim().slice(0, 2000);
    if (b.cityId !== undefined) {
      if (b.cityId === null || b.cityId === "") data.cityId = null;
      else {
        const id = Number(b.cityId);
        if (!Number.isInteger(id) || !(await this.prisma.city.findUnique({ where: { id } }))) throw new BadRequestException("INVALID_CITY");
        data.cityId = id;
      }
    }
    if (b.remotePreference !== undefined) {
      if (!["ONSITE", "HYBRID", "REMOTE", "ANY"].includes(b.remotePreference)) throw new BadRequestException("INVALID_REMOTE");
      data.remotePreference = b.remotePreference;
    }
    for (const k of ["expectedSalaryMin", "expectedSalaryMax"] as const) {
      if (b[k] === undefined) continue;
      if (b[k] === null || b[k] === "") { data[k] = null; continue; }
      const n = Number(b[k]);
      if (!Number.isInteger(n) || n < 0 || n > 10_000_000_000) throw new BadRequestException("INVALID_SALARY");
      data[k] = n;
    }
    if (data.expectedSalaryMin != null && data.expectedSalaryMax != null && data.expectedSalaryMin > data.expectedSalaryMax) throw new BadRequestException("INVALID_SALARY");
    const row = await this.prisma.seekerProfile.upsert({
      where: { userId: req.user.sub },
      create: { userId: req.user.sub, fullName: data.fullName ?? "", headline: data.headline ?? "", ...data },
      update: data,
    });
    return { data: row };
  }

  @Post("me/skills")
  async addSkill(@Req() req: any, @Body() body: any) {
    const profile = await this.prisma.seekerProfile.findUnique({ where: { userId: req.user.sub } });
    if (!profile) throw new BadRequestException("PROFILE_REQUIRED");
    const skillId = Number(body?.skillId);
    const level = body?.level === undefined ? 3 : Number(body.level);
    if (!Number.isInteger(skillId) || !(await this.prisma.skill.findFirst({ where: { id: skillId, isApproved: true } }))) throw new BadRequestException("INVALID_SKILL");
    if (!Number.isInteger(level) || level < 1 || level > 5) throw new BadRequestException("INVALID_LEVEL");
    const data = await this.prisma.seekerSkill.upsert({
      where: { seekerId_skillId: { seekerId: profile.id, skillId } },
      create: { seekerId: profile.id, skillId, level },
      update: { level },
    });
    return { data };
  }

  @Delete("me/skills/:skillId")
  async removeSkill(@Req() req: any, @Param("skillId", ParseIntPipe) skillId: number) {
    const profile = await this.prisma.seekerProfile.findUnique({ where: { userId: req.user.sub } });
    if (!profile) throw new BadRequestException("PROFILE_REQUIRED");
    await this.prisma.seekerSkill.deleteMany({ where: { seekerId: profile.id, skillId } });
    return { ok: true };
  }
}

@Module({ imports: [AuthModule], controllers: [SeekersController] })
export class SeekersModule {}


