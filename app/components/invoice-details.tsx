"use client";
import { useAccess } from "./access";

import { AdjustmentForm } from "./inventory/adjustments";
import { useState } from "react";
import { Boxes, FileText, Wallet } from "lucide-react";
import { money } from "../financials";
import { useActivity } from "./activity";
import { formatDate, useRange } from "./date-range";
import { DetailShell, Panel, DetailRow } from "./detail-shell";
import { PaymentForm } from "./payments/form";
import { billKey } from "./payments/ledger";
import { ownDistributionId } from "./mock-contacts";
import { usePurchaseBook } from "./purchases/retail-store";
import { actual, amount, due, status as purchaseStatus } from "./purchases/store";
import { ReceiptForm } from "./receipts/form";
import { RecordLink } from "./record-link";
import { Stats } from "./records";
import { SaleForm } from "./sales/form";
import { balance, status as saleStatus, taxAmount, total, useSales } from "./sales/store";
import { Button } from "./ui";

export function InvoiceDetails({ purchase, id, retail = false }: { retail?: boolean; purchase: boolean; id: string }) {
  const {can} = useAccess();
  const { supplierName, payments, bills, through: billsThrough } = usePurchaseBook(retail);
  const { end } = useRange();
  const { salesThrough } = useActivity();
  const { name, receipts, rows, issue, reverse, posted } = useSales();
  const [dialog, setDialog] = useState<"return" | "settle" | "convert" | "reverse" | null>(null);
  const [message, setMessage] = useState("");
  const bill = purchase ? billsThrough.find(row => billKey(row) === id) : undefined;
  const sale = !purchase ? salesThrough.find(row => row.ref === id) : undefined;
  const section = purchase ? "Purchases" : "Sales";
  if (!bill && !sale) {
    const converted = !purchase && rows.find(row => row.fromOrder === id);
    return <DetailShell retail={retail} section={section} title={converted ? "Order converted" : "Record unavailable for this end date"}>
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
  const contact = bill ? <RecordLink retail={retail} section="suppliers" id={bill.supplier}>{supplierName(bill.supplier)}</RecordLink> :
    typeof sale?.customer === "number" ? <RecordLink section="customers" id={sale.customer}>{name(sale.customer)}</RecordLink> : name(sale!.customer);
  const history = (purchase ? payments : receipts).filter(row => row.date <= end).flatMap(row =>
    row.allocations.filter(part => part.key === id).map(part => ({ ...row, share: part.amount })));
  const close = () => setDialog(null);
  const onSaved = (text: string) => { close(); setMessage(text); };
  return <DetailShell retail={retail} section={section} title={bill?.invoice ?? sale!.ref}
    subtitle={<>{contact} · {formatDate(bill?.date ?? sale!.date)}</>}
    actions={<>
      {can("Returns & damage",bill?"Purchase return":"Sales return") && !retail && active && items.some(i=>i.qty>0) && <Button variant="secondary" onClick={()=>setDialog("return")}>
        {bill?"Purchase return":"Sale return"}</Button>}
      {can("Sales","Convert order to sale") && sale?.order && <Button onClick={() => setDialog("convert")}>Convert to sale</Button>}
      {can("Sales","Raise invoice") && sale && active && sale.invoiced === false && <Button variant="secondary" onClick={() => issue(id)}>Mark invoice raised</Button>}
      {(purchase ? can("Payments","Pay supplier") : can("Receipts","Collect payment")) && active && currentDue > 0 && <Button onClick={() => setDialog("settle")}>{purchase ? "Record payment" : "Record receipt"}</Button>}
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
    {retail && bill?.supplier === ownDistributionId && <Panel title="Linked purchase">
      <DetailRow left="Own Distribution" right={<RecordLink section="sales" id={bill.invoice}>View sale {bill.invoice} →</RecordLink>}/>
    </Panel>}
    {sale && <Panel title="Sale information">
      <DetailRow left="Sales order" right={sale.order ? "Open" : sale.fromOrder ?
        `${sale.fromOrder} · Converted${sale.orderDate ? " · " + formatDate(sale.orderDate) : ""}` : "Direct sale"}/>
      <DetailRow left="Invoice" right={sale.reversed ? "Reversed" : sale.order || sale.invoiced === false ? "Not raised" : "Raised"}/>
    </Panel>}
    {bill?.orderRef && <Panel title="Purchase order"><DetailRow left={bill.orderRef} right="Received"/></Panel>}
    {!!(bill ?? sale)?.credits?.length && <Panel title="Returns · totals below are net">
      {(bill ?? sale)?.credits?.map(c=><DetailRow key={c.ref}
        left={c.item.name+" × "+c.item.qty+" · "+formatDate(c.date)+" · "+c.reason} right={money(c.value)}/>)}
    </Panel>}
    <Panel title="Products">
      {items.map((item,i) => <DetailRow key={i} left={<>
        <strong>{item.name}</strong>
        <div className="mt-1 text-xs text-slate-600">{item.sku} · {item.unit} · {item.qty} × {money(item.rate)}
          {item.expiry && " · Expiry "+item.expiry}
          {sale && ` · ${sale.items[i].tax}% tax`}</div>
      </>} right={money(sale ? total([sale.items[i]]) : amount([item]))}/>)}
      {!!bill?.tax && <DetailRow left="Tax included in total" right={money(bill.tax)}/>}
      {sale && <DetailRow left="Tax included in total" right={money(taxAmount(sale.items))}/>}
      {bill && bill.billed !== actual(bill) && <p className="px-5 py-2 text-amber-800">Invoice differs from actual total. Review before settlement.</p>}
      <DetailRow left={bill ? "Actual total" : "Total"} right={money(bill ? actual(bill) : invoice)}/>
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
    {can("Sales","Reverse sale") && sale && posted.some(row => row.ref === id && !row.credits?.length) && <div className="flex flex-wrap items-center gap-3">
      {dialog === "reverse" && <><span>Reverse this sale, its stock and linked amounts?</span><Button variant="secondary" onClick={close}>Cancel</Button></>}
      <Button variant="secondary" onClick={() => {
        if (dialog !== "reverse") return setDialog("reverse");
        reverse(sale);
        onSaved("Sale reversed.");
      }}>{dialog === "reverse" ? "Confirm reversal" : "Reverse sale"}</Button>
    </div>}
    {dialog==="return" && <AdjustmentForm source={id} kind={bill?"Purchase return":"Sale return"} close={close} saved={onSaved}/>}
    {dialog === "settle" && (bill ? <PaymentForm retail={retail} initialBill={id} close={close} onSaved={onSaved}/> :
      <ReceiptForm saleRef={id} close={close} onSaved={onSaved}/>)}
    {dialog === "convert" && sale && <SaleForm entry={sale} close={close} onSaved={onSaved}/>}
  </DetailShell>;
}
