"use client";
import { useAccess } from "./access";

import { useState } from "react";
import { money } from "../financials";
import { formatDate, useRange } from "./date-range";
import { control, Field } from "./item-editor";
import { Modal } from "./modal";
import { sumMoney, type OpenInvoice, type SettlementInput } from "./settlements";
import { Button } from "./ui";

export type FormProps = { close: () => void; onSaved: (text: string) => void; date?: string };

export function SettlementForm({ linkedOnly = false, payment = false, invoices, initial, record, date, close, onSaved }: FormProps & {
  linkedOnly?: boolean; payment?: boolean; invoices: OpenInvoice[]; initial: string;
  record: (input: SettlementInput) => string | undefined;
}) {
  const {can} = useAccess();
  const linkedAllowed = payment?can("Payments","Pay supplier"):can("Receipts","Collect payment");
  const otherAllowed = !linkedOnly && (payment?can("Payments","Record expense"):can("Receipts","Other receipt"));
  const { entryDate } = useRange();
  const first = invoices.find(row => row.key === initial);
  const [party, setParty] = useState(first?.party ?? "");
  const [other, setOther] = useState(otherAllowed && (!linkedAllowed || !invoices.length));
  const [values, setValues] = useState<Record<string,string>>(first ? { [first.key]: String(first.due) } : {});
  const [error, setError] = useState("");
  const parties = new Map(invoices.map(row => [row.party, row.name]));
  const options = invoices.filter(row => row.party === party);
  const selected = other ? [] : options.filter(row => Object.hasOwn(values, row.key));
  const allocations = selected.map(({ key, reference }) => ({ key, reference, amount: Number(values[key]) }));
  const total = sumMoney(allocations.map(part => part.amount));
  const earliest = selected.map(row => row.date).sort().at(-1);
  const [when, setWhen] = useState(date ?? entryDate);
  const invalid = selected.some(row => Number(values[row.key]) <= 0 || Number(values[row.key]) > row.due);
  const type = payment ? "payment" : "receipt";
  const partyLabel = payment ? "Supplier" : "Customer";
  const otherLabel = payment ? "Expense name" : "Received from";
  function toggle(row: OpenInvoice, checked: boolean) {
    const next = { ...values };
    if (checked) next[row.key] = String(row.due);
    else delete next[row.key];
    setValues(next);
  }

  return <Modal wide title={`New ${type}`} onDismiss={close}>
    <form className="grid gap-4 text-sm font-medium [&>*]:min-w-0" onChange={() => setError("")}
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const read = (field: string) => String(data.get(field)).trim();
        const amount = other ? Number(read("amount")) : total;
        const ref = record({ allocations, amount, date: read("date"), method: read("method"), note: read("note"),
          description: other ? read("description") : undefined });
        if (!ref) return setError("Check the date and invoice amounts.");
        onSaved(`${payment ? "Payment" : "Receipt"} ${ref} saved · ${money(amount)} · ${other ? read("description") : parties.get(party)}.`);
      }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>{payment ? "Payment type" : "Receipt type"}
          <select className={control} value={other ? "other" : "linked"} onChange={e => setOther(e.target.value === "other")}>
            <option value="linked" disabled={!linkedAllowed || !invoices.length}>{payment ? "Supplier payment" : "Against sales"}</option>
            {otherAllowed && <option value="other">{payment ? "Expense" : "Other payment"}</option>}
          </select>
        </label>
        {other ? <Field label={otherLabel} name="description" required pattern=".*\S.*" maxLength={80}/> :
          <label>{partyLabel}
            <select className={control} required value={party} onChange={e => { setParty(e.target.value); setValues({}); }}>
              <option value="">Select {partyLabel.toLowerCase()}</option>
              {Array.from(parties, ([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </label>}
      </div>
      {!invoices.length && <p>All invoices are settled.</p>}
      {!other && party && <fieldset className="min-w-0">
        <legend className="font-semibold">Open invoices</legend>
        <p className="mb-2 mt-1 text-xs text-slate-600">Select invoices, then adjust any amount for a partial settlement.</p>
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {options.map(row => {
            const checked = Object.hasOwn(values,row.key);
            const left = sumMoney([row.due, -Number(values[row.key] ?? 0)]);
            return <div key={row.key} className={`flex flex-wrap items-center justify-between gap-2 p-3 ${checked ? "bg-blue-50/60" : ""}`}>
              <label className="flex min-w-0 flex-1 basis-40 cursor-pointer items-center gap-3">
                <input className="size-4 shrink-0 accent-blue-700" type="checkbox" checked={checked}
                  aria-label={`Select ${row.reference}`} onChange={e => toggle(row, e.target.checked)} />
                <span className="wrap-anywhere"><strong>{row.reference}</strong>
                  <span className="block text-xs text-slate-600">{formatDate(row.date)} · Due {money(row.due)}</span>
                  {row.review && <span className="block text-xs text-amber-800">{row.review}</span>}
                </span>
              </label>
              {checked && <div className="w-full sm:w-40">
                <input type="number" required aria-label={`Amount for ${row.reference}`} className={control + " text-right"}
                  min="0.01" max={row.due} step="0.01" value={values[row.key]}
                  onChange={e => setValues({ ...values, [row.key]: e.target.value })} />
                <p className={`mt-1 text-right text-xs ${left < 0 ? "text-red-700" : "text-slate-600"}`}>
                  {left < 0 ? "Amount exceeds balance" : left === 0 ? "Paid in full" : `Remaining ${money(left)}`}
                </p>
              </div>}
            </div>;
          })}
        </div>
      </fieldset>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={payment ? "Payment date" : "Receipt date"} name="date" type="date" required min={earliest}
          value={earliest && when < earliest ? earliest : when} onChange={e => setWhen(e.target.value)} />
        <label>Payment method<select className={control} name="method">
          <option>Cash</option><option>UPI</option><option>Bank transfer</option>
        </select></label>
      </div>
      {other && <Field label={payment ? "Amount paid (₹)" : "Amount received (₹)"} name="amount" type="number"
        required min="0.01" step="0.01" placeholder="0.00" />}
      <Field label="Note (optional)" name="note" maxLength={150} placeholder="Payment reference or note" />
      {!other && <div className="flex flex-wrap justify-between gap-2 font-semibold">
        <span>{selected.length} selected</span><span className="text-base">{payment ? "Total paid" : "Total received"} {money(total)}</span>
      </div>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button type="submit" disabled={!other && (!selected.length || invalid)}>Save {type}</Button>
      </div>
    </form>
  </Modal>;
}
