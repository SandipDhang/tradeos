"use client";
import { useAccess } from "../access";
import { useState } from "react";
import { Barcode, Box, Hash, IndianRupee, Package } from "lucide-react";
import type { StockItem, StockBook } from "./retail-stock";
import { useInventory } from "../mock-inventory";
import { Field } from "../item-editor";
import { Button, TextField } from "../ui";

export function ProductForm({ product, onSaved, onCancel, book, retail }: {
  book: StockBook;
  retail: boolean;
  product?: StockItem;
  onSaved: (name: string) => void;
  onCancel: () => void;
}) {
  const {can} = useAccess();
  const { products, save } = book;
  const { products: distribution } = useInventory();
  const [code, setCode] = useState(product?.sku ?? "");
  const source = retail && (product?.received ? product.sourceUnit :
    distribution.find(row => row.sku === code.trim().toUpperCase())?.unit);
  const [error, setError] = useState("");
  const [openingQty,setOpeningQty] = useState(String(product?.opening ?? 0));
  const [tracked,setTracked] = useState(!!product?.tracked);
  const movement = product?.movement ?? 0;
  return (
    <form className="grid gap-4" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const read = (key: string) => String(data.get(key)).trim();
      const sku = read("sku").toUpperCase();
      if (products.some(item => item.sku !== product?.sku && item.sku === sku)) {
        setError("That SKU is already in use. Choose another one.");
        return;
      }
      const name = read("name");
      const opening = Number(read("opening"));
      const lots = product?.tracked ? product.lots : tracked && opening+movement>0 ? [{qty:opening+movement,expiry:read("expiry")}] : [];
      save({ tracked,lots,name, sku, unit: read("unit"), opening: Number(read("opening")), cost: Number(read("cost")), movement,
        ...(source ? { packSize: Number(read("packSize")) } : {}) }, product);
      onSaved(name);
    }}>
      <TextField icon={Package} label="Product name" id="name" name="name" required pattern=".*\S.*"
        placeholder={retail ? "e.g. Salted peanuts 50 g" : "e.g. Pepsi 500 ml"} defaultValue={product?.name} maxLength={80} />
      <TextField icon={Barcode} label="SKU" id="sku" name="sku" required pattern=".*\S.*"
        placeholder="e.g. PEP-500" value={code} onChange={event => setCode(event.target.value)}
        readOnly={(!retail && !!product) || !!product?.received || !!product?.purchased || !!product?.sold} maxLength={24} />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {(product?.purchased || product?.sold) && <p className="text-xs text-slate-600">SKU and unit are linked to shop transactions.</p>}
      <TextField readOnly={(!retail && !!product) || !!product?.purchased || !!product?.sold} icon={Box} label="Unit" id="unit" name="unit" required pattern=".*\S.*"
        placeholder={retail ? "Bottle, packet or piece" : "Carton, case or bottle"} defaultValue={product?.unit} maxLength={20} />
      {source && <div className="grid gap-2 rounded-xl bg-teal-50 p-3">
        <TextField label={`Shop units per ${source.toLowerCase()}`} id="packSize" name="packSize"
          key={source} icon={Box} type="number" required min="1" defaultValue={product?.packSize ?? 1}/>
        <p className="text-xs text-teal-900">Matches a Distribution SKU. This conversion applies to all linked purchases.
          {product?.received && " The SKU is locked while purchases are linked."}</p>
      </div>}
      {!retail && can("Inventory","Manage expiry") && <>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tracked}
          disabled={product?.tracked} onChange={e=>setTracked(e.target.checked)}/>Track expiry dates</label>
        {tracked && !product?.tracked && Number(openingQty)+movement>0 &&
          <Field label="Expiry date for existing stock" type="date" name="expiry" required/>}
        {product?.tracked && <p className="text-xs">Expiry dates are recorded separately for each receipt.</p>}
      </>}
      <TextField readOnly={!!product?.tracked} icon={Hash} label="Opening quantity" id="opening" name="opening" type="number"
        required min={Math.max(0, -movement)} value={openingQty} onChange={e=>setOpeningQty(e.target.value)} />
      {movement !== 0 && <p className="text-xs text-slate-600">{retail ? "Shop movement excluding transfers" : "Net stock movement since opening"}: {movement > 0 ? "+" : ""}{movement}</p>}
      <TextField icon={IndianRupee} label="Opening cost per unit" id="cost" name="cost" type="number"
        required min="0" step="0.01" placeholder="0.00" defaultValue={product?.cost} />
      <p className="text-xs text-slate-600">Demo changes reset on refresh.</p>
      <div className="grid grid-cols-2 gap-3 [&>button]:mt-0!">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{product ? "Save changes" : "Add product"}</Button>
      </div>
    </form>
  );
}
