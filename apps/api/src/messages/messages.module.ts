import { AuthModule } from '../auth/auth.module';
import { BadRequestException, Body, Controller, ForbiddenException, Get, Module, NotFoundException, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles";

const threadInclude = {
  application: {
    select: {
      id: true,
      status: true,
      seeker: { select: { userId: true, fullName: true } },
      job: { select: { title: true, company: { select: { nameFa: true, ownerId: true } } } },
    },
  },
} as const;

@Controller("threads")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SEEKER", "EMPLOYER")
class MessagesController {
  constructor(private readonly prisma: PrismaService) {}

  /** Loads a thread and checks that the caller is its seeker or the job's company owner. */
  private async member(threadId: string, userId: string) {
    const thread = await this.prisma.thread.findUnique({ where: { id: threadId }, include: threadInclude });
    if (!thread) throw new NotFoundException("THREAD_NOT_FOUND");
    const a = thread.application;
    const isSeeker = a.seeker.userId === userId;
    const isEmployer = a.job.company.ownerId === userId;
    if (!isSeeker && !isEmployer) throw new ForbiddenException("FORBIDDEN");
    return {
      thread,
      otherUserId: isSeeker ? a.job.company.ownerId : a.seeker.userId,
      otherName: isSeeker ? a.job.company.nameFa : a.seeker.fullName,
    };
  }

  @Get()
  async list(@Req() req: any) {
    const uid = req.user.sub;
    const threads = await this.prisma.thread.findMany({
      where: { application: { OR: [{ seeker: { userId: uid } }, { job: { company: { ownerId: uid } } }] } },
      include: { ...threadInclude, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { lastMessageAt: "desc" },
    });
    const unread = await this.prisma.message.groupBy({
      by: ["threadId"],
      where: { threadId: { in: threads.map((t) => t.id) }, senderId: { not: uid }, readAt: null },
      _count: { _all: true },
    });
    const unreadBy = new Map(unread.map((u) => [u.threadId, u._count._all]));
    const data = threads.map((t) => {
      const a = t.application;
      const isSeeker = a.seeker.userId === uid;
      return {
        id: t.id,
        jobTitle: a.job.title,
        otherName: isSeeker ? a.job.company.nameFa : a.seeker.fullName,
        lastMessage: t.messages[0]?.body ?? null,
        lastMessageAt: t.lastMessageAt,
        unread: unreadBy.get(t.id) ?? 0,
      };
    });
    return { data };
  }

  /** Only the employer (job owner) opens a conversation; the seeker can reply afterwards. */
  @Post("start")
  async start(@Req() req: any, @Body() body: any) {
    const applicationId = String(body?.applicationId ?? "");
    const app = await this.prisma.application.findUnique({
      where: { id: applicationId },
      select: { id: true, status: true, job: { select: { company: { select: { ownerId: true } } } } },
    });
    if (!app) throw new NotFoundException("APPLICATION_NOT_FOUND");
    if (app.job.company.ownerId !== req.user.sub) throw new ForbiddenException("FORBIDDEN");
    if (app.status === "WITHDRAWN") throw new BadRequestException("APPLICATION_WITHDRAWN");
    const thread = await this.prisma.thread.upsert({ where: { applicationId }, create: { applicationId }, update: {} });
    return { data: { id: thread.id } };
  }

  @Get(":id/messages")
  async messages(@Req() req: any, @Param("id") id: string) {
    const uid = req.user.sub;
    const { thread, otherName } = await this.member(id, uid);
    // opening the conversation marks the other side's messages as read
    await this.prisma.message.updateMany({ where: { threadId: id, senderId: { not: uid }, readAt: null }, data: { readAt: new Date() } });
    const data = await this.prisma.message.findMany({ where: { threadId: id }, orderBy: { createdAt: "asc" }, take: 500 });
    return { data, meta: { me: uid, otherName, jobTitle: thread.application.job.title } };
  }

  @Post(":id/messages")
  async send(@Req() req: any, @Param("id") id: string, @Body() body: any) {
    const uid = req.user.sub;
    const { otherUserId, thread } = await this.member(id, uid);
    const text = String(body?.body ?? "").trim();
    if (text.length < 1 || text.length > 2000) throw new BadRequestException("INVALID_MESSAGE");
    const data = await this.prisma.message.create({ data: { threadId: id, senderId: uid, body: text } });
    await this.prisma.thread.update({ where: { id }, data: { lastMessageAt: new Date() } });
    // one unread "new message" notification per thread is enough
    const already = await this.prisma.notification.findFirst({
      where: { userId: otherUserId, type: "NEW_MESSAGE", readAt: null, payload: { path: ["threadId"], equals: id } },
    });
    if (!already) {
      await this.prisma.notification.create({ data: { userId: otherUserId, type: "NEW_MESSAGE", payload: { threadId: id, jobTitle: thread.application.job.title } } });
    }
    return { data };
  }
}

@Module({ imports: [AuthModule], controllers: [MessagesController] })
export class MessagesModule {}
