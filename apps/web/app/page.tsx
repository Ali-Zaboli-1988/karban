import Link from "next/link";

export default function Home() {
  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold text-brand">کاربان</h1>
      <p className="mt-2">مهارتت را ببین، شغلت را پیدا کن.</p>
      <Link href="/jobs" className="mt-6 inline-block rounded bg-brand px-4 py-2 text-white">
<Link href="/auth/login" className="mt-3 inline-block rounded border border-brand px-4 py-2 text-brand">
  ورود / ثبت‌نام
</Link>
        دیدن آگهی‌های شغلی
      </Link>
    </main>
  );
}