"use client";
import { useAccess } from "./access";

import { ownDistributionId } from "./mock-contacts";
import Link from "next/link";
import { useState } from "react";
import { Banknote, Boxes, Pencil, Plus, ShoppingBag, Smartphone, Wallet } from "lucide-react";
import { money, percent } from "../financials";
import { useActivity, useBusinessPeriod } from "./activity";
import { DashboardSummary } from "./dashboard-summary";
import { formatDate, useRange } from "./date-range";
import { DailyEntry } from "./sales/daily-entry";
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
  const {can} = useAccess();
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
        Estimated profit · Demo costs use 75% of sales without item details.
      </p>}
      <section className={layout.actions}>
        <h2>Quick actions</h2>
        <div className={styles.shortcuts}>
          {can("Sales","Record daily sales") && <Button onClick={() => setEditor(entryDate)} disabled={start > today}><Plus size={18}/>Daily sales</Button>}
          {shortcuts.filter(s=>can(s.name)).map(({ name, href, icon: Icon }) =>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>Recent daily sales</h2>
          <Link href="/retail/sales" className="text-sm font-semibold text-teal-800">View all sales →</Link>
        </div>
        {!rows.length ? <p className={dashboard.note}>No sales recorded in this period.</p> :
          <ul className="mt-2 divide-y divide-slate-100">
            {rows.slice(0, 5).map(row =>
              <li key={row.date} className={styles.day}>
                <div><strong>{formatDate(row.date)}</strong>
                  <small>Cash {money(row.cash)} · UPI {money(row.upi)}</small>
                </div>
                <strong>{money(row.sales)}</strong>
                {can("Sales","Edit daily sales") && <Button variant="icon" aria-label={`Edit sales for ${formatDate(row.date)}`} onClick={() => setEditor(row.date)}>
                  <Pencil size={16}/>
                </Button>}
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
