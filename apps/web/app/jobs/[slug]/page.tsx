import Link from "next/link";
import { API_URL, formatSalary, LEVEL_FA, REMOTE_TYPE_FA, safeDecode, WORK_TYPE_FA } from "../../../lib/api";
import ApplyButton from "../../../components/ApplyButton";
import MatchPanel from "../../../components/MatchPanel";

export default async function JobDetailPage({ params }: { params: { slug: string } }) {
  const res = await fetch(`${API_URL}/jobs/${encodeURIComponent(safeDecode(params.slug))}`, { cache: "no-store" });
  if (!res.ok) return <main dir="rtl" className="p-8">آگهی پیدا نشد.</main>;
  const job = (await res.json()).data;
  const chip = "rounded bg-slate-100 px-2 py-1 text-sm";

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <Link href="/jobs" className="text-sm text-brand-light underline">← همهٔ آگهی‌ها</Link>
      <h1 className="mt-2 text-2xl font-bold">{job.title}</h1>
      <p className="mt-2 text-slate-600">
        <Link href={`/companies/${encodeURIComponent(job.company?.slug ?? "")}`} className="text-brand-light underline">{job.company?.nameFa}</Link>
        {job.company?.badge ? " ✔" : ""}{job.city?.nameFa ? ` — ${job.city.nameFa}` : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className={chip}>{WORK_TYPE_FA[job.workType] ?? job.workType}</span>
        <span className={chip}>{REMOTE_TYPE_FA[job.remoteType] ?? job.remoteType}</span>
        <span className={chip}>{formatSalary(job.salaryMin, job.salaryMax)}</span>
        {job.category?.nameFa && <span className={chip}>{job.category.nameFa}</span>}
      </div>
      <p className="mt-5 whitespace-pre-line">{job.description}</p>
      {job.requirements && (<><h2 className="mt-5 font-bold">الزامات</h2><p className="mt-1 whitespace-pre-line">{job.requirements}</p></>)}
      {job.skills?.length > 0 && (
        <>
          <h2 className="mt-5 font-bold">مهارت‌ها</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {job.skills.map((s: any) => (
              <li key={s.skillId} className="rounded bg-slate-200 px-2 py-1 text-sm">
                {s.skill?.nameFa} · {LEVEL_FA[s.minLevel]}{s.required ? " · الزامی" : ""}
              </li>
            ))}
          </ul>
        </>
      )}
      <MatchPanel jobId={job.id} />
      <ApplyButton jobId={job.id} />
    </main>
  );
}
