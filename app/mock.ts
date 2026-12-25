import { ChartNoAxesCombined, Truck, Store, Bell, Users, Landmark } from "lucide-react";

import { financialRows, periods } from "./financials";

const { distribution, retail, combined } = periods[0];
export const sections = [
  { id: "overview", name: "Overview", icon: ChartNoAxesCombined, color: "#5146b6",
    description: "See both businesses together.", caption: "Combined monthly totals", rows: financialRows(combined) },
  { id: "distribution", name: "Distribution", icon: Truck, color: "#175bc5",
    description: "Wholesale orders, stock and receipts.", caption: "Wholesale monthly totals", rows: financialRows(distribution) },
  { id: "retail", name: "Retail", icon: Store, color: "#007566",
    description: "Daily sales, purchases and stock.", caption: "Shop monthly totals", rows: financialRows(retail) },
  { id: "notifications", name: "Notifications", icon: Bell, color: "#ad570f",
    description: "Check collections and bills due.", caption: "Open balances", rows: [] },
  { id: "users", name: "User Management", icon: Users, color: "#885098",
    description: "Review roles and business access.", caption: "People and roles", rows: [] },
  { id: "accounts", name: "Bank Accounts", icon: Landmark, color: "#36647c",
    description: "Check balances and linked UPI IDs.", caption: "Account balances", rows: [] },
];
