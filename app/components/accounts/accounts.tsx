"use client";
import { useAccess } from "../access";

import { useState } from "react";
import { ArrowLeftRight, Banknote, Eye, Landmark, Wallet } from "lucide-react";
import { money } from "../../financials";
import { formatDate, RangePicker, useRange } from "../date-range";
import { DetailRow, Panel } from "../detail-shell";
import { Modal } from "../modal";
import { RecordsHeader, RecordsToolbar } from "../records";
import styles from "../records.module.css";
import { SectionBack } from "../section-back";
import { sumMoney } from "../settlements";
import { Button } from "../ui";
import { AccountForm, ReconcileForm, TransferForm } from "./forms";
import { label, useAccounts, type AccountRow } from "./store";

type Dialog = "new" | "transfer" | { action:"details"|"edit"|"check"; id:number };

function CheckStatus({row}:{row:AccountRow}) {
  if (!row.check) return <span className="text-slate-500">Not checked</span>;
  return <span className={row.difference?"text-amber-800":"text-teal-800"}>
    {row.difference ? "Difference "+money(row.difference) : "Matched"}
    <small className="block font-normal">{formatDate(row.check.date)}</small>
  </span>;
}

function AccountDetails({row,open}:{row:AccountRow;open:(dialog:Dialog|null)=>void}) {
  const {can} = useAccess();
  const { start,end } = useRange();
  const movement = sumMoney(row.activity.map(e=>e.amount));
  return <Modal wide title={label(row)} onDismiss={()=>open(null)}>
    <div className="mb-4 flex flex-wrap justify-between gap-3 text-sm">
      <p>{row.business} · {row.kind}<br/>{row.upi.join(", ")}</p>
      <div className="flex flex-wrap gap-2">
        {can("Bank Accounts","Edit account") && <Button variant="secondary" onClick={()=>open({action:"edit",id:row.id})}>Edit account</Button>}
        {can("Bank Accounts","Reconcile") && <Button onClick={()=>open({action:"check",id:row.id})}>Reconcile</Button>}
      </div>
    </div>
    <Panel title={formatDate(start)+" – "+formatDate(end)}>
      <DetailRow left="Starting balance" right={money(sumMoney([row.balance,-movement]))}/>
      <DetailRow left="Net movement" right={money(movement)}/>
      <DetailRow left="Closing balance" right={money(row.balance)}/>
      {row.check && <DetailRow left={"Last check · "+money(row.check.actual)} right={<CheckStatus row={row}/>}/>}
    </Panel>
    <Panel title="Account activity">
      {!row.activity.length && <p className="px-5 pb-4">No transactions in this period.</p>}
      {row.activity.map((entry,i)=><DetailRow key={i} left={<>
        {entry.label}<small className="block text-slate-500">{formatDate(entry.date)} · {entry.method}</small>
      </>} right={<span className={entry.amount>0?"text-teal-800":"text-slate-800"}>
        {entry.amount>0?"+":"−"}{money(Math.abs(entry.amount))}
      </span>}/>)}
    </Panel>
  </Modal>;
}

export function Accounts() {
  const {can} = useAccess();
  const {rows,unassigned} = useAccounts();
  const {end} = useRange();
  const [dialog,open] = useState<Dialog|null>(null);
  const [message,setMessage] = useState("");
  const [filter,setFilter] = useState("all");
  const [query,setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const visible = rows.filter(row=>(filter==="all" || filter===row.kind || filter===row.business ||
    (row.business==="Both businesses" && ["Retail","Distribution"].includes(filter))) &&
    [label(row),row.business,...row.upi].some(value=>value.toLowerCase().includes(search)));
  const selected = dialog && typeof dialog==="object" ? rows.find(row=>row.id===dialog.id) : undefined;
  const total = (kind?:string)=>money(sumMoney(rows.filter(a=>!kind || a.kind===kind).map(a=>a.balance)));
  function reset() { setFilter("all"); setQuery(""); }
  const actions = { close:()=>open(null), done:(text:string)=>{ open(null); reset(); setMessage(text); } };
  return <main className={`container-width ${styles.page}`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><SectionBack/><RangePicker/></div>
    <RecordsHeader allowAdd={can("Bank Accounts","Add account")} title="Bank Accounts" addLabel="Add account" onAdd={()=>open("new")}
      secondary={can("Bank Accounts","Transfer") && <Button variant="secondary" onClick={()=>open("transfer")}><ArrowLeftRight size={17}/>Transfer</Button>}
      summary={[
        {label:"Total funds",value:total(),icon:Wallet},
        {label:"Bank",value:total("Bank"),icon:Landmark},
        {label:"Cash",value:total("Cash"),icon:Banknote},
      ]}/>
    <section className={styles.panel} aria-label="Accounts">
      <RecordsToolbar searchLabel="Search accounts" placeholder="Account, digits or UPI ID" query={query} setQuery={setQuery}
        filterLabel="Filter accounts" filter={filter} setFilter={setFilter}
        options={{all:"All accounts",Bank:"Bank accounts",Cash:"Cash accounts",Distribution:"Distribution",Retail:"Retail"}}/>
      <p role="status" className="px-5 text-sm text-teal-800 not-empty:pb-3">{message}</p>
      {visible.length ? <table className={styles.table} aria-label="Account balances">
        <thead><tr>{["Account","Business","Linked UPI IDs","Last check","Balance","View"].map(title=>
          <th key={title} scope="col">{title}</th>)}</tr></thead>
        <tbody>{visible.map(row=><tr key={row.id}>
          <th scope="row">{label(row)}<small>{row.kind}{row.id<=4 && " · Default"}</small></th>
          <td data-label="Business">{row.business}</td>
          <td data-label="Linked UPI IDs">{row.upi.length ? row.upi.map(id=><div key={id}>{id}</div>) : "—"}</td>
          <td data-label="Last check"><CheckStatus row={row}/></td>
          <td data-label="Balance">{money(row.balance)}</td>
          <td><Button variant="icon" aria-label={"View "+row.name} onClick={()=>open({action:"details",id:row.id})}><Eye size={17}/></Button></td>
        </tr>)}</tbody>
      </table> : <div className="grid justify-items-center gap-3 p-8">
        No matching accounts.<Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    <p className="mt-4 text-sm text-slate-600">Balances as of {formatDate(end)}. Demo transactions use each business’s default cash or bank account.
      UPI is included in bank balances. {unassigned>0 && `${unassigned} transactions without a payment method are excluded.`}</p>
    {dialog==="new" && <AccountForm {...actions}/>}
    {dialog==="transfer" && <TransferForm {...actions}/>}
    {selected && dialog && typeof dialog==="object" && <>
      {dialog.action==="details" && <AccountDetails row={selected} open={open}/>}
      {dialog.action==="edit" && <AccountForm {...actions} account={selected}/>}
      {dialog.action==="check" && <ReconcileForm {...actions} account={selected}/>}
    </>}
  </main>;
}
