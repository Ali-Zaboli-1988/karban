"use client";
import { api } from "../../../lib/api";
import { useEffect, useState } from "react";

export default function ReviewQueuePage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/admin/review-queue/jobs", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setJobs(j.data ?? []));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">صف تأیید آگهی‌ها</h1>
      <ul className="mt-4 space-y-3">
        {jobs.map((job: any) => (
          <li key={job.id} className="rounded border p-3">
            <strong>{job.title}</strong>
            <div>{job.company?.nameFa} — {job.city?.nameFa}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
