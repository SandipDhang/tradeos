import { type LucideIcon } from "lucide-react";
import { money } from "../financials";
import styles from "./dashboard.module.css";

type StatProps = { label: string; value: number; icon: LucideIcon; featured?: boolean };

export function StatCard({ label, value, icon: Icon, featured }: StatProps) {
  return (
    <div className={styles.stat} data-featured={featured}>
      <div><Icon size={18} aria-hidden />{label}</div>
      <strong>{money(value)}</strong>
    </div>
  );
}

type SplitProps = {
  title: string;
  parts: { label: string; amount: number; color: string }[];
};

export function ShareChart({ title, parts }: SplitProps) {
  const total = parts.reduce((sum, item) => sum + item.amount, 0);
  let end = 0;
  const stops = parts.map(({ amount, color }) => {
    const start = end;
    end += total ? amount / total * 100 : 0;
    return `${color} ${start}% ${end}%`;
  });
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      <div className={styles.ring} style={{ background: total ? `conic-gradient(${stops.join(",")})` : "#edf1f7" }}>
        <div><small>Total sales</small><strong>{money(total)}</strong></div>
      </div>
      {parts.map(({ label, amount, color }) => (
        <div key={label} className={styles.legend}>
          <span style={{ background: color }} />{label}
          <strong>{total ? (amount / total * 100).toFixed(1) + "%" : "—"}</strong>
        </div>
      ))}
    </section>
  );
}
