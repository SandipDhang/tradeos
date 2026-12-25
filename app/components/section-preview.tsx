"use client";

import { sections } from "../mock";
import { SectionBack } from "./section-back";

export function SectionPreview({ section }: { section: string }) {
  const item = sections.find(row => row.id === section)!;
  return <main className="workspace mx-auto w-11/12 max-w-3xl">
    <SectionBack />
    <div className="my-6 flex flex-wrap items-center justify-between gap-3">
      <h1>{item.name}</h1>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <p className="eyebrow">{item.caption}{section === "accounts" && " · Current snapshot"}</p>
      {item.rows.map(([label,value]) => (
        <div key={label} className="flex justify-between gap-4 py-4 border-b border-slate-100 last:border-0 last:pb-0 text-sm sm:text-base">
          <span>{label}</span><strong className="text-right tabular-nums">{value}</strong>
        </div>
      ))}
    </section>
  </main>;
}
