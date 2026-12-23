import Link from "next/link";
import type { ReactNode } from "react";

export function RecordLink({ section, id, children, view }: {
  section: "sales" | "purchases" | "customers" | "suppliers";
  view?: string; id: string | number; children: ReactNode;
}) {
  return <Link aria-label={view} className={view ? "button icon" : "wrap-anywhere font-semibold text-blue-700 underline-offset-4 hover:underline"}
    href={{ pathname: "/distribution/" + section, query: { detail: String(id) } }}>{children}</Link>;
}
