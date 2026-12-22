import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { sections } from "../mock";

export function LauncherCard({ section }: { section: (typeof sections)[number] }) {
  const { id, name, color, icon: Icon, description, rows } = section;
  return (
    <Link href={`/${id}`} className="tile">
      <span className="symbol" style={{ color, backgroundColor: color + "10" }}>
        <Icon size={25} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <h2>{name}{id === "notifications" && <span className="count">{rows.length}</span>}</h2>
        <p>{description}</p>
      </div>
      <ArrowUpRight size={18} className="arrow" aria-hidden />
    </Link>
  );
}
