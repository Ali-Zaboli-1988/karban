"use client";
import Link from "next/link";
import { API_URL, getRole } from "../lib/api";
import { useEffect, useState } from "react";

type Item = [href: string, label: string];

const COMMON: Item[] = [["/jobs", "آگهی‌ها"], ["/categories", "دسته‌بندی‌ها"]];

const BY_ROLE: Record<string, Item[]> = {
  SEEKER: [["/me", "پروفایل من"], ["/me/applications", "درخواست‌ها"], ["/messages", "پیام‌ها"], ["/me/notifications", "اعلان‌ها"], ["/support", "پشتیبانی"]],
  EMPLOYER: [["/employer", "داشبورد کارفرما"], ["/employer/jobs", "آگهی‌های من"], ["/employer/jobs/new", "ثبت آگهی"], ["/messages", "پیام‌ها"], ["/me/notifications", "اعلان‌ها"], ["/support", "پشتیبانی"]],
  ADMIN: [["/admin", "داشبورد ادمین"], ["/admin/review-queue", "صف تأیید"], ["/admin/users", "کاربران"], ["/office", "پذیرش"], ["/support", "پشتیبانی"]],
  EDITOR: [["/admin", "داشبورد ادمین"], ["/admin/review-queue", "صف تأیید"]],
  SUPPORT: [["/support", "پشتیبانی"]],
  OFFICE: [["/office", "پذیرش"]],
};

export function Nav() {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    setRole(getRole());
    setReady(true);
  }, []);

  async function logout() {
    try { await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" }); } catch {}
    localStorage.removeItem("karban_access");
    window.location.href = "/auth/login";
  }

  const items = [...COMMON, ...((role && BY_ROLE[role]) || [])];
  const link = "text-sm text-brand-light";

  return (
    <nav dir="rtl" className="border-b bg-white px-4 py-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4">
        <Link href="/" className="font-bold text-brand">کاربان</Link>
        {ready && items.map(([href, label]) => <Link key={href} href={href} className={link}>{label}</Link>)}
        {ready && (role ? (
          <button onClick={logout} className="mr-auto text-sm text-brand underline">خروج</button>
        ) : (
          <Link href="/auth/login" className="mr-auto text-sm text-brand underline">ورود</Link>
        ))}
      </div>
    </nav>
  );
}
