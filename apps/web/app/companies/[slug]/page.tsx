import { API_URL, safeDecode } from "../../../lib/api";
export default async function CompanyPage({ params }: { params: { slug: string } }) {
  const res = await fetch(`${API_URL}/companies/${encodeURIComponent(safeDecode(params.slug))}`, { cache: "no-store" });
  if (!res.ok) return <main dir="rtl" className="p-8">شرکت پیدا نشد.</main>;
  const json = await res.json();
  const c = json.data;
  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">{c.nameFa}</h1>
      <p className="mt-2">{c.description}</p>
      <h2 className="mt-6 font-bold">آگهی‌های فعال</h2>
      <ul className="mt-2 space-y-2">
        {(c.jobs ?? []).map((j: any) => (
          <li key={j.id} className="rounded border p-3">{j.title}</li>
        ))}
      </ul>
    </main>
  );
}
