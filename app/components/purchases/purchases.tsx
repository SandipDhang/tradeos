"use client";
import { RecordLink } from "../record-link";
import { useActivity } from "../activity";

import { useState } from "react";
import { ArrowUpRight, Eye, ShoppingBag, Wallet } from "lucide-react";
import { money } from "../../financials";
import { RecordsHeader, RecordsToolbar } from "../records";
import { Button } from "../ui";
import styles from "../records.module.css";
import { billKey } from "../payments/ledger";
import { PurchaseForm } from "./form";
import { amount, due, round, status, usePurchases, type Purchase } from "./store";

function dateLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const tones = { Paid: "bg-emerald-50 text-emerald-800", Partial: "bg-amber-50 text-amber-900", Unpaid: "bg-red-50 text-red-800" };

export function Purchases() {
  const { supplierName } = usePurchases();
  const { purchases: bills } = useActivity();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const rows = bills.filter(bill =>
    [supplierName(bill.supplier), bill.invoice].some(value => value.toLowerCase().includes(query.trim().toLowerCase())) &&
    (filter === "all" || filter === status(bill) || (filter === "review" && bill.billed !== amount(bill.items)))
  );
  const sum = (value: (bill: Purchase) => number) => money(round(bills.reduce((total, bill) => total + value(bill), 0)));
  function reset() { setQuery(""); setFilter("all"); }
  return <main className={`container-width ${styles.page}`}>
    <RecordsHeader title="Purchases" addLabel="New purchase" onAdd={() => setAdding(true)} summary={[
      { label: "Purchases", value: sum(b => amount(b.items)), icon: ShoppingBag },
      { label: "Paid", value: sum(b => b.paid), icon: Wallet },
      { label: "To pay", value: sum(due), icon: ArrowUpRight },
    ]} />
    <section className={styles.panel} aria-label="Purchase list">
      <RecordsToolbar searchLabel="Search purchases" placeholder="Supplier or invoice"
        query={query} setQuery={setQuery} filterLabel="Payment status" filter={filter} setFilter={setFilter}
        options={{ all: "All purchases", Paid: "Paid", Partial: "Partial", Unpaid: "Unpaid", review: "Needs review" }} />
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {rows.length ? <table className={styles.table} aria-label="Distribution purchases">
        <thead><tr>{["Supplier", "Actual total", "Paid", "To pay", "Status", "View"].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{rows.map(bill => (
          <tr key={JSON.stringify([bill.supplier, bill.invoice])}>
            <th scope="row"><RecordLink section="suppliers" id={bill.supplier}>{supplierName(bill.supplier)}</RecordLink>
              <small><RecordLink section="purchases" id={billKey(bill)}>{bill.invoice}</RecordLink> · {dateLabel(bill.date)}</small>
              {bill.billed !== amount(bill.items) && <span className="text-xs text-amber-800">Review invoice</span>}
            </th>
            <td data-label="Actual total">{money(amount(bill.items))}</td>
            <td data-label="Paid">{money(bill.paid)}</td>
            <td data-label="To pay" className="font-semibold">{money(due(bill))}</td>
            <td data-label="Status"><span className={`rounded-full px-2 py-1 text-xs ${tones[status(bill)]}`}>{status(bill)}</span></td>
            <td><RecordLink section="purchases" id={billKey(bill)} view={`View ${bill.invoice}`}><Eye size={17}/></RecordLink></td>
          </tr>
        ))}</tbody>
      </table> : <div className="p-8 text-center">
        <p className="mb-4">No purchases match your search or filter.</p>
        <Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    {adding && <PurchaseForm onDismiss={() => setAdding(false)} onSaved={invoice => {
      setMessage(`Purchase ${invoice} saved. Stock and supplier balance updated.`);
      reset();
      setAdding(false);
    }} />}
  </main>;
}
