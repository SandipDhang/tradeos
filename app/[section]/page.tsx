import { notFound } from "next/navigation";
import { Distribution } from "../components/distribution";
import { Overview } from "../components/overview";
import { SectionPreview } from "../components/section-preview";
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

  return Dashboard ? <Dashboard /> : <SectionPreview section={section} />;
}
