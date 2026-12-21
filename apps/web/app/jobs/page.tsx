import { API_URL } from "../../lib/api";
import Link from "next/link";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: { city?: string; workType?: string; q?: string };
}) {
  const params = new URLSearchParams();
  if (searchParams.city) params.set("city", searchParams.city);
  if (searchParams.workType) params.set("workType", searchParams.workType);
  if (searchParams.q) params.set("q", searchParams.q);

  const res = await fetch(`${API_URL}/jobs?${params.toString()}`, { cache: "no-store" });
  const json = await res.json();
  const jobs = json.data ?? [];

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">آگهی‌های شغلی</h1>
        <Link href="/auth/login" className="text-sm text-brand-light underline">
          ورود / ثبت‌نام
        </Link>
      </div>
      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={searchParams.q} placeholder="جستجو..." className="rounded border px-3 py-2" />
        <input name="city" defaultValue={searchParams.city} placeholder="شهر (slug)" className="rounded border px-3 py-2" />
        <button className="rounded bg-brand px-4 py-2 text-white">فیلتر</button>
      </form>
      <ul className="mt-4 space-y-3">
        {jobs.map((job: any) => (
          <li key={job.id} className="rounded border p-3">
            <Link href={`/jobs/${encodeURIComponent(job.slug)}`} className="font-bold text-brand-light">
              {job.title}
            </Link>
            <div>{job.company?.nameFa} — {job.city?.nameFa}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}