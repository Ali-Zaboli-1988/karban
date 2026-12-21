"use client";
import Link from "next/link";
import { API_URL } from "../lib/api";
import { useEffect, useState } from "react";

function roleFromToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.role ?? null; // UI hint only; the API enforces real permissions
  } catch {
    return null;
  }
}

export function Nav() {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    setRole(roleFromToken(localStorage.getItem("karban_access")));
    setReady(true);
  }, []);

  async function logout() {
    try { await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" }); } catch {}
    localStorage.removeItem("karban_access");
    window.location.href = "/auth/login";
  }

  const loggedIn = !!role;
  const isStaff = role === "ADMIN" || role === "EDITOR";
  const link = "text-sm text-brand-light";

  return (
    <nav dir="rtl" className="border-b bg-white px-4 py-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4">
        <Link href="/" className="font-bold text-brand">کاربان</Link>
        <Link href="/jobs" className={link}>آگهی‌ها</Link>
        <Link href="/categories" className={link}>دسته‌بندی‌ها</Link>
        {ready && loggedIn && (
          <>
            <Link href="/me" className={link}>پروفایل من</Link>
            <Link href="/me/applications" className={link}>درخواست‌ها</Link>
            <Link href="/me/notifications" className={link}>اعلان‌ها</Link>
            <Link href="/messages" className={link}>پیام‌ها</Link>
            <Link href="/employer" className={link}>کارفرما</Link>
            {isStaff && <Link href="/admin" className={link}>ادمین</Link>}
            {(isStaff || role === "OFFICE") && <Link href="/office" className={link}>پذیرش</Link>}
            <Link href="/support" className={link}>پشتیبانی</Link>
          </>
        )}
        {ready && (loggedIn ? (
          <button onClick={logout} className="mr-auto text-sm text-brand underline">خروج</button>
        ) : (
          <Link href="/auth/login" className="mr-auto text-sm text-brand underline">ورود</Link>
        ))}
      </div>
    </nav>
  );
}
