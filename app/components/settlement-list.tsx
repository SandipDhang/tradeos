"use client";
import { useAccess } from "./access";
import { RecordLink } from "./record-link";
import { formatDate } from "./date-range";
import type { Allocation } from "./settlements";

import { useState, type ComponentType } from "react";
import { ArrowDownLeft, ArrowUpRight, Eye, ShoppingBag, ShoppingCart, Wallet } from "lucide-react";
import { money } from "../financials";
import { Modal } from "./modal";
import { round } from "./purchases/store";
import { RecordsHeader, RecordsToolbar } from "./records";
import styles from "./records.module.css";
import { Button } from "./ui";

type Row = {
  contact?: number;
  allocations: Allocation[]; ref: string; party: string; date: string; amount: number; method: string;
  note: string; reference?: string; review?: string;
};

function Details({ row, payment, retail, close }: { row: Row; retail: boolean; payment: boolean; close: () => void }) {
  return <Modal title={`${payment ? "Payment" : "Receipt"} ${row.ref}`} onDismiss={close}>
    <p className={`mb-4 text-2xl font-semibold ${retail ? "text-teal-700" : "text-blue-700"}`}>{money(row.amount)}</p>
    <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm">
      {Object.entries({
        [payment ? "Paid for" : "Received from"]: row.party,
        Date: formatDate(row.date),
        "Payment method": row.method,
        [payment ? "Invoice" : "Received for"]: payment ? row.reference : row.reference ? `Sale ${row.reference}` : "Other payment",
        Review: row.review,
        Note: row.note,
      }).map(([label, value]) => value && <div key={label} className="flex justify-between gap-4">
        <dt className="shrink-0 text-slate-600">{label}</dt>
        <dd className="text-right font-medium wrap-anywhere">{value}</dd>
      </div>)}
    </dl>
    {!!row.allocations.length && <div className="mt-4 grid gap-2 text-sm">
      <strong>Invoice breakdown</strong>
      {row.allocations.map(part => <div className="flex justify-between gap-3" key={part.key}>
        <RecordLink retail={retail} section={payment ? "purchases" : "sales"} id={part.key}>{part.reference}</RecordLink>
        <span>{money(part.amount)}</span>
      </div>)}
    </div>}
  </Modal>;
}

export function SettlementList({ rows, payment = false, retail = false, Form }: {
  rows: Row[]; payment?: boolean; retail?: boolean;
  Form: ComponentType<{ retail?: boolean; close: () => void; onSaved: (text: string) => void }>;
}) {
  const {can} = useAccess();
  const title = payment ? "Payments" : "Receipts";
  const tone = retail ? "bg-teal-50 text-teal-800" : "bg-blue-50 text-blue-800";
  const plural = title.toLowerCase();
  const [dialog, setDialog] = useState<Row | "new" | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const linked = rows.reduce((sum, row) => row.reference ? sum + row.amount : sum, 0);
  const search = query.trim().toLowerCase();
  const visible = rows.filter(row =>
    (filter === "all" || filter === (row.reference ? "linked" : "other")) &&
    [row.ref, row.party, row.reference, row.method, row.note].some(text => text?.toLowerCase().includes(search))
  );
  function reset() { setQuery(""); setFilter("all"); }
  return <main className={`container-width ${styles.page}`}>
    <RecordsHeader allowAdd={payment?can(title,"Pay supplier")||can(title,"Record expense"):can(title,"Collect payment")||can(title,"Other receipt")} title={title} addLabel={payment ? "New payment" : "New receipt"} onAdd={() => setDialog("new")} summary={[
      { label: payment ? "Paid" : "Received", value: money(round(total)), icon: payment ? ArrowUpRight : ArrowDownLeft },
      { label: payment ? "Suppliers" : "From sales", value: money(round(linked)), icon: payment ? ShoppingBag : ShoppingCart },
      { label: payment ? "Expenses" : "Other", value: money(round(total - linked)), icon: Wallet },
    ]} />
    <section className={styles.panel} aria-label={title}>
      <RecordsToolbar searchLabel={`Search ${plural}`} placeholder="Name or reference" query={query} setQuery={setQuery}
        filterLabel={`Filter ${plural}`} filter={filter} setFilter={setFilter}
        options={{ all: `All ${plural}`, linked: payment ? "Supplier payments" : "Against sales",
          other: payment ? "Expenses" : "Other payments" }} />
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {visible.length ? <table className={styles.table} aria-label={`${retail ? "Retail" : "Distribution"} ${plural}`}>
        <thead><tr>{[payment ? "Paid for" : "Received from", "Type", "Reference", "Method", "Amount", "View"].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{visible.map(row => (
          <tr key={row.ref}>
            <th scope="row">{row.contact ? <RecordLink retail={retail} section={payment ? "suppliers" : "customers"} id={row.contact}>{row.party}</RecordLink> : row.party}<small>{row.ref} · {formatDate(row.date)}</small>
              {row.review && <span className="text-xs text-amber-800">Review invoice</span>}</th>
            <td data-label="Type"><span className={`rounded-full px-2 py-1 text-xs font-medium ${row.reference ? tone : "bg-slate-100 text-slate-700"}`}>{row.reference ? (payment ? "Supplier" : "Sale") : (payment ? "Expense" : "Other")}</span></td>
            <td data-label="Reference">{row.allocations.length ? row.allocations.map(part =>
              <div key={part.key}><RecordLink retail={retail} section={payment ? "purchases" : "sales"} id={part.key}>{part.reference}</RecordLink></div>) : "—"}</td>
            <td data-label="Method">{row.method}</td>
            <td data-label="Amount">{money(row.amount)}</td>
            <td><Button variant="icon" aria-label={`View ${row.ref}`} onClick={() => setDialog(row)}><Eye size={17}/></Button></td>
          </tr>
        ))}</tbody>
      </table> : <div className="p-8 text-center">
        <p className="mb-4">No {plural} match your search or filter.</p>
        <Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    {dialog === "new" ? <Form retail={retail} close={() => setDialog(null)} onSaved={text => {
      setMessage(text);
      reset();
      setDialog(null);
    }} /> : dialog && <Details retail={retail} row={dialog} payment={payment} close={() => setDialog(null)} />}
  </main>;
}
