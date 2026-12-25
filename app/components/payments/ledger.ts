import { netDocument, refunds } from "../inventory/changes";
import { useInventory } from "../mock-inventory";
import { useState } from "react";
import type { Purchase } from "../purchases/store";
import { useRange } from "../date-range";
import { allocated, validSettlement, type Settlement, type SettlementInput } from "../settlements";

export const billKey = (bill: Pick<Purchase, "supplier" | "invoice">) => `${bill.supplier}:${bill.invoice}`;

export function usePaymentLedger(
  purchases: Purchase[],
  due: (bill: Purchase) => number, round: (value: number) => number,
) {
  const { changes } = useInventory();
  const returns = changes.filter(c=>c.kind==="Purchase return");
  const { sample } = useRange();
  const [added, setAdded] = useState<Settlement[]>([]);
  const expenses = [
    ["Electricity", 1200, "2026-12-21", "UPI"],
    ["Delivery fuel", 5800, "2026-12-19", "Cash"],
    ["Wages", 10000, "2026-12-12", "Cash"],
    ["Warehouse rent", 15000, "2026-12-01", "Bank transfer"],
    ["November expenses", 30000, "2026-11-24", "Bank transfer"],
    ["October expenses", 31000, "2026-10-24", "Bank transfer"],
  ] as const;
  const samples: Settlement[] = expenses.map(([description, amount, date, method], index) => ({
    ref: `P-${109-index}`, date: sample(date), amount, method, description, note: "", allocations: [],
  }));
  samples.push({ ref: "P-110", date: sample("2026-12-21"), amount: 8200, method: "UPI", note: "",
    allocations: [{ key: "1:CS-1042", reference: "CS-1042", amount: 8200 }] });
  const upfront: Settlement[] = purchases.flatMap((bill, index) => {
    const key = billKey(bill);
    const amount = round(bill.paid - allocated(samples,key));
    return amount ? [{
      ref: `P-B${101 + index}`, date: bill.date, amount, note: "Paid at purchase",
      method: bill.method ?? (index < 9 ? ["Bank transfer", "UPI", "Cash"][index % 3] : "Unspecified"),
      allocations: [{ key, reference: bill.invoice, amount }],
    }] : [];
  });
  const payments = [...added, ...samples, ...upfront, ...refunds(returns,"Purchase return")].sort((a,b) => b.date.localeCompare(a.date));
  const bills = purchases.map(row => netDocument({ ...row, paid: allocated(payments,billKey(row)) }, returns.filter(c=>c.key===billKey(row))));

  function recordPayment(input: SettlementInput) {
    const invoices = bills.map(row => ({
      key: billKey(row), reference: row.invoice, party: String(row.supplier), name: "", date: row.date, due: due(row),
    }));
    if (!validSettlement(input, invoices)) return;
    const ref = `P-${111 + added.length}`;
    setAdded(rows => [{ ...input, ref }, ...rows]);
    return ref;
  }
  return { bills, payments, recordPayment };
}
