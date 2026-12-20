"use client";
import { useEffect, useState } from "react";

export default function SupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [subject, setSubject] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    const res = await fetch("http://localhost:3001/api/v1/tickets", { headers: { Authorization: `Bearer ${token}` } });
    const j = await res.json();
    setTickets(j.data ?? []);
  }

  useEffect(() => { load(); }, []);

  async function create() {
    const token = localStorage.getItem("karban_access");
    const res = await fetch("http://localhost:3001/api/v1/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ subject }),
    });
    if (res.ok) { setSubject(""); load(); } else setMsg("خطا");
  }

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">پشتیبانی</h1>
      <div className="mt-4 flex gap-2">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع تیکت" className="flex-1 rounded border px-3 py-2" />
        <button onClick={create} className="rounded bg-brand px-4 py-2 text-white">ایجاد</button>
      </div>
      <ul className="mt-4 space-y-2">
        {tickets.map((t: any) => (
          <li key={t.id} className="rounded border p-3">{t.subject} — {t.status}</li>
        ))}
      </ul>
      {msg && <p className="mt-4 text-sm">{msg}</p>}
    </main>
  );
}
