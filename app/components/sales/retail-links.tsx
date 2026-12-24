"use client";

import { money } from "../../financials";
import { round } from "../purchases/store";
import { useActivity } from "../activity";
import { balance, total } from "./store";

export function RetailLinks() {
  const { sales } = useActivity();
  const transfers = sales
    .filter(row => row.customer === "shop" && !row.reversed && !row.order);
  if (!transfers.length) return null;
  return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
    <h2 className="mb-3 font-semibold">From Own Distribution</h2>
      {transfers.map(row => <div key={row.ref} className="border-b border-slate-100 py-3">
        <div className="flex justify-between gap-3"><strong>{row.ref} · {row.date}</strong><strong>{money(total(row.items))}</strong></div>
        {row.items.map((item, i) => <p key={i}>{item.name} · {item.qty} × {money(item.rate)} + {item.tax}% tax</p>)}
        <p>Paid {money(row.received)} · To pay {money(balance(row))}</p>
      </div>)}
      <p className="mt-3 font-semibold">Total to pay {money(round(transfers.reduce((sum, row) => sum + balance(row), 0)))}</p>
  </section>;
}
