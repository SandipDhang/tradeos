"use client";

import Link from "next/link";
import { useInventory } from "./mock-inventory";
import { useBusinessPeriod } from "./activity";
import { ArrowDownLeft, ArrowUpRight, Boxes } from "lucide-react";
import { ProfitBreakdown } from "./profit-breakdown";
import { money } from "../financials";
import { DashboardSummary } from "./dashboard-summary";
import { QuickActions } from "./quick-actions";
import dashboard from "./dashboard.module.css";
import styles from "./distribution.module.css";

export function Distribution() {
  const { distribution, label, unpaid, outstanding } = useBusinessPeriod();
  const { total } = useInventory();
  const accounts = [
    { label: "To collect", detail: "Customer dues", value: outstanding, icon: ArrowDownLeft, color: "#007565" },
    { label: "To pay", detail: "Supplier bills", value: unpaid, icon: ArrowUpRight, color: "#ae510e" },
    { label: "Stock value", detail: "Current inventory", value: total, icon: Boxes, color: "#185bcb" },
  ];

  return (
    <main className={`container-width ${dashboard.dashboard}`}>
      <DashboardSummary title="Dashboard" subtitle="Wholesale business summary"
        totals={distribution} />
      <QuickActions key={label} />
      <div className={styles.panels}>
        <ProfitBreakdown totals={distribution} />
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
