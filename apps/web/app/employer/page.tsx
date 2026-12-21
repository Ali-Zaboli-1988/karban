"use client";
import RequireRole from "../../components/RequireRole";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

function EmployerPage() {
  const [company, setCompany] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/companies/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setCompany(j.data));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">داشبورد کارفرما</h1>
      <p className="mt-2">{company ? company.nameFa : "هنوز شرکتی ثبت نشده."}</p>
      <a href="/employer/company" className="mt-4 inline-block rounded bg-brand px-4 py-2 text-white">ویرایش شرکت</a>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["EMPLOYER"]}>
      <EmployerPage {...props} />
    </RequireRole>
  );
}
