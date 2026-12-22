"use client";
import Link from "next/link";
import RequireRole from "../../../components/RequireRole";
import { api, errCode } from "../../../lib/api";
import { FormEvent, useCallback, useEffect, useState } from "react";

const ROLE_FA: Record<string, string> = { SEEKER: "کارجو", EMPLOYER: "کارفرما", ADMIN: "ادمین", EDITOR: "ادیتور", SUPPORT: "پشتیبان", OFFICE: "پذیرش" };
const STAFF = ["ADMIN", "EDITOR", "SUPPORT", "OFFICE"];
const STATUS_FA: Record<string, string> = { ACTIVE: "فعال", SUSPENDED: "تعلیق", BANNED: "مسدود" };
const ERRORS: Record<string, string> = {
  INVALID_MOBILE: "شمارهٔ موبایل معتبر نیست.",
  INVALID_ROLE: "نقش نامعتبر است.",
  MOBILE_EXISTS: "این شماره قبلاً ثبت شده است.",
  CANNOT_MODIFY_SELF: "نمی‌توانید حساب خودتان را تغییر دهید.",
  ROLE_LOCKED: "نقش کارجو و کارفرما قابل تغییر نیست.",
};

function UsersPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [me, setMe] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newRole, setNewRole] = useState("EDITOR");

  const load = useCallback(async (query = q, r = role) => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (r) p.set("role", r);
    const res = await api(`/admin/users?${p.toString()}`);
    if (!res.ok) { setMsg(res.status === 403 ? "دسترسی ندارید." : "خطا در دریافت کاربران."); return; }
    const j = await res.json();
    setRows(j.data ?? []);
    setMe(j.meta?.me ?? "");
    setMsg("");
  }, [q, role]);

  useEffect(() => { load("", "").catch(() => setMsg("خطا در ارتباط با سرور.")); }, []);

  async function patch(id: string, kind: "role" | "status", value: string) {
    setErr("");
    const res = await api(`/admin/users/${id}/${kind}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(kind === "role" ? { role: value } : { status: value }),
    });
    if (!res.ok) { setErr(ERRORS[errCode(await res.json().catch(() => ({})))] || "عملیات انجام نشد."); return; }
    await load();
  }

  async function addStaff(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await api("/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile: newMobile, role: newRole }) });
    if (!res.ok) { setErr(ERRORS[errCode(await res.json().catch(() => ({})))] || "افزودن انجام نشد."); return; }
    setNewMobile("");
    await load();
  }

  return (
    <main dir="rtl" className="mx-auto max-w-4xl p-8">
      <Link href="/admin" className="text-sm text-brand-light underline">← داشبورد ادمین</Link>
      <h1 className="mt-2 text-2xl font-bold">مدیریت کاربران</h1>

      <form onSubmit={addStaff} className="mt-4 flex flex-wrap items-end gap-2 rounded border bg-white p-3">
        <label className="text-sm">افزودن کارمند (شمارهٔ موبایل)
          <input value={newMobile} onChange={(e) => setNewMobile(e.target.value)} dir="ltr" placeholder="09xxxxxxxxx" className="mt-1 block rounded border px-3 py-2" />
        </label>
        <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="rounded border px-3 py-2 text-sm">
          {STAFF.map((r) => <option key={r} value={r}>{ROLE_FA[r]}</option>)}
        </select>
        <button className="rounded bg-brand px-4 py-2 text-sm text-white">افزودن</button>
        <p className="w-full text-xs text-slate-500">کارمند با همین شماره از تب «ورود» و کد پیامکی وارد می‌شود.</p>
      </form>

      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="mt-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو: شماره، نام یا شرکت" className="flex-1 rounded border px-3 py-2 text-sm" />
        <select value={role} onChange={(e) => { setRole(e.target.value); load(q, e.target.value); }} className="rounded border px-3 py-2 text-sm">
          <option value="">همهٔ نقش‌ها</option>
          {Object.entries(ROLE_FA).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="rounded border px-4 py-2 text-sm">جستجو</button>
      </form>

      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {msg && <p className="mt-3">{msg}</p>}
      <ul className="mt-4 space-y-2">
        {rows.map((u) => {
          const mine = u.id === me;
          const staff = STAFF.includes(u.role);
          return (
            <li key={u.id} className="flex flex-wrap items-center gap-3 rounded border bg-white p-3 text-sm">
              <span dir="ltr" className="w-32 font-mono">{u.mobile}</span>
              <span className="min-w-28 flex-1">{u.name || "—"}{mine ? " (شما)" : ""}{u.isSeed ? " · نمونه" : ""}</span>
              {staff && !mine ? (
                <select value={u.role} onChange={(e) => patch(u.id, "role", e.target.value)} className="rounded border px-2 py-1">
                  {STAFF.map((r) => <option key={r} value={r}>{ROLE_FA[r]}</option>)}
                </select>
              ) : (
                <span className="rounded bg-slate-100 px-2 py-1">{ROLE_FA[u.role] ?? u.role}</span>
              )}
              <span className={`rounded px-2 py-1 ${u.status === "ACTIVE" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{STATUS_FA[u.status] ?? u.status}</span>
              {!mine && (u.status === "ACTIVE"
                ? <button onClick={() => patch(u.id, "status", "SUSPENDED")} className="text-red-600 underline">تعلیق</button>
                : <button onClick={() => patch(u.id, "status", "ACTIVE")} className="text-brand-light underline">فعال‌سازی</button>)}
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export default function Page() {
  return <RequireRole roles={["ADMIN"]}><UsersPage /></RequireRole>;
}
