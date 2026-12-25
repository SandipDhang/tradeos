"use client";
import { useAccess } from "../access";
import { useRange } from "../date-range";

import { useState } from "react";
import { blank, control, Field, ItemEditor } from "../item-editor";
import { money } from "../../financials";
import { ownDistributionId, useContacts } from "../mock-contacts";
import { useInventory } from "../mock-inventory";
import { Button } from "../ui";
import { Modal } from "../modal";
import { usePurchaseBook } from "./retail-store";
import { unitCost, useRetailStock } from "../inventory/retail-stock";
import { amount, round, usePurchases, type Order, type Line } from "./store";

export function PurchaseForm({ onDismiss, onSaved, date, source, retail = false }: {
  source?: Order; retail?: boolean;
  onDismiss: () => void; onSaved: (invoice: string) => void; date?: string;
}) {
  const {can} = useAccess();
  const { entryDate } = useRange();
  const distribution = useInventory();
  const shop = useRetailStock();
  const products = retail ? shop.products.map(row => ({ ...row, cost: unitCost(row) })) : distribution.products;
  const directory = useContacts("supplier", retail);
  const contacts = directory.contacts.filter(row => !retail || row.id !== ownDistributionId);
  const { bills, save } = usePurchaseBook(retail);
  const { order } = usePurchases();
  const ordering = !retail && !source;
  const [lines, setLines] = useState(source?.items.map(item=>({sku:item.sku,qty:String(item.qty),rate:String(item.rate),tax:""})) ?? [blank]);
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
    <Modal wide title={ordering?"New purchase order":source?"Receive "+source.ref:"New purchase"} onDismiss={onDismiss}>
      <form className="grid gap-4 text-sm font-medium [&>*]:min-w-0" onChange={() => setError("")}
        onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const supplier = source?.supplier ?? Number(data.get("supplier"));
          const when = String(data.get("date"));
          if (ordering) {
            onSaved(order({supplier,date:when,items}));
            return;
          }
          if (source) items.forEach((item,i)=>{
            item.expiry = String(data.get("expiry"+i) ?? "") || undefined;
          });
          const invoice = String(data.get("invoice")).trim();
          if (bills.some(row => row.supplier === supplier && row.invoice.toLowerCase() === invoice.toLowerCase())) {
            setError("This supplier already has a purchase with that invoice number.");
            return;
          }
          save({ supplier, orderRef:source?.ref, invoice, date: when, items, billed, paid,
            method: paid ? String(data.get("method")) : undefined });
          onSaved(invoice);
        }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0">Supplier
            <select className={control} name="supplier" required disabled={!!source} defaultValue={source?.supplier ?? ""}>
              <option value="">Select supplier</option>
              {contacts.map(row => <option key={row.id} value={row.id}>{row.name}{contacts.some(other => other.id !== row.id && other.name === row.name) ? ` · ${row.mobile}` : ""}</option>)}
            </select>
          </label>
          {!ordering && <Field label="Invoice number" name="invoice" required pattern=".*\S.*" maxLength={40} />}
          <Field label={ordering?"Order date":"Purchase date"} type="date" name="date" min={source?.date} required defaultValue={source && source.date>entryDate?source.date:date ?? entryDate} />
        </div>
        {retail && <p className="text-xs text-slate-600">Purchases from Own Distribution appear automatically. Enter quantities in shop units.</p>}
        {source ? source.items.map((item,i)=><div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
          <p>{item.name}<br/>{item.qty} × {money(item.rate)} · {item.unit}</p>
          {products.find(p=>p.sku===item.sku)?.tracked && <Field label="Expiry date" name={"expiry"+i} type="date" required/>}
        </div>) : <ItemEditor products={products} lines={lines} setLines={setLines} total={total} />}
        {ordering ? <p>Stock and supplier balances update when this order is received.</p> : <>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Invoice total (₹)" type="number" min="0" step="0.01" placeholder={String(total)}
            value={invoiceValue} onChange={e => setInvoiceValue(e.target.value)} />
          <Field disabled={!can("Payments","Pay supplier")} label="Paid now (₹)" type="number" min="0" step="0.01" max={total} placeholder="0"
            value={payment} onChange={e => setPayment(e.target.value)} />
        </div>
        {paid > 0 && <label>Payment method
          <select className={control} name="method"><option>Cash</option><option>UPI</option><option>Bank transfer</option></select>
        </label>}
        {billed !== total && <p className="text-amber-800">Invoice differs by {money(round(Math.abs(billed-total)))}. This purchase will be flagged for review.</p>}
        {paid > total ? <p role="alert" className="text-red-700">Payment exceeds the actual total.</p> :
          <p className="text-base font-semibold">To pay {money(round(total-paid))}</p>}
        </>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onDismiss}>Cancel</Button>
          <Button type="submit">{ordering?"Save order":source?"Receive purchase":"Save purchase"}</Button>
        </div>
      </form>
    </Modal>
  );
}
