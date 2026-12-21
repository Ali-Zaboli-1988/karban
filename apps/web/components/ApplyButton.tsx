"use client";
import Link from "next/link";
import { api, getRole } from "../lib/api";
import { useEffect, useState } from "react";

const ERRORS: Record<string, string> = {
  ALREADY_APPLIED: "قبلاً برای این آگهی درخواست داده‌اید.",
  PROFILE_REQUIRED: "ابتدا پروفایل کارجویی خود را از بخش «پروفایل من» تکمیل کنید.",
  JOB_NOT_FOUND: "این آگهی دیگر فعال نیست.",
};

export default function ApplyButton({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false);
  const [letter, setLetter] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<string | null | undefined>(undefined);
  useEffect(() => { setRole(getRole()); }, []);

  async function submit() {
    setBusy(true);
    try {
      const r = await api(`/applications/jobs/${jobId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coverLetter: letter }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        setDone(true);
        setMsg(`درخواست شما ثبت شد. میزان تطابق: ${Number(j.match?.score ?? 0).toLocaleString("fa-IR")}٪`);
      } else if (r.status === 401) {
        setMsg("برای ارسال درخواست ابتدا وارد شوید.");
      } else {
        const m = Array.isArray(j.message) ? j.message[0] : j.message;
        setMsg(ERRORS[m] || "ارسال درخواست انجام نشد.");
      }
    } catch {
      setMsg("خطا در ارتباط با سرور.");
    }
    setBusy(false);
  }

  if (role === undefined) return null;
  if (role === null) return <p className="mt-6 text-sm">برای ارسال درخواست ابتدا <Link href="/auth/login" className="text-brand-light underline">وارد شوید</Link>.</p>;
  if (role !== "SEEKER" && role !== "ADMIN") return <p className="mt-6 rounded bg-slate-100 p-3 text-sm text-slate-600">ارسال درخواست فقط برای حساب‌های کارجو ممکن است.</p>;

  if (done) return <p className="mt-6 rounded bg-green-50 p-3 text-sm text-green-700">{msg}</p>;

  return (
    <div className="mt-6">
      {!open ? (
        <button onClick={() => setOpen(true)} className="rounded bg-brand px-5 py-2 text-white">ارسال درخواست</button>
      ) : (
        <div className="space-y-3">
          <textarea value={letter} onChange={(e) => setLetter(e.target.value)} rows={4} placeholder="پیام همراه درخواست (اختیاری)" className="w-full rounded border px-3 py-2" />
          <button onClick={submit} disabled={busy} className="rounded bg-brand px-5 py-2 text-white disabled:opacity-50">{busy ? "در حال ارسال..." : "تأیید و ارسال"}</button>
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
    </div>
  );
}
