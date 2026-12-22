import { ChartNoAxesCombined, Truck, Store, Bell, Users, Landmark } from "lucide-react";

import { financialRows, money, periods } from "./financials";

const { distribution, retail, combined } = periods[0];
export const sections = [
  { id: "overview", name: "Overview", icon: ChartNoAxesCombined, color: "#5146b6",
    description: "See both businesses together.", caption: "Combined monthly totals", rows: financialRows(combined) },
  { id: "distribution", name: "Distribution", icon: Truck, color: "#175bc5",
    description: "Wholesale orders, stock and receipts.", caption: "Wholesale monthly totals", rows: financialRows(distribution) },
  { id: "retail", name: "Retail", icon: Store, color: "#007566",
    description: "Daily sales, purchases and stock.", caption: "Shop monthly totals", rows: financialRows(retail) },
  { id: "notifications", name: "Notifications", icon: Bell, color: "#ad570f",
    description: "Check collections and bills due.", caption: "Upcoming payments", rows: [
      ["Collect from Sunrise Catering · 23 Dec", money(4200)],
      ["Pay City Supplies · 26 Dec", money(8100)],
    ] },
  { id: "users", name: "User Management", icon: Users, color: "#885098",
    description: "Review roles and business access.", caption: "People and roles", rows: [
      ["Owner", "Both businesses"], ["Salesman", "Distribution"], ["Accountant", "Retail"],
    ] },
  { id: "accounts", name: "Bank Accounts", icon: Landmark, color: "#36647c",
    description: "Check balances and linked UPI IDs.", caption: "Account balances", rows: [
      ["Current account •• 2048", money(85200)], ["Savings account •• 6710", money(32700)],
      ["UPI · Shop counter", "Linked to •• 6710"],
    ] },
];
