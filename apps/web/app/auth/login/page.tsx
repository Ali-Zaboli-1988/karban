"use client";
import { API_URL } from "../../../lib/api";
import { FormEvent, useState } from "react";

const ERRORS: Record<string, string> = {
  INVALID_MOBILE: "شمارهٔ موبایل معتبر نیست. نمونه: 09121234567",
  OTP_RATE_LIMITED: "تعداد درخواست‌ها زیاد بود. چند دقیقه بعد دوباره تلاش کنید.",
  OTP_EXPIRED: "کد منقضی شده است. کد جدید دریافت کنید.",
  OTP_INVALID: "کد واردشده درست نیست.",
  OTP_LOCKED: "تلاش‌های ناموفق زیاد بود. کد جدید دریافت کنید.",
};

/** Persian/Arabic-Indic digits -> ASCII, then drop everything that isn't a digit. */
function digitsOnly(v: string) {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "");
}

/** 09xxxxxxxxx = 11 digits, 989xxxxxxxxx = 12, 9xxxxxxxxx = 10. */
function limitMobile(d: string) {
  const max = d.startsWith("0") ? 11 : d.startsWith("98") ? 12 : 10;
  return d.slice(0, max);
}

function errText(json: any, fallback: string) {
  const m = Array.isArray(json?.message) ? json.message[0] : json?.message;
  return ERRORS[m] || fallback;
}

export default function LoginPage() {
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function requestOtp(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (!/^(0|98)?9\d{9}$/.test(mobile)) { setOk(false); setMsg(ERRORS.INVALID_MOBILE); return; }
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, purpose: "LOGIN" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) { setStep("otp"); setCode(""); setOk(true); setMsg("کد ارسال شد."); }
      else { setOk(false); setMsg(errText(json, "ارسال کد انجام نشد.")); }
    } catch {
      setOk(false); setMsg("خطا در ارتباط با سرور.");
    }
    setBusy(false);
  }

  async function verifyOtp(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (code.length !== 6) { setOk(false); setMsg("کد باید ۶ رقم باشد."); return; }
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/auth/otp/verify`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, code }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        localStorage.setItem("karban_access", json.accessToken);
        setOk(true); setMsg("ورود موفق.");
        const role = json.user?.role;
        window.location.href = role === "ADMIN" || role === "EDITOR" ? "/admin" : role === "EMPLOYER" ? "/employer" : "/me";
        return;
      }
      setOk(false); setMsg(errText(json, "ورود انجام نشد."));
    } catch {
      setOk(false); setMsg("خطا در ارتباط با سرور.");
    }
    setBusy(false);
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-bold">ورود به کاربان</h1>
      {step === "mobile" ? (
        <form onSubmit={requestOtp} className="mt-4 space-y-3">
          <input
            value={mobile}
            onChange={(e) => setMobile(limitMobile(digitsOnly(e.target.value)))}
            inputMode="numeric" autoComplete="tel" autoFocus dir="ltr"
            placeholder="09xxxxxxxxx" className="w-full rounded border px-3 py-2"
          />
          <button type="submit" disabled={busy} className="w-full rounded bg-brand px-4 py-2 text-white disabled:opacity-50">دریافت کد</button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-4 space-y-3">
          <p className="text-sm text-slate-600" dir="ltr">{mobile}</p>
          <input
            value={code}
            onChange={(e) => setCode(digitsOnly(e.target.value).slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} dir="ltr"
            placeholder="کد ۶ رقمی" className="w-full rounded border px-3 py-2 text-center tracking-widest"
          />
          <button type="submit" disabled={busy || code.length !== 6} className="w-full rounded bg-brand px-4 py-2 text-white disabled:opacity-50">تأیید و ورود</button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => { setStep("mobile"); setMsg(""); }} className="text-brand-light underline">تغییر شماره</button>
            <button type="button" onClick={() => requestOtp()} disabled={busy} className="text-brand-light underline">ارسال مجدد کد</button>
          </div>
        </form>
      )}
      {msg && <p className={`mt-4 text-sm ${ok ? "text-green-700" : "text-red-600"}`}>{msg}</p>}
    </main>
  );
}
