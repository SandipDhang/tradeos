"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePaymentLedger } from "../payments/ledger";
import { useRange } from "../date-range";
import { useContacts } from "../mock-contacts";
import { useInventory } from "../mock-inventory";

export type Line = { sku: string; name: string; unit: string; qty: number; rate: number; expiry?: string };
export type Order = { ref:string; date:string; supplier:number; items:Line[]; cancelled?:boolean };
import type { Change } from "../inventory/changes";
export type Purchase = {
  credits?:Change[];
  original?:Line[];
  originalBilled?:number;
  orderRef?: string;
  supplier: number;
  invoice: string;
  date: string;
  items: Line[];
  billed: number;
  paid: number;
  tax?: number;
  method?: string;
};

export const round = (value: number) => Math.round(value * 100) / 100;
export const amount = (items: Line[]) => round(items.reduce((sum, item) => sum + item.qty * item.rate, 0));
export const actual = (bill: Purchase) => round(amount(bill.items) + (bill.tax ?? 0));
export const due = (bill: Purchase) => round(actual(bill) - bill.paid);
export const status = (bill: Purchase) => !due(bill) ? "Paid" : bill.paid ? "Partial" : "Unpaid";

// These bills are already included in the opening demo balances and stock movements.
const history: Purchase[] = [
  { supplier: 1, invoice: "CS-1042", date: "2026-12-20", billed: 45600, paid: 36200, items: [
    { sku: "PEP-500", name: "Pepsi 500 ml", unit: "Carton", qty: 70, rate: 480 },
    { sku: "THU-250", name: "Thums Up 250 ml", unit: "Carton", qty: 30, rate: 400 },
  ] },
  { supplier: 2, invoice: "BS-821", date: "2026-12-18", billed: 36000, paid: 28400, items: [
    { sku: "WAT-500", name: "Drinking water 500 ml", unit: "Case", qty: 200, rate: 180 },
  ] },
  { supplier: 3, invoice: "EB-512", date: "2026-12-15", billed: 60000, paid: 60000, items: [
    { sku: "SPR-750", name: "Sprite 750 ml", unit: "Carton", qty: 120, rate: 500 },
  ] },
  { supplier: 4, invoice: "SA-290", date: "2026-12-12", billed: 5400, paid: 0, items: [
    { sku: "WAT-500", name: "Drinking water 500 ml", unit: "Case", qty: 30, rate: 180 },
  ] },
  { supplier: 5, invoice: "FD-176", date: "2026-12-08", billed: 33200, paid: 30000, items: [
    { sku: "WAT-1L", name: "Drinking water 1 L", unit: "Case", qty: 250, rate: 120 },
    { sku: "WAT-20L", name: "Drinking water 20 L", unit: "Jar", qty: 160, rate: 20 },
  ] },
  { supplier: 6, invoice: "MD-461", date: "2026-12-03", billed: 60000, paid: 60000, items: [
    { sku: "THU-250", name: "Thums Up 250 ml", unit: "Carton", qty: 150, rate: 400 },
  ] },
  { supplier: 1, invoice: "CS-1038", date: "2026-12-16", billed: 4800, paid: 1800, items: [
    { sku: "PEP-500", name: "Pepsi 500 ml", unit: "Carton", qty: 10, rate: 480 },
  ] },
  { supplier: 2, invoice: "BS-780", date: "2026-11-18", billed: 226000, paid: 226000, items: [
    { sku: "WAT-1L", name: "Drinking water 1 L", unit: "Case", qty: 2000, rate: 113 },
  ] },
  { supplier: 1, invoice: "CS-998", date: "2026-10-18", billed: 212000, paid: 212000, items: [
    { sku: "THU-250", name: "Thums Up 250 ml", unit: "Carton", qty: 530, rate: 400 },
  ] },
];

function useStore() {
  const [orders,setOrders] = useState<Order[]>([]);
  function order(data:Omit<Order,"ref">) {
    const ref = "PO-"+(101+orders.length);
    setOrders(rows=>[{ ...data,ref },...rows]);
    return ref;
  }
  function cancel(ref:string) {
    setOrders(rows=>rows.map(row=>row.ref===ref ? {...row,cancelled:true}:row));
  }
  const [added, setAdded] = useState<Purchase[]>([]);
  const { contacts } = useContacts("supplier");
  const { receive } = useInventory();
  function save(bill: Purchase) {
    if (!orders.some(o=>o.ref===bill.orderRef && !o.cancelled) || added.some(b=>b.orderRef===bill.orderRef)) return;
    receive(bill.items);
    setAdded(previous => [bill, ...previous]);
  }
  const { sample } = useRange();
  const ledger = usePaymentLedger([...history.map(row => ({ ...row, date: sample(row.date) })), ...[...added].reverse()], due, round);
  const bills = [...ledger.bills].reverse().sort((a,b) => b.date.localeCompare(a.date));
  const supplierName = (id: number) => contacts.find(row => row.id === id)!.name;
  return { ...ledger, orders, order, cancel, bills, added, save, supplierName };
}

const Context = createContext<ReturnType<typeof useStore> | null>(null);

export function PurchaseProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function usePurchases() {
  const store = useContext(Context);
  if (!store) throw new Error("Missing PurchaseProvider");
  return store;
}

