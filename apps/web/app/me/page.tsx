"use client";
import { useEffect, useState } from "react";

export default function MePage() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    fetch("http://localhost:3001/api/v1/seekers/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setData(j.data))
      .catch(() => setMsg("خطا در دریافت پروفایل"));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;
  if (!data) return <main dir="rtl" className="p-8">در حال بارگذاری...</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">پروفایل من</h1>
      <p className="mt-2">{data.fullName} — {data.headline}</p>
    <a href="/me/profile" className="mt-4 inline-block rounded bg-brand px-4 py-2 text-white">
  ویرایش پروفایل
</a>
    </main>
  );
}