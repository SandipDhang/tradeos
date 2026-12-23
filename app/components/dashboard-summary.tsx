import { IndianRupee, ShoppingBag, ReceiptText, TrendingUp } from "lucide-react";
import { type Period } from "../financials";
import { RangePicker } from "./date-range";
import { StatCard } from "./dashboard";
import { SectionBack } from "./section-back";
import styles from "./dashboard.module.css";

type SummaryProps = {
  title: string;
  subtitle: string;
  totals: Period["combined"];
};

export function DashboardSummary({ title, subtitle, totals }: SummaryProps) {
  return (
    <>
      {title === "Overview" && <SectionBack />}
      <div className={styles.heading}>
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {title === "Overview" && <RangePicker />}
      </div>
      <section aria-label="Period totals" aria-live="polite" className={styles.stats}>
        <StatCard label="Net profit" value={totals.profit} icon={TrendingUp} featured />
        <StatCard label="Sales" value={totals.sales} icon={IndianRupee} />
        <StatCard label="Purchases" value={totals.purchases} icon={ShoppingBag} />
        <StatCard label="Expenses" value={totals.expenses} icon={ReceiptText} />
      </section>
    </>
  );
}
