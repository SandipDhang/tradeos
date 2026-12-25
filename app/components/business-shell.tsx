"use client";
import { useAccess } from "./access";
import { RangePicker } from "./date-range";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ChevronsUpDown, LayoutGrid, LogOut, Menu, PanelLeft, Store, Truck, X } from "lucide-react";
import { businessLinks, type Business } from "../business";
import { Brand, Button } from "./ui";
import styles from "./business-shell.module.css";

function Navigation({ business, close }: { business: Business; close?: () => void }) {
  const {can,destination} = useAccess();
  const path = usePathname();
  const router = useRouter();
  const Icon = business === "distribution" ? Truck : Store;
  return (
    <>
      <div className={styles.brand}>
        <Link href="/launcher" aria-label="TradeOS launcher"><Brand /></Link>
        {close && <Button variant="icon" aria-label="Close navigation" onClick={close}><X size={20} /></Button>}
      </div>
      <label className={styles.switcher}>
        <Icon size={20} aria-hidden />
        <select aria-label="Switch business" value={business} onChange={event => {
          close?.();
          router.push(destination(event.target.value));
        }}>
          <option disabled={!destination("distribution")} value="distribution">Distribution</option>
          <option disabled={!destination("retail")} value="retail">Retail</option>
        </select>
        <ChevronsUpDown size={16} aria-hidden />
      </label>
      <nav aria-label="Business navigation" className={styles.nav}>
        {businessLinks(business).filter(l=>can(l.label,"View",business)).map(({ slug, label, icon: Item }) => {
          const href = "/" + business + (slug ? "/" + slug : "");
          return (
            <Link key={slug} href={href} onClick={close} aria-current={path === href ? "page" : undefined}>
              <Item size={19} aria-hidden />{label}
            </Link>
          );
        })}
      </nav>
      <Link className={styles.home} href="/launcher" onClick={close}><LayoutGrid size={18} />All sections</Link>
    </>
  );
}

export function BusinessShell({ business, children }: { business: Business; children: ReactNode }) {
  const {preview} = useAccess();
  const [hidden, setHidden] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <div className={styles.shell} data-business={business}>
      {!hidden && <aside className={styles.sidebar}><Navigation business={business} /></aside>}
      <dialog ref={drawer} className={styles.drawer} aria-label="Navigation"
        onClick={e => { if (e.target === drawer.current) drawer.current.close(); }}>
        <div className={styles.mobilePanel}>
          <Navigation business={business} close={() => drawer.current?.close()} />
        </div>
      </dialog>
      <div className={styles.content}>
        <header className={styles.bar}>
          <div className={styles.desktop}>
            <Button variant="icon" aria-label="Toggle sidebar" aria-expanded={!hidden} onClick={() => setHidden(!hidden)}>
              <PanelLeft size={19} />
            </Button>
          </div>
          <div className={styles.mobile}>
            <Button variant="icon" aria-label="Open navigation" onClick={() => drawer.current?.showModal()}>
              <Menu size={21} />
            </Button>
          </div>
          <span className="capitalize font-semibold max-[375px]:hidden">{business}</span>
          <div className="ml-auto flex min-w-0"><RangePicker /></div>
          <span className="demo-tag max-sm:!hidden">Demo</span>
          <span className="font-medium max-sm:hidden">{preview?.name ?? "Owner"}</span>
          <Link href="/login" replace aria-label="Sign out" className="logout"><LogOut size={18} /></Link>
        </header>
        {children}
      </div>
    </div>
  );
}
