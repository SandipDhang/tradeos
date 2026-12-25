"use client";
import { useAccess } from "./access";
import { NotificationCount } from "./notifications";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { sections } from "../mock";

export function LauncherCard({ sectionId }: { sectionId:string }) {
  const section = sections.find(s=>s.id===sectionId)!;
  const {destination} = useAccess();
  const href = destination(sectionId);
  if (!href) return null;
  const { id, name, color, icon: Icon, description } = section;
  return (
    <Link href={href} className="tile">
      <span className="symbol" style={{ color, backgroundColor: color + "10" }}>
        <Icon size={25} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <h2>{name}{id === "notifications" && <NotificationCount />}</h2>
        <p>{description}</p>
      </div>
      <ArrowUpRight size={18} className="arrow" aria-hidden />
    </Link>
  );
}
