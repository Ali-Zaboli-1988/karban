"use client";
import { API_URL } from "../../../lib/api";
import { useState } from "react";

export default function LoginPage() {
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [msg, setMsg] = useState("");

  async function requestOtp() {
    const res = await fetch(`${API_URL}/auth/otp/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, purpose: "LOGIN" }),
    });
    const json = await res.json();
    if (res.ok) { setStep("otp"); setMsg("کد ارسال شد."); }
    else setMsg(json.message || "خطا");
  }

  async function verifyOtp() {
    const res = await fetch(`${API_URL}/auth/otp/verify`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, code }),
    });
    const json = await res.json();
    if (res.ok) {
      localStorage.setItem("karban_access", json.accessToken);
      setMsg("ورود موفق.");
    window.location.href = "/me";
    } else setMsg(json.message || "کد نامعتبر");
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-bold">ورود به کاربان</h1>
      {step === "mobile" ? (
        <div className="mt-4 space-y-3">
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="09xxxxxxxxx" className="w-full rounded border px-3 py-2" />
          <button onClick={requestOtp} className="w-full rounded bg-brand px-4 py-2 text-white">دریافت کد</button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="کد ۶ رقمی" className="w-full rounded border px-3 py-2" />
          <button onClick={verifyOtp} className="w-full rounded bg-brand px-4 py-2 text-white">تأیید و ورود</button>
        </div>
      )}
      {msg && <p className="mt-4 text-sm">{msg}</p>}
    </main>
  );
}