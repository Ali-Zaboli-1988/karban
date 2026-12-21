"use client";
import Link from "next/link";
import { api, STATUS_FA } from "../../../lib/api";
import { useEffect, useState } from "react";

function describe(n: any): { text: string; href?: string } {
  const p = n.payload || {};
  switch (n.type) {
    case "APPLICATION_STATUS":
      return { text: `وضعیت درخواست شما برای «${p.jobTitle ?? "آگهی"}» به «${STATUS_FA[p.status] ?? p.status}» تغییر کرد.`, href: "/me/applications" };
    case "JOB_APPROVED":
      return { text: `آگهی «${p.title ?? ""}» تأیید و منتشر شد.`, href: p.slug ? `/jobs/${encodeURIComponent(p.slug)}` : "/employer/jobs" };
    case "JOB_REJECTED":
      return { text: `آگهی «${p.title ?? ""}» رد شد. دلیل: ${p.reason ?? "—"}`, href: "/employer/jobs" };
    case "NEW_MESSAGE":
      return { text: `پیام جدید دارید${p.jobTitle ? ` (آگهی «${p.jobTitle}»)` : ""}.`, href: p.threadId ? `/messages/${p.threadId}` : "/messages" };
    default:
      return { text: "اعلان جدید" };
  }
}

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("در حال بارگذاری...");

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { setMsg("ابتدا وارد شوید."); return; }
    api("/notifications")
      .then(async (r) => {
        if (!r.ok) return setMsg("ابتدا وارد شوید.");
        setItems((await r.json()).data ?? []);
        setMsg("");
        api("/notifications/read-all", { method: "POST" }).catch(() => {}); // unread highlight stays for this view
      })
      .catch(() => setMsg("خطا در ارتباط با سرور."));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">اعلان‌ها</h1>
      {items.length === 0 && <p className="mt-4">اعلانی ندارید.</p>}
      <ul className="mt-4 space-y-2">
        {items.map((n: any) => {
          const d = describe(n);
          return (
            <li key={n.id} className={`rounded border p-3 text-sm ${n.readAt ? "bg-white" : "bg-amber-50"}`}>
              <div>{d.text}</div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>{new Date(n.createdAt).toLocaleString("fa-IR")}</span>
                {d.href && <Link href={d.href} className="text-brand-light underline">مشاهده</Link>}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
