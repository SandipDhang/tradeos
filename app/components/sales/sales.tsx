"use client";
import { useAccess } from "../access";
import { RecordLink } from "../record-link";
import { useActivity } from "../activity";

import { useState } from "react";
import { ArrowDownLeft, ClipboardList, Eye, ShoppingCart, Wallet } from "lucide-react";
import { money } from "../../financials";
import { RecordsHeader, RecordsToolbar } from "../records";
import { Button } from "../ui";
import styles from "../records.module.css";
import { round } from "../purchases/store";
import { SaleForm, type Entry } from "./form";
import { balance, status, total, useSales, type Sale } from "./store";

const tones = {
  Paid: "bg-emerald-50 text-emerald-800", Partial: "bg-amber-50 text-amber-900",
  Unpaid: "bg-red-50 text-red-800", Order: "bg-blue-50 text-blue-800", Reversed: "bg-slate-100 text-slate-600",
};
const dateLabel = (date: string) => new Date(date + "T12:00:00").toLocaleDateString("en-GB",
  { day: "numeric", month: "short", year: "numeric" });

export function Sales() {
  const {can} = useAccess();
  const { name } = useSales();
  const { sales: rows } = useActivity();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [entry, setEntry] = useState<Entry | null>(null);
  const [message, setMessage] = useState("");
  const posted = rows.filter(row => !row.order && !row.reversed);
  const sum = (get: (sale: Sale) => number) => money(round(posted.reduce((n, row) => n + get(row), 0)));
  const visible = rows.filter(row => (filter === "all" || filter === status(row)) &&
    [row.ref, name(row.customer), row.fromOrder].some(text => text?.toLowerCase().includes(query.trim().toLowerCase())));
  function reset() { setQuery(""); setFilter("all"); }
  return <main className={`container-width ${styles.page}`}>
    <RecordsHeader allowAdd={can("Sales","Create direct sale")} title="Sales" addLabel="New sale" onAdd={() => setEntry("sale")}
      secondary={can("Sales","Create sales order") && <Button variant="secondary" onClick={() => setEntry("order")}><ClipboardList size={17}/>New order</Button>}
      summary={[
        { label: "Sales", value: sum(row => total(row.items)), icon: ShoppingCart },
        { label: "Received", value: sum(row => row.received), icon: Wallet },
        { label: "To collect", value: sum(balance), icon: ArrowDownLeft },
      ]} />
    <section className={styles.panel} aria-label="Sales list">
      <RecordsToolbar searchLabel="Search sales" placeholder="Customer or reference"
        query={query} setQuery={setQuery} filterLabel="Sale status" filter={filter} setFilter={setFilter}
        options={{ all: "Sales & orders", Order: "Orders", Paid: "Paid", Partial: "Partial", Unpaid: "Unpaid", Reversed: "Reversed" }} />
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {visible.length ? <table className={styles.table} aria-label="Distribution sales">
        <thead><tr>{["Customer", "Total", "Received", "To collect", "Status", "View"].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{visible.map(row => (
          <tr key={row.ref}>
            <th scope="row">{typeof row.customer === "number" ? <RecordLink section="customers" id={row.customer}>{name(row.customer)}</RecordLink> : name(row.customer)}
              <small><RecordLink section="sales" id={row.ref}>{row.ref}</RecordLink> · {dateLabel(row.date)}</small></th>
            <td data-label="Total">{money(total(row.items))}</td>
            <td data-label="Received">{row.order || row.reversed ? "—" : money(row.received)}</td>
            <td data-label="To collect" className="font-semibold">{row.order || row.reversed ? "—" : money(balance(row))}</td>
            <td data-label="Status"><span className={`rounded-full px-2 py-1 text-xs ${tones[status(row)]}`}>{status(row)}</span></td>
            <td><RecordLink section="sales" id={row.ref} view={`View ${row.ref}`}><Eye size={17}/></RecordLink></td>
          </tr>
        ))}</tbody>
      </table> : <div className="p-8 text-center">
        <p className="mb-4">No sales or orders match your search.</p>
        <Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    {entry && <SaleForm entry={entry} close={() => setEntry(null)} onSaved={text => {
      setMessage(text);
      reset();
      setEntry(null);
    }} />}
  </main>;
}
