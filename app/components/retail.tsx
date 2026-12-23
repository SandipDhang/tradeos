"use client";

import { useBusinessPeriod } from "./activity";
import { DashboardSummary } from "./dashboard-summary";
import styles from "./dashboard.module.css";

export function Retail() {
  const { retail } = useBusinessPeriod();
  return (
    <main className={`container-width ${styles.dashboard}`}>
      <DashboardSummary title="Dashboard" subtitle="Retail shop summary"
        totals={retail} />
    </main>
  );
}
