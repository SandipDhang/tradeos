export const money = (amount: number) => "₹" + amount.toLocaleString("en-IN");

type Activity = {
  sales: number;
  purchases: number;
  cost: number;
  expenses: number;
};

function summarize(activity: Activity) {
  const { sales, cost, expenses } = activity;
  const profit = sales - cost - expenses;
  return { ...activity, profit, margin: sales ? profit / sales : null };
}

// Mock figures exclude internal transfers. Purchases can include unsold stock.
function period(label: string, wholesale: Activity, shop: Activity) {
  return {
    label,
    distribution: summarize(wholesale),
    retail: summarize(shop),
    combined: summarize({
      sales: wholesale.sales + shop.sales,
      purchases: wholesale.purchases + shop.purchases,
      cost: wholesale.cost + shop.cost,
      expenses: wholesale.expenses + shop.expenses,
    }),
  };
}

export const periods = [
  period("December 2026",
    { sales: 320000, purchases: 245000, cost: 240000, expenses: 32000 },
    { sales: 120000, purchases: 95000, cost: 90000, expenses: 12000 }),
  period("November 2026",
    { sales: 295000, purchases: 226000, cost: 222000, expenses: 30000 },
    { sales: 128000, purchases: 96000, cost: 93500, expenses: 11500 }),
  period("October 2026",
    { sales: 281000, purchases: 212000, cost: 209000, expenses: 31000 },
    { sales: 109000, purchases: 84000, cost: 81200, expenses: 10800 }),
];

export type Period = (typeof periods)[number];
export const metrics = [
  ["sales", "Sales"], ["purchases", "Purchases"], ["cost", "Cost of goods sold"],
  ["expenses", "Expenses"], ["profit", "Net profit"], ["margin", "Net margin"],
] as const;

export function financialRows(totals: Period["combined"]) {
  return metrics.map(([key, label]) => [
    label, key === "margin" ? percent(totals.margin) : money(totals[key]),
  ]);
}

export function percent(value: number | null) {
  return value === null ? "—" : (value * 100).toFixed(1) + "%";
}
