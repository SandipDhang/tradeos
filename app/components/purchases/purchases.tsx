"use client";
import { useAccess } from "../access";
import { RecordLink } from "../record-link";
import { usePurchaseBook } from "./retail-store";
import { ownDistributionId } from "../mock-contacts";

import { useState } from "react";
import { ArrowUpRight, Eye, ShoppingBag, Wallet } from "lucide-react";
import { money } from "../../financials";
import { RecordsHeader, RecordsToolbar } from "../records";
import { Button } from "../ui";
import styles from "../records.module.css";
import { billKey } from "../payments/ledger";
import { OrderList } from "./orders";
import { PurchaseForm } from "./form";
import { actual, due, round, status, type Purchase } from "./store";

function dateLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const tones = { Paid: "bg-emerald-50 text-emerald-800", Partial: "bg-amber-50 text-amber-900", Unpaid: "bg-red-50 text-red-800" };

export function Purchases({ retail = false }: { retail?: boolean }) {
  const {can} = useAccess();
  const { supplierName, visible: bills } = usePurchaseBook(retail);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const rows = bills.filter(bill =>
    [supplierName(bill.supplier), bill.invoice].some(value => value.toLowerCase().includes(query.trim().toLowerCase())) &&
    (filter === "all" || filter === status(bill) || (filter === "linked" && bill.supplier === ownDistributionId) || (filter === "review" && bill.billed !== actual(bill)))
  );
  const sum = (value: (bill: Purchase) => number) => money(round(bills.reduce((total, bill) => total + value(bill), 0)));
  function reset() { setQuery(""); setFilter("all"); }
  return <main className={`container-width ${styles.page}`}>
    <RecordsHeader allowAdd={can("Purchases",retail?"Create purchase":"Create purchase order")} title="Purchases" addLabel={retail?"New purchase":"New purchase order"} onAdd={() => setAdding(true)} summary={[
      { label: "Purchases", value: sum(actual), icon: ShoppingBag },
      { label: "Paid", value: sum(b => b.paid), icon: Wallet },
      { label: "To pay", value: sum(due), icon: ArrowUpRight },
    ]} />
    {!retail && <OrderList/>}
    <section className={styles.panel} aria-label="Purchase list">
      <RecordsToolbar searchLabel="Search purchases" placeholder="Supplier or invoice"
        query={query} setQuery={setQuery} filterLabel="Payment status" filter={filter} setFilter={setFilter}
        options={{ all: "All purchases", Paid: "Paid", Partial: "Partial", Unpaid: "Unpaid", review: "Needs review",
          ...(retail ? { linked: "From Distribution" } : {}) }} />
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {rows.length ? <table className={styles.table} aria-label={retail ? "Retail purchases" : "Distribution purchases"}>
        <thead><tr>{["Supplier", "Actual total", "Paid", "To pay", "Status", "View"].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{rows.map(bill => (
          <tr key={JSON.stringify([bill.supplier, bill.invoice])}>
            <th scope="row"><RecordLink retail={retail} section="suppliers" id={bill.supplier}>{supplierName(bill.supplier)}</RecordLink>
              <small><RecordLink retail={retail} section="purchases" id={billKey(bill)}>{bill.invoice}</RecordLink> · {dateLabel(bill.date)}</small>
              {bill.billed !== actual(bill) && <span className="text-xs text-amber-800">Review invoice</span>}
            </th>
            <td data-label="Actual total">{money(actual(bill))}</td>
            <td data-label="Paid">{money(bill.paid)}</td>
            <td data-label="To pay" className="font-semibold">{money(due(bill))}</td>
            <td data-label="Status"><span className={`rounded-full px-2 py-1 text-xs ${tones[status(bill)]}`}>{status(bill)}</span></td>
            <td><RecordLink retail={retail} section="purchases" id={billKey(bill)} view={`View ${bill.invoice}`}><Eye size={17}/></RecordLink></td>
          </tr>
        ))}</tbody>
      </table> : <div className="p-8 text-center">
        <p className="mb-4">No purchases match your search or filter.</p>
        <Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    {adding && <PurchaseForm retail={retail} onDismiss={() => setAdding(false)} onSaved={invoice => {
      setMessage(retail ? `Purchase ${invoice} saved. Stock and supplier balance updated.` : `Order ${invoice} saved.`);
      reset();
      setAdding(false);
    }} />}
  </main>;
}
