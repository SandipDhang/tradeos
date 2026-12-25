"use client";
import { useAccess } from "./access";

import Link from "next/link";
import { useRange } from "./date-range";
import { expiryStatus, useInventory } from "./mock-inventory";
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
  const { total, products } = useInventory();
  const { today } = useRange();
  const { can } = useAccess();
  const expiring = products.flatMap(p=>p.lots ?? []).filter(l=>expiryStatus(l.expiry,today)!=="In date");
  const expired = expiring.filter(l=>l.expiry<today).length;
  const accounts = [
    { label: "To collect", detail: "Customer dues", value: outstanding, icon: ArrowDownLeft, color: "#007565" },
    { label: "To pay", detail: "Supplier bills", value: unpaid, icon: ArrowUpRight, color: "#ae510e" },
    { label: "Stock value", detail: "Current inventory", value: total, icon: Boxes, color: "#185bcb" },
  ];

  return (
    <main className={`container-width ${dashboard.dashboard}`}>
      <DashboardSummary title="Dashboard" subtitle="Wholesale business summary"
        totals={distribution} />
      {!!expiring.length && can("Inventory") && <div className="mt-4 flex flex-wrap justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        <span>Stock expiry · {expired} expired · {expiring.length-expired} batches due within 30 days</span>
        <Link className="font-semibold underline" href={can("Reports")?"/distribution/reports?detail=expiry":"/distribution/inventory"}>Review stock</Link>
      </div>}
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
