import { IndianRupee, ShoppingBag, ReceiptText, TrendingUp } from "lucide-react";
import { periods, type Period } from "../financials";
import { MonthPicker, StatCard } from "./dashboard";
import { SectionBack } from "./section-back";
import styles from "./dashboard.module.css";

type SummaryProps = {
  title: string;
  subtitle: string;
  month: number;
  setMonth: (month: number) => void;
  totals: Period["combined"];
};

export function DashboardSummary({ title, subtitle, month, setMonth, totals }: SummaryProps) {
  return (
    <>
      {title === "Overview" && <SectionBack />}
      <div className={styles.heading}>
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <MonthPicker months={periods.map(p => p.label)} selected={month} onSelect={setMonth} />
      </div>
      <section aria-label="Monthly totals" aria-live="polite" className={styles.stats}>
        <StatCard label="Net profit" value={totals.profit} icon={TrendingUp} featured />
        <StatCard label="Sales" value={totals.sales} icon={IndianRupee} />
        <StatCard label="Purchases" value={totals.purchases} icon={ShoppingBag} />
        <StatCard label="Expenses" value={totals.expenses} icon={ReceiptText} />
      </section>
    </>
  );
}
