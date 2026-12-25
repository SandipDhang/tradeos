import { WorkspaceHeader } from "../components/workspace-header";
import { LauncherCard } from "../components/launcher-card";
import { sections } from "../mock";

export const metadata = { title: "Workspace · TradeOS" };

export default function Launcher() {
  return (
    <>
      <WorkspaceHeader />
      <main className="container-width workspace">
        <h1>Your workspace</h1>
        <p>Choose a section to get started.</p>
        <nav aria-label="TradeOS sections" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map(section => <LauncherCard key={section.id} sectionId={section.id} />)}
        </nav>
      </main>
    </>
  );
}
