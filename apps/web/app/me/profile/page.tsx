"use client";
import { useEffect, useState } from "react";

export default function ProfileEditPage() {
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { window.location.href = "/auth/login"; return; }
    fetch("http://localhost:3001/api/v1/seekers/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => {
        if (j.data) { setFullName(j.data.fullName || ""); setHeadline(j.data.headline || ""); }
      });
  }, []);

  async function save() {
    const token = localStorage.getItem("karban_access");
    const res = await fetch("http://localhost:3001/api/v1/seekers/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fullName, headline }),
    });
    setMsg(res.ok ? "ذخیره شد." : "خطا در ذخیره.");
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-bold">ویرایش پروفایل</h1>
      <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="نام کامل" className="mt-4 w-full rounded border px-3 py-2" />
      <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="عنوان شغلی" className="mt-3 w-full rounded border px-3 py-2" />
      <button onClick={save} className="mt-4 w-full rounded bg-brand px-4 py-2 text-white">ذخیره</button>
      {msg && <p className="mt-4 text-sm">{msg}</p>}
    </main>
  );
}