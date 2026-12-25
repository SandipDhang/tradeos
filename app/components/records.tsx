import type { ReactNode } from "react";
import { Plus, Search, type LucideIcon } from "lucide-react";
import { Button } from "./ui";
import styles from "./records.module.css";

export function RecordsHeader({ allowAdd=true,title, addLabel, onAdd, secondary, summary }: {
  allowAdd?: boolean; secondary?: ReactNode;
  title: string;
  addLabel: string;
  onAdd: () => void;
  summary: { label: string; value: string | number; icon: LucideIcon }[];
}) {
  return <>
    <div className={styles.heading}>
      <h1>{title}</h1>
      <div className="flex flex-wrap gap-2">
        {secondary}
        {allowAdd && <Button onClick={onAdd}><Plus size={18} aria-hidden />{addLabel}</Button>}
      </div>
    </div>
    <Stats summary={summary} />
  </>;
}

export function Stats({ summary }: { summary: { label: string; value: string | number; icon: LucideIcon }[] }) {
  return <dl className={styles.summary}>
      {summary.map(({ label, value, icon: Icon }) => (
        <div key={label}>
          <dt><Icon size={18} aria-hidden />{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>;
}

export function RecordsToolbar({ searchLabel, placeholder, query, setQuery, filterLabel, filter, setFilter, options }: {
  searchLabel: string; placeholder: string; query: string; setQuery: (value: string) => void;
  filterLabel: string; filter: string; setFilter: (value: string) => void;
  options: Record<string, string>;
}) {
  return <div className={styles.toolbar}>
    <label className="input-wrap">
      <Search size={18} aria-hidden />
      <input type="search" aria-label={searchLabel} placeholder={placeholder}
        value={query} onChange={e => setQuery(e.target.value)} />
    </label>
    <select aria-label={filterLabel} value={filter} onChange={e => setFilter(e.target.value)}>
      {Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </div>;
}
