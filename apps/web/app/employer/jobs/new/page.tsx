"use client";
import { api } from "../../../../lib/api";
import { useState } from "react";

export default function NewJobPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState("");

  async function save() {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    const res = await api("/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, description }),
    });
    setMsg(res.ok ? "آگهی ثبت شد (در انتظار بررسی)." : "خطا در ثبت.");
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-bold">ثبت آگهی جدید</h1>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان" className="mt-4 w-full rounded border px-3 py-2" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="توضیحات" className="mt-3 w-full rounded border px-3 py-2" />
      <button onClick={save} className="mt-4 w-full rounded bg-brand px-4 py-2 text-white">ثبت</button>
      {msg && <p className="mt-4 text-sm">{msg}</p>}
    </main>
  );
}
