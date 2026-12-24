"use client";

import { useRetailDays } from "./retail-days";
import { useBusinessPeriod } from "./activity";
import { DashboardSummary } from "./dashboard-summary";
import { financialRows, type Period } from "../financials";
import { ShareChart } from "./dashboard";
import styles from "./dashboard.module.css";

function BusinessBreakdown({ period }: { period: Period }) {
  const distribution = financialRows(period.distribution);
  const retail = financialRows(period.retail);
  return (
    <section className={styles.panel}>
      <h2>Business breakdown</h2>
      <table className={styles.table} aria-label={`Business breakdown for ${period.label}`}>
        <thead>
          <tr><th scope="col">Metric</th><th scope="col">Distribution</th><th scope="col">Retail</th><th scope="col">Total</th></tr>
        </thead>
        <tbody>
          {financialRows(period.combined).map(([label, total], i) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{distribution[i][1]}</td>
              <td>{retail[i][1]}</td>
              <td>{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Overview() {
  const period = useBusinessPeriod();
  const { rows } = useRetailDays();
  const { combined, retail } = period;

  return (
    <main className={`container-width ${styles.dashboard}`}>
      <DashboardSummary title="Overview" subtitle="Distribution and Retail combined"
        totals={combined} />
      {rows.some(row => row.estimated) && <p className={styles.note}>
        Combined profit includes estimated costs for Retail sales without a product breakdown.
      </p>}
      <div className={styles.details}>
        <BusinessBreakdown period={period} />
        <ShareChart title="Share of sales" parts={[
          { label: "Distribution", amount: combined.sales - retail.sales, color: "#155ee3" },
          { label: "Retail", amount: retail.sales, color: "#0c9785" },
        ]} />
      </div>
      <p className={styles.note}>Net profit = sales − cost of goods sold − expenses. Internal transfers are excluded.</p>
    </main>
  );
}
