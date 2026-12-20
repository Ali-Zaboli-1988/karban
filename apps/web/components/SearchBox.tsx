"use client";
import { useState } from "react";

export default function SearchBox() {
  const [q, setQ] = useState("");
  return (
    <form action="/jobs" className="mt-4 flex gap-2">
      <input name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی شغل یا مهارت..." className="flex-1 rounded border px-3 py-2" />
      <button className="rounded bg-brand px-4 py-2 text-white">جستجو</button>
    </form>
  );
}
