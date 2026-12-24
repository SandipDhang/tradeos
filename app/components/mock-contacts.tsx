"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type Contact = { id: number; name: string; mobile: string };

const initialCustomers: Contact[] = [
  { id: 1, name: "Sunrise Catering", mobile: "9000000001" },
  { id: 2, name: "Market Stores", mobile: "9000000002" },
  { id: 3, name: "Gupta Kirana", mobile: "9000000003" },
  { id: 4, name: "Royal Events", mobile: "9000000004" },
  { id: 5, name: "City Mart", mobile: "9000000005" },
  { id: 6, name: "Sharma General Store", mobile: "9000000006" },
];

const initialSuppliers: Contact[] = [
  { id: 1, name: "City Supplies", mobile: "9000000011" },
  { id: 2, name: "Blue Spring", mobile: "9000000012" },
  { id: 3, name: "Eastern Beverages", mobile: "9000000013" },
  { id: 4, name: "Shree Agencies", mobile: "9000000014" },
  { id: 5, name: "Fresh Drop Water", mobile: "9000000015" },
  { id: 6, name: "Metro Distributors", mobile: "9000000016" },
];

export const ownDistributionId = 1;
const retailSuppliers: Contact[] = [
  { id: ownDistributionId, name: "Own Distribution", mobile: "" },
  { id: 2, name: "Local Foods", mobile: "9000000021" },
  { id: 3, name: "Sunrise Snacks", mobile: "9000000022" },
  { id: 4, name: "Sharma Wholesale", mobile: "9000000023" },
  { id: 5, name: "Golden Biscuits", mobile: "9000000024" },
  { id: 6, name: "Eastern Traders", mobile: "9000000025" },
];

function useDirectory(initial: Contact[]) {
  const [contacts, setContacts] = useState(initial);
  function save(name: string, mobile: string, id?: number) {
    setContacts(rows => id === undefined
      ? [{ id: rows.length + 1, name, mobile }, ...rows]
      : rows.map(row => row.id === id ? { ...row, name, mobile } : row));
  }
  return { contacts, save };
}

export type ContactKind = "customer" | "supplier";
type Directories = Record<ContactKind | "retailSupplier", ReturnType<typeof useDirectory>>;
const ContactsContext = createContext<Directories | null>(null);

export function ContactsProvider({ children }: { children: ReactNode }) {
  const customer = useDirectory(initialCustomers);
  const supplier = useDirectory(initialSuppliers);
  const retailSupplier = useDirectory(retailSuppliers);
  return <ContactsContext.Provider value={{ customer, supplier, retailSupplier }}>{children}</ContactsContext.Provider>;
}

export function useContacts(kind: ContactKind, retail = false) {
  const directories = useContext(ContactsContext);
  if (!directories) throw new Error("Missing ContactsProvider");
  return directories[retail && kind === "supplier" ? "retailSupplier" : kind];
}
