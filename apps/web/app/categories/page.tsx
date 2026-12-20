"use client";
import { useEffect, useState } from "react";

export default function CategoriesPage() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    fetch("http://localhost:3001/api/v1/categories").then((r) => r.json()).then((j) => setItems(j.data ?? []));
  }, []);
  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">دسته‌بندی مشاغل</h1>
      <ul className="mt-4 space-y-2">
        {items.map((c: any) => (
          <li key={c.id} className="rounded border p-3">{c.nameFa}</li>
        ))}
      </ul>
    </main>
  );
}
