"use client";
import { api } from "../../../lib/api";
import { useEffect, useState } from "react";

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/notifications", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setItems(j.data ?? []));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">اعلان‌ها</h1>
      <ul className="mt-4 space-y-2">
        {items.map((n: any) => (
          <li key={n.id} className="rounded border p-3">{n.type}</li>
        ))}
      </ul>
    </main>
  );
}
