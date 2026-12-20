export default async function JobsPage() {
  const res = await fetch('http://localhost:3001/api/v1/jobs', { cache: 'no-store' });
  const json = await res.json();
  const jobs = json.data ?? [];

  return (
    <main style={{ padding: 24 }}>
      <h1>آگهی‌های شغلی</h1>
      <ul>
        {jobs.map((job: any) => (
          <li key={job.id} style={{ marginBottom: 12 }}>
            <strong>{job.title}</strong>
            <div>{job.company?.nameFa} — {job.city?.nameFa}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}