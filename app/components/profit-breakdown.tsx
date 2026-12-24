import { money, percent, type Period } from "../financials";
import dashboard from "./dashboard.module.css";
import styles from "./distribution.module.css";

export function ProfitBreakdown({ totals }: { totals: Period["distribution"] }) {
  const { sales, cost, expenses, profit, margin } = totals;
  return (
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
  );
}
