import { useState } from "react";
import { money } from "../../financials";
import { useRange } from "../date-range";
import { control, Field } from "../item-editor";
import { Modal } from "../modal";
import { sumMoney } from "../settlements";
import { Button } from "../ui";
import { label, useAccounts, type Account, type AccountRow } from "./store";

export type Actions = { close:()=>void; done:(message:string)=>void };
const layout = "grid gap-4 text-sm font-medium [&>*]:min-w-0";

function Footer({close,submit,error}:{close:()=>void;submit:string;error?:string}) {
  return <>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2 [&>button]:mt-0!">
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button type="submit">{submit}</Button>
    </div>
  </>;
}

export function AccountForm({account,close,done}:Actions & {account?:Account}) {
  const {rows,save} = useAccounts();
  const [kind,setKind] = useState<Account["kind"]>(account?.kind ?? "Bank");
  const [error,setError] = useState("");
  const fixed = account && account.id<=4;
  return <Modal title={account?"Edit account":"Add account"} onDismiss={close}>
    <form className={layout} onChange={()=>setError("")} onSubmit={event=>{
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const read = (key:string)=>String(data.get(key) ?? "").trim();
      const name = read("name");
      const others = rows.filter(a=>a.id!==account?.id);
      if (others.some(a=>a.name.toLowerCase()===name.toLowerCase())) return setError("Choose a different account name.");
      const upi = read("upi").toLowerCase().split(",").map(id=>id.trim()).filter(Boolean);
      if (upi.some(id=>!/^[-\w.]+@[a-z0-9]+$/.test(id))) return setError("Enter UPI IDs like shop@demo, separated by commas.");
      if (new Set(upi).size!==upi.length || others.some(a=>a.upi.some(id=>upi.includes(id)))) return setError("Each UPI ID can be linked only once.");
      save({id:account?.id ?? 0,name,kind,business:fixed?account.business:read("business"),digits:read("digits"),upi,opening:Number(read("opening"))});
      done(name+(account?" updated.":" added."));
    }}>
      <Field label="Account name" name="name" required maxLength={60} pattern=".*\S.*" defaultValue={account?.name}/>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Account type<select className={control} disabled={!!account} value={kind}
          onChange={e=>setKind(e.target.value==="Cash"?"Cash":"Bank")}><option>Bank</option><option>Cash</option></select></label>
        <label>Business<select className={control} name="business" disabled={fixed} defaultValue={account?.business}>
          <option>Distribution</option><option>Retail</option><option>Both businesses</option>
        </select></label>
      </div>
      {kind==="Bank" && <>
        <Field label="Last 4 digits" name="digits" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required defaultValue={account?.digits}/>
        <Field label="UPI IDs (optional)" name="upi" placeholder="shop@demo, counter@demo" defaultValue={account?.upi.join(", ")}/>
      </>}
      <Field label="Opening balance (₹)" name="opening" type="number" step="0.01" required min={kind==="Cash"?0:undefined} defaultValue={account?.opening ?? 0}/>
      <p className="text-xs text-slate-600">Opening balances apply before all demo transactions.</p>
      <Footer close={close} submit={account?"Save changes":"Add account"} error={error}/>
    </form>
  </Modal>;
}

export function TransferForm({close,done}:Actions) {
  const {rows,balance,transfer} = useAccounts();
  const {start,end,entryDate} = useRange();
  const [date,setDate] = useState(entryDate);
  const [from,setFrom] = useState(rows[0]);
  const [error,setError] = useState("");
  return <Modal title="Transfer funds" onDismiss={close}>
    <form className={layout} onChange={()=>setError("")} onSubmit={event=>{
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const amount = Number(data.get("amount"));
      const to = Number(data.get("to"));
      if (!transfer({from:from.id,to,date,amount,note:String(data.get("note")).trim()})) return setError("Amount exceeds the available balance.");
      done(`${money(amount)} transferred from ${from.name} to ${rows.find(a=>a.id===to)!.name}.`);
    }}>
      <label>From account<select className={control} value={from.id} onChange={e=>setFrom(rows.find(a=>a.id===Number(e.target.value))!)}>
        {rows.map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}
      </select></label>
      <p className="-mt-2 text-slate-600">Available {money(balance(from,date))}</p>
      <label>To account<select key={from.id} className={control} required name="to" defaultValue="">
        <option value="">Select account</option>
        {rows.filter(a=>a.id!==from.id).map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}
      </select></label>
      <Field label="Transfer date" type="date" required min={start} max={end} value={date} onChange={e=>setDate(e.target.value)}/>
      <Field label="Amount (₹)" name="amount" type="number" min="0.01" required step="0.01"/>
      <Field label="Note (optional)" name="note" maxLength={100}/>
      <Footer close={close} submit="Save transfer" error={error}/>
    </form>
  </Modal>;
}

export function ReconcileForm({account,close,done}:Actions & {account:AccountRow}) {
  const {balance,reconcile} = useAccounts();
  const {start,end,entryDate} = useRange();
  const [date,setDate] = useState(entryDate);
  const [actual,setActual] = useState("");
  const book = balance(account,date);
  const difference = sumMoney([Number(actual),-book]);
  return <Modal title="Reconcile account" onDismiss={close}>
    <form className={layout} onSubmit={event=>{
      event.preventDefault();
      reconcile({account:account.id,date,actual:Number(actual)});
      done(account.name+(difference ? " · Difference "+money(difference) : " · Balance matched."));
    }}>
      <strong>{label(account)}</strong>
      <Field label="As of date" type="date" required min={start} max={end} value={date} onChange={e=>{setDate(e.target.value);setActual("");}}/>
      <p>TradeOS balance <strong>{money(book)}</strong></p>
      <Field label={account.kind==="Cash"?"Counted cash (₹)":"Statement balance (₹)"} type="number" required step="0.01"
        min={account.kind==="Cash"?0:undefined} value={actual} onChange={e=>setActual(e.target.value)}/>
      {actual && <p className={difference?"text-amber-800":"text-teal-800"}>{difference?"Difference "+money(difference):"Balances match"}</p>}
      <p className="text-xs text-slate-600">Saving records this check without changing your balance.</p>
      <Footer close={close} submit="Save check"/>
    </form>
  </Modal>;
}
