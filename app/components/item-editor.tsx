import type { ComponentProps, ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { money } from "../financials";
import { quantity, type Product } from "./mock-inventory";
import { Button } from "./ui";

export const control = "block mt-1 h-11 w-full min-w-0 rounded-lg border border-slate-300 px-2 text-base font-normal bg-white";
export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return <label className="min-w-0">{label}<input className={control} {...props} /></label>;
}

export type Draft = { expiry?:string; sku: string; qty: string; rate: string; tax: string };
export const blank = { sku: "", qty: "1", rate: "", tax: "" };

export function ItemEditor({ extra, products, lines, setLines, total, sale = false, retailSale = false }: {
  extra?:(line:Draft,index:number,update:(data:Partial<Draft>)=>void)=>ReactNode;
  products: Product[]; lines: Draft[]; setLines: (lines: Draft[]) => void; total: number; sale?: boolean; retailSale?: boolean;
}) {
  const taxable = sale && !retailSale;
  function update(index: number, changes: Partial<Draft>) {
    setLines(lines.map((row, i) => i === index ? { ...row, ...changes } : row));
  }
  return (
    <div className="grid gap-3 rounded-xl bg-slate-50 p-3">
      {lines.map((line, i) => (
        <fieldset key={i} className={`grid min-w-0 ${taxable ? "grid-cols-3" : "grid-cols-[1fr_1fr_auto]"} items-end gap-2 ${taxable ? "sm:grid-cols-[2fr_1fr_1fr_0.9fr_auto]" : "sm:grid-cols-[2fr_1fr_1fr_auto]"}`}>
          <legend className="sr-only">Item {i+1}</legend>
          <label className="col-span-3 min-w-0 sm:col-span-1">Product
            <select className={control} required value={line.sku} onChange={event => {
              const sku = event.target.value;
              update(i, { sku, expiry:undefined, rate: sale ? "" : String(products.find(p => p.sku === sku)?.cost ?? "") });
            }}>
              <option value="">Select product</option>
              {products.map(p => <option value={p.sku} key={p.sku}>{p.name} · {p.unit}{sale ? ` · ${quantity(p)} left` : ""}</option>)}
            </select>
          </label>
          <Field label="Quantity" type="number" required min="1" value={line.qty}
            onChange={e => update(i, { qty: e.target.value })} />
          <Field label={sale ? "Price (₹)" : "Unit cost (₹)"} type="number" required min={retailSale ? "0.01" : "0"} step="0.01" value={line.rate}
            onChange={e => update(i, { rate: e.target.value })} />
          {taxable && <Field label="Tax (%)" type="number" min="0" max="100" step="0.01" placeholder="0"
            value={line.tax} onChange={e => update(i, { tax: e.target.value })} />}
          <div className={taxable ? "col-span-3 justify-self-end sm:col-span-1" : ""}><Button variant="icon" aria-label={`Remove item ${i+1}`} disabled={!retailSale && lines.length === 1}
            onClick={() => setLines(lines.filter((_, index) => index !== i))}><Trash2 size={17} /></Button></div>
          {extra?.(line,i,changes=>update(i,changes))}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" onClick={() => setLines([...lines, blank])}><Plus size={16}/>Add item</Button>
        <strong>{retailSale ? "Itemized" : sale ? "Subtotal" : "Actual total"} {money(total)}</strong>
      </div>
    </div>
  );
}
