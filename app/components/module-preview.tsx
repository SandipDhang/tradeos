"use client";
import type { Business } from "../business";
import { financialRows } from "../financials";
import { useBusinessPeriod } from "./activity";

export function ModulePreview({ section, slug, title }: { section: Business; slug: string; title: string }) {
  const period = useBusinessPeriod();
  const rows = slug === "reports" ? financialRows(period[section]) : [];
  return (
    <main className="container-width py-9">
      <h1>{title}</h1>
      <p>Sample preview · {period.label}</p>
      <dl className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-2 text-sm">
        {!rows.length && <p className="py-4">No activity in this period.</p>}
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-b border-slate-100 py-4 last:border-0">
            <dt>{name}</dt><dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
