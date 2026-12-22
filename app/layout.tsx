import { InventoryProvider } from "./components/mock-inventory";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = { title: "TradeOS · Owner preview" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN"><body><InventoryProvider>{children}</InventoryProvider></body></html>;
}
