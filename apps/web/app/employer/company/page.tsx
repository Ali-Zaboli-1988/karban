"use client";
import { useEffect, useState } from "react";

export default function CompanyEditPage() {
  const [nameFa, setNameFa] = useState("");
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { window.location.href = "/auth/login"; return; }
    fetch("http://localhost:3001/api/v1/companies/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => {
        if (j.data) { setNameFa(j.data.nameFa || ""); setSlug(j.data.slug || ""); }
      });
  }, []);

  async function save() {
    const token = localStorage.getItem("karban_access");
    const res = await fetch("http://localhost:3001/api/v1/companies/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ nameFa, slug }),
    });
    setMsg(res.ok ? "ذخیره شد." : "خطا در ذخیره.");
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-bold">پروفایل شرکت</h1>
      <input value={nameFa} onChange={(e) => setNameFa(e.target.value)} placeholder="نام شرکت" className="mt-4 w-full rounded border px-3 py-2" />
      <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="نامک (slug)" className="mt-3 w-full rounded border px-3 py-2" />
      <button onClick={save} className="mt-4 w-full rounded bg-brand px-4 py-2 text-white">ذخیره</button>
      {msg && <p className="mt-4 text-sm">{msg}</p>}
    </main>
  );
}
