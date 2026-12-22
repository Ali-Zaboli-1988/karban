"use client";
import RequireRole from "../../components/RequireRole";
import Link from "next/link";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

function AdminPage() {
  const [stats, setStats] = useState<any>(null);
  const [msg, setMsg] = useState("در حال بارگذاری...");

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { setMsg("ابتدا وارد شوید."); return; }
    api("/admin/stats")
      .then(async (r) => {
        if (r.status === 401) return setMsg("ابتدا وارد شوید.");
        if (r.status === 403) return setMsg("شما به این بخش دسترسی ندارید.");
        if (!r.ok) return setMsg("خطا در دریافت آمار.");
        setStats((await r.json()).data);
        setMsg("");
      })
      .catch(() => setMsg("خطا در ارتباط با سرور."));
  }, []);

  if (msg || !stats) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">داشبورد ادمین</h1>
      <Link href="/admin/review-queue" className="mt-4 flex items-center justify-between rounded border bg-white p-4 hover:bg-slate-50">
        <span>صف تأیید آگهی‌ها</span>
        <span className="rounded bg-accent px-2 py-1 text-sm">{Number(stats.pending).toLocaleString("fa-IR")} در انتظار</span>
      </Link>
      <Link href="/admin/users" className="mt-3 flex items-center justify-between rounded border bg-white p-4 hover:bg-slate-50">
        <span>مدیریت کاربران</span>
        <span className="text-sm text-slate-500">کارکنان، تعلیق حساب</span>
      </Link>
      <ul className="mt-4 space-y-2">
        <li>آگهی‌ها: {Number(stats.jobs).toLocaleString("fa-IR")}</li>
        <li>کارجویان: {Number(stats.seekers).toLocaleString("fa-IR")}</li>
        <li>شرکت‌ها: {Number(stats.companies).toLocaleString("fa-IR")}</li>
        <li>درخواست‌ها: {Number(stats.applications).toLocaleString("fa-IR")}</li>
      </ul>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["ADMIN","EDITOR"]}>
      <AdminPage {...props} />
    </RequireRole>
  );
}
