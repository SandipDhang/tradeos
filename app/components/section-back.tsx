import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function SectionBack({ href = "/launcher", label = "All sections" } = {}) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-blue-700">
      <ArrowLeft size={16} aria-hidden /> {label}
    </Link>
  );
}
