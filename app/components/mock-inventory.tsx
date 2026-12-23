"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type Product = {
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

type Inventory = {
  products: Product[];
  total: number;
  receive: (items: { sku: string; qty: number }[]) => void;
  save: (product: Product, original?: Product) => void;
};

const InventoryContext = createContext<Inventory | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState(initial);
  const total = products.reduce((sum, product) => sum + stockValue(product), 0);

  function save(product: Product, original?: Product) {
    setProducts(items => original
      ? items.map(item => item.sku === original.sku ? product : item)
      : [product, ...items]);
  }

  const receive: Inventory["receive"] = items => {
    setProducts(rows => rows.map(product => {
      const received = items.filter(item => item.sku === product.sku).reduce((sum, item) => sum + item.qty, 0);
      return received ? { ...product, movement: product.movement + received } : product;
    }));
  };
  return <InventoryContext.Provider value={{ products, total, save, receive }}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const inventory = useContext(InventoryContext);
  if (!inventory) throw new Error("Missing InventoryProvider");
  return inventory;
}
