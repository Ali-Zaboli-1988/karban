import { AuthModule } from '../auth/auth.module';
import { Body, Controller, Get, Module, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("threads")
@UseGuards(JwtAuthGuard)
class MessagesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: any) {
    const data = await this.prisma.thread.findMany({
      where: { application: { OR: [{ seeker: { userId: req.user.sub } }, { job: { company: { ownerId: req.user.sub } } }] } },
      include: { application: { select: { id: true, job: { select: { title: true } } } }, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { lastMessageAt: "desc" },
    });
    return { data };
  }

  @Get(":id/messages")
  async messages(@Param("id") id: string) {
    const data = await this.prisma.message.findMany({ where: { threadId: id }, orderBy: { createdAt: "asc" } });
    return { data };
  }

  @Post(":id/messages")
  async send(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    const data = await this.prisma.message.create({ data: { threadId: id, senderId: req.user.sub, body: body.body } });
    await this.prisma.thread.update({ where: { id }, data: { lastMessageAt: new Date() } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [MessagesController] })
export class MessagesModule {}


