"use client";
import RequireRole from "../../../components/RequireRole";
import Link from "next/link";
import { api, errCode, LEVEL_FA } from "../../../lib/api";
import { useEffect, useState } from "react";

const WORK_FA: Record<string, string> = { FULL_TIME: "تمام‌وقت", PART_TIME: "پاره‌وقت", PROJECT: "پروژه‌ای", FREELANCE: "فریلنس", INTERNSHIP: "کارآموزی" };
const REMOTE_FA: Record<string, string> = { ONSITE: "حضوری", HYBRID: "ترکیبی", REMOTE: "دورکاری" };

function ReviewQueuePage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [msg, setMsg] = useState("در حال بارگذاری...");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { setMsg("ابتدا وارد شوید."); return; }
    api("/admin/review-queue/jobs")
      .then(async (r) => {
        if (r.status === 401) return setMsg("ابتدا وارد شوید.");
        if (r.status === 403) return setMsg("شما به این بخش دسترسی ندارید.");
        if (!r.ok) return setMsg("خطا در دریافت صف.");
        setJobs((await r.json()).data ?? []);
        setMsg("");
      })
      .catch(() => setMsg("خطا در ارتباط با سرور."));
  }, []);

  async function act(id: string, kind: "approve" | "reject") {
    setErr("");
    const r = await api(`/admin/jobs/${id}/${kind}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(kind === "reject" ? { reason } : {}),
    });
    if (r.ok || r.status === 409) {
      setJobs((l) => l.filter((j) => j.id !== id));
      setRejecting(null); setReason("");
    } else {
      const j = await r.json().catch(() => ({}));
      setErr(errCode(j) === "REASON_REQUIRED" ? "دلیل رد را (حداقل ۳ نویسه) بنویسید." : "عملیات انجام نشد.");
    }
  }

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <Link href="/admin" className="text-sm text-brand-light underline">← داشبورد ادمین</Link>
      <h1 className="mt-2 text-2xl font-bold">صف تأیید آگهی‌ها</h1>
      {jobs.length === 0 && <p className="mt-4">آگهی‌ای در انتظار بررسی نیست. 🎉</p>}
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      <ul className="mt-4 space-y-4">
        {jobs.map((job: any) => (
          <li key={job.id} className="rounded border bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <strong>{job.title}</strong>
              <span className="text-xs text-slate-500">{job.category?.nameFa}</span>
            </div>
            <div className="mt-1 text-sm text-slate-600">
              {job.company?.nameFa}{job.company?.badge ? " ✔" : ""} — {job.city?.nameFa ?? "بدون شهر"} — {WORK_FA[job.workType] ?? job.workType} / {REMOTE_FA[job.remoteType] ?? job.remoteType}
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{job.description}</p>
            {job.skills?.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((s: any, i: number) => (
                  <li key={i} className="rounded bg-slate-100 px-2 py-1 text-xs">{s.skill?.nameFa} · {LEVEL_FA[s.minLevel]}{s.required ? " · الزامی" : ""}</li>
                ))}
              </ul>
            )}
            {rejecting === job.id ? (
              <div className="mt-3 space-y-2">
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="دلیل رد (برای کارفرما نمایش داده می‌شود)" className="w-full rounded border px-3 py-2 text-sm" />
                <div className="flex gap-2">
                  <button onClick={() => act(job.id, "reject")} className="rounded bg-red-600 px-4 py-2 text-sm text-white">تأیید رد</button>
                  <button onClick={() => { setRejecting(null); setReason(""); }} className="rounded border px-4 py-2 text-sm">انصراف</button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <button onClick={() => act(job.id, "approve")} className="rounded bg-brand px-4 py-2 text-sm text-white">تأیید و انتشار</button>
                <button onClick={() => { setRejecting(job.id); setReason(""); setErr(""); }} className="rounded border px-4 py-2 text-sm text-red-600">رد</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["ADMIN","EDITOR"]}>
      <ReviewQueuePage {...props} />
    </RequireRole>
  );
}
