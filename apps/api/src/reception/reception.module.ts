import { AuthModule } from "../auth/auth.module";
import { Body, Controller, Get, Module, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("reception")
@UseGuards(JwtAuthGuard)
class ReceptionController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("queue")
  async queue() {
    const data = await this.prisma.receptionTicket.findMany({ where: { status: "WAITING" }, orderBy: { queuedAt: "asc" } });
    return { data };
  }

  @Post("tickets")
  async create(@Body() body: any) {
    const count = await this.prisma.receptionTicket.count();
    const data = await this.prisma.receptionTicket.create({
      data: { number: count + 1, visitorName: body.visitorName, mobile: body.mobile, type: body.type, queueDate: new Date() },
    });
    return { data };
  }

  @Post("tickets/:id/call")
  async call(@Param("id") id: string) {
    const data = await this.prisma.receptionTicket.update({ where: { id }, data: { status: "CALLED", calledAt: new Date() } });
    return { data };
  }

  @Post("tickets/:id/complete")
  async complete(@Req() req: any, @Param("id") id: string) {
    const data = await this.prisma.receptionTicket.update({ where: { id }, data: { status: "DONE", doneAt: new Date(), staffId: req.user.sub } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [ReceptionController] })
export class ReceptionModule {}

