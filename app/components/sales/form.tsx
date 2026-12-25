"use client";
import { useAccess } from "../access";
import { useRange } from "../date-range";

import { useState } from "react";
import { money } from "../../financials";
import { useContacts } from "../mock-contacts";
import { batches, quantity, useInventory } from "../mock-inventory";
import type { Draft } from "../item-editor";
import { blank, control, Field, ItemEditor } from "../item-editor";
import { Modal } from "../modal";
import { Button } from "../ui";
import { amount, round } from "../purchases/store";
import { taxAmount, total, useSales, type Sale, type SaleItem } from "./store";

export type Entry = "sale" | "order" | Sale;

export function SaleForm({ entry, date: requestedDate, close, onSaved }: {
  entry: Entry; date?: string; close: () => void; onSaved: (message: string) => void;
}) {
  const {can} = useAccess();
  const collect = can("Receipts","Collect payment");
  const { save } = useSales();
  const { contacts } = useContacts("customer");
  const { entryDate } = useRange();
  const date = requestedDate ?? entryDate;
  const { products } = useInventory();
  const order = entry === "order";
  const source = typeof entry === "object" ? entry : undefined;
  const [customer, setCustomer] = useState(String(source?.customer ?? ""));
  const [payment, setPayment] = useState("");
  const [when,setWhen] = useState(source && source.date>date?source.date:date);
  const [lines, setLines] = useState<Draft[]>(source?.items.map(item => ({
    sku: item.sku, qty: String(item.qty), rate: String(item.rate), tax: String(item.tax),
  })) ?? [blank]);
  const items: SaleItem[] = lines.flatMap(line => {
    const product = products.find(row => row.sku === line.sku);
    if (!product) return [];
    const { sku, name, unit, cost } = product;
    const expiry = !order && product.tracked ? line.expiry || batches(product).find(l=>l.expiry>=when)?.expiry : undefined;
    return [{ sku, name, unit, cost, expiry, qty: Number(line.qty), rate: Number(line.rate), tax: Number(line.tax) }];
  });
  const shortage = !order && products.find(product =>
    items.filter(item => item.sku === product.sku).reduce((sum, item) => sum + item.qty, 0) > quantity(product));
  const invalidBatch = !order && items.some(item=>{
    const p = products.find(row=>row.sku===item.sku)!;
    if (!p.tracked) return false;
    const lot = batches(p).find(l=>l.expiry===item.expiry && l.expiry>=when);
    return !lot || items.filter(i=>i.sku===item.sku && i.expiry===item.expiry).reduce((n,i)=>n+i.qty,0)>lot.qty;
  });
  const bill = total(items);
  const received = customer === "cash" ? bill : Number(payment);
  const error = shortage ? `Only ${quantity(shortage)} available for ${shortage.name}.` :
    invalidBatch ? "Choose an unexpired batch with enough stock. Split quantities across lines if needed." : received > bill ? "Received amount exceeds the sale total." : "";
  return (
    <Modal wide title={source ? `Convert ${source.ref} to sale` : order ? "New sales order" : "New sale"} onDismiss={close}>
      <form className="grid gap-4 text-sm font-medium [&>*]:min-w-0" onSubmit={event => {
        event.preventDefault();
        if (error || items.length !== lines.length) return;
        const ref = save({
          order, items, received, fromOrder: source?.ref, orderDate: source?.date, invoiced: false,
          customer: customer === "cash" || customer === "shop" ? customer : Number(customer),
          date: String(new FormData(event.currentTarget).get("date")),
        });
        onSaved(order ? `Order ${ref} saved.` : customer === "shop" ?
          `Sale ${ref} saved and linked to Retail purchases.` : `Sale ${ref} saved.`);
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0">Customer
            <select className={control} required value={customer} onChange={event => setCustomer(event.target.value)}>
              <option value="">Select customer</option>
              {!order && collect && <option value="cash">Walk-in · Paid in full</option>}
              <option value="shop">Own Retail Shop</option>
              {contacts.map(row => <option key={row.id} value={row.id}>{row.name} · {row.mobile}</option>)}
            </select>
          </label>
          <Field label={order ? "Order date" : "Sale date"} type="date" name="date" required
            value={when} onChange={e=>setWhen(e.target.value)} min={source?.date} />
        </div>
        {customer === "shop" && !order && <p className="text-blue-800">Saving creates a matching Retail purchase.</p>}
        <ItemEditor products={products} sale lines={lines} setLines={setLines} total={amount(items)} extra={(line,i,update)=>{
          const p = products.find(p=>p.sku===line.sku);
          if (order || !p?.tracked) return null;
          const lots = batches(p).filter(l=>l.expiry>=when);
          return <label className="col-span-full">Batch expiry
            <select className={control} value={line.expiry ?? lots[0]?.expiry ?? ""} onChange={e=>update({expiry:e.target.value})}>
              {!lots.length && <option value="">No unexpired stock</option>}
              {lots.map(l=><option key={l.expiry} value={l.expiry}>{l.expiry} · {l.qty} left</option>)}
            </select>
          </label>;
        }}/>
        <div className="flex flex-wrap justify-between gap-2">
          <span>Tax {money(taxAmount(items))}</span>
          <strong className="text-base">Total {money(bill)}</strong>
        </div>
        {order ? <p>Stock and balances update when you convert this order to a sale.</p> :
          !collect ? <p>Payment will be recorded separately.</p> : customer === "cash" ? <p>Paid in full · {money(bill)}</p> :
          <div className="flex flex-wrap items-end justify-between gap-2">
            <Field label="Received now (₹)" type="number" min="0" max={bill} step="0.01" placeholder="0"
              value={payment} onChange={event => setPayment(event.target.value)} />
            <strong className="py-3">To collect {money(Math.max(0, round(bill-received)))}</strong>
          </div>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={!!error}>{order ? "Save order" : "Save sale"}</Button>
        </div>
      </form>
    </Modal>
  );
}
