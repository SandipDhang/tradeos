import { ChartNoAxesCombined, Users, Truck, Boxes, ShoppingCart, ShoppingBag, Wallet, ClipboardCheck } from "lucide-react";

export const categories = [
  { name: "Financial statements", icon: ChartNoAxesCombined, reports: [
    ["profit-loss", "Profit & loss", "P&L, income, gross profit, net margin"],
    ["balance-sheet", "Balance sheet", "assets, liabilities, equity"],
    ["cash-flow", "Cash flow", "inflows, outflows, net cash"],
    ["monthly", "Monthly performance", "sales, purchases, gross and net profit trend"],
    ["daily", "Daily business summary", "sales purchases receipts payments"],
  ] },
  { name: "Customers", icon: Users, reports: [
    ["customer-summary", "Sales by customer", "customer wise turnover"],
    ["customer-profit", "Gross profit by customer", "customer margin, profitability"],
    ["customer-ledger", "Customer statement", "ledger, opening and closing balance"],
    ["receivables", "Outstanding receivables", "unpaid invoices, dues, collections"],
    ["customer-age", "Receivables ageing", "aging, outstanding by invoice age"],
  ] },
  { name: "Suppliers", icon: Truck, reports: [
    ["supplier-summary", "Purchases by supplier", "supplier wise turnover"],
    ["supplier-ledger", "Supplier statement", "ledger, opening and closing balance"],
    ["payables", "Outstanding payables", "pending bills, dues"],
    ["supplier-age", "Payables ageing", "aging, outstanding by invoice age"],
  ] },
  { name: "Inventory", icon: Boxes, reports: [
    ["stock", "Current stock", "SKU, quantities, units"],
    ["valuation", "Stock valuation", "cost, inventory value"],
    ["movements", "Stock movements", "inward, outward, net quantity"],
    ["out-of-stock", "Out of stock", "unavailable products"],
    ["inactive", "Products without sales", "non-moving, unsold stock"],
  ] },
  { name: "Sales", icon: ShoppingCart, reports: [
    ["sales", "Sales register", "invoices, amount, received, balance"],
    ["sales-products", "Sales by product", "product wise quantity and revenue"],
    ["margins", "Gross profit by product", "cost and margin"],
    ["orders", "Sales orders", "open and converted orders"],
    ["invoices", "Invoice status", "raised, pending, paid"],
    ["reversed", "Reversed sales", "reversals, cancelled"],
  ] },
  { name: "Purchases", icon: ShoppingBag, reports: [
    ["purchases", "Purchase register", "supplier bills, paid, due"],
    ["purchase-products", "Purchases by product", "quantity and cost"],
    ["rates", "Supplier price comparison", "unit cost, purchase rates by product"],
    ["differences", "Invoice discrepancies", "reconciliation, billed vs actual"],
  ] },
  { name: "Receipts & payments", icon: Wallet, reports: [
    ["receipts", "Receipt register", "customer receipts, other incoming payments"],
    ["payments", "Payment register", "supplier payments and expenses"],
    ["receipt-splits", "Receipt allocations", "invoice settlement breakdown"],
    ["payment-splits", "Payment allocations", "invoice settlement breakdown"],
    ["expenses", "Expense breakdown", "spending by expense name"],
    ["cash-book", "Cash book", "cash receipts and cash payments"],
    ["bank-book", "Bank & UPI activity", "bank transfers, online payments"],
    ["methods", "Payment methods", "cash, UPI, bank transfer"],
  ] },
  { name: "Orders & stock control", icon: ClipboardCheck, reports: [
    ["purchase-orders","Purchase orders","supplier received open cancelled"],
    ["expiry","Expiry by batch","expired expiring soon stock"],
    ["sale-returns","Sales returns","refunds credits"],
    ["purchase-returns","Purchase returns","supplier credits refunds"],
    ["damage","Damaged goods","write offs stock loss"],
  ] },
  { name: "Tax & internal sales", icon: ClipboardCheck, reports: [
    ["tax", "Sales tax summary", "GST by tax rate"],
    ["tax-invoices", "Tax by sales invoice", "GST, taxable sales"],
    ["internal", "Sales to Own Retail Shop", "internal transfers and outstanding balances"],
  ] },
] as const;

export type ReportId = typeof categories[number]["reports"][number][0];
export type Sheet = {
  headers: string[];
  rows: string[][];
  totals?: string[];
  note?: string;
  period?: string;
  parties?: [string,string][];
};

const [financials, , suppliers, inventory, , purchases, payments] = categories;
export const retailCategories = [
  financials,
  { name: "Shop sales", icon: ShoppingCart, reports: [
    ["sales", "Daily sales register", "cash UPI totals"],
    ["coverage", "Incomplete product breakdowns", "missing items unitemized estimates"],
    ["weekday", "Sales by day of week", "busy days average daily sales"],
    ["mix", "Cash vs UPI by month", "payment mix shares"],
    ["daily-profit", "Daily profit & margin", "expenses costs"],
  ] },
  { name: "Product performance", icon: ChartNoAxesCombined, reports: [
    ["sales-products", "Best sellers by revenue", "product wise sales quantities"],
    ["quantity", "Most units sold", "popular fast moving products"],
    ["margins", "Gross profit by product", "margin cost profitability"],
    ["below-cost", "Sales below cost", "loss negative margins"],
    ["item-sales", "Itemized sales register", "product rates quantities by date"],
  ] },
  { ...inventory, reports: [
    inventory.reports[0], inventory.reports[1], inventory.reports[2], inventory.reports[3],
    ["low-stock", "Low stock", "reorder replenishment"],
    ["no-sales", "Stock without itemized sales", "inactive slow moving unsold"],
  ] },
  suppliers,
  { ...purchases, reports: [...purchases.reports,
    ["source", "Purchases by source", "external internal distribution"],
    ["internal", "From Own Distribution", "stock transfers linked bills"],
  ] },
  { name: "Cash & bank", icon: Wallet, reports: [
    ["receipts", "Daily receipts", "cash UPI sales collections"],
    ["cash-book", "Cash book", "cash receipts and cash payments"],
    ["bank-book", "Bank & UPI activity", "bank transfers online payments"],
    ["methods", "Payment methods", "cash UPI bank transfer"],
    ["net", "Daily cash movement", "till inflow outflow"],
  ] },
  { name: "Payments & expenses", icon: ClipboardCheck, reports: [
    payments.reports[1], payments.reports[3], payments.reports[4],
    ["expense-list", "Expense register", "spending notes method"],
    ["expense-trend", "Monthly expense trend", "costs share of sales"],
  ] },
] as const;

export type RetailReportId = typeof retailCategories[number]["reports"][number][0];
