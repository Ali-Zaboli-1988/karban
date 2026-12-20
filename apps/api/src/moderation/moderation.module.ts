import { AuthModule } from "../auth/auth.module";
import { Body, Controller, Get, Module, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { normalizeFa } from "../common/normalize-fa";

@Controller("moderation")
class ModerationController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("check")
  async check(@Req() req: any) {
    return { ok: true };
  }

  @Post("reports")
  @UseGuards(JwtAuthGuard)
  async report(@Req() req: any, @Body() body: any) {
    const data = await this.prisma.report.create({
      data: { reporterId: req.user.sub, targetType: body.targetType, targetId: body.targetId, reason: body.reason },
    });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [ModerationController] })
export class ModerationModule {}
