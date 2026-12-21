import Link from "next/link";
import { API_URL, formatSalary, REMOTE_TYPE_FA, WORK_TYPE_FA } from "../../lib/api";

type SP = { q?: string; city?: string; category?: string; workType?: string; remote?: string; salaryMin?: string; sort?: string; cursor?: string };

export default async function JobsPage({ searchParams }: { searchParams: SP }) {
  const params = new URLSearchParams();
  for (const k of ["q", "city", "category", "workType", "remote", "salaryMin", "sort", "cursor"] as const) {
    if (searchParams[k]) params.set(k, searchParams[k] as string);
  }
  params.set("take", "10");

  const [jobsRes, citiesRes, catsRes] = await Promise.all([
    fetch(`${API_URL}/jobs?${params.toString()}`, { cache: "no-store" }),
    fetch(`${API_URL}/cities`, { cache: "no-store" }),
    fetch(`${API_URL}/categories`, { cache: "no-store" }),
  ]);
  const jobsJson = jobsRes.ok ? await jobsRes.json() : { data: [], meta: {} };
  const jobs = jobsJson.data ?? [];
  const nextCursor = jobsJson.meta?.nextCursor;
  const cities = citiesRes.ok ? (await citiesRes.json()).data ?? [] : [];
  const cats = catsRes.ok ? (await catsRes.json()).data ?? [] : [];
  const leafCats = cats.filter((c: any) => c.parentId != null);
  const catList = leafCats.length ? leafCats : cats;

  const nextParams = new URLSearchParams(params);
  nextParams.delete("take");
  if (nextCursor) nextParams.set("cursor", nextCursor);
  const sel = "rounded border px-3 py-2 text-sm";

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">آگهی‌های شغلی</h1>
      <form className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <input name="q" defaultValue={searchParams.q} placeholder="جستجوی عنوان، مهارت، شرکت..." className={`${sel} col-span-2 sm:col-span-3`} />
        <select name="city" defaultValue={searchParams.city ?? ""} className={sel}>
          <option value="">همهٔ شهرها</option>
          {cities.map((c: any) => <option key={c.id} value={c.slug}>{c.nameFa}</option>)}
        </select>
        <select name="category" defaultValue={searchParams.category ?? ""} className={sel}>
          <option value="">همهٔ دسته‌ها</option>
          {catList.map((c: any) => <option key={c.id} value={c.slug}>{c.nameFa}</option>)}
        </select>
        <select name="workType" defaultValue={searchParams.workType ?? ""} className={sel}>
          <option value="">نوع همکاری</option>
          {Object.entries(WORK_TYPE_FA).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select name="remote" defaultValue={searchParams.remote ?? ""} className={sel}>
          <option value="">محل کار</option>
          {Object.entries(REMOTE_TYPE_FA).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select name="sort" defaultValue={searchParams.sort ?? ""} className={sel}>
          <option value="">جدیدترین</option>
          <option value="salary">بیشترین حقوق</option>
          <option value="oldest">قدیمی‌ترین</option>
        </select>
        <div className="flex gap-2">
          <button className="flex-1 rounded bg-brand px-4 py-2 text-white">جستجو</button>
          <Link href="/jobs" className="rounded border px-3 py-2 text-sm">پاک‌کردن</Link>
        </div>
      </form>

      {jobs.length === 0 && <p className="mt-6">آگهی‌ای با این مشخصات پیدا نشد.</p>}
      <ul className="mt-4 space-y-3">
        {jobs.map((job: any) => (
          <li key={job.id} className="rounded border bg-white p-3">
            <Link href={`/jobs/${encodeURIComponent(job.slug)}`} className="font-bold text-brand-light">{job.title}</Link>
            <div className="mt-1 text-sm text-slate-600">
              {job.company?.nameFa}{job.company?.badge ? " ✔" : ""}{job.city?.nameFa ? ` — ${job.city.nameFa}` : ""}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
              <span className="rounded bg-slate-100 px-2 py-1">{WORK_TYPE_FA[job.workType] ?? job.workType}</span>
              <span className="rounded bg-slate-100 px-2 py-1">{REMOTE_TYPE_FA[job.remoteType] ?? job.remoteType}</span>
              <span className="rounded bg-slate-100 px-2 py-1">{formatSalary(job.salaryMin, job.salaryMax)}</span>
            </div>
          </li>
        ))}
      </ul>
      {nextCursor && <Link href={`/jobs?${nextParams.toString()}`} className="mt-4 inline-block text-brand-light underline">صفحهٔ بعد ←</Link>}
    </main>
  );
}
