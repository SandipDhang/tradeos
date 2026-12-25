import { useActivity } from "./activity";
import { useRange } from "./date-range";
import { type ContactKind } from "./mock-contacts";
import { billKey } from "./payments/ledger";
import { actual, due } from "./purchases/store";
import { usePurchaseBook } from "./purchases/retail-store";
import { balance, total } from "./sales/store";
import type { Settlement } from "./settlements";

type Invoice = {
  contact: number; key: string; ref: string; date: string; value: number; due: number; type: string;
};

export function useContactActivity(kind: ContactKind, retail: boolean) {
  const { salesThrough, receipts } = useActivity();
  const { includes } = useRange();
  const { through: billsThrough, payments } = usePurchaseBook(retail);
  const invoices: Invoice[] = [];
  const settlements: Settlement[] = [];

  if (kind === "supplier") {
    for (const row of billsThrough) {
      invoices.push({ contact: row.supplier, key: billKey(row), ref: row.invoice, date: row.date,
        value: actual(row), due: due(row), type: "Purchase" });
    }
    settlements.push(...payments.filter(row => includes(row.date)));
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
