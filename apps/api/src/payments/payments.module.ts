import { AuthModule } from "../auth/auth.module";
import { Body, Controller, Get, Module, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { randomUUID } from "crypto";

@Controller("payments")
@UseGuards(JwtAuthGuard)
class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("checkout")
  async checkout(@Req() req: any, @Body() body: any) {
    const authority = randomUUID();
    const data = await this.prisma.payment.create({
      data: {
        userId: req.user.sub,
        amountToman: body.amountToman || 0,
        gateway: "ZARINPAL",
        authority,
        status: "PENDING",
        purpose: body.purpose || "PLAN",
      },
    });
    return { data, redirectUrl: `https://sandbox.zarinpal.com/pg/StartPay/${authority}` };
  }

  @Get("callback")
  async callback() {
    return { ok: true };
  }

  @Get("me")
  async mine(@Req() req: any) {
    const data = await this.prisma.payment.findMany({ where: { userId: req.user.sub }, orderBy: { createdAt: "desc" } });
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [PaymentsController] })
export class PaymentsModule {}
