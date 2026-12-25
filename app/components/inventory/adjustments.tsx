"use client";
import { useAccess } from "../access";

import { useState } from "react";
import { money } from "../../financials";
import { formatDate, useRange } from "../date-range";
import { Panel, DetailRow } from "../detail-shell";
import { control, Field } from "../item-editor";
import { batches, useInventory } from "../mock-inventory";
import { Modal } from "../modal";
import { billKey } from "../payments/ledger";
import { due, round, usePurchases } from "../purchases/store";
import { RecordLink } from "../record-link";
import { balance, total, useSales } from "../sales/store";
import { Button } from "../ui";
import type { Change } from "./changes";
import { units, useRetailStock } from "./retail-stock";
import styles from "../records.module.css";

type Kind = Change["kind"];
const kinds:Kind[] = ["Sale return","Purchase return","Damage"];

export function AdjustmentForm({kind,source="",close,saved}:{
  kind:Kind; source?:string; close:()=>void; saved:(text:string)=>void;
}) {
  const { entryDate } = useRange();
  const { products,changes,record } = useInventory();
  const { rows,name,receipts } = useSales();
  const { bills,supplierName,payments } = usePurchases();
  const shop = useRetailStock();
  const [key,setKey] = useState(source);
  const [index,setIndex] = useState(0);
  const [qty,setQty] = useState("1");
  const [damaged,setDamaged] = useState(false);
  const [expiry,setExpiry] = useState("");
  const {can} = useAccess();
  const damage = kind==="Damage";
  const sales = kind==="Sale return";
  const docs = sales ? rows.filter(s=>!s.order && !s.reversed).map(s=>({key:s.ref,title:s.ref+" · "+name(s.customer),...s})) :
    bills.map(b=>({key:billKey(b),title:b.invoice+" · "+supplierName(b.supplier),...b}));
  const doc = damage ? undefined : docs.find(d=>d.key===key);
  const line = doc?.items[index];
  const product = products.find(p=>p.sku===(damage?key:line?.sku));
  const lots = product ? batches(product) : [];
  const batch = line?.expiry || expiry || lots[0]?.expiry || "";
  const available = lots.find(l=>l.expiry===batch)?.qty ?? 0;
  const sale = doc && "ref" in doc ? doc : undefined;
  const bill = doc && "invoice" in doc ? doc : undefined;
  const retail = sale?.customer==="shop" && shop.products.find(p=>p.sku===product?.sku);
  const limit = sales ? Math.min(line?.qty ?? 0, retail ? Math.floor(units(retail)/(retail.packSize ?? 1)) : Infinity) :
    Math.min(line?.qty ?? Infinity,available);
  const count = Number(qty);
  const sold = sale?.items[index];
  const cost = sold?.cost ?? product?.cost ?? 0;
  const value = sold ? round(total([sold])-total([{...sold,qty:sold.qty-count}])) : round((line?.rate ?? 0)*count);
  const pending = sale ? balance(sale) : bill ? due(bill) : 0;
  const refund = Math.max(0,round(value-pending));
  const loss = damage || damaged ? round(cost*count) : 0;
  const earliest = [doc?.date,...(sales?receipts:payments).filter(r=>r.allocations.some(a=>a.key===key)).map(r=>r.date),
    ...changes.filter(c=>c.key===key).map(c=>c.date)].filter(Boolean).sort().at(-1);
  const enabled = product && (damage || line) && count>0 && count<=limit;
  return <Modal title={kind} onDismiss={close}>
    <form className="grid gap-4 text-sm font-medium [&>*]:min-w-0" onSubmit={e=>{
      e.preventDefault();
      if (!enabled) return;
      const data = new FormData(e.currentTarget);
      const ref = "ADJ-"+(changes.length+1);
      record({ref,kind,key,index,invoice:sale?.ref ?? bill?.invoice ?? "",date:String(data.get("date")),
        reason:String(data.get("reason")).trim(),refund,method:String(data.get("method") ?? ""),loss,value,damaged:damage||damaged,
        item:{sku:product.sku,name:product.name,unit:product.unit,qty:count,rate:line?.rate ?? cost,cost,
          expiry:product.tracked?batch:undefined,tax:sold?.tax ?? 0}});
      saved(ref+" saved. Inventory and reports updated.");
    }}>
      <label>{damage?"Product":"Original invoice"}
        <select required className={control} disabled={!!source} value={key} onChange={e=>{
          setKey(e.target.value);setIndex(0);setExpiry("");setQty("1");
        }}>
          <option value="">Select {damage?"product":"invoice"}</option>
          {damage ? products.map(p=><option key={p.sku} value={p.sku}>{p.name}</option>) :
            docs.map(d=><option key={d.key} value={d.key}>{d.title}</option>)}
        </select>
      </label>
      {doc && <label>Product<select className={control} value={index} onChange={e=>{setIndex(Number(e.target.value));setExpiry("");}}>
        {doc.items.map((item,i)=><option key={i} value={i}>{item.name} · {item.qty} × {money(item.rate)} {item.expiry}</option>)}
      </select></label>}
      {product && <>
        {product.tracked && !line?.expiry && (sales ?
          <Field type="date" label="Returned batch expiry" required value={expiry} onChange={e=>setExpiry(e.target.value)}/> :
          <label>Batch expiry<select className={control} value={batch} onChange={e=>setExpiry(e.target.value)}>
            {lots.map(l=><option key={l.expiry} value={l.expiry}>{l.expiry} · {l.qty} left</option>)}
          </select></label>)}
        <p>Available · {limit} {product.unit}</p>
        <Field label="Quantity" type="number" min="1" max={limit} required value={qty} onChange={e=>setQty(e.target.value)}/>
        <Field key={key} label="Date" type="date" required name="date" min={earliest}
          defaultValue={earliest && earliest>entryDate?earliest:entryDate}/>
        <Field label="Reason" name="reason" required pattern=".*\S.*" maxLength={100}/>
        {sales && can("Returns & damage","Record damage") && <label className="flex items-center gap-2"><input type="checkbox" checked={damaged}
          onChange={e=>setDamaged(e.target.checked)}/>Damaged · write off instead of restocking</label>}
        {enabled && <div className="grid gap-2 rounded-xl bg-slate-50 p-3">
          {!damage && <p>Return {money(value)} · Balance reduction {money(round(value-refund))}</p>}
          {refund>0 && <label>{sales?"Refund to customer":"Refund from supplier"} · {money(refund)}
            <select name="method" required defaultValue="" className={control}>
              <option value="">Confirm refund method</option><option>Cash</option><option>UPI</option><option>Bank transfer</option>
            </select></label>}
          {(damage || damaged) && <p>Stock loss {money(loss)}</p>}
          {retail && <p>Also removes the returned stock from Retail.</p>}
        </div>}
      </>}
      <div className="flex flex-wrap justify-end gap-2 [&>button]:mt-0!">
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button type="submit" disabled={!enabled}>{damage?"Record damage":"Save return"}</Button>
      </div>
    </form>
  </Modal>;
}

export function Adjustments() {
  const {can} = useAccess();
  const {changes} = useInventory();
  const {includes} = useRange();
  const [kind,setKind] = useState<Kind>();
  const [message,setMessage] = useState("");
  const rows = changes.filter(c=>includes(c.date));
  return <main className={`container-width ${styles.page}`}>
    <h1>Returns & damage</h1>
    <div className="my-5 flex flex-wrap gap-2">{kinds.filter(k=>can("Returns & damage",k==="Damage"?"Record damage":k==="Sale return"?"Sales return":k)).map(k=><Button key={k} variant={k===kinds[0]?"primary":"secondary"}
      onClick={()=>setKind(k)}>{k}</Button>)}</div>
    {message && <p role="status" className="mb-3 text-sm text-teal-800">{message}</p>}
    <Panel title="Activity">
      {!rows.length && <p className="px-5 pb-5">No returns or damage recorded in this period.</p>}
      {rows.map(c=><DetailRow key={c.ref} left={<>
        <strong>{c.kind} · {c.item.name} × {c.item.qty}</strong>
        <div>{c.ref} · {formatDate(c.date)} · {c.reason}</div>
        {c.invoice && <RecordLink section={c.kind==="Sale return"?"sales":"purchases"} id={c.key}>{c.invoice}</RecordLink>}
      </>} right={<>{c.invoice && money(c.value)}{c.damaged && <div>Loss {money(c.loss)}</div>}
        {!!c.refund && <div>Refund {money(c.refund)}</div>}</>}/>)}
    </Panel>
    {kind && <AdjustmentForm kind={kind} close={()=>setKind(undefined)} saved={text=>{setMessage(text);setKind(undefined);}}/>}
  </main>;
}
