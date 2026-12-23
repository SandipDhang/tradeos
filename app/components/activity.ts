import { periods, type Period } from "../financials";
import { useRange } from "./date-range";
import { billKey } from "./payments/ledger";
import { amount, due, round, usePurchases } from "./purchases/store";
import { balance, useSales } from "./sales/store";
import { allocated, sumMoney } from "./settlements";

export function useActivity() {
  const { includes, end } = useRange();
  const { rows, receipts } = useSales();
  const { bills, payments } = usePurchases();
  const salesThrough = rows.filter(row => row.date <= end)
    .map(row => ({ ...row, received: allocated(receipts, row.ref, end) }));
  const billsThrough = bills.filter(row => row.date <= end)
    .map(row => ({ ...row, paid: allocated(payments, billKey(row), end) }));
  return {
    salesThrough, billsThrough,
    sales: salesThrough.filter(row => includes(row.date)).sort((a,b) => b.date.localeCompare(a.date)),
    purchases: billsThrough.filter(row => includes(row.date)),
    receipts: receipts.filter(row => includes(row.date)),
    payments: payments.filter(row => includes(row.date)),
  };
}

type Figures = Period["combined"];
function figures(sales: number, purchases: number, cost: number, expenses: number): Figures {
  const profit = round(sales - cost - expenses);
  return { sales, purchases, cost, expenses, profit, margin: sales ? profit / sales : null };
}

export function useBusinessPeriod() {
  const { label, includes, sample } = useRange();
  const { sales, purchases, payments, salesThrough, billsThrough } = useActivity();
  const posted = sales.filter(row => !row.order && !row.reversed);
  const external = posted.filter(row => row.customer !== "shop");
  const purchaseTotal = sumMoney(purchases.map(row => amount(row.items)));
  const expenses = sumMoney(payments.filter(row => !row.allocations.length).map(row => row.amount));
  const salesValue = (rows: typeof sales) => sumMoney(rows.map(row => amount(row.items)));
  const cost = (rows: typeof sales) => sumMoney(rows.flatMap(row => row.items.map(item => item.qty * item.cost)));
  // The Retail preview has monthly fixtures only. Split them into dated daily samples.
  function retailTotal(key: "sales" | "purchases" | "cost" | "expenses") {
    return sumMoney(periods.map((period, i) => {
      const first = sample(`2026-${12-i}-01`);
      const days = Number(sample(`2026-${12-i}-31`).slice(-2));
      const part = period.retail[key] / days;
      return sumMoney(Array.from({ length: days }, (_, n) =>
        includes(first.slice(0,8) + String(n+1).padStart(2,"0")) ? round(part*(n+1)) - round(part*n) : 0));
    }));
  }
  const shop = figures(retailTotal("sales"), retailTotal("purchases"), retailTotal("cost"), retailTotal("expenses"));
  return {
    label,
    outstanding: sumMoney(salesThrough.filter(row => !row.order && !row.reversed).map(balance)),
    unpaid: sumMoney(billsThrough.map(due)),
    distribution: figures(salesValue(posted), purchaseTotal, cost(posted), expenses),
    retail: { ...shop, purchases: round(shop.purchases + salesValue(posted.filter(row => row.customer === "shop"))) },
    combined: figures(round(salesValue(external) + shop.sales), round(purchaseTotal + shop.purchases),
      round(cost(external) + shop.cost), round(expenses + shop.expenses)),
  };
}
