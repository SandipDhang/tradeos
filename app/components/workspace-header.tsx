"use client";
import { useAccess } from "./access";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Brand } from "./ui";

export function WorkspaceHeader() {
  const {preview} = useAccess();
  return (
    <header className="topbar">
      <div className="container-width flex items-center justify-between">
        <Link href="/launcher" aria-label="TradeOS launcher"><Brand /></Link>
        <div className="flex items-center gap-3">
          <span className="demo-tag">Demo</span>
          <span className="text-sm font-medium">{preview?.name ?? "Owner"}</span>
          <Link href="/login" replace className="logout" aria-label="Sign out" title="Sign out">
            <LogOut size={19} aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}
