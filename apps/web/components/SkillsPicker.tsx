"use client";
import { api, LEVEL_FA } from "../lib/api";
import { useEffect, useState } from "react";

export type PickedSkill = { skillId: number; level: number; required?: boolean };

/** mode "job": level = minimum level + required flag. mode "seeker": level = own level. */
export default function SkillsPicker({ value, onChange, mode }: { value: PickedSkill[]; onChange: (v: PickedSkill[]) => void; mode: "job" | "seeker" }) {
  const [all, setAll] = useState<{ id: number; nameFa: string }[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    api("/skills").then((r) => r.json()).then((j) => setAll(j.data ?? [])).catch(() => {});
  }, []);

  const name = (id: number) => all.find((s) => s.id === id)?.nameFa ?? `#${id}`;
  const available = all.filter((s) => !value.some((v) => v.skillId === s.id));

  function add() {
    const id = Number(selected);
    if (!id) return;
    onChange([...value, { skillId: id, level: mode === "job" ? 1 : 3, ...(mode === "job" ? { required: true } : {}) }]);
    setSelected("");
  }
  const patch = (id: number, p: Partial<PickedSkill>) => onChange(value.map((v) => (v.skillId === id ? { ...v, ...p } : v)));

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {value.map((v) => (
          <li key={v.skillId} className="flex flex-wrap items-center gap-2 rounded border bg-white p-2 text-sm">
            <strong className="min-w-24">{name(v.skillId)}</strong>
            <select value={v.level} onChange={(e) => patch(v.skillId, { level: Number(e.target.value) })} className="rounded border px-2 py-1">
              {[1, 2, 3, 4, 5].map((l) => <option key={l} value={l}>{mode === "job" ? "حداقل: " : ""}{LEVEL_FA[l]}</option>)}
            </select>
            {mode === "job" && (
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={v.required !== false} onChange={(e) => patch(v.skillId, { required: e.target.checked })} /> الزامی
              </label>
            )}
            <button type="button" onClick={() => onChange(value.filter((x) => x.skillId !== v.skillId))} className="mr-auto text-red-600">حذف</button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="flex-1 rounded border px-3 py-2">
          <option value="">افزودن مهارت...</option>
          {available.map((s) => <option key={s.id} value={s.id}>{s.nameFa}</option>)}
        </select>
        <button type="button" onClick={add} disabled={!selected} className="rounded border px-4 py-2 disabled:opacity-50">افزودن</button>
      </div>
    </div>
  );
}
