# کاربان (Karban) — همراه کار

پلتفرم کاریابی مهارت‌محور برای ایران. شروع از **[`docs/ANCHOR.md`](docs/ANCHOR.md)** (مرجع تصمیم‌ها).

```
apps/api   NestJS + Prisma (schema در apps/api/prisma/schema.prisma، seed در seed.ts)
apps/web   Next.js (App Router) RTL
infra      Nginx و پیکربندی استقرار
docs       ANCHOR.md، KARBAN-DESIGN.md / .docx
```

اجرای محلی: بخش ۹ در `docs/ANCHOR.md`.

## وضعیت اسکلت
- ✅ `schema.prisma` کامل (اعتبارسنجی‌شده با validator رسمی Prisma)
- ✅ `normalizeFa` / `searchKey` و تطابق rule-based با تست واحد (۱۱ تست سبز)
- 🟡 `seed.ts` نوشته شده؛ اجرای آن روی PostgreSQL را بعد از `prisma migrate dev` تأیید کنید
- 🟡 auth/jobs فقط اسکلت؛ بقیهٔ ماژول‌ها TODO
