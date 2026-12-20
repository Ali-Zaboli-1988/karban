import { AuthModule } from "../auth/auth.module";
import { Body, Controller, Get, Module, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("tickets")
@UseGuards(JwtAuthGuard)
class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: any) {
    const data = await this.prisma.ticket.findMany({ where: { userId: req.user.sub }, orderBy: { createdAt: "desc" } });
    return { data };
  }

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const data = await this.prisma.ticket.create({ data: { userId: req.user.sub, subject: body.subject } });
    return { data };
  }

  @Post(":id/messages")
  async send(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    const data = await this.prisma.ticketMessage.create({ data: { ticketId: id, senderId: req.user.sub, body: body.body } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [SupportController] })
export class SupportModule {}
