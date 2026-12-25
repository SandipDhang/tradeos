"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useLedger } from "../receipts/ledger";
import { useRange } from "../date-range";
import { useContacts } from "../mock-contacts";
import { useInventory } from "../mock-inventory";
import { amount, round, type Line } from "../purchases/store";

export type SaleItem = Line & { tax: number; cost: number };
import type { Change } from "../inventory/changes";
export type Sale = {
  credits?:Change[];
  original?:SaleItem[];
  ref: string;
  customer: number | "shop" | "cash";
  date: string;
  items: SaleItem[];
  received: number;
  order: boolean;
  reversed?: boolean;
  fromOrder?: string;
  orderDate?: string;
  invoiced?: boolean;
};

export const taxAmount = (items: SaleItem[]) =>
  round(items.reduce((sum, item) => sum + round(item.qty * item.rate * item.tax / 100), 0));
export const total = (items: SaleItem[]) => round(amount(items) + taxAmount(items));
export const balance = (sale: Sale) => round(total(sale.items) - sale.received);
export const status = (sale: Sale) => sale.reversed ? "Reversed" : sale.order ? "Order" :
  !balance(sale) ? "Paid" : sale.received ? "Partial" : "Unpaid";

const pepsi = { sku: "PEP-500", name: "Pepsi 500 ml", unit: "Carton", rate: 600, cost: 450, tax: 0 };
const water = { sku: "WAT-1L", name: "Drinking water 1 L", unit: "Case", rate: 160, cost: 120, tax: 0 };
// Completed samples are already included in dashboard and stock figures.
const history: Sale[] = [
  { ref: "S-106", fromOrder: "SO-96", orderDate: "2026-12-18", customer: 1, date: "2026-12-20", order: false, received: 39500, items: [{ ...pepsi, qty: 60 }, { ...water, qty: 100 }] },
  { ref: "S-105", customer: 2, date: "2026-12-19", order: false, received: 41800, items: [{ ...pepsi, qty: 50 }, { ...water, qty: 125 }] },
  { ref: "S-104", customer: 3, date: "2026-12-17", order: false, received: 40000, items: [{ ...water, qty: 250 }] },
  { ref: "S-103", customer: 4, date: "2026-12-14", order: false, received: 68000, items: [{ ...water, qty: 500 }] },
  { ref: "S-102", customer: 5, date: "2026-12-10", order: false, received: 44200, items: [{ ...pepsi, qty: 70 }, { ...water, qty: 50 }] },
  { ref: "S-101", customer: 6, date: "2026-12-06", order: false, received: 40000, items: [{ ...water, qty: 250 }] },
  { ref: "S-100", customer: 1, date: "2026-12-12", order: false, received: 4000, items: [{ ...water, qty: 50 }] },
  { ref: "S-99", customer: 2, date: "2026-11-19", order: false, received: 295000, items: [{ ...water, qty: 2000, rate: 147.5, cost: 111 }] },
  { ref: "S-98", customer: 1, date: "2026-10-19", order: false, received: 281000, items: [{ ...water, qty: 2000, rate: 140.5, cost: 104.5 }] },
];

function useStore() {
  const { sample } = useRange();
  const [entries, setEntries] = useState<Sale[]>([
    { ref: "SO-107", customer: 4, date: sample("2026-12-21"), order: true, received: 0, items: [{ ...pepsi, qty: 4 }, { ...water, qty: 10 }] },
  ]);
  const { contacts } = useContacts("customer");
  const { receive } = useInventory();
  function name(id: Sale["customer"]) {
    if (id === "shop") return "Own Retail Shop";
    if (id === "cash") return "Walk-in";
    return contacts.find(row => row.id === id)!.name;
  }
  function apply(sale: Sale, direction: 1 | -1) {
    receive(sale.items.map(item => ({ sku: item.sku, expiry:item.expiry, qty: -direction * item.qty })));
  }
  function save(data: Omit<Sale, "ref">) {
    const ref = (data.order ? "SO-" : "S-") + (107 + entries.length + entries.filter(row => row.fromOrder).length);
    const sale = { ...data, ref };
    if (!sale.order) apply(sale, 1);
    setEntries(rows => [sale, ...rows.filter(row => row.ref !== data.fromOrder)]);
    return ref;
  }
  const ledger = useLedger([...entries, ...history.map(row => ({ ...row, date: sample(row.date), orderDate: row.orderDate && sample(row.orderDate) }))], balance);
  const current = ledger.rows.slice(0, entries.length);
  function reverse(sale: Sale) {
    if (!posted.some(row => row.ref === sale.ref && !row.credits?.length) || sale.reversed || sale.order) return;
    apply(sale, -1);
    setEntries(rows => rows.map(row => row.ref === sale.ref ? { ...row, reversed: true } : row));
  }
  const posted = current.filter(row => !row.order && !row.reversed);
  function issue(ref: string) {
    setEntries(rows => rows.map(row => row.ref === ref ? { ...row, invoiced: true } : row));
  }
  return { name, save, issue, reverse, posted, ...ledger };
}

const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function SalesProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useSales() {
  const store = useContext(Context);
  if (!store) throw new Error("Missing SalesProvider");
  return store;
}

