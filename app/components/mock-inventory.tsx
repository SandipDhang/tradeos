"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { useRange } from "./date-range";
import type { Change } from "./inventory/changes";

export type Lot = { expiry:string; qty:number };
export type Product = {
  tracked?: boolean;
  lots?: Lot[];
  sku: string;
  name: string;
  unit: string;
  opening: number;
  cost: number;
  movement: number;
};

const initial: Product[] = [
  { sku: "PEP-500", name: "Pepsi 500 ml", unit: "Carton", opening: 100, movement: -20, cost: 480 },
  { sku: "SPR-750", name: "Sprite 750 ml", unit: "Carton", opening: 40, movement: 20, cost: 500 },
  { sku: "WAT-1L", name: "Drinking water 1 L", unit: "Case", opening: 320, movement: -120, cost: 120 },
  { sku: "WAT-500", name: "Drinking water 500 ml", unit: "Case", opening: 120, movement: 30, cost: 180 },
  { sku: "THU-250", name: "Thums Up 250 ml", unit: "Carton", opening: 70, movement: -20, cost: 400 },
  { sku: "WAT-20L", name: "Drinking water 20 L", unit: "Jar", opening: 100, movement: 80, cost: 20 },
  { sku: "MAA-600", name: "Maaza 600 ml", unit: "Carton", opening: 15, movement: -15, cost: 420 },
];

export const quantity = (product: Product) => product.opening + product.movement;
export const stockValue = (product: Product) => Math.round(product.cost * 100) * quantity(product) / 100;

export function batches(p:Product):Lot[] {
  return p.tracked ? p.lots ?? [] : [{expiry:"",qty:quantity(p)}];
}
export function expiryStatus(expiry:string,today:string) {
  const days = (Date.parse(expiry)-Date.parse(today))/86400000;
  return days<0?"Expired":days<=30?"Expiring soon":"In date";
}

type Inventory = {
  changes:Change[];
  record:(change:Change)=>void;
  products: Product[];
  total: number;
  receive: (items: { sku: string; qty: number; expiry?:string }[]) => void;
  save: (product: Product, original?: Product) => void;
};

const InventoryContext = createContext<Inventory | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const { today } = useRange();
  const [changes,setChanges] = useState<Change[]>([]);
  const [products,setProducts] = useState<Product[]>(()=>initial.map(p=>p.sku==="SPR-750" ? {
    ...p,tracked:true,lots:[{qty:quantity(p),expiry:new Date(Date.parse(today)+14*86400000).toISOString().slice(0,10)}],
  }:p));
  const total = products.reduce((sum, product) => sum + stockValue(product), 0);

  function save(product: Product, original?: Product) {
    setProducts(items => original
      ? items.map(item => item.sku === original.sku ? product : item)
      : [product, ...items]);
  }

  const receive: Inventory["receive"] = items => {
    setProducts(rows => rows.map(product => {
      const received = items.filter(item => item.sku === product.sku).reduce((sum, item) => sum + item.qty, 0);
      if (!received) return product;
      const lots = [...(product.lots ?? [])];
      if (product.tracked) for (const item of items.filter(i=>i.sku===product.sku)) {
        const expiry = item.expiry ?? lots[0]?.expiry ?? "";
        const index = lots.findIndex(l=>l.expiry===expiry);
        if (index<0) lots.push({expiry,qty:item.qty});
        else lots[index] = {expiry,qty:lots[index].qty+item.qty};
      }
      return {...product,movement:product.movement+received,lots:lots.filter(l=>l.qty>0).sort((a,b)=>a.expiry.localeCompare(b.expiry))};
    }));
  };
  function record(change:Change) {
    const qty = change.kind==="Sale return" ? change.damaged ? 0 : change.item.qty : -change.item.qty;
    if (qty) receive([{...change.item,qty}]);
    setChanges(rows=>[change,...rows]);
  }
  return <InventoryContext.Provider value={{ products, total, save, receive, changes, record }}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const inventory = useContext(InventoryContext);
  if (!inventory) throw new Error("Missing InventoryProvider");
  return inventory;
}
