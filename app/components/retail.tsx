"use client";

import { ownDistributionId } from "./mock-contacts";
import Link from "next/link";
import { useState } from "react";
import { Banknote, Boxes, Pencil, Plus, ShoppingBag, Smartphone, Wallet } from "lucide-react";
import { money, percent } from "../financials";
import { useActivity, useBusinessPeriod } from "./activity";
import { DashboardSummary } from "./dashboard-summary";
import { formatDate, useRange } from "./date-range";
import { Field } from "./item-editor";
import { Modal } from "./modal";
import { ProfitBreakdown } from "./profit-breakdown";
import { useRetailDays, type RetailDay } from "./retail-days";
import { balance } from "./sales/store";
import { sumMoney } from "./settlements";
import { Button } from "./ui";
import dashboard from "./dashboard.module.css";
import layout from "./distribution.module.css";
import styles from "./retail.module.css";

const shortcuts = [
  { name: "Purchases", href: "/retail/purchases", icon: ShoppingBag },
  { name: "Payments", href: "/retail/payments", icon: Wallet },
  { name: "Inventory", href: "/retail/inventory", icon: Boxes },
];

function DailyEntry({ initialDate, close, onSaved }: {
  initialDate: string; close: () => void; onSaved: (text: string) => void;
}) {
  const { rows, save } = useRetailDays();
  const { start, end, today } = useRange();
  const [date, setDate] = useState(initialDate);
  const existing = rows.find(row => row.date === date);
  const [values, setValues] = useState<{ sales: string; cash: string } | null>(null);
  const sales = values?.sales ?? String(existing?.sales ?? "");
  const cash = values?.cash ?? String(existing?.cash ?? "");
  const upi = sumMoney([Number(sales), -Number(cash)]);
  return <Modal title="Daily sales" onDismiss={close}>
    <form className="grid gap-4 text-sm font-medium" onSubmit={event => {
      event.preventDefault();
      if (upi < 0) return;
      save(date, Number(sales), Number(cash));
      onSaved(`Sales ${existing ? "updated" : "saved"} for ${formatDate(date)} · ${money(Number(sales))}`);
    }}>
      <Field label="Sale date" type="date" min={start} max={end < today ? end : today} required
        value={date} onChange={e => { setDate(e.target.value); setValues(null); }}/>
      {existing && <p className="text-slate-600">Saving replaces the existing total for this date.</p>}
      <Field label="Total sales (₹)" type="number" min="0" step="0.01" required placeholder="0.00"
        value={sales} onChange={e => setValues({ sales: e.target.value, cash })}/>
      <Field label="Cash received (₹)" type="number" min="0" max={sales} step="0.01" required placeholder="0.00"
        value={cash} onChange={e => setValues({ sales, cash: e.target.value })}/>
      {upi < 0 ? <p role="alert" className="text-red-700">Cash cannot exceed total sales.</p> :
        <div className="flex justify-between rounded-xl bg-teal-50 p-3 text-teal-900">UPI received<strong>{money(upi)}</strong></div>}
      <p className="text-xs font-normal text-slate-600">Summary only. Stock stays unchanged and profit uses estimated item costs.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button type="submit" disabled={upi < 0}>{existing ? "Update sales" : "Save sales"}</Button>
      </div>
    </form>
  </Modal>;
}

function SalesSplit({ rows, sales }: { rows: RetailDay[]; sales: number }) {
  const cash = sumMoney(rows.map(row => row.cash));
  const upi = sumMoney(rows.map(row => row.upi));
  const share = sales ? cash / sales : 0;
  return <section className={dashboard.panel}>
    <h2>Sales by payment method</h2>
    <div className={styles.bar} aria-hidden="true">
      <span style={{ width: share * 100 + "%" }}/>
      <span style={{ width: sales ? (1 - share) * 100 + "%" : 0 }}/>
    </div>
    <dl className={layout.accounts}>
      {[{ label: "Cash", icon: Banknote, value: cash, color: "#007566" },
        { label: "UPI", icon: Smartphone, value: upi, color: "#245bc3" }].map(({label, icon: Icon, value, color}) =>
        <div key={label}>
          <dt><span style={{ color, backgroundColor: color + "10" }}><Icon size={20}/></span>
            <div>{label}<small>{percent(sales ? value / sales : null)}</small></div>
          </dt>
          <dd>{money(value)}</dd>
        </div>)}
      <div><dt>Total sales</dt><dd>{money(sales)}</dd></div>
    </dl>
  </section>;
}

export function Retail() {
  const { retail } = useBusinessPeriod();
  const { salesThrough } = useActivity();
  const { entryDate, start, today } = useRange();
  const { rows } = useRetailDays();
  const [editor, setEditor] = useState("");
  const [message, setMessage] = useState<{ text: string; period: string }>();
  const transfers = salesThrough.filter(row => row.customer === "shop" && !row.order && !row.reversed);
  const due = sumMoney(transfers.map(balance));
  return (
    <main className={`container-width ${dashboard.dashboard} ${styles.retail}`}>
      <DashboardSummary title="Dashboard" subtitle="Retail shop summary" totals={retail}/>
      {rows.some(row => row.estimated) && <p className={dashboard.note}>
        Estimated profit · Some daily totals have no product breakdown. Demo costs use 75% of those sales.
      </p>}
      <section className={layout.actions}>
        <h2>Quick actions</h2>
        <div className={styles.shortcuts}>
          <Button onClick={() => setEditor(entryDate)} disabled={start > today}><Plus size={18}/>Daily sales</Button>
          {shortcuts.map(({ name, href, icon: Icon }) =>
            <Link className="button secondary" key={href} href={href}><Icon size={18}/>{name}</Link>)}
        </div>
        {start > today && <p className={dashboard.note}>Select a past or current date to record sales.</p>}
        {message?.period === entryDate && <p className="mt-3 text-sm text-teal-800" role="status">{message.text}</p>}
      </section>
      <div className={layout.panels}>
        <ProfitBreakdown totals={retail}/>
        <SalesSplit rows={rows} sales={retail.sales}/>
      </div>
      {due > 0 && <Link className={styles.due} href={`/retail/suppliers?detail=${ownDistributionId}`}>
        Due to Own Distribution <strong>{money(due)} →</strong>
      </Link>}
      <section className={`${dashboard.panel} mt-4`}>
        <h2>Recent daily sales</h2>
        {!rows.length ? <p className={dashboard.note}>No sales recorded in this period.</p> :
          <ul className="mt-2 divide-y divide-slate-100">
            {rows.slice(0, 5).map(row =>
              <li key={row.date} className={styles.day}>
                <div><strong>{formatDate(row.date)}</strong>
                  <small>Cash {money(row.cash)} · UPI {money(row.upi)}</small>
                </div>
                <strong>{money(row.sales)}</strong>
                <Button variant="icon" aria-label={`Edit sales for ${formatDate(row.date)}`} onClick={() => setEditor(row.date)}>
                  <Pencil size={16}/>
                </Button>
              </li>)}
          </ul>}
      </section>
      {editor && <DailyEntry initialDate={editor} close={() => setEditor("")} onSaved={text => {
        setEditor("");
        setMessage({ text, period: entryDate });
      }}/>}
    </main>
  );
}
