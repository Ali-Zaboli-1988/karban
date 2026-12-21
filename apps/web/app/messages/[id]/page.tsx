"use client";
import RequireRole from "../../../components/RequireRole";
import Link from "next/link";
import { api } from "../../../lib/api";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

function ThreadPage({ params }: { params: { id: string } }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("در حال بارگذاری...");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await api(`/threads/${params.id}/messages`);
    if (r.status === 401) return setMsg("ابتدا وارد شوید.");
    if (r.status === 403 || r.status === 404) return setMsg("این گفتگو پیدا نشد.");
    if (!r.ok) return;
    const j = await r.json();
    setMessages(j.data ?? []);
    setMeta(j.meta);
    setMsg("");
  }, [params.id]);

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { window.location.href = "/auth/login"; return; }
    load().catch(() => setMsg("خطا در ارتباط با سرور."));
    const t = setInterval(() => load().catch(() => {}), 10000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    const r = await api(`/threads/${params.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
    if (r.ok) { setText(""); await load(); } else alert("ارسال پیام انجام نشد.");
    setBusy(false);
  }

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;
  return (
    <main dir="rtl" className="mx-auto flex max-w-2xl flex-col p-8">
      <Link href="/messages" className="text-sm text-brand-light underline">← پیام‌ها</Link>
      <h1 className="mt-2 text-xl font-bold">{meta?.otherName}</h1>
      <div className="text-sm text-slate-500">{meta?.jobTitle}</div>
      <div className="mt-4 h-96 space-y-2 overflow-y-auto rounded border bg-white p-3">
        {messages.length === 0 && <p className="text-sm text-slate-500">هنوز پیامی نیست.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === meta?.me ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[80%] whitespace-pre-line rounded px-3 py-2 text-sm ${m.senderId === meta?.me ? "bg-brand text-white" : "bg-slate-100"}`}>{m.body}</div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="پیام خود را بنویسید..." className="flex-1 rounded border px-3 py-2" />
        <button type="submit" disabled={busy || !text.trim()} className="rounded bg-brand px-5 py-2 text-white disabled:opacity-50">ارسال</button>
      </form>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["SEEKER","EMPLOYER"]}>
      <ThreadPage {...props} />
    </RequireRole>
  );
}
