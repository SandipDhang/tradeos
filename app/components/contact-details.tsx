"use client";

import { FileClock, ShoppingBag, Wallet } from "lucide-react";
import { money } from "../financials";
import { useContactActivity } from "./contact-activity";
import { useState } from "react";
import { Modal } from "./modal";
import { formatDate, useRange } from "./date-range";
import { DetailRow, DetailShell, Panel } from "./detail-shell";
import { ownDistributionId, useContacts, type ContactKind } from "./mock-contacts";
import { RecordLink } from "./record-link";
import { Stats } from "./records";
import { sumMoney } from "./settlements";

export function ContactDetails({ kind, id, retail = false }: { kind: ContactKind; id: number; retail?: boolean }) {
  const supplier = kind === "supplier";
  const { contacts } = useContacts(kind, retail);
  const person = contacts.find(row => row.id === id);
  const { end, includes } = useRange();
  const { invoices: allInvoices, settlements: entries } = useContactActivity(kind, retail);
  const [selected, setSelected] = useState("");
  const internal = retail && id === ownDistributionId;
  const section = supplier ? "Suppliers" : "Customers";
  if (!person) return <DetailShell retail={retail} title="Contact unavailable" section={section}/>;
  const invoices = allInvoices.filter(row => row.contact === id);
  const invoice = invoices.find(row => row.key === selected);
  const pending = invoices.filter(row => row.due > 0);
  const activity = invoices.filter(row => includes(row.date));
  const volume = sumMoney(activity.filter(row => ["Sale","Purchase"].includes(row.type)).map(row => row.value));
  const keys = new Set(invoices.map(row => row.key));
  const settlements = entries.filter(row => row.allocations.some(part => keys.has(part.key)));
  function link(key: string, ref: string) {
    if (retail && !internal) return <button type="button" className="cursor-pointer font-semibold text-teal-700 hover:underline"
      onClick={() => setSelected(key)}>{ref}</button>;
    return <RecordLink section={supplier && !internal ? "purchases" : "sales"} id={key}>{ref}</RecordLink>;
  }
  const transactions = [
    ...activity.map(row => ({ ...row, title: <>{row.type} · {link(row.key,row.ref)}</>, detail: "" })),
    ...settlements.map(row => ({
      date: row.date, ref: row.ref, value: row.amount, title: <>{supplier ? "Payment" : "Receipt"} · {row.ref}</>,
      detail: <>{row.method} {row.allocations.map(part =>
        <span key={part.key}> · {link(part.key, part.reference)} {row.allocations.length > 1 && money(part.amount)}</span>)}</>,
    })),
  ].sort((a,b) => b.date.localeCompare(a.date));
  return <DetailShell section={section} retail={retail} title={person.name} subtitle={internal ? "Internal supplier · Linked to Distribution" : `${supplier ? "Supplier" : "Customer"} · ${person.mobile}`}>
    <Stats summary={[
      { label: supplier ? "Purchases" : "Sales", value: money(volume), icon: ShoppingBag },
      { label: supplier ? "To pay" : "To collect", value: money(sumMoney(pending.map(row => row.due))), icon: Wallet },
      { label: "Open invoices", value: pending.length, icon: FileClock },
    ]}/>
    {!!pending.length && <Panel title={`Outstanding as of ${formatDate(end)}`}>
      {pending.map(row => <DetailRow key={row.key} left={<>{link(row.key,row.ref)} · {formatDate(row.date)}</>}
        right={money(row.due)}/>)}
    </Panel>}
    <Panel title="Transactions">
      {!transactions.length && <p className="px-5 pb-5">No transactions in this period.</p>}
      {transactions.map(row => <DetailRow key={row.ref + ("key" in row ? "-invoice" : "-settlement")} left={<>
        <div className="font-medium">{row.title}</div>
        <div className="mt-1 text-xs text-slate-600 [overflow-wrap:normal]">{formatDate(row.date)} {row.detail}</div>
      </>} right={money(row.value)}/>)}
    </Panel>
    {invoice && <Modal title={invoice.ref} onDismiss={() => setSelected("")}>
      <p className="mb-4 text-sm">{person.name} · {formatDate(invoice.date)}</p>
      <DetailRow left="Purchase value" right={money(invoice.value)}/>
      <DetailRow left="Paid" right={money(invoice.value - invoice.due)}/>
      <DetailRow left="To pay" right={money(invoice.due)}/>
    </Modal>}
  </DetailShell>;
}
