import { percent } from "../../financials";
import { useBusinessPeriod } from "../activity";
import { formatDate, useRange } from "../date-range";
import { units, unitCost, valueAtCost, useRetailStock } from "../inventory/retail-stock";
import { ownDistributionId } from "../mock-contacts";
import { billKey } from "../payments/ledger";
import { usePurchaseBook } from "../purchases/retail-store";
import { actual, amount, due } from "../purchases/store";
import { useRetailDays } from "../retail-days";
import type { Settlement } from "../settlements";
import type { RetailReportId, Sheet } from "./catalog";
import { asc, cash, lines, margin, partyReport, settlementReport, sum, unique } from "./data";

const monthLabel = (month: string) => formatDate(month+"-01").slice(2);
const weekday = (date: string) => new Date(date+"T12:00:00").getDay();

export function useRetailReport(id: RetailReportId, party: string): Sheet {
  const { start, end, includes } = useRange();
  const { retail } = useBusinessPeriod();
  const { rows: days, history } = useRetailDays();
  const { products, total: inventory } = useRetailStock();
  const { visible: bills, through, payments: allPayments, supplierName, added, bills: allBills } = usePurchaseBook(true);
  const payments = allPayments.filter(row=>includes(row.date)).sort(asc);
  const expenses = payments.filter(row=>!row.allocations.length);
  const paid = sum(payments,row=>row.amount);
  const suppliers = through.map(row=>({
    credits:row.credits,key: billKey(row), ref: row.invoice, party: String(row.supplier), name: supplierName(row.supplier),
    date: row.date, value: actual(row), paid: row.paid, due: due(row),
  }));
  const receipts: Settlement[] = days.flatMap(day=>[
    { method:"Cash", amount:day.cash }, { method:"UPI", amount:day.upi },
  ].filter(row=>row.amount>0).map(row=>({
    ...row, date:day.date, ref:day.date+"-"+row.method, description:"Shop sales", allocations:[], note:"",
  }))).sort(asc);
  const dates = unique([...days,...payments,...bills,...through.flatMap(b=>b.credits ?? []).filter(c=>includes(c.date))].map(row=>row.date));
  const months = unique(dates.map(date=>date.slice(0,7)));
  const sold = days.flatMap(day=>day.items.map(item=>({...item,date:day.date})));
  const revenue = sum(sold,item=>item.qty*item.rate);
  const coverage = `Itemized sales cover ${cash(revenue)} of ${cash(retail.sales)}. Sales without item details are excluded.`;
  const estimate = days.some(day=>day.estimated) ? "Profit includes estimated costs for sales without item details." : undefined;
  const bySku = new Map(products.map(product=>[product.sku,product]));
  const flows = through.flatMap(b=>{
    const purchases = includes(b.date) ? [{...b,items:b.original ?? b.items}] : [];
    const returns = (b.credits ?? []).filter(c=>includes(c.date)).map(c=>({
      ...b,date:c.date,items:[{...c.item,qty:-c.item.qty}],
    }));
    return [...purchases,...returns];
  });
  const bought = flows.flatMap(bill=>bill.items.map(item=>{
    const product = bySku.get(item.sku);
    const pack = bill.supplier===ownDistributionId ? product?.packSize ?? 1 : 1;
    return { ...item, unit:product?.unit ?? item.unit, qty:item.qty*pack, value:item.qty*item.rate,
      supplier:bill.supplier, date:bill.date };
  }));
  const productName = (sku: string) => bySku.get(sku)?.name ?? sku;
  const productUnit = (sku: string) => bySku.get(sku)?.unit ?? "—";
  const { sales, cost, profit } = retail;
  const cashSales = sum(days,d=>d.cash), upiSales = sum(days,d=>d.upi);

  switch (id) {
    case "profit-loss": return { headers:["Particulars","Amount"],
      rows:[...lines({"Sales":sales,"Cost of goods sold":-cost,"Gross profit":sales-cost,
        "Operating expenses":-retail.expenses}),["Net margin",percent(retail.margin)]],
      totals:["Net profit",cash(profit)], note:estimate };
    case "balance-sheet": {
      const funds = 10000 + sum(history.filter(d=>d.date<=end),d=>d.sales) -
        sum(allPayments.filter(p=>p.date<=end),p=>p.amount);
      // Historical demo purchases are already included in the starting stock snapshot.
      const liveBills = [...added,...allBills.filter(b=>b.supplier===ownDistributionId)];
      const stock = inventory - sum(liveBills.filter(b=>b.date>end),b=>amount(b.original ?? b.items)) +
        sum(liveBills.flatMap(b=>b.credits ?? []).filter(c=>c.date>end),c=>c.item.rate*c.item.qty) +
        sum(history.filter(d=>d.date>end).flatMap(d=>d.items),i=>i.qty*i.cost);
      const payable = sum(through,due);
      return { period:"As of "+formatDate(end), headers:["Assets, liabilities & equity","Amount"],
        rows:lines({"Cash and bank":funds,"Stock at cost":stock,"Total assets":funds+stock,
          "Supplier balances":payable,"Owner’s equity":funds+stock-payable}),
        totals:["Total liabilities and equity",cash(funds+stock)],
        note:"Illustrative only. Assumes ₹10,000 opening funds and no other assets or debts. Stock uses the demo opening snapshot plus new purchases less itemized sales. Historical stock is approximate." };
    }
    case "cash-flow": return { headers:["Cash movement","Amount"],
      rows:lines({"Cash sales":cashSales,"UPI sales":upiSales,"Supplier payments":retail.expenses-paid,"Expenses":-retail.expenses}),
      totals:["Net cash flow",cash(sales-paid)] };
    case "monthly": case "daily-profit": case "expense-trend": {
      const trend = id==="expense-trend";
      const daily = id==="daily-profit";
      const values = (s:number,p:number,c:number,e:number) => trend ? [cash(s),cash(e),margin(e,s)] :
        [cash(s),cash(p),cash(s-c),cash(e),cash(s-c-e),margin(s-c-e,s)];
      return { headers:trend ? ["Month","Sales","Expenses","Share of sales"] :
        [daily?"Date":"Month","Sales","Purchases","Gross profit","Expenses","Net profit","Margin"],
        rows:(daily?dates:months).map(key=>{
          const matches = (row:{date:string})=>row.date.startsWith(key);
          const group = days.filter(matches);
          return [daily?formatDate(key):monthLabel(key),...values(sum(group,d=>d.sales),
            sum(flows.filter(matches),b=>amount(b.items)),sum(group,d=>d.cost),sum(expenses.filter(matches),p=>p.amount))];
        }), totals:["Total",...values(sales,retail.purchases,cost,retail.expenses)],note:trend?undefined:estimate };
    }
    case "daily": case "net": {
      const till = id==="net";
      const values = (s:number,b:number,p:number)=>till ? [cash(s),cash(p),cash(s-p)] : [cash(s),cash(b),cash(p),cash(s-p)];
      return { headers:till ? ["Date","Cash in","Cash out","Net cash"] : ["Date","Sales","Purchases","Payments","Net flow"],
        rows:dates.map(date=>{
          const day = days.find(d=>d.date===date);
          return [formatDate(date),...values((till?day?.cash:day?.sales) ?? 0,
            sum(flows.filter(b=>b.date===date),b=>amount(b.items)),
            sum(payments.filter(p=>p.date===date && (!till || p.method==="Cash")),p=>p.amount))];
        }),totals:["Total",...values(till?cashSales:sales,retail.purchases,till?sum(payments.filter(p=>p.method==="Cash"),p=>p.amount):paid)],
        note:till?"Cash only. Excludes UPI and bank transfers.":"Purchases exclude tax. Net flow is sales collected less payments made." };
    }
    case "sales": case "coverage": {
      const group = days.filter(day=>id==="sales" || day.estimated);
      return { headers:["Date","Sales","Cash","UPI","Itemized","Without details"],
        rows:group.map(day=>{
          const value = sum(day.items,i=>i.qty*i.rate);
          return [formatDate(day.date),cash(day.sales),cash(day.cash),cash(day.upi),cash(value),cash(day.sales-value)];
        }), totals:["Total",cash(sum(group,d=>d.sales)),cash(sum(group,d=>d.cash)),cash(sum(group,d=>d.upi)),
          cash(sum(group.flatMap(d=>d.items),i=>i.qty*i.rate)),cash(sales-revenue)],note:estimate };
    }
    case "weekday": return { headers:["Weekday","Days","Total sales","Daily average"],
      rows:[1,2,3,4,5,6,0].flatMap(n=>{
        const group = days.filter(d=>weekday(d.date)===n);
        const value = sum(group,d=>d.sales);
        return group.length ? [[["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][n],
          String(group.length),cash(value),cash(value/group.length)]] : [];
      }),note:"Averages use only days with a sales entry." };
    case "mix": return {headers:["Month","Cash","UPI","Sales","UPI share"],
      rows:months.map(key=>{
        const group = days.filter(d=>d.date.startsWith(key));
        const upi = sum(group,d=>d.upi), value = sum(group,d=>d.sales);
        return [monthLabel(key),cash(value-upi),cash(upi),cash(value),margin(upi,value)];
      }),totals:["Total",cash(cashSales),cash(upiSales),cash(sales),margin(upiSales,sales)] };
    case "item-sales": case "below-cost": {
      const loss = id==="below-cost";
      const items = sold.filter(i=>!loss || i.rate<i.cost);
      return { headers:["Date","Product","Unit","Quantity","Rate",loss?"Unit cost":"Sales",loss?"Loss":"Gross profit"],
        rows:items.map(i=>[formatDate(i.date),productName(i.sku),productUnit(i.sku),String(i.qty),cash(i.rate),
          cash(loss?i.cost:i.rate*i.qty),cash((loss?-1:1)*(i.rate-i.cost)*i.qty)]),note:coverage };
    }
    case "sales-products": case "quantity": case "margins": {
      const groups = unique(sold.map(i=>i.sku)).map(sku=>{
        const items = sold.filter(i=>i.sku===sku);
        const value = sum(items,i=>i.qty*i.rate), cost = sum(items,i=>i.qty*i.cost);
        return {sku,value,cost,qty:sum(items,i=>i.qty),gross:value-cost};
      });
      const key = id==="quantity"?"qty":id==="margins"?"gross":"value";
      const costs = sum(groups,g=>g.cost);
      return { headers:["Product","Unit",...(id==="margins"?["Sales","Cost","Gross profit","Margin"]:["Quantity","Avg. rate","Sales"])],
        rows:groups.sort((a,b)=>b[key]-a[key]).map(g=>[productName(g.sku),productUnit(g.sku),
          ...(id==="margins"?[cash(g.value),cash(g.cost),cash(g.gross),margin(g.gross,g.value)]:
            [String(g.qty),cash(g.value/g.qty),cash(g.value)])]),
        totals:id==="margins"?["Total","",cash(revenue),cash(costs),cash(revenue-costs),margin(revenue-costs,revenue)]:
          ["Total","","","",cash(revenue)],note:coverage };
    }
    case "stock": case "valuation": case "out-of-stock": case "low-stock": case "no-sales": {
      const group = products.filter(p=>id==="out-of-stock"?units(p)<=0:id==="low-stock"?units(p)>0 && units(p)<=12:
        id==="no-sales"?units(p)>0 && !sold.some(i=>i.sku===p.sku):true);
      return { headers:["Product","SKU","Unit","In stock",...(id==="valuation"?["Unit cost","Stock value"]:[])],
        period:id==="no-sales"?undefined:"Current inventory · Live demo snapshot",
        rows:group.map(p=>[p.name,p.sku,p.unit,String(units(p)),...(id==="valuation"?[cash(unitCost(p)),cash(valueAtCost(p))]:[])]),
        totals:id==="valuation"?["Total value","","","","",cash(inventory)]:undefined,
        note:id==="no-sales"?"Current stock with no itemized sales in this period. "+coverage:
          (id==="low-stock"?"Demo threshold of 1–12 shop units. ":"")+"Only itemized sales reduce stock." };
    }
    case "movements": case "purchase-products": {
      const moves = id==="movements";
      const skus = unique((moves?[...bought,...sold]:bought).map(i=>i.sku));
      return { headers:["Product","Unit",...(moves?["Bought","Sold","Net change"]:["Quantity","Avg. cost","Value"])],
        rows:skus.map(sku=>{
          const group = bought.filter(i=>i.sku===sku);
          const qty = sum(group,i=>i.qty), value = sum(group,i=>i.value);
          const out = sum(sold.filter(i=>i.sku===sku),i=>i.qty);
          return [productName(sku),productUnit(sku),String(qty),...(moves?[String(out),String(qty-out)]:[qty?cash(value/qty):"—",cash(value)])];
        }),note:"Purchases use shop units and exclude tax. "+(moves?coverage:"") };
    }
    case "supplier-summary": case "supplier-ledger": case "payables": case "supplier-age":
      return partyReport(id,suppliers,payments,start,end,party);
    case "purchases": case "internal": {
      const group = bills.filter(b=>id==="purchases" || b.supplier===ownDistributionId);
      return { headers:["Date","Invoice","Supplier","Actual","Paid","Due"],
        rows:group.map(b=>[formatDate(b.date),b.invoice,supplierName(b.supplier),cash(actual(b)),cash(b.paid),cash(due(b))]),
        totals:["Total","","",cash(sum(group,actual)),cash(sum(group,b=>b.paid)),cash(sum(group,due))],
        note:id==="internal"?"Linked purchases include applicable tax and are excluded from consolidated purchases.":"Actual totals include applicable tax." };
    }
    case "source": return { headers:["Source","Invoices","Before tax","Tax","Paid","Due"],
      rows:[true,false].map(own=>{
        const group = bills.filter(b=>(b.supplier===ownDistributionId)===own);
        return [own?"Own Distribution":"Outside suppliers",String(group.length),cash(sum(group,b=>amount(b.items))),
          cash(sum(group,b=>b.tax ?? 0)),cash(sum(group,b=>b.paid)),cash(sum(group,due))];
      }) };
    case "differences": return { headers:["Invoice","Supplier","Billed","Actual","Difference"],
      rows:bills.filter(b=>b.billed!==actual(b)).map(b=>[b.invoice,supplierName(b.supplier),cash(b.billed),cash(actual(b)),cash(b.billed-actual(b))]),
      note:"Billed less actual invoice value, including applicable tax. Partial payments are excluded from this comparison." };
    case "rates": return { headers:["Product","Unit","Supplier","Date","Unit cost"],
      rows:bought.map(i=>[i.name,i.unit,supplierName(i.supplier),formatDate(i.date),cash(i.value/i.qty)]).sort((a,b)=>a[0].localeCompare(b[0])),
      note:"Rates per shop unit before tax." };
    case "expense-list": return { headers:["Date","Expense","Method","Note","Amount"],
      rows:expenses.map(p=>[formatDate(p.date),p.description ?? "—",p.method,p.note || "—",cash(p.amount)]),
      totals:["Total","","","",cash(retail.expenses)] };
    case "receipts": case "payments": case "payment-splits": case "expenses": case "cash-book": case "bank-book": case "methods":
      return settlementReport(id,receipts,payments,suppliers);
  }
}
