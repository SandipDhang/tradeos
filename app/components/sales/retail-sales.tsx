"use client";
import { useAccess } from "../access";

import { useState } from "react";
import { Banknote, Pencil, ShoppingCart, Smartphone } from "lucide-react";
import { money } from "../../financials";
import { formatDate, useRange } from "../date-range";
import { useRetailStock } from "../inventory/retail-stock";
import { RecordsHeader, RecordsToolbar } from "../records";
import styles from "../records.module.css";
import { useRetailDays, type RetailDay } from "../retail-days";
import { sumMoney } from "../settlements";
import { Button } from "../ui";
import { DailyEntry } from "./daily-entry";

function breakdown(day: RetailDay) {
  return !day.estimated ? "Complete" : day.items.length ? "Partial" : "Total only";
}

export function RetailSales() {
  const {can} = useAccess();
  const { rows } = useRetailDays();
  const { entryDate } = useRange();
  const { products } = useRetailStock();
  const [editor, setEditor] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const search = query.trim().toLowerCase();
  const names = new Map(products.map(product => [product.sku, product.name]));
  const visible = rows.filter(day =>
    (filter === "all" || breakdown(day) === filter) &&
    [day.date, formatDate(day.date), ...day.items.map(item => names.get(item.sku) ?? item.sku)]
      .some(value => value.toLowerCase().includes(search)));
  const sum = (key: "sales" | "cash" | "upi") => money(sumMoney(rows.map(row => row[key])));
  function reset() { setQuery(""); setFilter("all"); }
  return <main className={`container-width ${styles.page}`}>
    <RecordsHeader allowAdd={can("Sales","Record daily sales")} title="Sales" addLabel="Daily sales" onAdd={() => setEditor(entryDate)} summary={[
      { label: "Total sales", value: sum("sales"), icon: ShoppingCart },
      { label: "Cash", value: sum("cash"), icon: Banknote },
      { label: "UPI", value: sum("upi"), icon: Smartphone },
    ]}/>
    <section className={styles.panel} aria-label="Daily sales">
      <RecordsToolbar searchLabel="Search sales" placeholder="Date or product" query={query} setQuery={setQuery}
        filterLabel="Product breakdown" filter={filter} setFilter={setFilter}
        options={{ all: "All sales", "Total only": "Total only", Partial: "Partial", Complete: "Complete" }}/>
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {rows.some(day => day.estimated) && <p className="px-5 pb-3 text-sm text-slate-600">
        Only listed items reduce stock. Profit is estimated for sales without item details.
      </p>}
      {visible.length ? <table className={styles.table} aria-label="Retail sales">
        <thead><tr>{["Date", "Cash", "UPI", "Total sales", "Breakdown", "Edit"].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{visible.map(day => <tr key={day.date}>
          <th scope="row">{formatDate(day.date)}</th>
          <td data-label="Cash">{money(day.cash)}</td>
          <td data-label="UPI">{money(day.upi)}</td>
          <td data-label="Total sales" className="font-semibold">{money(day.sales)}</td>
          <td data-label="Breakdown"><span className={`rounded-full px-2 py-1 text-xs ${!day.estimated
            ? "bg-emerald-50 text-emerald-800" : day.items.length ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-700"}`}>
            {breakdown(day)}</span></td>
          <td>{can("Sales","Edit daily sales") && <Button variant="icon" aria-label={`Edit sales for ${formatDate(day.date)}`}
            onClick={() => setEditor(day.date)}><Pencil size={16}/></Button>}</td>
        </tr>)}</tbody>
      </table> : <div className="p-8 text-center">
        <p className="mb-4">{rows.length ? "No matching sales." : "No sales recorded in this period."}</p>
        {rows.length > 0 && <Button variant="secondary" onClick={reset}>Clear filters</Button>}
      </div>}
    </section>
    {editor && <DailyEntry initialDate={editor} close={() => setEditor("")} onSaved={text => {
      setEditor(""); setMessage(text); reset();
    }}/>}
  </main>;
}
