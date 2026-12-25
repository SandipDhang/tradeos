import { money, percent } from "../../financials";
import { useActivity, useBusinessPeriod } from "../activity";
import { formatDate, useRange } from "../date-range";
import { expiryStatus, quantity, stockValue, useInventory } from "../mock-inventory";
import { billKey } from "../payments/ledger";
import { amount, due, round, usePurchases } from "../purchases/store";
import { balance, status, taxAmount, total, useSales } from "../sales/store";
import { sumMoney, type Settlement } from "../settlements";
import { type ReportId, type Sheet } from "./catalog";

export const cash = (value: number) => value < 0 ? "−" + money(round(-value)) : money(round(value));
export const sum = <T,>(rows: T[], get: (row: T) => number) => sumMoney(rows.map(get));
export const margin = (profit: number, revenue: number) => percent(revenue ? profit / revenue : null);
export const unique = (list: string[]) => Array.from(new Set(list)).sort();
export const lines = (values: Record<string, number>) => Object.entries(values).map(([key, value]) => [key, cash(value)]);
export const asc = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

type Invoice = {
  credits?: import("../inventory/changes").Change[];
  key: string; party: string; name: string; date: string; ref: string; value: number; paid: number; due: number;
};

export function partyReport(id: ReportId, invoices: Invoice[], records: Settlement[], start: string, end: string, party: string): Sheet {
  const supplier = ["supplier-summary","supplier-age","supplier-ledger","payables"].includes(id);
  const label = supplier ? "Supplier" : "Customer";
  const parties = Array.from(new Map(invoices.map(row => [row.party,row.name])).entries())
    .sort((a,b) => a[1].localeCompare(b[1]));
  const selected = invoices.filter(row => !party || row.party === party);
  const current = selected.filter(row => row.date >= start);
  const open = selected.filter(row => row.due > 0).sort(asc);
  const period = "As of " + formatDate(end);
  if (id.endsWith("-summary")) {
    const rows = parties.flatMap(([key,name]) => {
      const group = current.filter(row => row.party === key);
      return group.length ? [[name, String(group.length), cash(sum(group,r=>r.value)), cash(sum(group,r=>r.paid)), cash(sum(group,r=>r.due))]] : [];
    });
    return { parties, headers: [label,"Invoices","Value",supplier ? "Paid" : "Received","Balance"], rows,
      totals: ["Total",String(current.length),cash(sum(current,r=>r.value)),cash(sum(current,r=>r.paid)),cash(sum(current,r=>r.due))],
      note: "Includes invoices dated in this period with payments through the end date." };
  }
  if (id.endsWith("-ledger")) {
    const docs = new Map(selected.map(row => [row.key,row]));
    const payments = records.flatMap(row => {
      const parts = row.allocations.filter(part => docs.has(part.key));
      if (!parts.length) return [];
      return [{ date: row.date, ref: row.ref, name: docs.get(parts[0].key)!.name, value: -sum(parts,p=>p.amount),
        type: row.amount<0 ? "Refund" : supplier ? "Payment" : "Receipt" }];
    });
    const credits = selected.flatMap(row=>(row.credits ?? []).filter(c=>c.date>=start).map(c=>({
      ref:c.ref,date:c.date,name:row.name,type:"Return",value:-c.value,
    })));
    const events = [...current.map(row => ({ ...row,value:row.value+sum(row.credits ?? [],c=>c.value),
      type: supplier ? "Purchase" : "Sale" })),...credits,...payments].sort(asc);
    const closing = sum(selected,row=>row.due);
    let running = round(closing - sum(events,row=>row.value));
    const opening = running;
    const rows = events.map(row => {
      running = round(running + row.value);
      return [formatDate(row.date),row.name,row.type,row.ref,cash(row.value),cash(running)];
    });
    return { parties, headers: ["Date",label,"Entry","Reference","Change","Balance"], rows,
      totals: ["Closing balance","","","","",cash(closing)],
      note: `Opening balance ${cash(opening)}. ${party ? "" : "The running balance covers all accounts. Select one account for its statement."}` };
  }
  if (id.endsWith("-age")) {
    const buckets = [30,60,90,Infinity];
    function values(group: Invoice[]) {
      return buckets.map((limit,i) => cash(sum(group.filter(row => {
        const age = (Date.parse(end)-Date.parse(row.date))/86400000;
        return age > (buckets[i-1] ?? -1) && age <= limit;
      }),row=>row.due)));
    }
    return { parties, period, headers:[label,"0–30 days","31–60","61–90","91+","Total due"],
      rows: parties.flatMap(([key,name]) => {
        const group = open.filter(row=>row.party===key);
        return group.length ? [[name,...values(group),cash(sum(group,row=>row.due))]] : [];
      }), totals:["Total",...values(open),cash(sum(open,row=>row.due))],
      note:"Age is measured from the invoice date. Payment terms are not recorded in this demo." };
  }
  return { parties, period, headers:[label,"Invoice","Date","Value",supplier ? "Paid" : "Received","Due"],
    rows:open.map(row=>[row.name,row.ref,formatDate(row.date),cash(row.value),cash(row.paid),cash(row.due)]),
    totals:["Total","","",cash(sum(open,r=>r.value)),cash(sum(open,r=>r.paid)),cash(sum(open,r=>r.due))] };
}

export function useReport(id: ReportId, party: string): Sheet {
  const { start,end,includes,today } = useRange();
  const { distribution: d, outstanding, unpaid } = useBusinessPeriod();
  const { adjustments,saleEvents,billEvents,sales, purchases, receipts, payments, salesThrough, billsThrough } = useActivity();
  const { products, changes,total: inventory } = useInventory();
  const { name, receipts: allReceipts, rows: allSales } = useSales();
  const { orders,added,supplierName, payments: allPayments, bills } = usePurchases();
  const losses = adjustments.filter(c=>c.damaged);
  const loss = sum(losses,c=>c.loss);
  const net = saleEvents.filter(row=>!row.order && !row.reversed);
  const posted = sales.filter(row=>!row.order && !row.reversed);
  const issued = salesThrough.filter(row=>!row.order && !row.reversed);
  const customers: Invoice[] = issued.map(row => ({
    credits:row.credits,key: row.ref, ref: row.ref, party: String(row.customer), name: name(row.customer), date:row.date,
    value: total(row.items), paid:row.received, due:balance(row),
  }));
  const suppliers: Invoice[] = billsThrough.map(row=>({
    credits:row.credits,key: billKey(row), ref:row.invoice, party:String(row.supplier), name:supplierName(row.supplier), date:row.date,
    value:amount(row.items),paid:row.paid,due:due(row),
  }));
  const saleItems = net.flatMap(row=>row.items);
  const purchaseItems = billEvents.flatMap(row=>row.items);
  const revenue = sum(posted,row=>total(row.items));
  const collected = sum(receipts,r=>r.amount), paid = sum(payments,r=>r.amount);
  const snapshot = "Current inventory · Live demo snapshot";
  switch (id) {
    case "purchase-orders": return {headers:["Order","Date","Supplier","Value","Status","Invoice"],
      rows:orders.filter(o=>includes(o.date)).map(o=>{
        const bill = added.find(b=>b.orderRef===o.ref && b.date<=end);
        return [o.ref,formatDate(o.date),supplierName(o.supplier),cash(amount(o.items)),bill?"Received":o.cancelled?"Cancelled":"Open",bill?.invoice ?? "—"];
      })};
    case "expiry": return {period:snapshot,headers:["Product","Expiry","Unit","In stock","Status","Value"],
      rows:products.flatMap(p=>(p.lots ?? []).map(l=>[p.name,l.expiry,p.unit,String(l.qty),expiryStatus(l.expiry,today),cash(l.qty*p.cost)]))
        .sort((a,b)=>a[1].localeCompare(b[1])),note:"Expiring soon covers the next 30 days. Expired stock is blocked from sale until removed."};
    case "sale-returns": case "purchase-returns": case "damage": {
      const group = id==="damage"?losses:adjustments.filter(c=>c.kind===(id==="sale-returns"?"Sale return":"Purchase return"));
      return {headers:["Date","Reference","Product","Quantity","Reason",id==="damage"?"Loss":"Credit",...(id==="damage"?[]:["Refund"])],
        rows:group.map(c=>[formatDate(c.date),c.invoice || c.ref,c.item.name,String(c.item.qty),c.reason,
          cash(id==="damage"?c.loss:c.value),...(id==="damage"?[]:[cash(c.refund)])]),
        totals:["Total","","","","",cash(id==="damage"?loss:sum(group,c=>c.value)),...(id==="damage"?[]:[cash(sum(group,c=>c.refund))])]};
    }
    case "profit-loss": return {
      headers:["Particulars","Amount"],
      rows:[...lines({"Sales excluding tax":d.sales,"Cost of goods sold":-d.cost,"Gross profit":d.sales-d.cost,
        "Operating expenses":round(loss-d.expenses),"Damaged stock":-loss}),["Net margin",percent(d.margin)]],
      totals:["Net profit",cash(d.profit)], note:"Includes Distribution sales to Own Retail Shop. Buying inventory affects profit when the goods are sold." };
    case "balance-sheet": {
      const funds = 50000 + sum(allReceipts.filter(r=>r.date<=end),r=>r.amount) - sum(allPayments.filter(r=>r.date<=end),r=>r.amount);
      const stock = inventory - sum(bills.filter(r=>r.date>end),r=>amount(r.original ?? r.items)) +
        sum(changes.filter(c=>c.date>end),c=>(c.kind==="Sale return"?(c.damaged?0:-1):1)*c.item.qty*c.item.cost) +
        sum(allSales.filter(r=>r.date>end && !r.order && !r.reversed).flatMap(r=>r.original ?? r.items),item=>item.qty*item.cost);
      const assets = funds + outstanding + stock;
      const tax = sum(issued,r=>taxAmount(r.items));
      return { period:"As of " + formatDate(end), headers:["Assets, liabilities & equity","Amount"],
        rows:lines({"Cash and bank":funds,"Accounts receivable":outstanding,"Inventory at cost":stock,"Total assets":assets,
          "Accounts payable":unpaid,"Sales tax collected or billed":tax,"Owner’s equity (net assets)":assets-unpaid-tax}),
        totals:["Total liabilities and equity",cash(assets)],
        note:"Illustrative balance sheet. Assumes ₹50,000 opening cash, no tax remittances and no other assets or debts. Historical stock is estimated from current stock and later transactions. Equity is the residual." };
    }
    case "cash-flow": return {headers:["Cash movement","Amount"],rows:lines({
      "Customer receipts":sum(receipts.filter(r=>r.allocations.length),r=>r.amount),
      "Other receipts":sum(receipts.filter(r=>!r.allocations.length),r=>r.amount),
      "Supplier payments":-sum(payments.filter(r=>r.allocations.length),r=>r.amount),"Expenses paid":loss-d.expenses}),
      totals:["Net cash flow",cash(collected-paid)] };
    case "monthly": {
      const months = unique([...net,...billEvents,...payments,...losses].map(r=>r.date.slice(0,7)));
      return { headers:["Month","Sales","Purchases","Gross profit","Expenses","Net profit"],
        rows:months.map(month=>{
          const group = net.filter(row=>row.date.startsWith(month));
          const sales = sum(group,row=>amount(row.items));
          const gross = sales - sum(group.flatMap(row=>row.items),item=>item.cost*item.qty);
          const spent = sum(losses.filter(c=>c.date.startsWith(month)),c=>c.loss)+sum(payments.filter(row=>!row.allocations.length && row.date.startsWith(month)),row=>row.amount);
          const bought = sum(billEvents.filter(row=>row.date.startsWith(month)),row=>amount(row.items));
          return [formatDate(month+"-01").slice(2),cash(sales),cash(bought),cash(gross),cash(spent),cash(gross-spent)];
        }), totals:["Total",cash(d.sales),cash(d.purchases),cash(d.sales-d.cost),cash(d.expenses),cash(d.profit)] };
    }
    case "customer-profit": {
      const parties = Array.from(new Map(net.map(row=>[String(row.customer),name(row.customer)])).entries());
      const selected = net.filter(row=>!party || String(row.customer)===party);
      function values(group: typeof posted) {
        const revenue = sum(group,row=>amount(row.items));
        const cost = sum(group.flatMap(row=>row.items),item=>item.cost*item.qty);
        return [cash(revenue),cash(cost),cash(revenue-cost),margin(revenue-cost,revenue)];
      }
      return { parties, headers:["Customer","Revenue","Cost","Gross profit","Margin"],
        rows:parties.filter(([key])=>!party || key===party).map(([key,label])=>
          [label,...values(selected.filter(row=>String(row.customer)===key))]),
        totals:["Total",...values(selected)] };
    }
    case "daily": return { headers:["Date","Sales","Purchases","Receipts","Payments"],
      rows:unique([...net,...billEvents,...receipts,...payments].map(r=>r.date)).map(date=>[
        formatDate(date),cash(sum(net.filter(r=>r.date===date),r=>total(r.items))),
        cash(sum(billEvents.filter(r=>r.date===date),r=>amount(r.items))),cash(sum(receipts.filter(r=>r.date===date),r=>r.amount)),
        cash(sum(payments.filter(r=>r.date===date),r=>r.amount))]),
      totals:["Total",cash(sum(net,r=>total(r.items))),cash(d.purchases),cash(collected),cash(paid)] };
    case "customer-summary": case "customer-ledger": case "receivables": case "customer-age":
      return partyReport(id,customers,receipts,start,end,party);
    case "supplier-summary": case "supplier-ledger": case "payables": case "supplier-age":
      return partyReport(id,suppliers,payments,start,end,party);
    case "stock": case "valuation": case "out-of-stock": case "inactive": {
      const rows = products.filter(p=>id==="out-of-stock" ? !quantity(p) :
        id==="inactive" ? quantity(p)>0 && !saleItems.some(row=>row.sku===p.sku) : true);
      return { period:id==="inactive" ? undefined : snapshot,
        note:id==="inactive" ? "Current stock for products with no sales during the selected period." : undefined,
        headers:["Product","SKU","Unit","In stock",...(id==="valuation" ? ["Unit cost","Stock value"] : [])],
        rows:rows.map(p=>[p.name,p.sku,p.unit,String(quantity(p)),...(id==="valuation" ? [cash(p.cost),cash(stockValue(p))] : [])]),
        totals:id==="valuation" ? ["Total value","","","","",cash(inventory)] : undefined };
    }
    case "movements": case "sales-products": case "purchase-products": case "margins": {
      const items = id==="purchase-products" ? purchaseItems : id==="movements" ? [...purchaseItems,...saleItems,...losses.map(c=>c.item)] : saleItems;
      const columns = id==="movements" ? ["Bought","Sold","Damaged","Net change"] : id==="margins" ? ["Revenue","Cost","Profit","Margin"] : ["Quantity","Value","Avg. rate"];
      return { headers:["Product","Unit",...columns], rows:unique(items.map(row=>row.sku)).map(sku=>{
        const group = items.filter(row=>row.sku===sku);
        const sold = saleItems.filter(row=>row.sku===sku);
        const qty = sum(group,r=>r.qty);
        const value = amount(group);
        const cost = sum(sold,r=>r.qty*r.cost);
        const out = sum(sold,r=>r.qty);
        const bought = sum(purchaseItems.filter(row=>row.sku===sku),r=>r.qty);
        const damaged = sum(losses.filter(c=>c.item.sku===sku),c=>c.item.qty);
        const data = id==="movements" ? [String(bought),String(out),String(damaged),String(bought-out-damaged)] :
          id==="margins" ? [cash(value),cash(cost),cash(value-cost),margin(value-cost,value)] :
          [String(qty),cash(value),qty?cash(value/qty):"—"];
        return [group[0].name,group[0].unit,...data];
      }),note:id==="movements" ? "Purchases and sales include returns dated in this period. Damage reduces stock separately." : "Product values exclude sales tax." };
    }
    case "sales": case "internal": case "invoices": case "tax-invoices": case "reversed": {
      const group = id==="internal" ? posted.filter(r=>r.customer==="shop") :
        id==="reversed" ? sales.filter(r=>r.reversed) : posted;
      const columns = id==="invoices" ? ["Order","Invoice","Payment"] : id==="tax-invoices" ? ["Before tax","Tax","Total"] :
        id==="reversed" ? ["Original value"] : ["Total","Received","Due"];
      return {headers:["Date","Reference","Customer",...columns], rows:group.map(row=>[
        formatDate(row.date),row.ref,name(row.customer),...(
          id==="invoices" ? [row.fromOrder ?? "Direct",row.invoiced===false ? "Not raised" : "Raised",status(row)] :
          id==="tax-invoices" ? [cash(amount(row.items)),cash(taxAmount(row.items)),cash(total(row.items))] :
          id==="reversed" ? [cash(total(row.items))] : [cash(total(row.items)),cash(row.received),cash(balance(row))]
        )]),
        totals:id==="invoices" || id==="reversed" ? undefined : ["Total","","",...(
          id==="tax-invoices" ? [cash(sum(group,r=>amount(r.items))),cash(sum(group,r=>taxAmount(r.items))),cash(revenue)] :
          [cash(sum(group,r=>total(r.items))),cash(sum(group,r=>r.received)),cash(sum(group,balance))])],
        note:id==="internal" ? "Internal sales are excluded from consolidated revenue." : undefined };
    }
    case "orders": return {headers:["Order date","Order","Customer","Status","Sale","Value"],
      rows:allSales.filter(r=>(r.order || r.fromOrder) && includes(r.orderDate ?? r.date)).map(r=>[
        formatDate(r.orderDate ?? r.date),r.fromOrder ?? r.ref,name(r.customer),r.order || r.date > end ? "Open" : r.reversed ? "Reversed" : "Converted",
        r.order || r.date > end ? "—" : r.ref,cash(total(r.items))]) };
    case "purchases": return {headers:["Date","Invoice","Supplier","Actual","Paid","Due"],
      rows:purchases.map(r=>[formatDate(r.date),r.invoice,supplierName(r.supplier),cash(amount(r.items)),cash(r.paid),cash(due(r))]),
      totals:["Total","","",cash(sum(purchases,r=>amount(r.items))),cash(sum(purchases,r=>r.paid)),cash(sum(purchases,due))]};
    case "differences": return {headers:["Invoice","Supplier","Billed","Actual","Difference"],
      rows:purchases.filter(r=>r.billed!==amount(r.items)).map(r=>[
        r.invoice,supplierName(r.supplier),cash(r.billed),cash(amount(r.items)),cash(r.billed-amount(r.items))]),
      note:"Difference is the invoice amount less the actual item total. Partial payments do not count as discrepancies."};
    case "rates": return {headers:["Product","Unit","Supplier","Date","Unit cost"],
      rows:purchases.flatMap(r=>r.items.map(item=>[item.name,item.unit,supplierName(r.supplier),formatDate(r.date),cash(item.rate)]))
        .sort((a,b)=>a[0].localeCompare(b[0]))};
    case "receipts": case "payments": case "receipt-splits": case "payment-splits":
    case "expenses": case "cash-book": case "bank-book": case "methods": {
      const result = settlementReport(id,receipts,payments,suppliers,customers);
      if (id==="expenses" && losses.length) {
        result.rows.push(["Damaged stock (non-cash)",String(losses.length),cash(loss)]);
        result.totals = ["Total",String(payments.filter(p=>!p.allocations.length).length+losses.length),cash(d.expenses)];
      }
      return result;
    }
    case "tax": return {headers:["Tax rate","Before tax","Tax","Total"],
      rows:Array.from(new Set(saleItems.map(item=>item.tax))).sort((a,b)=>a-b).map(rate=>{
        const items = saleItems.filter(item=>item.tax===rate);
        return [rate+"%",cash(amount(items)),cash(taxAmount(items)),cash(total(items))];
      }),totals:["Total",cash(d.sales),cash(sum(net,r=>taxAmount(r.items))),cash(sum(net,r=>total(r.items)))],
      note:"Based on rates entered on sales. Purchase tax is not captured separately."};
  }
}

export function settlementReport(
  id: "receipts" | "payments" | "receipt-splits" | "payment-splits" | "expenses" | "cash-book" | "bank-book" | "methods",
  receipts: Settlement[], payments: Settlement[], suppliers: Invoice[], customers: Invoice[] = [],
): Sheet {
  const collected = sum(receipts,r=>r.amount), paid = sum(payments,r=>r.amount);
  switch (id) {
    case "receipts": case "payments": case "receipt-splits": case "payment-splits": {
      const incoming = id.startsWith("receipt");
      const records = incoming ? receipts : payments;
      const lookup = new Map((incoming ? customers : suppliers).map(row=>[row.key,row.name]));
      const split = id.endsWith("splits");
      return {headers:["Date","Reference",incoming ? "Received from" : "Paid for","Method","Invoice","Amount"],
        rows:records.flatMap(row=>{
          const cells = [formatDate(row.date),row.ref,row.description ?? lookup.get(row.allocations[0]?.key) ?? "—",row.method];
          return split ? row.allocations.map(part=>[...cells,part.reference,cash(part.amount)]) :
            [[...cells,row.allocations.map(part=>part.reference).join(", ") || "—",cash(row.amount)]];
        }),totals:["Total","","","","",cash(sum(records.filter(r=>!split || r.allocations.length),r=>r.amount))],
        note:split ? "Each row is one invoice allocation. Unlinked amounts are excluded." : undefined};
    }
    case "expenses": {
      const expenses = payments.filter(r=>!r.allocations.length);
      return {headers:["Expense","Entries","Amount"],rows:unique(expenses.map(r=>r.description!)).map(label=>{
        const group = expenses.filter(r=>r.description===label);
        return [label,String(group.length),cash(sum(group,r=>r.amount))];
      }), totals:["Total",String(expenses.length),cash(sum(expenses,r=>r.amount))]};
    }
    case "cash-book": case "bank-book": {
      const matches = (row: Settlement) => id==="cash-book" ? row.method==="Cash" : ["UPI","Bank transfer"].includes(row.method);
      const activity = [...receipts.filter(matches).map(row=>({...row,incoming:true})),
        ...payments.filter(matches).map(row=>({...row,incoming:false}))].sort(asc);
      const lookup = new Map([...customers,...suppliers].map(row=>[row.key,row.name]));
      let change = 0;
      const rows: string[][] = [];
      for (const row of activity) {
        const value = row.incoming ? row.amount : -row.amount;
        change = round(change + value);
        rows.push([formatDate(row.date),row.ref,row.description ?? lookup.get(row.allocations[0]?.key) ?? "—",
          row.method,cash(value),cash(change)]);
      }
      return { headers:["Date","Reference","Party or expense","Method","Change","Net movement"],
        rows, totals:["Net movement","","","","",cash(change)],
        note:"Movement starts at zero for this period. Transactions without a payment method are excluded." };
    }
    case "methods": return {headers:["Payment method","Received","Paid","Net flow"],
      rows:unique([...payments,...receipts].map(r=>r.method)).map(method=>{
        const incoming = sum(receipts.filter(r=>r.method===method),r=>r.amount);
        const outgoing = sum(payments.filter(r=>r.method===method),r=>r.amount);
        return [method,cash(incoming),cash(outgoing),cash(incoming-outgoing)];
      }),totals:["Total",cash(collected),cash(paid),cash(collected-paid)]};
  }
}
