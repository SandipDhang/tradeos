"use client";

import { useState } from "react";
import { Boxes, FileText, Wallet } from "lucide-react";
import { money } from "../financials";
import { useActivity } from "./activity";
import { formatDate, useRange } from "./date-range";
import { DetailShell, Panel, DetailRow } from "./detail-shell";
import { PaymentForm } from "./payments/form";
import { billKey } from "./payments/ledger";
import { amount, due, status as purchaseStatus, usePurchases } from "./purchases/store";
import { ReceiptForm } from "./receipts/form";
import { RecordLink } from "./record-link";
import { Stats } from "./records";
import { SaleForm } from "./sales/form";
import { balance, status as saleStatus, taxAmount, total, useSales } from "./sales/store";
import { Button } from "./ui";

export function InvoiceDetails({ purchase, id }: { purchase: boolean; id: string }) {
  const { supplierName, payments, bills } = usePurchases();
  const { end } = useRange();
  const { billsThrough, salesThrough } = useActivity();
  const { name, receipts, rows, issue, reverse, posted } = useSales();
  const [dialog, setDialog] = useState<"settle" | "convert" | "reverse" | null>(null);
  const [message, setMessage] = useState("");
  const bill = purchase ? billsThrough.find(row => billKey(row) === id) : undefined;
  const sale = !purchase ? salesThrough.find(row => row.ref === id) : undefined;
  const section = purchase ? "Purchases" : "Sales";
  if (!bill && !sale) {
    const converted = !purchase && rows.find(row => row.fromOrder === id);
    return <DetailShell section={section} title={converted ? "Order converted" : "Record unavailable for this end date"}>
      {converted && <RecordLink section="sales" id={converted.ref}>View sale {converted.ref}</RecordLink>}
    </DetailShell>;
  }
  const items = bill?.items ?? sale!.items;
  const invoice = bill?.billed ?? total(sale!.items);
  const paid = bill?.paid ?? sale!.received;
  const pending = bill ? due(bill) : balance(sale!);
  const active = !sale?.order && !sale?.reversed;
  const currentDue = bill ? due(bills.find(row => billKey(row) === id)!) : balance(rows.find(row => row.ref === id)!);
  const status = bill ? purchaseStatus(bill) : saleStatus(sale!);
  const contact = bill ? <RecordLink section="suppliers" id={bill.supplier}>{supplierName(bill.supplier)}</RecordLink> :
    typeof sale?.customer === "number" ? <RecordLink section="customers" id={sale.customer}>{name(sale.customer)}</RecordLink> : name(sale!.customer);
  const history = (purchase ? payments : receipts).filter(row => row.date <= end).flatMap(row =>
    row.allocations.filter(part => part.key === id).map(part => ({ ...row, share: part.amount })));
  const close = () => setDialog(null);
  const onSaved = (text: string) => { close(); setMessage(text); };
  return <DetailShell section={section} title={bill?.invoice ?? sale!.ref}
    subtitle={<>{contact} · {formatDate(bill?.date ?? sale!.date)}</>}
    actions={<>
      {sale?.order && <Button onClick={() => setDialog("convert")}>Convert to sale</Button>}
      {sale && active && sale.invoiced === false && <Button variant="secondary" onClick={() => issue(id)}>Mark invoice raised</Button>}
      {active && currentDue > 0 && <Button onClick={() => setDialog("settle")}>{purchase ? "Record payment" : "Record receipt"}</Button>}
    </>}>
    <Stats summary={[
      { label: sale?.order ? "Order value" : "Invoice value", value: money(invoice), icon: FileText },
      { label: "Payment", value: sale?.order ? "Not due" : status, icon: Wallet },
      { label: "Line items", value: items.length, icon: Boxes },
    ]}/>
    {active && currentDue !== pending && <p className="mb-4 text-sm text-slate-600">
      Balances shown through {formatDate(end)}. Current balance {money(currentDue)}.
    </p>}
    {message && <p role="status" className="mb-4 text-sm text-emerald-800">{message}</p>}
    {sale && <Panel title="Sale information">
      <DetailRow left="Sales order" right={sale.order ? "Open" : sale.fromOrder ?
        `${sale.fromOrder} · Converted${sale.orderDate ? " · " + formatDate(sale.orderDate) : ""}` : "Direct sale"}/>
      <DetailRow left="Invoice" right={sale.reversed ? "Reversed" : sale.order || sale.invoiced === false ? "Not raised" : "Raised"}/>
    </Panel>}
    <Panel title="Products">
      {items.map((item,i) => <DetailRow key={i} left={<>
        <strong>{item.name}</strong>
        <div className="mt-1 text-xs text-slate-600">{item.sku} · {item.unit} · {item.qty} × {money(item.rate)}
          {sale && ` · ${sale.items[i].tax}% tax`}</div>
      </>} right={money(sale ? total([sale.items[i]]) : amount([item]))}/>)}
      {sale && <DetailRow left="Tax included in total" right={money(taxAmount(sale.items))}/>}
      {bill && bill.billed !== amount(items) && <p className="px-5 py-2 text-amber-800">Invoice differs from actual total. Review before settlement.</p>}
      <DetailRow left={bill ? "Actual total" : "Total"} right={money(bill ? amount(items) : invoice)}/>
      {active && <>
        <DetailRow left={purchase ? "Paid" : "Received"} right={money(paid)}/>
        <DetailRow left={purchase ? "To pay" : "To collect"} right={money(pending)}/>
      </>}
    </Panel>
    {!!history.length && <Panel title={`${purchase ? "Payments" : "Receipts"} through ${formatDate(end)}`}>
      {history.map(row => <DetailRow key={row.ref} left={<>
        <strong>{row.ref}</strong> · {formatDate(row.date)} · {row.method}
        {row.allocations.length > 1 && <div className="text-xs text-slate-600">Share of {money(row.amount)} across {row.allocations.length} invoices</div>}
      </>} right={money(row.share)}/>)}
    </Panel>}
    {sale && posted.some(row => row.ref === id) && <div className="flex flex-wrap items-center gap-3">
      {dialog === "reverse" && <><span>Reverse this sale, its stock and linked amounts?</span><Button variant="secondary" onClick={close}>Cancel</Button></>}
      <Button variant="secondary" onClick={() => {
        if (dialog !== "reverse") return setDialog("reverse");
        reverse(sale);
        onSaved("Sale reversed.");
      }}>{dialog === "reverse" ? "Confirm reversal" : "Reverse sale"}</Button>
    </div>}
    {dialog === "settle" && (bill ? <PaymentForm initialBill={id} close={close} onSaved={onSaved}/> :
      <ReceiptForm saleRef={id} close={close} onSaved={onSaved}/>)}
    {dialog === "convert" && sale && <SaleForm entry={sale} close={close} onSaved={onSaved}/>}
  </DetailShell>;
}
