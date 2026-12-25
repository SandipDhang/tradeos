# TradeOS V1

Record daily sales, purchases and expenses separately for Distribution and Retail. Show monthly profit for each business and both combined.

## Access and navigation

Email and password sign-in with JWT authorization. Owners have full access and manage users, roles and business permissions. Users can have multiple roles. Set actions per user, workspace and module. Separate order creation, conversion, invoicing, returns, damage and settlements. Preview permissions before enabling real authorization.

After sign-in, show six destinations: Overview, Distribution, Retail, Notifications, User Management and Bank Accounts.

## Both businesses

- Dashboard with business totals and quick entry actions.
- Inventory with SKU, product name, unit, opening quantity and cost. Purchases increase stock and itemized sales reduce it.
- Suppliers with name and mobile number. Record purchases with supplier, products, actual amounts, applicable tax, payments and outstanding balances.
- Record supplier payments and expenses. Keep invoice values and actual payments traceable and flag discrepancies for reconciliation.
- Report current stock, profit and loss, balance sheet, amounts to collect and bills to pay.

## Distribution

Create purchase orders before receiving goods against an invoice. Only receipt changes stock and supplier balances. Track expiry per product and batch, flag stock expiring within 30 days and block expired batches from sale.

Record partial or full returns against original lines, reduce dues and refund excess payments. Restock usable goods and write off damage at cost. Reflect these changes in inventory, reports and linked Retail purchases.

Manage customers by name and mobile. Record itemized quick sales or convert orders into sales, including applicable tax. Record receipts against sales and other incoming payments.

Selling to Own Retail Shop creates one linked Retail purchase and updates both inventories and balances. Corrections and reversals update both sides. Exclude internal sales, purchases, balances and unrealized internal profit from combined reports.

## Retail

Enter one daily sales total with an optional product breakdown by quantity, unit and rate. Record cash and UPI receipts automatically. Count sales once. Flag incomplete breakdowns because exact stock and profit require item costs and quantities.

## Shared

Overview shows combined dashboard totals and reports. Notifications show collections and bills due. Manage cash, bank accounts and linked UPI IDs, opening balances, transfers and reconciliation.

## Delivery order

Build and review the complete Next.js UI with mock data first. Design the database, backend and APIs only after UI approval.
