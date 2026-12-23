"use client";
import { money } from "../../financials";
import { amount, due, usePurchases } from "../purchases/store";
import { SettlementForm, type FormProps } from "../settlement-form";
import { billKey } from "./ledger";

export function PaymentForm({ initialBill = "", ...props }: FormProps & { initialBill?: string }) {
  const { bills, supplierName, recordPayment } = usePurchases();
  const invoices = bills.filter(row => due(row) > 0).map(row => ({
    key: billKey(row), reference: row.invoice, party: String(row.supplier), name: supplierName(row.supplier),
    due: due(row), date: row.date, review: row.billed !== amount(row.items) ?
      `Invoice ${money(row.billed)} · Actual ${money(amount(row.items))}` : undefined,
  }));
  return <SettlementForm {...props} payment initial={initialBill} invoices={invoices} record={recordPayment} />;
}
