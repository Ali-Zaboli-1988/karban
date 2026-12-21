"use client";
import RequireRole from "../../../components/RequireRole";
import { api, STATUS_FA } from "../../../lib/api";
import { useEffect, useState } from "react";

function MyApplicationsPage() {
  const [apps, setApps] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/applications/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setApps(j.data ?? []));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">درخواست‌های من</h1>
      <ul className="mt-4 space-y-3">
        {apps.map((a: any) => (
          <li key={a.id} className="rounded border p-3">
            <strong>{a.job?.title}</strong>
            <div>{a.job?.company?.nameFa} — وضعیت: {STATUS_FA[a.status] ?? a.status}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["SEEKER"]}>
      <MyApplicationsPage {...props} />
    </RequireRole>
  );
}
