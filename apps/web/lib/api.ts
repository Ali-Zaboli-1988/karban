export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
const TOKEN_KEY = "karban_access";

let refreshing: Promise<string | null> | null = null;

/** One shared refresh at a time (refresh tokens rotate, so parallel refreshes would trip reuse detection). */
function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (r) => {
        if (!r.ok) return null;
        const j = await r.json();
        localStorage.setItem(TOKEN_KEY, j.accessToken);
        return j.accessToken as string;
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/** Client-side fetch: adds the Bearer token and transparently refreshes it once on 401. */
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const run = (token: string | null) =>
    fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: { ...((init.headers as Record<string, string>) || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  let res = await run(token);
  if (res.status === 401 && token) {
    const fresh = await refreshAccessToken();
    if (fresh) res = await run(fresh);
    else localStorage.removeItem(TOKEN_KEY);
  }
  return res;
}

export const STATUS_FA: Record<string, string> = {
  SUBMITTED: "ارسال شده",
  VIEWED: "مشاهده شده",
  SHORTLISTED: "در لیست کوتاه",
  INTERVIEW: "مصاحبه",
  REJECTED: "رد شده",
  HIRED: "استخدام شد",
  WITHDRAWN: "انصراف",
  PENDING_REVIEW: "در انتظار تأیید",
  PUBLISHED: "منتشر شده",
  DRAFT: "پیش‌نویس",
  EXPIRED: "منقضی",
  CLOSED: "بسته",
};

/** Next gives non-ASCII route params percent-encoded; decode once so encodeURIComponent doesn't double-encode. */
export function safeDecode(v: string): string {
  try { return decodeURIComponent(v); } catch { return v; }
}

/** Persian/Arabic-Indic digits -> ASCII, then keep digits only (for numeric inputs). */
export function digitsOnly(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "");
}

export const LEVEL_FA = ["", "مبتدی", "کمی آشنا", "متوسط", "پیشرفته", "متخصص"];

/** First API error code from a Nest error body (string or validation array). */
export function errCode(json: any): string {
  const m = Array.isArray(json?.message) ? json.message[0] : json?.message;
  return typeof m === "string" ? m : "";
}

export const WORK_TYPE_FA: Record<string, string> = { FULL_TIME: "تمام‌وقت", PART_TIME: "پاره‌وقت", PROJECT: "پروژه‌ای", FREELANCE: "فریلنس", INTERNSHIP: "کارآموزی" };
export const REMOTE_TYPE_FA: Record<string, string> = { ONSITE: "حضوری", HYBRID: "ترکیبی", REMOTE: "دورکاری" };

/** Monthly salary in toman -> Persian text; null/hidden => "توافقی". */
export function formatSalary(min: number | null, max: number | null): string {
  const f = (n: number) => n.toLocaleString("fa-IR");
  if (min && max) return min === max ? `${f(min)} تومان` : `${f(min)} تا ${f(max)} تومان`;
  if (min) return `از ${f(min)} تومان`;
  if (max) return `تا ${f(max)} تومان`;
  return "توافقی";
}

/** Role from the access token (UI hint only; the API enforces real permissions). */
export function getRole(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role ?? null;
  } catch {
    return null;
  }
}

export function roleHome(role: string | null | undefined): string {
  switch (role) {
    case "EMPLOYER": return "/employer";
    case "ADMIN":
    case "EDITOR": return "/admin";
    case "SUPPORT": return "/support";
    case "OFFICE": return "/office";
    default: return "/me";
  }
}
