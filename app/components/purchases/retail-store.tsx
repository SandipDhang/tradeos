"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { netDocument } from "../inventory/changes";
import { useRange } from "../date-range";
import { ownDistributionId, useContacts } from "../mock-contacts";
import { billKey } from "../payments/ledger";
import { useRetailDays } from "../retail-days";
import { taxAmount, total, useSales } from "../sales/store";
import { allocated, validSettlement, type Settlement, type SettlementInput } from "../settlements";
import { due, usePurchases, type Purchase } from "./store";

const samples = [
  ["NUT-50", "Salted peanuts 50 g", "Packet"],
  ["BHU-100", "Aloo bhujia 100 g", "Packet"],
  ["CHA-50", "Roasted chana 50 g", "Packet"],
  ["BIS-10", "Glucose biscuits", "Pack"],
  ["WAT-1L", "Drinking water 1 L", "Bottle"],
];

function useShopBook() {
  const { history } = useRetailDays();
  const { contacts } = useContacts("supplier", true);
  const { posted, receipts, recordReceipt } = useSales();
  const [added, setAdded] = useState<Purchase[]>([]);
  const [paidLater, setPaidLater] = useState<Settlement[]>([]);
  const external: Purchase[] = [...added];
  const payments: Settlement[] = [...paidLater];

  // Split the dashboard's existing expense totals into dated demo payments.
  const categories = ["Shop supplies", "Local delivery", "Cleaning", "Electricity"];
  for (const { date, expenses } of history) {
    if (!expenses) continue;
    const index = Number(date.slice(-2)) % categories.length;
    payments.push({
      ref: "EXP-" + date.replaceAll("-", ""), date, amount: expenses,
      description: categories[index], method: index % 2 ? "UPI" : "Cash", allocations: [], note: "",
    });
  }

  // Historical receipts of goods are already reflected in the shop's starting stock.
  history.filter(day => day.purchases > 0).forEach(({ date, purchases }, index) => {
    const source = (Number(date.slice(-2)) - 1) % samples.length;
    const [sku, name, unit] = samples[source];
    const pending = index === 0 ? Math.round(purchases / 2) : index === 2 ? purchases : 0;
    external.push({
      date, supplier: source + 2, invoice: "RP-" + date.replaceAll("-", ""),
      billed: purchases, paid: purchases - pending,
      items: [{ sku, name, unit, qty: 100, rate: purchases / 100 }],
    });
  });

  external.forEach((bill, index) => {
    if (!bill.paid) return;
    const sampleIndex = index - added.length;
    payments.push({
      ref: sampleIndex < 0 ? "PAY-NEW-" + (added.length - index) : "PAY-" + bill.date.replaceAll("-", ""),
      date: bill.date, amount: bill.paid, method: bill.method ?? (sampleIndex % 2 ? "Cash" : "UPI"),
      note: "Paid at purchase", allocations: [{ key: billKey(bill), reference: bill.invoice, amount: bill.paid }],
    });
  });

  const linked: Purchase[] = posted.filter(sale => sale.customer === "shop").map(sale => ({
    credits:sale.credits, original:sale.original, originalBilled:total(sale.original ?? sale.items),
    supplier: ownDistributionId, invoice: sale.ref, date: sale.date, items: sale.items,
    billed: total(sale.items), tax: taxAmount(sale.items), paid: sale.received,
  }));
  const links = new Map(linked.map(bill => [bill.invoice, billKey(bill)]));
  for (const receipt of receipts) {
    const allocations = receipt.allocations.filter(part => links.has(part.key))
      .map(part => ({ ...part, key: links.get(part.key)! }));
    if (allocations.length) payments.push({ ...receipt, allocations });
  }

  const bills = [...linked, ...external].map(bill => ({ ...bill, paid: allocated(payments, billKey(bill)) }))
    .sort((a,b) => b.date.localeCompare(a.date));
  const supplierName = (id: number) => contacts.find(row => row.id === id)!.name;
  function save(bill: Purchase) {
    if (bill.supplier !== ownDistributionId) setAdded(rows => [bill, ...rows]);
  }
  function recordPayment(input: SettlementInput) {
    const invoices = bills.map(bill => ({
      key: billKey(bill), reference: bill.invoice, party: String(bill.supplier),
      name: supplierName(bill.supplier), date: bill.date, due: due(bill),
    }));
    if (!validSettlement(input, invoices)) return;
    if (input.allocations[0]?.key.startsWith(ownDistributionId + ":")) {
      return recordReceipt({ ...input, allocations: input.allocations.map(part => ({ ...part, key: part.reference })) });
    }
    const ref = "PAY-" + (paidLater.length + 1);
    setPaidLater(rows => [{ ...input, ref }, ...rows]);
    return ref;
  }
  return { added, bills, payments, supplierName, save, recordPayment };
}

const Context = createContext<ReturnType<typeof useShopBook> | null>(null);

export function RetailPurchasesProvider({ children }: { children: ReactNode }) {
  const book = useShopBook();
  return <Context.Provider value={book}>{children}</Context.Provider>;
}

export function useRetailPurchases() {
  const book = useContext(Context);
  if (!book) throw new Error("Missing RetailPurchasesProvider");
  return book;
}

export function usePurchaseBook(retail: boolean) {
  const shop = useRetailPurchases();
  const distribution = usePurchases();
  const { end, includes } = useRange();
  const book = retail ? shop : distribution;
  const through = book.bills.filter(row => row.date <= end).map(row => ({
    ...netDocument(row,[],end), paid: allocated(book.payments, billKey(row), end),
  }));
  return { ...book, through, visible: through.filter(row => includes(row.date)) };
}
