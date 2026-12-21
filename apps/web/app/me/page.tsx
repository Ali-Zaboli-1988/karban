"use client";
import RequireRole from "../../components/RequireRole";
import { api } from "../../lib/api";
import { useEffect, useState } from "react";

function MePage() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("karban_access");
    if (!token) { setMsg("ابتدا وارد شوید."); return; }
    api("/seekers/me")
      .then(async (r) => {
        if (r.status === 401) { setMsg("نشست شما منقضی شده؛ دوباره وارد شوید."); return; }
        if (!r.ok) { setMsg("خطا در دریافت پروفایل"); return; }
        const j = await r.json();
        setData(j.data ?? {});
        setLoaded(true);
      })
      .catch(() => setMsg("خطا در دریافت پروفایل"));
  }, []);

  if (msg) return <main dir="rtl" className="p-8">{msg}</main>;
  if (!loaded) return <main dir="rtl" className="p-8">در حال بارگذاری...</main>;

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">پروفایل من</h1>
      {data.fullName ? (
        <p className="mt-2">{data.fullName} — {data.headline}</p>
      ) : (
        <p className="mt-2 text-slate-600">پروفایل شما هنوز تکمیل نشده. برای ارسال درخواست شغلی، ابتدا آن را تکمیل کنید.</p>
      )}
    <a href="/me/profile" className="mt-4 inline-block rounded bg-brand px-4 py-2 text-white">
  {data.fullName ? "ویرایش پروفایل" : "تکمیل پروفایل"}
</a>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["SEEKER"]}>
      <MePage {...props} />
    </RequireRole>
  );
}
