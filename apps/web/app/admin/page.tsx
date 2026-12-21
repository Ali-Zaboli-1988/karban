"use client";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

export default function AdminPage() {
  const [stats, setStats] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/admin/stats", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setStats(j.data))
      .catch(() => setMsg("خطا"));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;
  if (!stats) return <main dir="rtl" className="p-8">در حال بارگذاری...</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">داشبورد ادمین</h1>
      <ul className="mt-4 space-y-2">
        <li>آگهی‌ها: {stats.jobs}</li>
        <li>کارجویان: {stats.seekers}</li>
        <li>شرکت‌ها: {stats.companies}</li>
        <li>درخواست‌ها: {stats.applications}</li>
      </ul>
    </main>
  );
}
