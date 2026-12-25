"use client";
import { useAccess } from "../access";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ChevronRight, Download, Printer, Search } from "lucide-react";
import { formatDate, useRange } from "../date-range";
import { Button } from "../ui";
import type { Business } from "../../business";
import { useRetailReport } from "./retail-data";
import { categories as distributionCategories, retailCategories, type ReportId, type RetailReportId, type Sheet } from "./catalog";
import { useReport } from "./data";
import styles from "./reports.module.css";

function listReports<T extends string>(groups: readonly { name: string; reports: readonly (readonly [T,string,string])[] }[]) {
  return groups.flatMap(group=>group.reports.map(([id,title])=>({ id,title,category:group.name })));
}

const distributionList = listReports(distributionCategories);
const retailList = listReports(retailCategories);

export function Reports({ detail, section }: { detail?: string; section: Business }) {
  const categories = section === "retail" ? retailCategories : distributionCategories;
  const catalog = section==="retail" ? retailList : distributionList;

  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("");
  const path = `/${section}/reports`;
  if (detail) {
    if (section === "retail") {
      const selected = retailList.find(row=>row.id===detail);
      if (selected) return <RetailSheet key={detail} {...selected}/>;
    } else {
      const selected = distributionList.find(row=>row.id===detail);
      if (selected) return <DistributionSheet key={detail} {...selected}/>;
    }
  }
  const terms = query.trim().toLowerCase().split(/\s+/);
  const groups = categories.filter(row=>!category || row.name===category).map(row=>({
    ...row, reports:row.reports.filter(report=>terms.every(term=>
      [row.name,...report].join(" ").toLowerCase().includes(term))),
  })).filter(row=>row.reports.length);
  return <main data-business={section} className={`container-width ${styles.page}`}>
    <div className={styles.heading}>
      <div><h1>Reports</h1><p>{catalog.length} reports across {categories.length} categories</p></div>
      <div className={styles.tools}>
        <label className="input-wrap"><Search size={17} aria-hidden/>
          <input type="search" placeholder="Search reports" aria-label="Search reports" value={query}
            onChange={event=>setQuery(event.target.value)}/>
        </label>
        <select aria-label="Report category" value={category} onChange={event=>setCategory(event.target.value)}>
          <option value="">All categories</option>
          {categories.map(row=><option key={row.name}>{row.name}</option>)}
        </select>
      </div>
    </div>
    <div className={styles.grid}>
      {groups.map(({name,icon:Icon,reports})=><section key={name} className={styles.card}>
        <h2><span><Icon size={19} aria-hidden/></span>{name}</h2>
        {reports.map(([id,title])=><Link key={id} href={`${path}?detail=${id}`}>
          {title}<ChevronRight size={16} aria-hidden/></Link>)}
      </section>)}
    </div>
    {!groups.length && <div className="grid justify-items-center gap-4 py-10">
      <p>No reports match your search.</p>
      <Button variant="secondary" onClick={()=>{setQuery("");setCategory("");}}>Clear filters</Button>
    </div>}
  </main>;
}

type Selection<T> = { id: T; title: string; category: string };

function DistributionSheet(props: Selection<ReportId>) {
  const [party,setParty] = useState("");
  const sheet = useReport(props.id,party);
  return <Report {...props} section="distribution" sheet={sheet} party={party} setParty={setParty}/>;
}

function RetailSheet(props: Selection<RetailReportId>) {
  const [party,setParty] = useState("");
  const sheet = useRetailReport(props.id,party);
  return <Report {...props} section="retail" sheet={sheet} party={party} setParty={setParty}/>;
}

function Report({ id, title, category, sheet, party, setParty, section }: Selection<string> & {
  section: Business; sheet: Sheet; party: string; setParty: (key: string)=>void;
}) {
  const { start,end } = useRange();
  const {can} = useAccess();
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");

  const period = sheet.period ?? `${formatDate(start)} – ${formatDate(end)}`;
  const account = sheet.parties?.find(([key])=>key===party)?.[1];
  const subtitle = [period,account ?? (party ? "No activity for this account" : "")].filter(Boolean).join(" · ");
  const numeric = sheet.headers.map((_,i)=>i>0 && (sheet.rows.some(row=>row[i]?.includes("₹")) ||
    /Amount|Quantity|In stock|Bought|Sold|Net change|Margin|Invoices|Entries/.test(sheet.headers[i])));
  async function output(action: "print" | "download") {
    setError("");
    setBusy(action);
    const preview = action==="print" ? window.open("", "_blank") : null;
    try {
      if (action==="print" && !preview) {
        setError("Allow pop-ups to print, or download the PDF and print it from your viewer.");
        return;
      }
      const { createReportPdf } = await import("./pdf");
      const pdf = createReportPdf(sheet,title,subtitle,numeric,section);
      if (preview) await pdf.print(preview);
      else await pdf.download(`TradeOS-${section==="retail"?"Retail-":""}${id}-${sheet.period ? sheet.period.startsWith("Current") ? "current" : end : start+"-"+end}.pdf`);
    } catch {
      preview?.close();
      setError("Could not prepare the PDF. Please try again.");
    } finally { setBusy(""); }
  }
  return <main data-business={section} className={`container-width ${styles.page}`}>
    <Link href={`/${section}/reports`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--blue)]">
      <ArrowLeft size={16}/>All reports</Link>
    <div className={styles.heading}>
      <div><h1>{title}</h1><p>{category} · {period}</p></div>
      <div className={styles.tools}>
        {can("Reports","Print") && <Button variant="secondary" disabled={!!busy} onClick={()=>output("print")}><Printer size={17}/>{busy==="print"?"Preparing…":"Print"}</Button>}
        {can("Reports","Download PDF") && <Button disabled={!!busy} onClick={()=>output("download")}><Download size={17}/>{busy==="download"?"Preparing…":"Download PDF"}</Button>}
      </div>
    </div>
    {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
    <section className={styles.card}>
      <div className={styles.caption}>
        <strong>{section==="retail"?"Retail":"Distribution"}</strong>
        {sheet.parties && <select aria-label="Account" value={party} onChange={event=>setParty(event.target.value)}>
          <option value="">All {category.toLowerCase()}</option>
          {party && !account && <option value={party}>No activity for this account</option>}
          {sheet.parties.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select>}
      </div>
      {sheet.note && <p className={styles.note}>{sheet.note}</p>}
      <table className={styles.table} aria-label={title}>
        <thead><tr>{sheet.headers.map((header,i)=><th key={header} scope="col" data-number={numeric[i]}>{header}</th>)}</tr></thead>
        <tbody>{sheet.rows.map((row,index)=><tr key={index}>{row.map((cell,i)=>
          <td key={i} data-label={sheet.headers[i]} data-number={numeric[i]}>{cell}</td>)}</tr>)}</tbody>
        {sheet.totals && <tfoot><tr>{sheet.totals.map((cell,i)=>
          <td key={i} data-label={sheet.headers[i]} data-number={numeric[i]}>{cell}</td>)}</tr></tfoot>}
      </table>
      {!sheet.rows.length && <p className="p-7 text-center text-sm text-slate-600">No matching records.</p>}
    </section>
  </main>;
}
