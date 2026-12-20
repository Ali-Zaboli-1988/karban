export default async function JobDetailPage({ params }: { params: { slug: string } }) {
  const res = await fetch(`http://localhost:3001/api/v1/jobs/${encodeURIComponent(params.slug)}`, { cache: "no-store" });
  if (!res.ok) return <main dir="rtl" className="p-8">آگهی پیدا نشد.</main>;
  const json = await res.json();
  const job = json.data;

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">{job.title}</h1>
      <p className="mt-2">{job.company?.nameFa} — {job.city?.nameFa}</p>
      <p className="mt-4">{job.description}</p>
      {job.skills?.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {job.skills.map((s: any) => (
            <li key={s.skillId} className="rounded bg-slate-200 px-2 py-1 text-sm">
              {s.skill?.nameFa} {s.required ? "(الزامی)" : ""}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}