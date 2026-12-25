import type { Line, Purchase } from "../purchases/store";
import type { Sale } from "../sales/store";
import type { Settlement } from "../settlements";

export type Change = {
  ref:string; kind:"Sale return"|"Purchase return"|"Damage"; key:string; invoice:string;
  date:string; index:number; item:Line & {cost:number;tax:number}; loss:number; value:number;
  reason:string; refund:number; method:string; damaged:boolean;
};

export function refunds(changes:Change[],kind:Change["kind"]):Settlement[] {
  return changes.filter(c=>c.kind===kind && c.refund>0).map(c=>({
    date:c.date,ref:c.ref,amount:-c.refund,method:c.method,note:"Return refund · "+c.reason,
    allocations:[{key:c.key,reference:c.invoice,amount:-c.refund}],
  }));
}

// Keep original lines and stable indices so multiple partial returns never erase the source.
export function netDocument<T extends Sale|Purchase>(row:T,changes:Change[],end="9999-12-31"):T {
  const relevant = row.credits?.filter(c=>c.date<=end) ?? changes.filter(c=>c.date<=end);
  const original = row.original ?? row.items;
  if (!relevant.length && !row.original) return row;
  const items = original.map((item,index)=>({...item,qty:item.qty-relevant.filter(c=>c.index===index).reduce((n,c)=>n+c.item.qty,0)}));
  if ("invoice" in row) {
    const billed = row.originalBilled ?? row.billed;
    const net = Math.round((billed-relevant.reduce((n,c)=>n+c.value,0))*100)/100;
    const tax = row.tax===undefined ? undefined : Math.round((net-items.reduce((n,i)=>n+i.qty*i.rate,0))*100)/100;
    return {...row,original,originalBilled:billed,credits:relevant,items,billed:net,tax};
  }
  return {...row,original,credits:relevant,items};
}
