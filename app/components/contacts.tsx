"use client";
import { useAccess } from "./access";
import { useContactActivity } from "./contact-activity";
import { sumMoney } from "./settlements";
import { RecordLink } from "./record-link";


import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Truck, Pencil, Phone, UserRound, Users, Wallet } from "lucide-react";
import { money } from "../financials";
import { Modal } from "./modal";
import { ownDistributionId, useContacts, type Contact, type ContactKind } from "./mock-contacts";
import { RecordsHeader, RecordsToolbar } from "./records";
import { Button, TextField } from "./ui";
import styles from "./records.module.css";

export function ContactDialog({ kind, contact, onDismiss, onSaved, retail = false }: {
  retail?: boolean;
  kind: ContactKind;
  contact?: Contact;
  onDismiss: () => void;
  onSaved: (name: string) => void;
}) {
  const { contacts, save } = useContacts(kind, retail);
  const [error, setError] = useState("");
  return (
    <Modal title={`${contact ? "Edit" : "Add"} ${kind}`} onDismiss={onDismiss}>
      <form className="grid gap-4" onChange={() => setError("")} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name")).trim();
        const mobile = String(data.get("mobile"));
        if (retail && name.toLowerCase() === "own distribution") {
          setError("Own Distribution is already linked to the shop.");
          return;
        }
        if (contacts.some(row => row.id !== contact?.id && row.mobile === mobile &&
          row.name.toLowerCase() === name.toLowerCase())) {
          setError(`This ${kind} already exists with the same mobile number.`);
          return;
        }
        save(name, mobile, contact?.id);
        onSaved(name);
      }}>
        <TextField label={kind === "supplier" ? "Supplier name" : "Customer name"} icon={UserRound} id="contact-name" name="name"
          defaultValue={contact?.name} required pattern=".*\S.*" />
        <TextField label="Mobile number" icon={Phone} id="contact-mobile" name="mobile"
          type="tel" inputMode="numeric" required pattern="[0-9]{10}" title="Enter 10 digits"
          placeholder="10-digit mobile number" defaultValue={contact?.mobile} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onDismiss}>Cancel</Button>
          <Button type="submit">{contact ? "Save changes" : `Save ${kind}`}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function Contacts({ kind, retail = false }: { kind: ContactKind; retail?: boolean }) {
  const supplier = kind === "supplier";
  const {can} = useAccess();
  const label = supplier ? "Supplier" : "Customer";
  const balance = supplier ? "To pay" : "To collect";
  const { contacts: directory } = useContacts(kind, retail);
  const { invoices } = useContactActivity(kind, retail);
  const contacts = directory.map(person => ({
    ...person, internal: retail && person.id === ownDistributionId,
    due: sumMoney(invoices.filter(row => row.contact === person.id).map(row => row.due)),
  }));
  const [editor, setEditor] = useState<Contact | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const search = query.trim().toLowerCase();
  const rows = contacts.filter(row =>
    (row.name.toLowerCase().includes(search) || row.mobile.includes(search.replace(/\s/g, ""))) &&
    (filter === "all" || filter === (row.due ? "due" : "clear"))
  );
  function reset() {
    setQuery("");
    setFilter("all");
  }
  return (
    <main className={`container-width ${styles.page}`}>
      <RecordsHeader allowAdd={can(label+"s","Add")} title={`${label}s`} addLabel={`Add ${kind}`} onAdd={() => setEditor("new")}
        summary={[
          { label: balance, value: money(sumMoney(contacts.map(row => row.due))), icon: supplier ? ArrowUpRight : ArrowDownLeft },
          { label: `${label}s`, value: contacts.length, icon: supplier ? Truck : Users },
          { label: "With dues", value: contacts.filter(row => row.due).length, icon: Wallet },
        ]} />
      <section className={styles.panel} aria-label={`${label} list`}>
        <RecordsToolbar searchLabel={`Search ${kind}s`} placeholder="Search by name or mobile"
          query={query} setQuery={setQuery} filterLabel={`${label} balance`} filter={filter} setFilter={setFilter}
          options={{ all: `All ${kind}s`, due: "With dues", clear: "No dues" }} />
        <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
        {rows.length ? (
          <table className={styles.table} aria-label={`${retail ? "Retail" : "Distribution"} ${kind}s`}>
            <thead><tr>{[label, "Mobile", balance, "Edit"].map(label =>
              <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id}>
                  <th scope="row"><RecordLink retail={retail} section={supplier ? "suppliers" : "customers"} id={row.id}>{row.name}</RecordLink>
                    {row.internal && <small>Internal supplier</small>}
                  </th>
                  <td data-label="Mobile">{row.internal
                    ? "—"
                    : `${row.mobile.slice(0, 5)} ${row.mobile.slice(5)}`}</td>
                  <td data-label={balance} className="font-semibold">
                    {row.due ? money(row.due) : <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-800">No dues</span>}
                  </td>
                  <td>{can(label+"s","Edit") && !row.internal && <Button variant="icon" aria-label={`Edit ${row.name}`} onClick={() => setEditor(row)}>
                    <Pencil size={16} aria-hidden />
                  </Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center">
            <p className="mb-4">No {kind}s match your search or filter.</p>
            <Button variant="secondary" onClick={reset}>Clear filters</Button>
          </div>
        )}
      </section>
      {editor && <ContactDialog retail={retail} kind={kind} contact={editor === "new" ? undefined : editor}
        onDismiss={() => setEditor(null)} onSaved={name => {
          setMessage(`${name} ${editor === "new" ? "added" : "updated"}.`);
          setEditor(null);
          reset();
        }} />}
    </main>
  );
}
