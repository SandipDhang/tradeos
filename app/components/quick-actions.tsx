"use client";
import { useAccess } from "./access";
import { PaymentForm } from "./payments/form";
import { ReceiptForm } from "./receipts/form";
import { SaleForm, type Entry } from "./sales/form";
import { useRange } from "./date-range";
import { PurchaseForm } from "./purchases/form";
import { ContactDialog } from "./contacts";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ClipboardList, Plus, ShoppingBag, UserPlus } from "lucide-react";
import { Button } from "./ui";
import styles from "./distribution.module.css";

const actions = [
  { name: "New sale", icon: Plus },
  { name: "Purchase order", icon: ShoppingBag },
  { name: "Sales order", icon: ClipboardList },
  { name: "Add customer", icon: UserPlus },
  { name: "Receipt", icon: ArrowDownLeft },
  { name: "Payment", icon: ArrowUpRight },
];

export function QuickActions() {
  const {can} = useAccess();
  const permitted = [can("Sales","Create direct sale"),can("Purchases","Create purchase order"),
    can("Sales","Create sales order"),can("Customers","Add"),
    can("Receipts","Collect payment") || can("Receipts","Other receipt"),
    can("Payments","Pay supplier") || can("Payments","Record expense")];
  const { entryDate } = useRange();
  const [payment, setPayment] = useState(false);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [receipt, setReceipt] = useState(false);
  const [purchase, setPurchase] = useState(false);
  const [added, setAdded] = useState("");

  return (
    <section className={styles.actions}>
      <h2>Quick actions</h2>
      <div className={styles.buttons}>
        {actions.filter((_,i)=>permitted[i]).map(item => (
          <Button key={item.name} variant={item === actions[0] ? "primary" : "secondary"}
            onClick={() => {
              if (item.name === "Add customer") {
                setAddingCustomer(true);
                return;
              }
              if (item.name === "Purchase order") {
                setPurchase(true);
                return;
              }
              if (item.name === "New sale" || item.name === "Sales order") {
                setEntry(item.name === "New sale" ? "sale" : "order");
                return;
              }
              if (item.name === "Receipt") {
                setReceipt(true);
                return;
              }
              setPayment(true);
            }}>
            <item.icon size={18} aria-hidden />{item.name}
          </Button>
        ))}
      </div>
      {payment && <PaymentForm date={entryDate} close={() => setPayment(false)}
        onSaved={message => { setPayment(false); setAdded(message); }} />}
      {receipt && <ReceiptForm date={entryDate} close={() => setReceipt(false)}
        onSaved={message => { setReceipt(false); setAdded(message); }} />}
      {entry && <SaleForm entry={entry} date={entryDate} close={() => setEntry(null)}
        onSaved={message => { setEntry(null); setAdded(message); }} />}
      {purchase && <PurchaseForm date={entryDate}
        onDismiss={() => setPurchase(false)} onSaved={invoice => {
          setPurchase(false);
          setAdded(`Purchase order ${invoice} saved. Receive it in Purchases.`);
        }} />}
      {addingCustomer && <ContactDialog kind="customer" onDismiss={() => setAddingCustomer(false)} onSaved={name => {
        setAdded(`${name} added to Customers.`);
        setAddingCustomer(false);
      }} />}
      <div aria-live="polite">
        {added && <p className="mt-3 text-sm text-emerald-800">{added}</p>}
      </div>
    </section>
  );
}
