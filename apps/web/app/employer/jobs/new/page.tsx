"use client";
import RequireRole from "../../../../components/RequireRole";
import Link from "next/link";
import SkillsPicker, { PickedSkill } from "../../../../components/SkillsPicker";
import { api, digitsOnly, errCode } from "../../../../lib/api";
import { FormEvent, useEffect, useState } from "react";

const ERRORS: Record<string, string> = {
  NO_COMPANY: "ابتدا اطلاعات شرکت را در بخش «ویرایش شرکت» ثبت کنید.",
  INVALID_TITLE: "عنوان باید بین ۳ تا ۱۲۰ نویسه باشد.",
  INVALID_DESCRIPTION: "توضیحات باید حداقل ۲۰ نویسه باشد.",
  INVALID_CATEGORY: "دستهٔ شغلی را انتخاب کنید.",
  INVALID_CITY: "شهر نامعتبر است.",
  INVALID_SALARY: "حقوق نامعتبر است (حداقل نباید از حداکثر بیشتر باشد).",
  INVALID_SKILL: "یکی از مهارت‌ها نامعتبر است.",
  BANNED_WORD: "متن آگهی شامل عبارت غیرمجاز است. لطفاً آن را اصلاح کنید.",
};

const WORK_TYPES: [string, string][] = [["FULL_TIME", "تمام‌وقت"], ["PART_TIME", "پاره‌وقت"], ["PROJECT", "پروژه‌ای"], ["FREELANCE", "فریلنس"], ["INTERNSHIP", "کارآموزی"]];
const REMOTE_TYPES: [string, string][] = [["ONSITE", "حضوری"], ["HYBRID", "ترکیبی"], ["REMOTE", "دورکاری"]];

function NewJobPage() {
  const [cats, setCats] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [f, setF] = useState({ title: "", description: "", requirements: "", categoryId: "", cityId: "", workType: "FULL_TIME", remoteType: "ONSITE", salaryMin: "", salaryMax: "", salaryHidden: false });
  const [skills, setSkills] = useState<PickedSkill[]>([]);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { window.location.href = "/auth/login"; return; }
    api("/categories").then((r) => r.json()).then((j) => setCats(j.data ?? []));
    api("/cities").then((r) => r.json()).then((j) => setCities(j.data ?? []));
  }, []);

  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));
  const leafCats = cats.filter((c) => c.parentId !== null && c.parentId !== undefined);
  const catList = leafCats.length ? leafCats : cats;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const res = await api("/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...f,
          categoryId: f.categoryId ? Number(f.categoryId) : undefined,
          cityId: f.cityId ? Number(f.cityId) : undefined,
          salaryMin: f.salaryMin ? Number(f.salaryMin) : undefined,
          salaryMax: f.salaryMax ? Number(f.salaryMax) : undefined,
          skills: skills.map((s) => ({ skillId: s.skillId, minLevel: s.level, required: s.required !== false })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) { setOk(true); setMsg("آگهی ثبت شد و پس از بررسی منتشر می‌شود."); }
      else if (res.status === 401) setMsg("ابتدا وارد شوید.");
      else setMsg(ERRORS[errCode(json)] || "ثبت آگهی انجام نشد.");
    } catch { setMsg("خطا در ارتباط با سرور."); }
    setBusy(false);
  }

  if (ok) return (
    <main dir="rtl" className="mx-auto max-w-xl p-8">
      <p className="rounded bg-green-50 p-3 text-green-700">{msg}</p>
      <Link href="/employer/jobs" className="mt-4 inline-block text-brand-light underline">رفتن به آگهی‌های من</Link>
    </main>
  );

  const input = "mt-1 w-full rounded border px-3 py-2";
  return (
    <main dir="rtl" className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-bold">ثبت آگهی جدید</h1>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block text-sm">عنوان شغل<input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className={input} /></label>
        <label className="block text-sm">دستهٔ شغلی
          <select value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={input}>
            <option value="">انتخاب کنید...</option>
            {catList.map((c) => <option key={c.id} value={c.id}>{c.nameFa}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">شهر
            <select value={f.cityId} onChange={(e) => set("cityId", e.target.value)} className={input}>
              <option value="">— (مثلاً دورکاری)</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.nameFa}</option>)}
            </select>
          </label>
          <label className="block text-sm">نوع همکاری
            <select value={f.workType} onChange={(e) => set("workType", e.target.value)} className={input}>{WORK_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        </div>
        <label className="block text-sm">محل کار
          <select value={f.remoteType} onChange={(e) => set("remoteType", e.target.value)} className={input}>{REMOTE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">حداقل حقوق ماهانه (تومان)<input value={f.salaryMin} onChange={(e) => set("salaryMin", digitsOnly(e.target.value))} inputMode="numeric" dir="ltr" className={input} /></label>
          <label className="block text-sm">حداکثر حقوق ماهانه (تومان)<input value={f.salaryMax} onChange={(e) => set("salaryMax", digitsOnly(e.target.value))} inputMode="numeric" dir="ltr" className={input} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.salaryHidden} onChange={(e) => set("salaryHidden", e.target.checked)} /> حقوق در آگهی نمایش داده نشود</label>
        <label className="block text-sm">توضیحات<textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={5} className={input} /></label>
        <label className="block text-sm">الزامات (اختیاری)<textarea value={f.requirements} onChange={(e) => set("requirements", e.target.value)} rows={3} className={input} /></label>
        <div>
          <div className="text-sm">مهارت‌های موردنیاز <span className="text-slate-500">(برای محاسبهٔ تطابق متقاضیان)</span></div>
          <div className="mt-1"><SkillsPicker mode="job" value={skills} onChange={setSkills} /></div>
        </div>
        <button type="submit" disabled={busy} className="w-full rounded bg-brand px-4 py-2 text-white disabled:opacity-50">{busy ? "در حال ثبت..." : "ثبت آگهی"}</button>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </form>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["EMPLOYER"]}>
      <NewJobPage {...props} />
    </RequireRole>
  );
}
