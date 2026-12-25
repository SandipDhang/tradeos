import { netDocument } from "./inventory/changes";
import { useInventory } from "./mock-inventory";
import { useRetailPurchases } from "./purchases/retail-store";
import { useRetailDays } from "./retail-days";
import { type Period } from "../financials";
import { useRange } from "./date-range";
import { billKey } from "./payments/ledger";
import { amount, due, round, usePurchases } from "./purchases/store";
import { balance, useSales } from "./sales/store";
import { allocated, sumMoney } from "./settlements";

export function useActivity() {
  const { includes, end } = useRange();
  const {changes} = useInventory();
  const { rows, receipts } = useSales();
  const { bills, payments } = usePurchases();
  const salesThrough = rows.filter(row => row.date <= end)
    .map(row => ({ ...netDocument(row,[],end), received: allocated(receipts, row.ref, end) }));
  const billsThrough = bills.filter(row => row.date <= end)
    .map(row => ({ ...netDocument(row,[],end), paid: allocated(payments, billKey(row), end) }));
  const adjustments = changes.filter(c=>includes(c.date));
  // Income and movement reports post credits on the return date, including older invoices.
  const saleEvents = salesThrough.filter(s=>includes(s.date)).map(s=>({...s,items:s.original ?? s.items}));
  const billEvents = billsThrough.filter(b=>includes(b.date)).map(b=>({...b,items:b.original ?? b.items}));
  for (const change of adjustments) {
    const item = {...change.item,qty:-change.item.qty};
    if (change.kind==="Sale return") {
      const sale = salesThrough.find(s=>s.ref===change.key)!;
      saleEvents.push({...sale,date:change.date,items:[item]});
    } else if (change.kind==="Purchase return") {
      const bill = billsThrough.find(b=>billKey(b)===change.key)!;
      billEvents.push({...bill,date:change.date,items:[item]});
    }
  }
  return {
    adjustments,saleEvents,billEvents,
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
  const { label, includes } = useRange();
  const { added, payments: shopPayments } = useRetailPurchases();
  const { rows } = useRetailDays();
  const { saleEvents:sales, billEvents:purchases, adjustments, payments, salesThrough, billsThrough } = useActivity();
  const posted = sales.filter(row => !row.order && !row.reversed);
  const external = posted.filter(row => row.customer !== "shop");
  const purchaseTotal = sumMoney(purchases.map(row => amount(row.items)));
  const expenses = sumMoney([...payments.filter(row => !row.allocations.length).map(row => row.amount), ...adjustments.map(c=>c.loss)]);
  const salesValue = (rows: typeof sales) => sumMoney(rows.map(row => amount(row.items)));
  const cost = (rows: typeof sales) => sumMoney(rows.flatMap(row => row.items.map(item => item.qty * item.cost)));
  function retailTotal(key: "sales" | "purchases" | "cost") {
    return sumMoney(rows.map(day => day[key]));
  }
  const shopPurchases = sumMoney([retailTotal("purchases"), ...added.filter(row => includes(row.date)).map(row => amount(row.items))]);
  const shopExpenses = sumMoney(shopPayments.filter(row => !row.allocations.length && includes(row.date)).map(row => row.amount));
  const shop = figures(retailTotal("sales"), shopPurchases, retailTotal("cost"), shopExpenses);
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
