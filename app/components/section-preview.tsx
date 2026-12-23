"use client";

import { sections } from "../mock";
import { formatDate, RangePicker, useRange } from "./date-range";
import { SectionBack } from "./section-back";

export function SectionPreview({ section }: { section: string }) {
  const item = sections.find(row => row.id === section)!;
  const { sample, includes } = useRange();
  const alerts = section === "notifications";
  const rows = alerts ? item.rows.flatMap(([label,value], index) => {
    const date = sample(index ? "2026-12-26" : "2026-12-23");
    return includes(date) ? [[label.split(" · ")[0] + " · " + formatDate(date), value]] : [];
  }) : item.rows;
  return <main className="workspace mx-auto w-11/12 max-w-3xl">
    <SectionBack />
    <div className="my-6 flex flex-wrap items-center justify-between gap-3">
      <h1>{item.name}</h1>{alerts && <RangePicker/>}
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <p className="eyebrow">{item.caption}{section === "accounts" && " · Current snapshot"}</p>
      {!rows.length && <p className="mt-4">No notifications in this period.</p>}
      {rows.map(([label,value]) => (
        <div key={label} className="flex justify-between gap-4 py-4 border-b border-slate-100 last:border-0 last:pb-0 text-sm sm:text-base">
          <span>{label}</span><strong className="text-right tabular-nums">{value}</strong>
        </div>
      ))}
    </section>
  </main>;
}
