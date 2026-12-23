"use client";
import { useRange } from "../date-range";

import { useState } from "react";
import { blank, control, Field, ItemEditor } from "../item-editor";
import { money } from "../../financials";
import { useContacts } from "../mock-contacts";
import { useInventory } from "../mock-inventory";
import { Button } from "../ui";
import { Modal } from "../modal";
import { amount, round, usePurchases, type Line } from "./store";

export function PurchaseForm({ onDismiss, onSaved, date }: {
  onDismiss: () => void; onSaved: (invoice: string) => void; date?: string;
}) {
  const { entryDate } = useRange();
  const { products } = useInventory();
  const { contacts } = useContacts("supplier");
  const { bills, save } = usePurchases();
  const [lines, setLines] = useState([blank]);
  const [invoiceValue, setInvoiceValue] = useState("");
  const [payment, setPayment] = useState("");
  const [error, setError] = useState("");
  const items: Line[] = lines.flatMap(line => {
    const product = products.find(row => row.sku === line.sku);
    if (!product) return [];
    const { sku, name, unit } = product;
    return [{ sku, name, unit, qty: Number(line.qty), rate: Number(line.rate) }];
  });
  const total = amount(items);
  const paid = Number(payment);
  const billed = invoiceValue === "" ? total : Number(invoiceValue);
  return (
    <Modal wide title="New purchase" onDismiss={onDismiss}>
      <form className="grid gap-4 text-sm font-medium [&>*]:min-w-0" onChange={() => setError("")}
        onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const supplier = Number(data.get("supplier"));
          const invoice = String(data.get("invoice")).trim();
          if (bills.some(row => row.supplier === supplier && row.invoice.toLowerCase() === invoice.toLowerCase())) {
            setError("This supplier already has a purchase with that invoice number.");
            return;
          }
          save({ supplier, invoice, date: String(data.get("date")), items, billed, paid });
          onSaved(invoice);
        }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0">Supplier
            <select className={control} name="supplier" required defaultValue="">
              <option value="">Select supplier</option>
              {contacts.map(row => <option key={row.id} value={row.id}>{row.name}{contacts.some(other => other.id !== row.id && other.name === row.name) ? ` · ${row.mobile}` : ""}</option>)}
            </select>
          </label>
          <Field label="Invoice number" name="invoice" required pattern=".*\S.*" maxLength={40} />
          <Field label="Purchase date" type="date" name="date" required defaultValue={date ?? entryDate} />
        </div>
        <ItemEditor lines={lines} setLines={setLines} total={total} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Invoice total (₹)" type="number" min="0" step="0.01" placeholder={String(total)}
            value={invoiceValue} onChange={e => setInvoiceValue(e.target.value)} />
          <Field label="Paid now (₹)" type="number" min="0" step="0.01" max={total} placeholder="0"
            value={payment} onChange={e => setPayment(e.target.value)} />
        </div>
        {billed !== total && <p className="text-amber-800">Invoice differs by {money(round(Math.abs(billed-total)))}. This purchase will be flagged for review.</p>}
        {paid > total ? <p role="alert" className="text-red-700">Payment exceeds the actual total.</p> :
          <p className="text-base font-semibold">To pay {money(round(total-paid))}</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onDismiss}>Cancel</Button>
          <Button type="submit">Save purchase</Button>
        </div>
      </form>
    </Modal>
  );
}
