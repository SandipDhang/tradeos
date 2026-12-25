"use client";
import { money } from "../../financials";
import { useRange } from "../date-range";
import { usePurchaseBook } from "../purchases/retail-store";
import { actual } from "../purchases/store";
import { SettlementList } from "../settlement-list";
import { PaymentForm } from "./form";
import { billKey } from "./ledger";

export function Payments({ retail = false }: { retail?: boolean }) {
  const { bills, supplierName, payments } = usePurchaseBook(retail);
  const { includes } = useRange();
  const visible = payments.filter(row => includes(row.date)).sort((a,b) => b.date.localeCompare(a.date));
  const invoices = new Map(bills.map(row => [billKey(row), row]));
  return <SettlementList payment retail={retail} Form={PaymentForm} rows={visible.map(row => {
    const linked = row.allocations.map(part => invoices.get(part.key)!);
    return {
      ...row, contact: linked[0]?.supplier, party: row.description ?? supplierName(linked[0].supplier),
      reference: row.allocations.map(part => part.reference).join(", "),
      review: linked.filter(bill => bill.billed !== actual(bill))
        .map(bill => `${bill.invoice} · Invoice ${money(bill.billed)} · Actual ${money(actual(bill))}`).join(", "),
    };
  })} />;
}
