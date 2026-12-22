"use client";

import { useState } from "react";
import { periods } from "../financials";
import { DashboardSummary } from "./dashboard-summary";
import styles from "./dashboard.module.css";

export function Retail() {
  const [month, setMonth] = useState(0);
  return (
    <main className={`container-width ${styles.dashboard}`}>
      <DashboardSummary title="Dashboard" subtitle="Retail shop summary"
        month={month} setMonth={setMonth} totals={periods[month].retail} />
    </main>
  );
}
