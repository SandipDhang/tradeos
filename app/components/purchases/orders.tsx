"use client";
import { useAccess } from "../access";
import { useState } from "react";
import { money } from "../../financials";
import { formatDate, useRange } from "../date-range";
import { Panel, DetailRow } from "../detail-shell";
import { RecordLink } from "../record-link";
import { billKey } from "../payments/ledger";
import { Button } from "../ui";
import { PurchaseForm } from "./form";
import { amount, usePurchases, type Order } from "./store";

export function OrderList() {
  const {can} = useAccess();
  const {orders,cancel,added,supplierName} = usePurchases();
  const {includes} = useRange();
  const [source,setSource] = useState<Order>();
  const [confirm,setConfirm] = useState("");
  const [message,setMessage] = useState("");
  const visible = orders.filter(row=>includes(row.date));
  return <Panel title="Purchase orders">
    {!visible.length && <p className="px-5 pb-4 text-slate-600">No orders in this period. Create an order to receive a purchase.</p>}
    {visible.map(row=>{
      const bill = added.find(b=>b.orderRef===row.ref);
      return <DetailRow key={row.ref} left={<>
        <strong>{row.ref} · {supplierName(row.supplier)}</strong>
        <div>{formatDate(row.date)} · {money(amount(row.items))}</div>
        {row.items.map((item,i)=><small key={i} className="block">{item.name} × {item.qty}</small>)}
      </>} right={bill ? <RecordLink section="purchases" id={billKey(bill)}>Received · {bill.invoice}</RecordLink> :
        row.cancelled ? "Cancelled" : <div className="flex flex-wrap justify-end gap-2">
          {can("Purchases","Receive purchase invoice") && confirm!==row.ref && <Button onClick={()=>setSource(row)}>Receive</Button>}
          {can("Purchases","Cancel order") && <Button variant="secondary" onClick={()=>{
            if (confirm!==row.ref) return setConfirm(row.ref);
            cancel(row.ref); setConfirm("");
          }}>{confirm===row.ref?"Confirm cancel":"Cancel order"}</Button>}
          {confirm===row.ref && <Button onClick={()=>setConfirm("")}>Keep</Button>}
        </div>}/>;
    })}
    {message && <p role="status" className="p-3 text-teal-800">{message}</p>}
    {source && <PurchaseForm source={source} onDismiss={()=>setSource(undefined)}
      onSaved={ref=>{setMessage("Received · "+ref);setSource(undefined);}}/>}
  </Panel>;
}
