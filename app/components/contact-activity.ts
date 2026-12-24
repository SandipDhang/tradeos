import { useActivity } from "./activity";
import { useRange } from "./date-range";
import { ownDistributionId, type ContactKind } from "./mock-contacts";
import { billKey } from "./payments/ledger";
import { amount, due } from "./purchases/store";
import { useRetailDays } from "./retail-days";
import { balance, total } from "./sales/store";
import type { Settlement } from "./settlements";

type Invoice = {
  contact: number; key: string; ref: string; date: string; value: number; due: number; type: string;
};

export function useContactActivity(kind: ContactKind, retail: boolean) {
  const { billsThrough, salesThrough, payments, receipts } = useActivity();
  const { end, includes } = useRange();
  const { history } = useRetailDays();
  const invoices: Invoice[] = [];
  const settlements: Settlement[] = [];

  if (retail) {
    // Each demo trading day's external purchases belong to one shop supplier.
    const days = history.filter(day => day.purchases > 0);
    days.forEach(({ date, purchases }, index) => {
      if (date > end) return;
      const ref = "RP-" + date.replaceAll("-", "");
      const pending = index === 0 ? Math.round(purchases / 2) : index === 2 ? purchases : 0;
      const paid = purchases - pending;
      invoices.push({ contact: 2 + (Number(date.slice(-2)) - 1) % 5, ref, key: ref, date, type: "Purchase", value: purchases, due: pending });
      if (paid && includes(date)) settlements.push({
        ref: "PAY-" + date.replaceAll("-", ""), date, amount: paid, method: index % 2 ? "Cash" : "UPI",
        note: "", allocations: [{ key: ref, reference: ref, amount: paid }],
      });
    });
    const linked = salesThrough.filter(row => row.customer === "shop" && !row.order && !row.reversed);
    const refs = new Set(linked.map(row => row.ref));
    for (const row of linked) {
      invoices.push({ contact: ownDistributionId, key: row.ref, ref: row.ref, date: row.date,
        type: "Purchase", value: total(row.items), due: balance(row) });
    }
    settlements.push(...receipts.filter(row => row.allocations.some(part => refs.has(part.key))));
  } else if (kind === "supplier") {
    for (const row of billsThrough) {
      invoices.push({ contact: row.supplier, key: billKey(row), ref: row.invoice, date: row.date,
        value: amount(row.items), due: due(row), type: "Purchase" });
    }
    settlements.push(...payments);
  } else {
    for (const row of salesThrough) {
      if (typeof row.customer !== "number") continue;
      invoices.push({ contact: row.customer, key: row.ref, ref: row.ref, date: row.date, value: total(row.items),
        due: row.order || row.reversed ? 0 : balance(row),
        type: row.order ? "Sales order" : row.reversed ? "Reversed" : "Sale" });
    }
    settlements.push(...receipts);
  }
  return { invoices, settlements };
}
