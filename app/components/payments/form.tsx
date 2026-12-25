"use client";
import { money } from "../../financials";
import { usePurchaseBook } from "../purchases/retail-store";
import { actual, due } from "../purchases/store";
import { SettlementForm, type FormProps } from "../settlement-form";
import { billKey } from "./ledger";

export function PaymentForm({ initialBill = "", retail = false, ...props }: FormProps & { initialBill?: string; retail?: boolean }) {
  const { bills, supplierName, recordPayment } = usePurchaseBook(retail);
  const invoices = bills.filter(row => due(row) > 0).map(row => ({
    key: billKey(row), reference: row.invoice, party: String(row.supplier), name: supplierName(row.supplier),
    due: due(row), date: row.date, review: row.billed !== actual(row) ?
      `Invoice ${money(row.billed)} · Actual ${money(actual(row))}` : undefined,
  }));
  return <SettlementForm {...props} linkedOnly={retail && !!initialBill} payment initial={initialBill} invoices={invoices} record={recordPayment} />;
}
