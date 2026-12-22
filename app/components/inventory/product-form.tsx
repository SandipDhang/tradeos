import { useState } from "react";
import { Barcode, Box, Hash, IndianRupee, Package } from "lucide-react";
import { type Product, useInventory } from "../mock-inventory";
import { Button, TextField } from "../ui";

export function ProductForm({ product, onSaved, onCancel }: {
  product?: Product;
  onSaved: (name: string) => void;
  onCancel: () => void;
}) {
  const { products, save } = useInventory();
  const [error, setError] = useState("");
  const movement = product?.movement ?? 0;
  return (
    <form className="grid gap-4" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const read = (key: string) => String(data.get(key)).trim();
      const sku = read("sku").toUpperCase();
      if (products.some(item => item !== product && item.sku === sku)) {
        setError("That SKU is already in use. Choose another one.");
        return;
      }
      const name = read("name");
      save({ name, sku, unit: read("unit"), opening: Number(read("opening")), cost: Number(read("cost")), movement }, product);
      onSaved(name);
    }}>
      <TextField icon={Package} label="Product name" id="name" name="name" required pattern=".*\S.*"
        placeholder="e.g. Pepsi 500 ml" defaultValue={product?.name} maxLength={80} />
      <TextField icon={Barcode} label="SKU" id="sku" name="sku" required pattern=".*\S.*"
        placeholder="e.g. PEP-500" defaultValue={product?.sku} maxLength={24} />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <TextField icon={Box} label="Unit" id="unit" name="unit" required pattern=".*\S.*"
        placeholder="Carton, case or bottle" defaultValue={product?.unit} maxLength={20} />
      <TextField icon={Hash} label="Opening quantity" id="opening" name="opening" type="number"
        required min={Math.max(0, -movement)} defaultValue={product?.opening ?? 0} />
      {movement !== 0 && <p className="text-xs text-slate-600">Net stock movement since opening: {movement > 0 ? "+" : ""}{movement}</p>}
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
