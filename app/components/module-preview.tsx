"use client";
import type { Business } from "../business";
import { financialRows, money, type Period } from "../financials";
import { useBusinessPeriod } from "./activity";
import { useRange } from "./date-range";
import { RetailLinks } from "./sales/retail-links";

function preview(business: Business, slug: string, period: Period, includes: (date: string) => boolean, sample: (date: string) => string) {
  const totals = period[business];
  switch (slug) {
    case "inventory": return [["Water 1 L", "48 bottles"], ["Salted peanuts", "30 packets"]];
    case "suppliers": return [["Own Distribution", "Beverages"], ["Local Foods", "Snacks"]];
    case "sales": return [["Total sales", money(totals.sales)]];
    case "purchases": return [["Total purchases", money(totals.purchases)]];
    case "payments": return [["2026-12-20","Local Foods", money(8200)], ["2026-12-21","Electricity", money(1200)]]
      .filter(([date]) => includes(sample(date))).map(([,label,value]) => [label,value]);
    case "reports": return financialRows(totals);
    default: return [];
  }
}

export function ModulePreview({ section, slug, title }: { section: Business; slug: string; title: string }) {
  const period = useBusinessPeriod();
  const { includes, sample } = useRange();
  const rows = preview(section, slug, period, includes, sample);
  return (
    <main className="container-width py-9">
      <h1>{title}</h1>
      <p>Sample preview · {["inventory","suppliers"].includes(slug) ? "Current records" : period.label}</p>
      <dl className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-2 text-sm">
        {!rows.length && <p className="py-4">No activity in this period.</p>}
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-b border-slate-100 py-4 last:border-0">
            <dt>{name}</dt><dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {section === "retail" && <RetailLinks section={slug} />}
    </main>
  );
}
