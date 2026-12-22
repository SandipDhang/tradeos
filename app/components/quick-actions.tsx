import { useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ClipboardList, IndianRupee, Plus, ShoppingBag, UserPlus, X } from "lucide-react";
import { Button, TextField } from "./ui";
import { money } from "../financials";
import styles from "./distribution.module.css";

const actions = [
  { name: "New sale", icon: Plus, field: "Customer" },
  { name: "Purchase", icon: ShoppingBag, field: "Supplier" },
  { name: "Sales order", icon: ClipboardList, field: "Customer" },
  { name: "Add customer", icon: UserPlus, field: "Customer name" },
  { name: "Receipt", icon: ArrowDownLeft, field: "Received from" },
  { name: "Payment", icon: ArrowUpRight, field: "Payee or expense" },
];

type Draft = { action: string; name: string; detail: string };

export function QuickActions({ month }: { month: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState(actions[0]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const customer = action.name === "Add customer";

  return (
    <section className={styles.actions}>
      <h2>Quick actions</h2>
      <div className={styles.buttons}>
        {actions.map(item => (
          <Button key={item.name} variant={item === actions[0] ? "primary" : "secondary"}
            onClick={() => {
              setAction(item);
              dialog.current?.showModal();
            }}>
            <item.icon size={18} aria-hidden />{item.name}
          </Button>
        ))}
      </div>
      <div aria-live="polite">
        {drafts.length > 0 && (
          <details className={styles.drafts}>
            <summary>Demo drafts ({drafts.length}) · {drafts[0].action} saved</summary>
            {drafts.map(({ action, name, detail }, index) => (
              <p key={index}>{action} · {name} · {detail}</p>
            ))}
          </details>
        )}
      </div>
      <dialog onClose={e => e.currentTarget.querySelector("form")?.reset()} ref={dialog} aria-labelledby="entry-title" className={styles.entry}>
        <div className="flex items-center justify-between">
          <h2 id="entry-title">{action.name}</h2>
          <Button variant="icon" aria-label="Close" onClick={() => dialog.current?.close()}><X size={20}/></Button>
        </div>
        <p>Distribution · {month}</p>
        <form className="grid gap-4 mt-5" key={action.name} onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const detail = customer ? String(data.get("mobile")) : money(Number(data.get("amount")));
          setDrafts(previous => [{ action: action.name, name: String(data.get("party")).trim(), detail }, ...previous]);
          dialog.current?.close();
        }}>
          <TextField label={action.field} name="party" id="party" icon={action.icon} required pattern=".*\S.*" />
          {customer
            ? <TextField label="Mobile number" name="mobile" id="mobile" icon={UserPlus} type="tel" required pattern="[0-9]{10}" title="Enter 10 digits" />
            : <TextField label="Amount (₹)" name="amount" id="amount" icon={IndianRupee} type="number" step="0.01" min="0.01" required />}
          <p>Demo drafts stay on this screen only and don’t change the totals.</p>
          <Button type="submit">Save demo draft</Button>
        </form>
      </dialog>
    </section>
  );
}
