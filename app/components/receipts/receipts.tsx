"use client";
import { useSales } from "../sales/store";
import { useActivity } from "../activity";
import { SettlementList } from "../settlement-list";
import { ReceiptForm } from "./form";

export function Receipts() {
  const { rows, name } = useSales();
  const { receipts } = useActivity();
  const customers = new Map(rows.map(row => [row.ref, row.customer]));
  return <SettlementList Form={ReceiptForm} rows={receipts.map(row => {
    const id = customers.get(row.allocations[0]?.key);
    return {
    ...row, reference: row.allocations.map(part => part.reference).join(", "),
    contact: typeof id === "number" ? id : undefined,
    party: row.description ?? (id ? name(id) : ""),
    };
  })} />;
}
