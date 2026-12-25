import { RetailSales } from "../../components/sales/retail-sales";
import { Adjustments } from "../../components/inventory/adjustments";
import { Reports } from "../../components/reports/reports";
import { Payments } from "../../components/payments/payments";
import { Receipts } from "../../components/receipts/receipts";
import { Sales } from "../../components/sales/sales";
import { ContactDetails } from "../../components/contact-details";
import { InvoiceDetails } from "../../components/invoice-details";
import { ModulePreview } from "../../components/module-preview";
import { Purchases } from "../../components/purchases/purchases";
import { Contacts } from "../../components/contacts";
import { notFound } from "next/navigation";
import { businessLinks, isBusiness } from "../../business";
import { Inventory, RetailInventory } from "../../components/inventory/inventory";


export const dynamicParams = false;
export function generateStaticParams() {
  return (["distribution", "retail"] as const).flatMap(section =>
    businessLinks(section).filter(link => link.slug).map(link => ({ section, module: link.slug }))
  );
}

export default async function BusinessPage({ params, searchParams }: { searchParams: Promise<{ detail?: string }>; params: Promise<{ section: string; module: string }> }) {
  const { section, module: slug } = await params;
  if (!isBusiness(section)) notFound();
  const link = businessLinks(section).find(item => item.slug === slug);
  if (!link) notFound();
  const { detail } = await searchParams;
  if (section === "retail" && slug === "suppliers") {
    return detail ? <ContactDetails kind="supplier" id={Number(detail)} retail /> : <Contacts kind="supplier" retail />;
  }
  if (slug === "purchases") {
    return detail ? <InvoiceDetails purchase id={detail} retail={section === "retail"}/> : <Purchases retail={section === "retail"}/>;
  }
  if (detail && section === "distribution") {
    if (slug === "customers" || slug === "suppliers")
      return <ContactDetails kind={slug === "customers" ? "customer" : "supplier"} id={Number(detail)} />;
    if (slug === "sales")
      return <InvoiceDetails purchase={false} id={detail} />;
  }
  if (slug === "returns") return <Adjustments />;
  if (slug === "reports") return <Reports detail={detail} section={section} />;
  if (slug === "inventory") return section === "retail" ? <RetailInventory /> : <Inventory />;
  if (section === "distribution" && slug === "customers") return <Contacts kind="customer" />;
  if (section === "distribution" && slug === "suppliers") return <Contacts kind="supplier" />;
  if (slug === "sales") return section === "retail" ? <RetailSales /> : <Sales />;
  if (section === "distribution" && slug === "receipts") return <Receipts />;
  if (slug === "payments") return <Payments retail={section === "retail"} />;
  return <ModulePreview section={section} slug={slug} title={link.label} />;
}
