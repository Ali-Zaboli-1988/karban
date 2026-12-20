import { AuthModule } from "../auth/auth.module";
import { Controller, Get, Module, Param, Post, Req, UseGuards } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

const s3 = new S3Client({
  endpoint: process.env.MINIO_ENDPOINT || "http://localhost:9000",
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY || "minioadmin",
    secretAccessKey: process.env.MINIO_SECRET_KEY || "minioadmin",
  },
  forcePathStyle: true,
});

@Controller("files")
@UseGuards(JwtAuthGuard)
class FilesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("presign")
  async presign(@Req() req: any, @Req() req2: any) {
    const key = `uploads/${req.user.sub}/${randomUUID()}`;
    const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket: process.env.MINIO_BUCKET || "karban", Key: key }), { expiresIn: 600 });
    return { url, key };
  }

  @Get(":id/download")
  async download(@Param("id") id: string) {
    const file = await this.prisma.file.findUniqueOrThrow({ where: { id } });
    const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: file.bucket, Key: file.key }), { expiresIn: 300 });
    return { url };
  }
}

@Module({ imports: [AuthModule], controllers: [FilesController] })
export class FilesModule {}
