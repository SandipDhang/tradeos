"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { periods } from "../financials";
import { useRange } from "./date-range";
import { round } from "./purchases/store";

export type SoldItem = { sku: string; qty: number; rate: number; cost: number };
export type RetailDay = {
  items: SoldItem[];
  date: string; sales: number; cash: number; upi: number;
  cost: number; purchases: number; expenses: number; estimated: boolean;
};

// Part of the original demo stock movement, itemized for product reports.
const sampleItems: SoldItem[] = [
  { sku:"PEP-500", qty:8, rate:40, cost:20 },
  { sku:"WAT-1L", qty:6, rate:20, cost:10 },
  { sku:"NUT-50", qty:5, rate:10, cost:7 },
];

function useDays() {
  const { today, sample, includes } = useRange();
  const [edits, setEdits] = useState<Record<string, RetailDay>>({});
  const days = new Map<string, RetailDay>();
  // Spread the original monthly demo totals over trading days, leaving today open for entry.
  periods.forEach(({ retail }, i) => {
    const first = sample(`2026-${12-i}-01`);
    const count = i === 0 ? Math.max(1, Number(today.slice(-2)) - 1) : Number(sample(`2026-${12-i}-31`).slice(-2));
    const weights = Array.from({ length: count }, (_, n) => [9, 11, 8, 10, 13, 12, 7][n % 7]);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let previous = 0;
    weights.forEach((weight, n) => {
      const share = (value: number) => Math.round(value * (previous + weight) / total) - Math.round(value * previous / total);
      const date = first.slice(0, 8) + String(n + 1).padStart(2, "0");
      const sales = share(retail.sales);
      const cash = Math.round(sales * [0.63, 0.58, 0.7, 0.52][n % 4]);
      days.set(date, { date, sales, cash, upi: sales - cash, cost: share(retail.cost),
        purchases: share(retail.purchases), expenses: share(retail.expenses), items: i===0 && n===0 ? sampleItems : [], estimated: true });
      previous += weight;
    });
  });
  for (const day of Object.values(edits)) days.set(day.date, day);

  function save(date: string, sales: number, cash: number, items: SoldItem[]) {
    const current = days.get(date);
    const remainder = round(sales - items.reduce((sum, item) => sum + item.qty * item.rate, 0));
    const itemCost = items.reduce((sum, item) => sum + item.qty * item.cost, 0);
    const day = {
      date, sales, cash, upi: round(sales - cash), purchases: current?.purchases ?? 0,
      expenses: current?.expenses ?? 0, items, estimated: remainder > 0,
      cost: current?.sales === sales && !current.items.length && !items.length
        ? current.cost : round(itemCost + remainder * 0.75),
    };
    setEdits(rows => ({ ...rows, [date]: day }));
  }
  const history = Array.from(days.values()).sort((a,b) => b.date.localeCompare(a.date));
  return { rows: history.filter(day => includes(day.date)), history, save };
}

const Context = createContext<ReturnType<typeof useDays> | null>(null);
export function RetailDaysProvider({ children }: { children: ReactNode }) {
  const value = useDays();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useRetailDays() {
  const state = useContext(Context);
  if (!state) throw new Error("Missing RetailDaysProvider");
  return state;
}
