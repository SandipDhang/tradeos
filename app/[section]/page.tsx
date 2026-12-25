import { UserManagement } from "../components/users";
import { notFound } from "next/navigation";
import { Distribution } from "../components/distribution";
import { Notifications } from "../components/notifications";
import { Overview } from "../components/overview";
import { Accounts } from "../components/accounts/accounts";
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

  if (section === "users") return <UserManagement />;
  if (section === "notifications") return <Notifications />;
  if (section === "accounts") return <Accounts />;
  const Dashboard = section === "overview" ? Overview : section === "distribution" ? Distribution : Retail;

  return <Dashboard />;
}
