"use client";
import RequireRole from "../../../components/RequireRole";
import Link from "next/link";
import SkillsPicker, { PickedSkill } from "../../../components/SkillsPicker";
import { api, digitsOnly, errCode } from "../../../lib/api";
import { FormEvent, useEffect, useRef, useState } from "react";

const ERRORS: Record<string, string> = {
  INVALID_NAME: "نام باید بین ۲ تا ۸۰ نویسه باشد.",
  INVALID_CITY: "شهر نامعتبر است.",
  INVALID_SALARY: "حقوق نامعتبر است.",
};

function ProfileEditPage() {
  const [f, setF] = useState({ fullName: "", headline: "", bio: "", cityId: "", remotePreference: "ANY", expectedSalaryMin: "" });
  const [cities, setCities] = useState<any[]>([]);
  const [skills, setSkills] = useState<PickedSkill[]>([]);
  const initialSkills = useRef<number[]>([]);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("karban_access")) { window.location.href = "/auth/login"; return; }
    api("/cities").then((r) => r.json()).then((j) => setCities(j.data ?? []));
    api("/seekers/me").then((r) => r.json()).then((j) => {
      const d = j.data;
      if (!d) return;
      setF({
        fullName: d.fullName || "", headline: d.headline || "", bio: d.bio || "",
        cityId: d.cityId ? String(d.cityId) : "", remotePreference: d.remotePreference || "ANY",
        expectedSalaryMin: d.expectedSalaryMin ? String(d.expectedSalaryMin) : "",
      });
      const sk = (d.skills ?? []).map((s: any) => ({ skillId: s.skillId, level: s.level }));
      setSkills(sk);
      initialSkills.current = sk.map((s: PickedSkill) => s.skillId);
    });
  }, []);

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const res = await api("/seekers/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: f.fullName, headline: f.headline, bio: f.bio,
          cityId: f.cityId ? Number(f.cityId) : null,
          remotePreference: f.remotePreference,
          expectedSalaryMin: f.expectedSalaryMin ? Number(f.expectedSalaryMin) : null,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setOk(false); setMsg(ERRORS[errCode(json)] || "خطا در ذخیره.");
        setBusy(false); return;
      }
      // sync skills: upsert all current, delete removed
      const keep = new Set(skills.map((s) => s.skillId));
      const jobs = [
        ...skills.map((s) => api("/seekers/me/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skillId: s.skillId, level: s.level }) })),
        ...initialSkills.current.filter((id) => !keep.has(id)).map((id) => api(`/seekers/me/skills/${id}`, { method: "DELETE" })),
      ];
      const results = await Promise.all(jobs);
      initialSkills.current = skills.map((s) => s.skillId);
      if (results.some((r) => !r.ok)) { setOk(false); setMsg("پروفایل ذخیره شد ولی ذخیرهٔ بعضی مهارت‌ها انجام نشد."); }
      else { setOk(true); setMsg("ذخیره شد."); }
    } catch { setOk(false); setMsg("خطا در ارتباط با سرور."); }
    setBusy(false);
  }

  const input = "mt-1 w-full rounded border px-3 py-2";
  return (
    <main dir="rtl" className="mx-auto max-w-xl p-8">
      <Link href="/me" className="text-sm text-brand-light underline">← پروفایل من</Link>
      <h1 className="mt-2 text-2xl font-bold">ویرایش پروفایل</h1>
      <form onSubmit={save} className="mt-4 space-y-4">
        <label className="block text-sm">نام کامل<input value={f.fullName} onChange={(e) => set("fullName", e.target.value)} className={input} /></label>
        <label className="block text-sm">عنوان شغلی<input value={f.headline} onChange={(e) => set("headline", e.target.value)} className={input} /></label>
        <label className="block text-sm">دربارهٔ من<textarea value={f.bio} onChange={(e) => set("bio", e.target.value)} rows={3} className={input} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">شهر
            <select value={f.cityId} onChange={(e) => set("cityId", e.target.value)} className={input}>
              <option value="">انتخاب کنید...</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.nameFa}</option>)}
            </select>
          </label>
          <label className="block text-sm">ترجیح محل کار
            <select value={f.remotePreference} onChange={(e) => set("remotePreference", e.target.value)} className={input}>
              <option value="ANY">فرقی ندارد</option><option value="ONSITE">حضوری</option><option value="HYBRID">ترکیبی</option><option value="REMOTE">دورکاری</option>
            </select>
          </label>
        </div>
        <label className="block text-sm">حداقل حقوق مدنظر ماهانه (تومان)
          <input value={f.expectedSalaryMin} onChange={(e) => set("expectedSalaryMin", digitsOnly(e.target.value))} inputMode="numeric" dir="ltr" className={input} />
        </label>
        <div>
          <div className="text-sm">مهارت‌ها</div>
          <div className="mt-1"><SkillsPicker mode="seeker" value={skills} onChange={setSkills} /></div>
        </div>
        <button type="submit" disabled={busy} className="w-full rounded bg-brand px-4 py-2 text-white disabled:opacity-50">{busy ? "در حال ذخیره..." : "ذخیره"}</button>
        {msg && <p className={`text-sm ${ok ? "text-green-700" : "text-red-600"}`}>{msg}</p>}
      </form>
    </main>
  );
}

export default function Page(props: any) {
  return (
    <RequireRole roles={["SEEKER"]}>
      <ProfileEditPage {...props} />
    </RequireRole>
  );
}
