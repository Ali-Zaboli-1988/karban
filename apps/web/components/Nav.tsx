"use client";
import Link from "next/link";

export function Nav() {
  return (
    <nav dir="rtl" className="border-b bg-white px-4 py-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4">
        <Link href="/" className="font-bold text-brand">کاربان</Link>
        <Link href="/jobs" className="text-sm text-brand-light">آگهی‌ها</Link>
        <Link href="/categories" className="text-sm text-brand-light">دسته‌بندی‌ها</Link>
        <Link href="/me" className="text-sm text-brand-light">پروفایل من</Link>
        <Link href="/me/applications" className="text-sm text-brand-light">درخواست‌ها</Link>
        <Link href="/me/notifications" className="text-sm text-brand-light">اعلان‌ها</Link>
        <Link href="/employer" className="text-sm text-brand-light">کارفرما</Link>
        <Link href="/admin" className="text-sm text-brand-light">ادمین</Link>
        <Link href="/support" className="text-sm text-brand-light">پشتیبانی</Link>
        <Link href="/auth/login" className="mr-auto text-sm text-brand underline">ورود</Link>
      </div>
    </nav>
  );
}
