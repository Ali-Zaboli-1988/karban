"use client";
import RequireRole from "../../../../../components/RequireRole";
import Link from "next/link";
import { api, STATUS_FA } from "../../../../../lib/api";
import { useEffect, useState } from "react";

const ACTIONS = ["SHORTLISTED", "INTERVIEW", "REJECTED", "HIRED"];

function ApplicantsPage({ params }: { params: { id: string } }) {
  const [apps, setApps] = useState<any[]>([]);
  const [msg, setMsg] = useState("در حال بارگذاری...");

  async function load() {
    const r = await api(`/applications/jobs/${params.id}/applicants`);
    if (r.status === 401) return setMsg("ابتدا وارد شوید.");
    if (r.status === 403) return setMsg("این آگهی متعلق به شما نیست.");
    if (!r.ok) return setMsg("خطا در دریافت متقاضیان.");
    const j = await r.json();
    setApps(j.data ?? []);
    setMsg("");
  }

  useEffect(() => { load().catch(() => setMsg("خطا در ارتباط با سرور.")); }, []);

  async function setStatus(id: string, status: string) {
    const r = await api(`/applications/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (r.ok) setApps((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
    else alert("تغییر وضعیت انجام نشد.");
  }

  async function message(applicationId: string) {
    const r = await api("/threads/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ applicationId }) });
    if (!r.ok) return alert("شروع گفتگو انجام نشد.");
    window.location.href = `/messages/${(await r.json()).data.id}`;
  }

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <Link href="/employer/jobs" className="text-sm text-brand-light underline">← آگهی‌های من</Link>
      <h1 className="mt-2 text-2xl font-bold">متقاضیان (مرتب‌شده بر اساس تطابق)</h1>
      {msg && <p className="mt-4">{msg}</p>}
      {!msg && apps.length === 0 && <p className="mt-4">هنوز درخواستی ثبت نشده.</p>}
      <ul className="mt-4 space-y-3">
        {apps.map((a: any) => (
          <li key={a.id} className="rounded border bg-white p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong>{a.seeker?.fullName || "بدون نام"}</strong>
                <div className="text-sm text-slate-600">{a.seeker?.headline} {a.seeker?.city?.nameFa ? `— ${a.seeker.city.nameFa}` : ""}</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-brand">{a.matchScore.toLocaleString("fa-IR")}٪</div>
                <div className="text-xs text-slate-500">تطابق</div>
              </div>
            </div>
            {a.coverLetter && <p className="mt-2 text-sm">{a.coverLetter}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-1 text-xs">{STATUS_FA[a.status] ?? a.status}</span>
              {ACTIONS.filter((s) => s !== a.status).map((s) => (
                <button key={s} onClick={() => setStatus(a.id, s)} className="rounded border px-2 py-1 text-xs hover:bg-slate-50">{STATUS_FA[s]}</button>
              ))}
              <button onClick={() => message(a.id)} className="mr-auto rounded bg-brand px-3 py-1 text-xs text-white">ارسال پیام</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["EMPLOYER"]}>
      <ApplicantsPage {...props} />
    </RequireRole>
  );
}
