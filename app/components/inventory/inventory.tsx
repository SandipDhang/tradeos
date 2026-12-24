"use client";

import { useActivity } from "../activity";
import { useState } from "react";
import { Boxes, CircleOff, Package, Pencil } from "lucide-react";
import { Button } from "../ui";
import { Modal } from "../modal";
import { useInventory } from "../mock-inventory";
import { useRetailDays } from "../retail-days";
import { useRetailStock, unitCost, units, valueAtCost, type StockItem, type StockBook } from "./retail-stock";
import { money } from "../../financials";
import { ProductForm } from "./product-form";
import styles from "../records.module.css";
import { RecordsHeader, RecordsToolbar } from "../records";

function StockList({ items, onEdit, retail }: { items: StockItem[]; retail: boolean; onEdit: (product: StockItem) => void }) {
  return (
    <table className={styles.table} aria-label={retail ? "Retail stock" : "Distribution stock"}>
      <thead>
        <tr>{["Product", "Opening", "In stock", "Unit cost", "Stock value", "Edit"].map(label =>
          <th scope="col" key={label}>{label}</th>)}</tr>
      </thead>
      <tbody>
        {items.map(product => (
          <tr key={product.sku}>
            <th scope="row">{product.name}<small>{product.sku} · {product.unit}
              {product.sourceUnit && (product.packSize ?? 1) > 1 && ` · ${product.packSize} per ${product.sourceUnit.toLowerCase()}`}
            </small>
            {product.received && <small><span className="text-teal-700">From Distribution · +{product.received.packs * (product.packSize ?? 1)}</span></small>}
            </th>
            <td data-label="Opening">{product.opening}</td>
            <td data-label="In stock">
              {units(product) || <span className={styles.empty}>Out of stock</span>}
            </td>
            <td data-label="Unit cost">{money(unitCost(product))}</td>
            <td data-label="Stock value">{money(valueAtCost(product))}</td>
            <td>
              <Button variant="icon" aria-label={`Edit ${product.name}`} onClick={() => onEdit(product)}>
                <Pencil size={16} aria-hidden />
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Inventory() {
  const { sales, purchases } = useActivity();
  const sold = sales.filter(row => !row.order && !row.reversed);
  const book = useInventory();
  return <InventoryScreen book={book} description={`Current stock · ${purchases.length} purchases and ${sold.length} sales in this period`}/>;
}

export function RetailInventory() {
  const book = useRetailStock();
  const { sales } = useActivity();
  const { rows } = useRetailDays();
  const transfers = sales.filter(row => row.customer === "shop" && !row.order && !row.reversed);
  return <InventoryScreen book={book} retail description={
    `Current stock · ${transfers.length} linked ${transfers.length === 1 ? "purchase" : "purchases"} from Distribution in this period` +
    (rows.some(row => row.estimated) ? ". Sales without a product breakdown are excluded from stock changes." : "")
  }/>;
}

function InventoryScreen({ book, description, retail = false }: {
  book: StockBook; description: string; retail?: boolean;
}) {
  const { products, total } = book;
  const [editor, setEditor] = useState<StockItem | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const items = products.filter(product =>
    [product.name, product.sku].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
    && (filter === "all" || (filter === "linked" && !!product.received) || (units(product) > 0 ? "available" : "out") === filter)
  );
  const summary = [
    { label: "Stock value", value: money(total), icon: Boxes },
    { label: "Products", value: products.length, icon: Package },
    { label: "Out of stock", value: products.filter(p => !units(p)).length, icon: CircleOff },
  ];
  function resetFilters() {
    setQuery("");
    setFilter("all");
  }

  return (
    <main className={`container-width ${styles.page}`}>
      <RecordsHeader title="Inventory" addLabel="Add product" onAdd={() => setEditor("new")} summary={summary} />
      <p className="mb-4 text-sm text-slate-600">{description}</p>
      <section className={styles.panel} aria-label="Product list">
        <RecordsToolbar searchLabel="Search products" placeholder="Search by name or SKU"
          query={query} setQuery={setQuery} filterLabel="Stock status" filter={filter} setFilter={setFilter}
          options={{ all: "All stock", available: "In stock", out: "Out of stock",
            ...(retail ? { linked: "From Distribution" } : {}) }} />
        <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
        {items.length ? <StockList retail={retail} items={items} onEdit={setEditor} /> : (
          <div className="text-center p-8">
            <p className="mb-4">No products match your search or filter.</p>
            <Button variant="secondary" onClick={resetFilters}>Clear filters</Button>
          </div>
        )}
      </section>
      {editor && (
        <Modal title={editor === "new" ? "Add product" : "Edit product"} onDismiss={() => setEditor(null)}>
          <ProductForm retail={retail} book={book} product={editor === "new" ? undefined : editor} onCancel={() => setEditor(null)}
            onSaved={name => {
              setMessage(`${name} ${editor === "new" ? "added" : "updated"}.`);
              setEditor(null);
              resetFilters();
            }} />
        </Modal>
      )}
    </main>
  );
}
