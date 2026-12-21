"use client";
import RequireRole from "../../../components/RequireRole";
import Link from "next/link";
import { api, STATUS_FA } from "../../../lib/api";
import { useEffect, useState } from "react";

function EmployerJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [msg, setMsg] = useState("در حال بارگذاری...");

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { setMsg("ابتدا وارد شوید."); return; }
    api("/employer/jobs")
      .then(async (r) => {
        if (!r.ok) { setMsg("ابتدا وارد شوید."); return; }
        const j = await r.json();
        setJobs(j.data ?? []);
        setMsg("");
      })
      .catch(() => setMsg("خطا در ارتباط با سرور."));
  }, []);

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">آگهی‌های من</h1>
        <Link href="/employer/jobs/new" className="rounded bg-brand px-4 py-2 text-sm text-white">ثبت آگهی جدید</Link>
      </div>
      {msg && <p className="mt-4">{msg}</p>}
      {!msg && jobs.length === 0 && <p className="mt-4">هنوز آگهی‌ای ثبت نکرده‌اید.</p>}
      <ul className="mt-4 space-y-3">
        {jobs.map((job: any) => (
          <li key={job.id} className="rounded border bg-white p-3">
            <div className="flex items-center justify-between gap-3">
              <strong>{job.title}</strong>
              <span className="rounded bg-slate-100 px-2 py-1 text-xs">{STATUS_FA[job.status] ?? job.status}</span>
            </div>
            {job.status === "REJECTED" && job.rejectReason && <p className="mt-1 text-sm text-red-600">دلیل رد: {job.rejectReason}</p>}
            <div className="mt-2 flex items-center gap-4 text-sm text-slate-600">
              <span>بازدید: {job.viewCount}</span>
              <span>درخواست: {job.applyCount}</span>
              <Link href={`/employer/jobs/${job.id}/applicants`} className="mr-auto text-brand-light underline">مشاهدهٔ متقاضیان</Link>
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
      <EmployerJobsPage {...props} />
    </RequireRole>
  );
}
