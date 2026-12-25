"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRange } from "../date-range";
import { useRetailPurchases } from "../purchases/retail-store";
import { usePurchases } from "../purchases/store";
import { useRetailDays } from "../retail-days";
import { useSales } from "../sales/store";
import { sumMoney, type Settlement } from "../settlements";

export type Account = {
  id: number;
  name: string;
  kind: "Bank" | "Cash";
  business: string;
  opening: number;
  digits: string;
  upi: string[];
};
type Transfer = { from: number; to: number; date: string; amount: number; note: string };
type Entry = { account: number; date: string; label: string; method: string; amount: number };
type Check = { account: number; date: string; actual: number };

const initial: Account[] = [
  { id:1, name:"Current account", kind:"Bank", business:"Distribution", opening:85200, digits:"2048", upi:["tradeos@demo"] },
  { id:2, name:"Savings account", kind:"Bank", business:"Retail", opening:32700, digits:"6710", upi:["shop@demo","counter@demo"] },
  { id:3, name:"Distribution cash", kind:"Cash", business:"Distribution", opening:50000, digits:"", upi:[] },
  { id:4, name:"Shop counter", kind:"Cash", business:"Retail", opening:10000, digits:"", upi:[] },
];

export const label = (row:Account) => row.digits ? row.name+" •• "+row.digits : row.name;

function useBook() {
  const [accounts,setAccounts] = useState(initial);
  const [transfers,setTransfers] = useState<Transfer[]>([]);
  const [checks,setChecks] = useState<Check[]>([]);
  const { end,includes } = useRange();
  const { receipts } = useSales();
  const distribution = usePurchases();
  const retail = useRetailPurchases();
  const { history } = useRetailDays();
  const entries: Entry[] = [];
  // The demo only captures payment methods. UPI and bank transfers share a bank balance.
  function post(rows: Settlement[], bank: number, cash: number, sign: number) {
    for (const row of rows) {
      const account = row.method==="Cash" ? cash : ["UPI","Bank transfer"].includes(row.method) ? bank : 0;
      entries.push({ account, date:row.date, label:[row.ref,row.description].filter(Boolean).join(" · "),
        method:row.method, amount:sign*row.amount });
    }
  }
  post(receipts,1,3,1);
  post(distribution.payments,1,3,-1);
  post(retail.payments,2,4,-1);
  for (const day of history) {
    if (day.cash) entries.push({account:4,date:day.date,label:"Retail sales",method:"Cash",amount:day.cash});
    if (day.upi) entries.push({account:2,date:day.date,label:"Retail sales",method:"UPI",amount:day.upi});
  }
  const find = (id:number) => accounts.find(a=>a.id===id)!;
  for (const {from,to,date,amount,note} of transfers) {
    const method = note || "Transfer";
    entries.push({account:from,date,amount:-amount,label:"To "+label(find(to)),method},
      {account:to,date,amount,label:"From "+label(find(from)),method});
  }
  function balance(account:Account, date:string) {
    return sumMoney([account.opening,...entries.filter(e=>e.account===account.id && e.date<=date).map(e=>e.amount)]);
  }
  function save(account:Account) {
    setAccounts(rows=>account.id ? rows.map(a=>a.id===account.id?account:a) : [...rows,{...account,id:rows.length+1}]);
  }
  function transfer(row:Transfer) {
    if (row.from===row.to || row.amount<=0 || balance(find(row.from),row.date)<row.amount) return false;
    setTransfers(rows=>[row,...rows]);
    return true;
  }
  function reconcile(check:Check) {
    setChecks(rows=>[check,...rows.filter(c=>c.account!==check.account || c.date!==check.date)]);
  }
  const rows = accounts.map(account=>{
    const check = checks.filter(c=>c.account===account.id && c.date<=end).sort((a,b)=>b.date.localeCompare(a.date))[0];
    return { ...account, check, difference:check ? sumMoney([check.actual,-balance(account,check.date)]) : undefined,
      balance:balance(account,end), activity:entries.filter(e=>e.account===account.id && includes(e.date)).sort((a,b)=>b.date.localeCompare(a.date)) };
  });
  return { rows, save, balance, transfer, reconcile, unassigned:entries.filter(e=>!e.account && e.date<=end).length };
}

export type AccountRow = ReturnType<typeof useBook>["rows"][number];
const Context = createContext<ReturnType<typeof useBook> | null>(null);
export function AccountsProvider({children}:{children:ReactNode}) {
  const book = useBook();
  return <Context.Provider value={book}>{children}</Context.Provider>;
}
export function useAccounts() {
  return useContext(Context)!;
}
