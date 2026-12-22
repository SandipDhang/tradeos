import { notFound } from "next/navigation";
import { Distribution } from "../components/distribution";
import { Overview } from "../components/overview";
import { SectionBack } from "../components/section-back";
import { Retail } from "../components/retail";
import { sections } from "../mock";

export const dynamicParams = false;
export function generateStaticParams() {
  return sections.map(({ id }) => ({ section: id }));
}

export default async function Preview({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = sections.find(({ id }) => id === section);
  if (!item) notFound();

  const Dashboard = section === "overview" ? Overview : section === "distribution" ? Distribution : section === "retail" ? Retail : null;

  return (
    <>
      {Dashboard ? <Dashboard /> : (
        <main className="workspace mx-auto w-11/12 max-w-3xl">
          <SectionBack />
          <h1 className="my-6">{item.name}</h1>
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="eyebrow">{item.caption} · December 2026</p>
            {item.rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-4 border-b border-slate-100 last:border-0 last:pb-0 text-sm sm:text-base">
                <span>{label}</span><strong className="text-right tabular-nums">{value}</strong>
              </div>
            ))}
          </section>
        </main>
      )}
    </>
  );
}
