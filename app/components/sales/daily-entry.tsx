"use client";
import { useAccess } from "../access";
import { useState } from "react";
import { money } from "../../financials";
import { formatDate, useRange } from "../date-range";
import { units, unitCost, useRetailStock } from "../inventory/retail-stock";
import { Field, ItemEditor, type Draft } from "../item-editor";
import { Modal } from "../modal";
import { round } from "../purchases/store";
import { useRetailDays, type RetailDay } from "../retail-days";
import { sumMoney } from "../settlements";
import { Button } from "../ui";

type Actions = { close: () => void; onSaved: (text: string) => void };

export function DailyEntry({ initialDate, ...actions }: Actions & { initialDate: string }) {
  const [date, setDate] = useState(initialDate);
  const { rows } = useRetailDays();
  return <Modal title="Daily sales" wide onDismiss={actions.close}>
    <DayForm key={date} date={date} setDate={setDate} existing={rows.find(row => row.date === date)} {...actions}/>
  </Modal>;
}

function DayForm({ date, setDate, existing, close, onSaved }: Actions & {
  date: string; setDate: (date: string) => void; existing?: RetailDay;
}) {
  const {can} = useAccess();
  const { start, end, today } = useRange();
  const { save } = useRetailDays();
  const { products } = useRetailStock();
  const [sales, setSales] = useState(String(existing?.sales ?? ""));
  const [cash, setCash] = useState(String(existing?.cash ?? ""));
  const [lines, setLines] = useState<Draft[]>(() => (existing?.items ?? []).map(item => ({
    sku: item.sku, qty: String(item.qty), rate: String(item.rate), tax: "",
  })));
  const upi = round(Number(sales) - Number(cash));
  const total = sumMoney(lines.map(line => Number(line.qty) * Number(line.rate)));
  const remaining = round(Number(sales) - total);
  const available = products.map(product => {
    const previous = existing?.items.filter(item => item.sku === product.sku) ?? [];
    const restored = previous.reduce((sum, item) => sum + item.qty, 0);
    return { ...product, opening: units(product) + restored, movement: 0,
      cost: previous[0]?.cost ?? unitCost(product) };
  });
  const short = available.find(product => lines.reduce((qty, line) =>
    line.sku === product.sku ? qty + Number(line.qty) : qty, 0) > product.opening);
  const error = !can("Sales",existing?"Edit daily sales":"Record daily sales") ? "This action is unavailable in preview." : upi < 0 ? "Cash cannot exceed total sales." :
    remaining < 0 ? "Item amounts cannot exceed total sales." :
    short ? `Only ${short.opening} available for ${short.name}.` : "";
  return <form className="grid gap-4 text-sm font-medium" onSubmit={event => {
    event.preventDefault();
    if (error) return;
    save(date, Number(sales), Number(cash), lines.map(line => ({
      sku: line.sku, qty: Number(line.qty), rate: Number(line.rate),
      cost: available.find(product => product.sku === line.sku)!.cost,
    })));
    onSaved(`Sales ${existing ? "updated" : "saved"} for ${formatDate(date)} · ${money(Number(sales))}`);
  }}>
    <Field label="Sale date" type="date" min={start} max={end < today ? end : today} required
      value={date} onChange={e => setDate(e.target.value)}/>
    {existing && <p className="text-slate-600">Saving replaces the existing entry for this date.</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Total sales (₹)" type="number" min="0" step="0.01" required placeholder="0.00"
        value={sales} onChange={e => setSales(e.target.value)}/>
      <Field label="Cash received (₹)" type="number" min="0" max={sales} step="0.01" required placeholder="0.00"
        value={cash} onChange={e => setCash(e.target.value)}/>
    </div>
    {upi >= 0 && <div className="flex justify-between rounded-xl bg-teal-50 p-3 text-teal-900">
      UPI received<strong>{money(upi)}</strong>
    </div>}
    <div className="grid min-w-0 gap-2">
      <h3>Product breakdown <span className="font-normal text-slate-500">(optional)</span></h3>
      <ItemEditor sale retailSale products={available} lines={lines} setLines={setLines} total={total}/>
      {error ? <p role="alert" className="text-red-700">{error}</p> :
        <p className="text-xs text-slate-600">{remaining > 0
          ? `${money(remaining)} without item details. Profit is estimated for this amount.`
          : "Only listed items reduce stock. They are included in total sales."}</p>}
    </div>
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button type="submit" disabled={!!error}>{existing ? "Update sales" : "Save sales"}</Button>
    </div>
  </form>;
}
