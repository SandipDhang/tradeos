import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./records.module.css";

export function DetailShell({ section, title, subtitle, actions, children, retail = false }: {
  retail?: boolean; section: string; title: string; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode;
}) {
  return <main className={`container-width ${styles.page}`}>
    <Link href={`/${retail ? "retail" : "distribution"}/${section.toLowerCase()}`} className="inline-flex items-center gap-2 py-2 text-sm font-medium text-[var(--blue)]">
      <ArrowLeft size={16}/>{section}
    </Link>
    <div className={styles.heading}>
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
    {children}
  </main>;
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className={`${styles.panel} mb-5 overflow-hidden text-sm`}>
    <h2 className="px-5 py-4 text-base font-semibold">{title}</h2>
    {children}
  </section>;
}

export function DetailRow({ left, right }: { left: ReactNode; right: ReactNode }) {
  return <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
    <div>{left}</div><div className="text-right font-semibold [overflow-wrap:normal] shrink-0 max-w-[65%]">{right}</div>
  </div>;
}
