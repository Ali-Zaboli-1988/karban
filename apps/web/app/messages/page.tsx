"use client";
import RequireRole from "../../components/RequireRole";
import Link from "next/link";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

function MessagesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("در حال بارگذاری...");

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { window.location.href = "/auth/login"; return; }
    api("/threads")
      .then(async (r) => {
        if (!r.ok) return setMsg("خطا در دریافت پیام‌ها.");
        setItems((await r.json()).data ?? []);
        setMsg("");
      })
      .catch(() => setMsg("خطا در ارتباط با سرور."));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;
  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">پیام‌ها</h1>
      {items.length === 0 && <p className="mt-4 text-slate-600">هنوز گفتگویی ندارید. کارفرما می‌تواند از صفحهٔ متقاضیان گفتگو را آغاز کند.</p>}
      <ul className="mt-4 space-y-2">
        {items.map((t) => (
          <li key={t.id}>
            <Link href={`/messages/${t.id}`} className={`block rounded border p-3 hover:bg-slate-50 ${t.unread ? "bg-amber-50" : "bg-white"}`}>
              <div className="flex items-center justify-between">
                <strong>{t.otherName}</strong>
                {t.unread > 0 && <span className="rounded-full bg-accent px-2 text-xs">{t.unread.toLocaleString("fa-IR")}</span>}
              </div>
              <div className="text-xs text-slate-500">{t.jobTitle}</div>
              {t.lastMessage && <div className="mt-1 truncate text-sm text-slate-700">{t.lastMessage}</div>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["SEEKER","EMPLOYER"]}>
      <MessagesPage {...props} />
    </RequireRole>
  );
}
