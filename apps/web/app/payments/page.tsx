"use client";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

export default function PaymentsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/payments/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setItems(j.data ?? []));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">پرداخت‌ها</h1>
      <ul className="mt-4 space-y-2">
        {items.map((p: any) => (
          <li key={p.id} className="rounded border p-3">{p.amountToman} تومان — {p.status}</li>
        ))}
      </ul>
    </main>
  );
}
