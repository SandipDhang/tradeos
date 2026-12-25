import { Undo2, LayoutDashboard, Boxes, Users, Truck, ShoppingBag, ShoppingCart, HandCoins, Wallet, ChartColumn } from "lucide-react";

export type Business = "distribution" | "retail";
export const isBusiness = (id: string): id is Business => id === "distribution" || id === "retail";

const links = [
  { slug: "", label: "Dashboard", icon: LayoutDashboard },
  { slug: "inventory", label: "Inventory", icon: Boxes },
  { slug: "customers", label: "Customers", icon: Users, wholesale: true },
  { slug: "suppliers", label: "Suppliers", icon: Truck },
  { slug: "purchases", label: "Purchases", icon: ShoppingBag },
  { slug: "sales", label: "Sales", icon: ShoppingCart },
  { slug: "returns", label: "Returns & damage", icon: Undo2, wholesale: true },
  { slug: "receipts", label: "Receipts", icon: HandCoins, wholesale: true },
  { slug: "payments", label: "Payments", icon: Wallet },
  { slug: "reports", label: "Reports", icon: ChartColumn },
];

export const businessLinks = (business: Business) =>
  links.filter(link => business === "distribution" || !link.wholesale);
