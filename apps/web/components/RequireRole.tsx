"use client";
import Link from "next/link";
import { getRole, roleHome } from "../lib/api";
import { ReactNode, useEffect, useState } from "react";

/** Renders children only for the listed roles; guests go to login, others see a notice. */
export default function RequireRole({ roles, children }: { roles: string[]; children: ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const r = getRole();
    if (!r) { window.location.href = "/auth/login"; return; }
    setRole(r);
    setState(roles.includes(r) ? "ok" : "denied");
  }, []);

  if (state === "loading") return <main dir="rtl" className="p-8">در حال بارگذاری...</main>;
  if (state === "denied") {
    return (
      <main dir="rtl" className="mx-auto max-w-md p-8">
        <p className="rounded bg-amber-50 p-4">این بخش برای نوع حساب شما در دسترس نیست.</p>
        <Link href={roleHome(role)} className="mt-4 inline-block text-brand-light underline">بازگشت به صفحهٔ اصلی حساب من</Link>
      </main>
    );
  }
  return <>{children}</>;
}
