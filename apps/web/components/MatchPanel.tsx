"use client";
import Link from "next/link";
import SkillsPicker, { PickedSkill } from "./SkillsPicker";
import { api, errCode, getRole, LEVEL_FA } from "../lib/api";
import { useCallback, useEffect, useState } from "react";

/** Shows how well the logged-in job seeker fits this job, before they apply. */
export default function MatchPanel({ jobId }: { jobId: string }) {
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const [data, setData] = useState<any>(null);
  const [skills, setSkills] = useState<PickedSkill[]>([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await api(`/applications/jobs/${jobId}/match`);
    if (r.ok) setData((await r.json()).data);
  }, [jobId]);

  useEffect(() => {
    const r = getRole();
    setRole(r);
    if (r === "SEEKER" || r === "ADMIN") load().catch(() => {});
  }, [load]);

  async function saveQuick() {
    setErr("");
    if (!data?.hasProfile && name.trim().length < 2) return setErr("نام خود را بنویسید.");
    if (skills.length === 0) return setErr("حداقل یک مهارت انتخاب کنید.");
    setBusy(true);
    try {
      if (!data?.hasProfile) {
        const r = await api("/seekers/me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: name.trim() }) });
        if (!r.ok) { setErr(errCode(await r.json().catch(() => ({}))) === "INVALID_NAME" ? "نام باید بین ۲ تا ۸۰ نویسه باشد." : "ذخیره انجام نشد."); setBusy(false); return; }
      }
      const res = await Promise.all(skills.map((s) => api("/seekers/me/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skillId: s.skillId, level: s.level }) })));
      if (res.some((x) => !x.ok)) setErr("ذخیرهٔ بعضی مهارت‌ها انجام نشد.");
      await load();
    } catch { setErr("خطا در ارتباط با سرور."); }
    setBusy(false);
  }

  const box = "mt-6 rounded border bg-white p-4";
  if (role === undefined) return null;

  if (role === null) {
    const next = encodeURIComponent(window.location.pathname);
    return (
      <div className={box}>
        <div className="font-bold">چند درصد با این آگهی تطابق داری؟</div>
        <p className="mt-1 text-sm text-slate-600">با ثبت‌نام و انتخاب مهارت‌هایت (حدود ۲ دقیقه) همین‌جا ببین چقدر برای این شغل مناسبی و چه مهارتی کم داری.</p>
        <Link href={`/auth/login?mode=register&next=${next}`} className="mt-3 inline-block rounded bg-brand px-4 py-2 text-sm text-white">ثبت‌نام به‌عنوان کارجو</Link>
      </div>
    );
  }
  if (role !== "SEEKER" && role !== "ADMIN") return null;
  if (!data) return null;

  if (!data.hasProfile || data.skillsCount === 0) {
    return (
      <div className={box}>
        <div className="font-bold">میزان تطابق تو با این آگهی</div>
        <p className="mt-1 text-sm text-slate-600">مهارت‌هایت را انتخاب کن تا درصد تطابق را ببینی.</p>
        {!data.hasProfile && (
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام و نام خانوادگی" className="mt-3 w-full rounded border px-3 py-2 text-sm" />
        )}
        <div className="mt-3"><SkillsPicker mode="seeker" value={skills} onChange={setSkills} /></div>
        <button onClick={saveQuick} disabled={busy} className="mt-3 rounded bg-brand px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? "در حال ذخیره..." : "ذخیره و نمایش تطابق"}</button>
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      </div>
    );
  }

  const s: number = data.score;
  const tone = s >= 70 ? "bg-green-500" : s >= 40 ? "bg-amber-500" : "bg-slate-400";
  return (
    <div className={box}>
      <div className="flex items-center justify-between">
        <div className="font-bold">میزان تطابق تو با این آگهی</div>
        <div className="text-xl font-bold">{s.toLocaleString("fa-IR")}٪</div>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded bg-slate-100"><div className={`h-full ${tone}`} style={{ width: `${s}%` }} /></div>
      {data.lacking?.length > 0 ? (
        <div className="mt-3 text-sm">
          <div className="text-slate-600">مهارت‌های الزامی که باید تقویت کنی:</div>
          <ul className="mt-1 flex flex-wrap gap-2">
            {data.lacking.map((l: any) => (
              <li key={l.skillId} className="rounded bg-amber-50 px-2 py-1">
                {l.name} · حداقل {LEVEL_FA[l.minLevel]}{l.level ? ` (سطح تو: ${LEVEL_FA[l.level]})` : " (ندارید)"}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-3 text-sm text-green-700">همهٔ مهارت‌های الزامی این آگهی را داری.</p>
      )}
      <p className="mt-3 text-xs text-slate-500">این درصد بر اساس مهارت‌ها، شهر، نوع همکاری و حقوق مدنظرت است. <Link href="/me/profile" className="text-brand-light underline">ویرایش مهارت‌ها</Link></p>
      {data.applied && <p className="mt-2 rounded bg-slate-100 p-2 text-sm">قبلاً برای این آگهی درخواست داده‌ای.</p>}
    </div>
  );
}
