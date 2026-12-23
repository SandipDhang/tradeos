"use client";

import { money } from "../../financials";
import { round } from "../purchases/store";
import { useActivity } from "../activity";
import { balance, total } from "./store";

export function RetailLinks({ section }: { section: string }) {
  const { sales, salesThrough } = useActivity();
  const transfers = (section === "purchases" ? sales : salesThrough)
    .filter(row => row.customer === "shop" && !row.reversed && !row.order);
  if (!transfers.length || !["inventory", "suppliers", "purchases"].includes(section)) return null;
  const stock = new Map<string, number>();
  for (const item of transfers.flatMap(row => row.items)) {
    const label = `${item.name} · ${item.unit}`;
    stock.set(label, (stock.get(label) ?? 0) + item.qty);
  }
  return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
    <h2 className="mb-3 font-semibold">From Own Distribution</h2>
    {section === "inventory" ? Array.from(stock, ([label, qty]) =>
      <div className="flex justify-between py-2" key={label}><span>{label}</span><strong>+{qty}</strong></div>
    ) : <>
      {transfers.map(row => <div key={row.ref} className="border-b border-slate-100 py-3">
        <div className="flex justify-between gap-3"><strong>{row.ref} · {row.date}</strong><strong>{money(total(row.items))}</strong></div>
        {row.items.map((item, i) => <p key={i}>{item.name} · {item.qty} × {money(item.rate)} + {item.tax}% tax</p>)}
        <p>Paid {money(row.received)} · To pay {money(balance(row))}</p>
      </div>)}
      <p className="mt-3 font-semibold">Total to pay {money(round(transfers.reduce((sum, row) => sum + balance(row), 0)))}</p>
    </>}
  </section>;
}
