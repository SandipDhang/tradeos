"use client";

import Link from "next/link";
import { useInventory } from "./mock-inventory";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Boxes } from "lucide-react";
import { money, percent, periods } from "../financials";
import { DashboardSummary } from "./dashboard-summary";
import { QuickActions } from "./quick-actions";
import dashboard from "./dashboard.module.css";
import styles from "./distribution.module.css";

const balances: Record<string, { collect: number; pay: number; stock: number }> = {
  "December 2026": { collect: 42500, pay: 28600, stock: 143000 },
  "November 2026": { collect: 38600, pay: 25400, stock: 138000 },
  "October 2026": { collect: 31700, pay: 29300, stock: 134000 },
};

export function Distribution() {
  const [month, setMonth] = useState(0);
  const { distribution, label } = periods[month];
  const { sales, cost, expenses, profit, margin } = distribution;
  const { total } = useInventory();
  const { collect, pay, stock } = balances[label];
  const accounts = [
    { label: "To collect", detail: "Customer dues", value: collect, icon: ArrowDownLeft, color: "#007565" },
    { label: "To pay", detail: "Supplier bills", value: pay, icon: ArrowUpRight, color: "#ae510e" },
    { label: "Stock value", detail: "Inventory at cost", value: month === 0 ? total : stock, icon: Boxes, color: "#185bcb" },
  ];

  return (
    <main className={`container-width ${dashboard.dashboard}`}>
      <DashboardSummary title="Dashboard" subtitle="Wholesale business summary"
        month={month} setMonth={setMonth} totals={distribution} />
      <QuickActions month={label} key={label} />
      <div className={styles.panels}>
        <section className={dashboard.panel}>
          <h2>Profit breakdown</h2>
          <dl className={styles.breakdown}>
            {[
              ["Sales", money(sales)],
              ["Cost of goods sold", "−" + money(cost)],
              ["Gross profit", money(sales - cost)],
              ["Expenses", "−" + money(expenses)],
              ["Net profit", money(profit)],
            ].map(([name, value]) => (
              <div key={name}>
                <dt>{name}{name === "Net profit" && <span>{percent(margin)} margin</span>}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={dashboard.panel}>
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2>Outstanding &amp; stock</h2>
            <Link className="text-sm font-medium text-blue-700 hover:underline py-2" href="/distribution/inventory">
              Inventory →
            </Link>
          </div>
          <dl className={styles.accounts}>
            {accounts.map(({ label, detail, value, icon: Icon, color }) => (
              <div key={label}>
                <dt>
                  <span style={{ color, backgroundColor: color + "10" }}><Icon size={20} aria-hidden /></span>
                  <div>{label}<small>{detail}</small></div>
                </dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
