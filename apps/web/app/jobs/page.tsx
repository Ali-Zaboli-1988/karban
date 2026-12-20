export default async function JobsPage() {
  const res = await fetch("http://localhost:3001/api/v1/jobs", { cache: "no-store" });
  const json = await res.json();
  const jobs = json.data ?? [];

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">آگهی‌های شغلی</h1>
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