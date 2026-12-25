"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { type Product, quantity, stockValue, useInventory } from "../mock-inventory";
import { useRetailPurchases } from "../purchases/retail-store";
import { useRetailDays } from "../retail-days";
import { useSales } from "../sales/store";
import { round } from "../purchases/store";
import { sumMoney } from "../settlements";

export type StockItem = Product & {
  packSize?: number;
  sourceUnit?: string;
  sold?: { qty: number; value: number };
  purchased?: { qty: number; value: number };
  received?: { packs: number; value: number };
};

export type StockBook = {
  products: StockItem[];
  total: number;
  save: (item: StockItem, original?: StockItem) => void;
};

const initial: StockItem[] = [
  { sku: "WAT-1L", name: "Drinking water 1 L", unit: "Bottle", packSize: 12, opening: 60, movement: -6, cost: 10 },
  { sku: "PEP-500", name: "Pepsi 500 ml", unit: "Bottle", packSize: 24, opening: 48, movement: -8, cost: 20 },
  { sku: "NUT-50", name: "Salted peanuts 50 g", unit: "Packet", opening: 40, movement: -5, cost: 7 },
  { sku: "BHU-100", name: "Aloo bhujia 100 g", unit: "Packet", opening: 24, movement: -6, cost: 15 },
  { sku: "SPR-750", name: "Sprite 750 ml", unit: "Bottle", packSize: 24, opening: 24, movement: -12, cost: 21 },
  { sku: "CHA-50", name: "Roasted chana 50 g", unit: "Packet", opening: 20, movement: -20, cost: 8 },
  { sku: "BIS-10", name: "Glucose biscuits", unit: "Pack", opening: 30, movement: -8, cost: 8 },
];

export function units(item: StockItem) {
  return quantity(item) - (item.sold?.qty ?? 0) + (item.purchased?.qty ?? 0) + (item.received?.packs ?? 0) * (item.packSize ?? 1);
}

export function valueAtCost(item: StockItem) {
  if (!units(item)) return 0;
  return sumMoney([stockValue(item), -(item.sold?.value ?? 0), item.purchased?.value ?? 0, item.received?.value ?? 0]);
}

export function unitCost(item: StockItem) {
  return units(item) ? round(valueAtCost(item) / units(item)) : item.cost;
}

const Context = createContext<StockBook | null>(null);

export function RetailStockProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(initial);
  const { products: distribution } = useInventory();
  const { posted } = useSales();
  const sourceUnits = new Map(distribution.map(item => [item.sku, item.unit]));
  const stock = new Map<string, StockItem>(catalog.map(item => [
    item.sku, { ...item, sourceUnit: sourceUnits.get(item.sku) },
  ]));

  // Rebuild from active internal sales so a reversal removes exactly its own units and value.
  for (const sale of posted) {
    if (sale.customer !== "shop") continue;
    for (const line of sale.items) {
      const item: StockItem = stock.get(line.sku) ?? {
        name: line.name, sku: line.sku, unit: line.unit, opening: 0, movement: 0, cost: line.rate,
      };
      item.sourceUnit = line.unit;
      item.received = {
        packs: (item.received?.packs ?? 0) + line.qty,
        value: sumMoney([item.received?.value ?? 0, line.qty * line.rate]),
      };
      stock.set(line.sku, item);
    }
  }
  const { added } = useRetailPurchases();
  for (const line of added.flatMap(bill => bill.items)) {
    const item: StockItem = stock.get(line.sku) ?? {
      name: line.name, sku: line.sku, unit: line.unit, opening: 0, movement: 0, cost: line.rate,
    };
    item.purchased = {
      qty: (item.purchased?.qty ?? 0) + line.qty,
      value: sumMoney([item.purchased?.value ?? 0, line.qty * line.rate]),
    };
    stock.set(line.sku, item);
  }
  // Recompute from the latest entry per day so edits replace earlier deductions.
  const { history } = useRetailDays();
  for (const line of history.flatMap(day => day.items)) {
    const item = stock.get(line.sku);
    if (!item) continue;
    item.sold = {
      qty: (item.sold?.qty ?? 0) + line.qty,
      value: sumMoney([item.sold?.value ?? 0, line.qty * line.cost]),
    };
  }
  const products = Array.from(stock.values());
  const total = sumMoney(products.map(valueAtCost));

  function save(item: StockItem, original?: StockItem) {
    setCatalog(rows => original && rows.some(row => row.sku === original.sku)
      ? rows.map(row => row.sku === original.sku ? item : row)
      : [item, ...rows]);
  }
  return <Context.Provider value={{ products, total, save }}>{children}</Context.Provider>;
}

export function useRetailStock() {
  const stock = useContext(Context);
  if (!stock) throw new Error("Missing RetailStockProvider");
  return stock;
}
