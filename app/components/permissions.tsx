import { useState } from "react";
import { Modal } from "./modal";
import { Button } from "./ui";

const contacts = ["View","Add","Edit"];
const reports = ["View","Print","Download PDF"];
const payments = ["View","Pay supplier","Record expense"];
const modules = {
  Distribution: {
    Dashboard:["View"],
    Inventory:["View","Add product","Edit product","Manage expiry"],
    Customers:contacts,
    Suppliers:contacts,
    Purchases:["View","Create purchase order","Cancel order","Receive purchase invoice"],
    Sales:["View","Create sales order","Convert order to sale","Create direct sale","Raise invoice","Reverse sale"],
    "Returns & damage":["View","Sales return","Purchase return","Record damage"],
    Receipts:["View","Collect payment","Other receipt"],
    Payments:payments,
    Reports:reports,
  },
  Retail: {
    Dashboard:["View"],
    Inventory:["View","Add product","Edit product"],
    Suppliers:contacts,
    Purchases:["View","Create purchase"],
    Sales:["View","Record daily sales","Edit daily sales"],
    Payments:payments,
    Reports:reports,
  },
  Shared: {
    Overview:["View"],
    Notifications:["View","Mark as read"],
    "Bank Accounts":["View","Add account","Edit account","Transfer","Reconcile"],
    "User Management":["View","Add user","Edit user","Change roles","Manage access","Activate or deactivate"],
  },
};

export type Scope = keyof typeof modules;
export type Grants = Record<string,string[]>;
export function AccessEditor({name,access,initial,close,save}:{
  name:string; access:Exclude<Scope,"Shared">[]; initial:Grants;
  close:()=>void; save:(permissions:Grants)=>void;
}) {
  const [scope,setScope] = useState<Scope>(access[0] ?? "Shared");
  const [grants,setGrants] = useState(initial);
  return <Modal title="Manage access" wide onDismiss={close}>
    <p className="font-semibold">{name}</p>
    <p className="mt-1 text-sm text-slate-600">Select allowed actions for each module. Turning off View clears its actions.</p>
    <div className="my-4 flex flex-wrap gap-2">
      {([...access,"Shared"] as Scope[]).map(key=><Button key={key} variant={scope===key?"primary":"secondary"}
        aria-pressed={scope===key} onClick={()=>setScope(key)}>{key}</Button>)}
    </div>
    <div className="grid gap-3">
      {Object.entries<string[]>(modules[scope]).map(([name,actions])=>{
        const key = scope+"/"+name;
        const selected = grants[key] ?? [];
        function toggle(action:string) {
          const next = selected.includes(action) ? action==="View" ? [] : selected.filter(a=>a!==action) :
            Array.from(new Set(["View",...selected,action]));
          setGrants({...grants,[key]:next});
        }
        return <fieldset key={key} className="min-w-0 rounded-xl border border-slate-200 px-3 pb-1">
          <legend className="px-1 text-sm font-semibold">{name}</legend>
          <div className="grid sm:grid-cols-2">
            {actions.map(action=><label key={action} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-blue-700" checked={selected.includes(action)}
                aria-label={name+" · "+action} onChange={()=>toggle(action)}/>{action}
            </label>)}
          </div>
        </fieldset>;
      })}
    </div>
    <div className="sticky bottom-0 mt-3 flex flex-wrap justify-end gap-2 bg-white py-2 [&>button]:mt-0!">
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={()=>save(grants)}>Save access</Button>
    </div>
  </Modal>;
}
