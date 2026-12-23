"use client";
import { money } from "../../financials";
import { useActivity } from "../activity";
import { amount, usePurchases } from "../purchases/store";
import { SettlementList } from "../settlement-list";
import { PaymentForm } from "./form";
import { billKey } from "./ledger";

export function Payments() {
  const { bills, supplierName } = usePurchases();
  const { payments } = useActivity();
  const invoices = new Map(bills.map(row => [billKey(row), row]));
  return <SettlementList payment Form={PaymentForm} rows={payments.map(row => {
    const linked = row.allocations.map(part => invoices.get(part.key)!);
    return {
      ...row, contact: linked[0]?.supplier, party: row.description ?? supplierName(linked[0].supplier),
      reference: row.allocations.map(part => part.reference).join(", "),
      review: linked.filter(bill => bill.billed !== amount(bill.items))
        .map(bill => `${bill.invoice} · Invoice ${money(bill.billed)} · Actual ${money(amount(bill.items))}`).join(", "),
    };
  })} />;
}
