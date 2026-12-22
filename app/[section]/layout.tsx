import { isBusiness } from "../business";
import { BusinessShell } from "../components/business-shell";
import { WorkspaceHeader } from "../components/workspace-header";

export default async function SectionLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return isBusiness(section)
    ? <BusinessShell business={section}>{children}</BusinessShell>
    : <><WorkspaceHeader />{children}</>;
}
