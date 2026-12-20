import { AuthModule } from '../auth/auth.module';
import { Body, Controller, Get, Module, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("seekers")
@UseGuards(JwtAuthGuard)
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
    const data = await this.prisma.seekerProfile.upsert({
      where: { userId: req.user.sub },
      create: { userId: req.user.sub, fullName: body.fullName || "", headline: body.headline || "" },
      update: {
        fullName: body.fullName,
        headline: body.headline,
        bio: body.bio,
        cityId: body.cityId,
        expectedSalaryMin: body.expectedSalaryMin,
        expectedSalaryMax: body.expectedSalaryMax,
      },
    });
    return { data };
  }

  @Post("me/skills")
  async addSkill(@Req() req: any, @Body() body: any) {
    const profile = await this.prisma.seekerProfile.findUniqueOrThrow({ where: { userId: req.user.sub } });
    const data = await this.prisma.seekerSkill.upsert({
      where: { seekerId_skillId: { seekerId: profile.id, skillId: body.skillId } },
      create: { seekerId: profile.id, skillId: body.skillId, level: body.level || 1 },
      update: { level: body.level || 1 },
    });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [SeekersController] })
export class SeekersModule {}


