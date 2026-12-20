import Link from "next/link";
import SearchBox from "../components/SearchBox";

export default function Home() {
  return (
    <main dir="rtl" className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold text-brand">کاربان</h1>
      <p className="mt-2">مهارتت را ببین، شغلت را پیدا کن.</p>
      <SearchBox />
      <div className="mt-6 flex gap-3">
        <Link href="/jobs" className="rounded bg-brand px-4 py-2 text-white">دیدن آگهی‌ها</Link>
        <Link href="/auth/login" className="rounded border border-brand px-4 py-2 text-brand">ورود / ثبت‌نام</Link>
      </div>
    </main>
  );
}
