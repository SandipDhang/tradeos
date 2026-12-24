import Link from "next/link";
import type { ReactNode } from "react";

export function RecordLink({ section, id, children, view, retail = false }: {
  section: "sales" | "purchases" | "customers" | "suppliers";
  retail?: boolean; view?: string; id: string | number; children: ReactNode;
}) {
  return <Link aria-label={view} className={view ? "button icon" : `wrap-anywhere font-semibold ${retail ? "text-teal-700" : "text-blue-700"} underline-offset-4 hover:underline`}
    href={{ pathname: (retail ? "/retail/" : "/distribution/") + section, query: { detail: String(id) } }}>{children}</Link>;
}
