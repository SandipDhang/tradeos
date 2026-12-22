import { notFound } from "next/navigation";
import { businessLinks, isBusiness, type Business } from "../../business";
import { Inventory } from "../../components/inventory/inventory";
import { financialRows, money, periods } from "../../financials";

export const dynamicParams = false;
export function generateStaticParams() {
  return (["distribution", "retail"] as const).flatMap(section =>
    businessLinks(section).filter(link => link.slug).map(link => ({ section, module: link.slug }))
  );
}

function preview(business: Business, slug: string) {
  const totals = periods[0][business];
  const wholesale = business === "distribution";
  switch (slug) {
    case "inventory": return [["Water 1 L", "48 bottles"], ["Salted peanuts", "30 packets"]];
    case "customers": return [["Sunrise Catering", "Customer"], ["Market Stores", "Customer"]];
    case "suppliers": return wholesale ? [["City Supplies", "Beverages"], ["Blue Spring", "Water"]] : [["Own Distribution", "Beverages"], ["Local Foods", "Snacks"]];
    case "sales": return [["Total sales", money(totals.sales)]];
    case "purchases": return [["Total purchases", money(totals.purchases)]];
    case "receipts": return [["Sunrise Catering", money(12500)], ["Market Stores", money(4800)]];
    case "payments": return [[wholesale ? "City Supplies" : "Local Foods", money(8200)], ["Electricity", money(1200)]];
    case "reports": return financialRows(totals);
    default: notFound();
  }
}

export default async function BusinessPage({ params }: { params: Promise<{ section: string; module: string }> }) {
  const { section, module: slug } = await params;
  if (!isBusiness(section)) notFound();
  const link = businessLinks(section).find(item => item.slug === slug);
  if (!link) notFound();
  if (section === "distribution" && slug === "inventory") return <Inventory />;
  const rows = preview(section, slug);

  return (
    <main className="container-width py-9">
      <h1>{link.label}</h1>
      <p>Sample preview · {periods[0].label}</p>
      <dl className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-2 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-b border-slate-100 py-4 last:border-0">
            <dt>{name}</dt><dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
