import { AuthModule } from "../auth/auth.module";
import { Controller, Get, Module, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: any) {
    const data = await this.prisma.notification.findMany({
      where: { userId: req.user.sub },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { data };
  }

  @Post("read-all")
  async readAll(@Req() req: any) {
    await this.prisma.notification.updateMany({
      where: { userId: req.user.sub, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}

@Module({ imports: [AuthModule], controllers: [NotificationsController] })
export class NotificationsModule {}
