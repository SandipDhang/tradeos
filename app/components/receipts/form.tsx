"use client";
import { balance, useSales } from "../sales/store";
import { SettlementForm, type FormProps } from "../settlement-form";

export function ReceiptForm({ saleRef = "", ...props }: FormProps & { saleRef?: string }) {
  const { rows, name, recordReceipt } = useSales();
  const invoices = rows.filter(row => !row.order && !row.reversed && balance(row) > 0).map(row => ({
    key: row.ref, reference: row.ref, party: String(row.customer), name: name(row.customer), due: balance(row), date: row.date,
  }));
  return <SettlementForm {...props} initial={saleRef} invoices={invoices} record={recordReceipt} />;
}
