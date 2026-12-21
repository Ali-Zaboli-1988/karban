"use client";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

export default function OfficeQueuePage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/reception/queue", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setQueue(j.data ?? []));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">صف پذیرش حضوری</h1>
      <ul className="mt-4 space-y-2">
        {queue.map((t: any) => (
          <li key={t.id} className="rounded border p-3">شماره {t.number} — {t.visitorName}</li>
        ))}
      </ul>
    </main>
  );
}
