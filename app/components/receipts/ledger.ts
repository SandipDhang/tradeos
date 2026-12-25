import { netDocument, refunds } from "../inventory/changes";
import { useInventory } from "../mock-inventory";
import { useState } from "react";
import { useRange } from "../date-range";
import { allocated, sumMoney, validSettlement, type Settlement, type SettlementInput } from "../settlements";
import type { Sale } from "../sales/store";

export function useLedger(sales: Sale[], balance: (row: Sale) => number) {
  const { changes } = useInventory();
  const returns = changes.filter(c=>c.kind==="Sale return");
  const { sample } = useRange();
  const [added, setAdded] = useState<Settlement[]>([]);
  const active = sales.filter(row => !row.order && !row.reversed);
  const activeRefs = new Set(active.map(row => row.ref));
  // A reversed sale removes only its share of a split receipt.
  const collections = added.flatMap(row => {
    if (!row.allocations.length) return [row];
    const allocations = row.allocations.filter(part => activeRefs.has(part.key));
    return allocations.length ? [{ ...row, allocations, amount: sumMoney(allocations.map(part => part.amount)) }] : [];
  });
  const samples: Settlement[] = [
    { ref: "R-109", amount: 12500, date: sample("2026-12-21"), method: "UPI", note: "",
      allocations: [{ key: "S-106", reference: "S-106", amount: 12500 }] },
    { ref: "R-108", amount: 4800, date: sample("2026-12-21"), method: "Cash", note: "",
      allocations: [{ key: "S-105", reference: "S-105", amount: 4800 }] },
    { ref: "R-107", description: "City Supplies", amount: 1500, date: sample("2026-12-20"), method: "Bank transfer",
      note: "Delivery reimbursement", allocations: [] },
  ];
  const upfront: Settlement[] = active.flatMap(row => {
    const amount = sumMoney([row.received, -allocated(samples, row.ref)]);
    const id = Number(row.ref.slice(2));
    return amount ? [{
      ref: id <= 106 ? `R-${id}` : `R-${row.ref}`, date: row.date, amount,
      method: id <= 106 ? ["Cash", "UPI", "Bank transfer"][id % 3] : "Unspecified",
      note: "Received at sale", allocations: [{ key: row.ref, reference: row.ref, amount }],
    }] : [];
  });
  const receipts = [...collections, ...samples, ...upfront, ...refunds(returns,"Sale return")].sort((a,b) => b.date.localeCompare(a.date));
  const rows = sales.map(row => netDocument({ ...row, received: allocated(receipts,row.ref) }, returns.filter(c=>c.key===row.ref)));

  function recordReceipt(input: SettlementInput) {
    const invoices = rows.filter(row => activeRefs.has(row.ref)).map(row => ({
      key: row.ref, reference: row.ref, party: String(row.customer), name: "", date: row.date, due: balance(row),
    }));
    if (!validSettlement(input, invoices)) return;
    const ref = `R-${110 + added.length}`;
    setAdded(previous => [{ ...input, ref }, ...previous]);
    return ref;
  }
  return { rows, receipts, recordReceipt };
}
