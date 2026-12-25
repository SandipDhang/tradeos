"use client";
import { useAccess } from "./access";

import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, CheckCheck, ChevronRight } from "lucide-react";
import { money } from "../financials";
import { formatDate, RangePicker, useRange } from "./date-range";
import { billKey } from "./payments/ledger";
import { useRetailPurchases } from "./purchases/retail-store";
import { due, usePurchases } from "./purchases/store";
import { RecordsToolbar, Stats } from "./records";
import { balance, useSales } from "./sales/store";
import { SectionBack } from "./section-back";
import { sumMoney } from "./settlements";
import { Button } from "./ui";
import styles from "./records.module.css";

type Alert = {
  business: "Distribution" | "Retail";
  type: "collection" | "bill";
  date: string;
  name: string;
  reference: string;
  amount: number;
  key: string;
};

function useAlerts() {
  const { includes } = useRange();
  const { rows, name } = useSales();
  const distribution = usePurchases();
  const retail = useRetailPurchases();
  const [read, setRead] = useState<Set<string>>(new Set());

  // A linked sale appears once, as the shop's bill to Own Distribution.
  const alerts: Alert[] = rows.filter(sale => !sale.order && !sale.reversed && sale.customer !== "shop")
    .map(sale => ({
      business: "Distribution", type: "collection", date: sale.date, name: name(sale.customer),
      reference: sale.ref, amount: balance(sale), key: sale.ref,
    }));
  for (const business of ["Distribution", "Retail"] as const) {
    const book = business === "Retail" ? retail : distribution;
    for (const bill of book.bills) {
      alerts.push({
        business, type: "bill", date: bill.date, name: book.supplierName(bill.supplier),
        reference: bill.invoice, amount: due(bill), key: billKey(bill),
      });
    }
  }
  const items = alerts.filter(row => row.amount > 0 && includes(row.date))
    .sort((a,b) => a.date.localeCompare(b.date))
    .map(row => {
      const path = "/" + row.business.toLowerCase() + (row.type === "bill" ? "/purchases" : "/sales");
      const id = JSON.stringify([path,row.key,row.amount]);
      return { ...row, id, unread: !read.has(id), href: { pathname: path, query: { detail: row.key } } };
    });
  function markRead(ids: string[]) {
    setRead(previous => new Set([...previous, ...ids]));
  }
  return { items, markRead, unread: items.filter(item => item.unread).length };
}

const Context = createContext<ReturnType<typeof useAlerts> | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const alerts = useAlerts();
  return <Context.Provider value={alerts}>{children}</Context.Provider>;
}

export function NotificationCount() {
  const { unread } = useContext(Context)!;
  return unread ? <span className="count" aria-label={`${unread} unread`}>{unread}</span> : null;
}

export function Notifications() {
  const {can} = useAccess();
  const { items, markRead, unread } = useContext(Context)!;
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const search = query.trim().toLowerCase();
  const visible = items.filter(row =>
    (filter === "all" || row.type === filter || row.business === filter || (filter === "unread" && row.unread)) &&
    [row.name,row.reference,row.business].some(value => value.toLowerCase().includes(search)));
  const total = (type: Alert["type"]) => money(sumMoney(items.filter(row => row.type === type).map(row => row.amount)));

  return <main className={`container-width ${styles.page} max-w-5xl`}>
    <SectionBack />
    <div className={styles.heading}>
      <h1>Notifications</h1>
      <RangePicker />
    </div>
    <Stats summary={[
      { label: "Unread", value: unread, icon: Bell },
      { label: "To collect", value: total("collection"), icon: ArrowDownLeft },
      { label: "To pay", value: total("bill"), icon: ArrowUpRight },
    ]}/>
    <section className={styles.panel} aria-label="Open balances">
      <RecordsToolbar searchLabel="Search notifications" placeholder="Name or reference" query={query} setQuery={setQuery}
        filterLabel="Filter notifications" filter={filter} setFilter={setFilter}
        options={{ all:"All notifications", unread:"Unread", collection:"Collections", bill:"Bills to pay",
          Distribution:"Distribution", Retail:"Retail" }}/>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 text-sm sm:px-6">
        <p className="text-slate-600">Open balances by transaction date, oldest first.</p>
        {can("Notifications","Mark as read") && unread > 0 && <Button variant="secondary" onClick={() => markRead(items.map(item => item.id))}>
          <CheckCheck size={17}/>Mark all as read
        </Button>}
      </div>
      <ul>{visible.map(row => {
        const collect = row.type === "collection";
        const Icon = collect ? ArrowDownLeft : ArrowUpRight;
        return <li key={row.id} className="border-t border-slate-100">
          <Link href={row.href} onClick={() => {if(can("Notifications","Mark as read")) markRead([row.id]);}}
            className="flex items-center gap-3 px-3 py-4 hover:bg-slate-50 sm:gap-4 sm:px-6">
            <span className={`relative grid size-9 shrink-0 place-items-center rounded-xl ${collect
              ? "bg-teal-50 text-teal-800" : "bg-amber-50 text-amber-800"}`}>
              <Icon size={19} aria-hidden/>
              {row.unread && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-blue-600 ring-2 ring-white">
                <span className="sr-only">Unread</span>
              </span>}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm sm:text-base ${row.unread ? "font-semibold" : "font-medium"}`}>
                {collect ? "Collect from" : "Pay"} {row.name}
              </p>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                {row.business} · {row.reference} · {formatDate(row.date)}
              </p>
            </div>
            <strong className="max-w-[35%] text-sm font-semibold sm:text-base">{money(row.amount)}</strong>
            <ChevronRight size={16} className="hidden text-slate-400 sm:block" aria-hidden/>
          </Link>
        </li>;
      })}</ul>
      {!visible.length && <div className="grid justify-items-center gap-3 border-t border-slate-100 p-8 text-center text-sm">
        <p>{!items.length ? "No open balances for this period." : "No matching notifications."}</p>
        {!!items.length && <Button variant="secondary" onClick={()=>{setQuery("");setFilter("all");}}>Clear filters</Button>}
      </div>}
    </section>
  </main>;
}
