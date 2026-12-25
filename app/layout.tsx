import { AccessProvider } from "./components/access";
import { AccountsProvider } from "./components/accounts/store";
import { UsersProvider } from "./components/users";
import { NotificationProvider } from "./components/notifications";
import { RetailPurchasesProvider } from "./components/purchases/retail-store";
import { RetailStockProvider } from "./components/inventory/retail-stock";
import { RetailDaysProvider } from "./components/retail-days";
import { RangeProvider } from "./components/date-range";
import { SalesProvider } from "./components/sales/store";
import { PurchaseProvider } from "./components/purchases/store";
import { ContactsProvider } from "./components/mock-contacts";
import { InventoryProvider } from "./components/mock-inventory";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = { title: "TradeOS · Owner preview" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <RangeProvider>
          <InventoryProvider>
            <ContactsProvider>
              <PurchaseProvider>
                <SalesProvider>
                  <RetailDaysProvider>
                    <RetailPurchasesProvider>
                      <RetailStockProvider>
                        <NotificationProvider>
                          <UsersProvider>
                            <AccountsProvider><AccessProvider>{children}</AccessProvider></AccountsProvider>
                          </UsersProvider>
                        </NotificationProvider>
                      </RetailStockProvider>
                    </RetailPurchasesProvider>
                  </RetailDaysProvider>
                </SalesProvider>
              </PurchaseProvider>
            </ContactsProvider>
          </InventoryProvider>
        </RangeProvider>
      </body>
    </html>
  );
}
