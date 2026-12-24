"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Modal } from "./modal";
import { Button } from "./ui";
import { Field } from "./item-editor";

export const formatDate = (date: string) => new Date(date + "T12:00:00").toLocaleDateString("en-GB",
  { day: "numeric", month: "short", year: "numeric" });
const day = (year: number, month: number, date: number) => new Date(Date.UTC(year, month, date)).toISOString().slice(0,10);
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
const subscribe = (update: () => void) => {
  const timer = setInterval(update, 60000);
  return () => clearInterval(timer);
};
type Range = { start: string; end: string; label: string };

function presets(now: string): Range[] {
  const d = new Date(now);
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), n = d.getUTCDate();
  const monday = n - (d.getUTCDay() + 6) % 7;
  const q = m - m % 3;
  return [
    { label: "This month", start: day(y,m,1), end: day(y,m+1,0) },
    { label: "Last week", start: day(y,m,monday-7), end: day(y,m,monday-1) },
    { label: "Last month", start: day(y,m-1,1), end: day(y,m,0) },
    { label: "This quarter", start: day(y,q,1), end: day(y,q+3,0) },
    { label: "Last quarter", start: day(y,q-3,1), end: day(y,q,0) },
  ];
}

function useRangeState() {
  const now = useSyncExternalStore(subscribe, today, () => "2026-12-23");
  const [selected, set] = useState<Range | null>(null);
  const options = presets(now);
  const range = selected ?? options[0];
  const { start, end } = range;
  const includes = (date: string) => date >= start && date <= end;
  const label = range.label === "This month"
    ? new Date(start).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    : range.label || (start === end ? formatDate(start) : formatDate(start) + " – " + formatDate(end));
  // Keep the demo fixtures in the current and preceding calendar months.
  function sample(date: string) {
    const [year, month] = now.split("-").map(Number);
    const [, fixtureMonth, n] = date.split("-").map(Number);
    const index = month - 1 + fixtureMonth - 12;
    return day(year,index,Math.min(n,Number(day(year,index+1,0).slice(-2))));
  }
  return { today: now, start, end, label, set, options, includes, sample, entryDate: includes(now) ? now : end };
}

const Context = createContext<ReturnType<typeof useRangeState> | null>(null);
export function RangeProvider({ children }: { children: ReactNode }) {
  const range = useRangeState();
  return <Context.Provider value={range}>{children}</Context.Provider>;
}
export function useRange() {
  const range = useContext(Context);
  if (!range) throw new Error("Missing RangeProvider");
  return range;
}

export function RangePicker() {
  const [open, setOpen] = useState(false);
  const range = useRange();
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const anniversary = new Date(start);
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
  const invalid = start && end && (start > end ? "End date must be on or after the start date." :
    new Date(end) >= anniversary ? "Choose a range of one year or less." : "");
  return <>
    <button type="button" aria-label={`Date range: ${range.label}`} title={formatDate(range.start) + " – " + formatDate(range.end)}
      className="inline-flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium hover:bg-slate-50"
      onClick={() => { setStart(range.start); setEnd(range.end); setOpen(true); }}>
      <CalendarDays size={16} className="shrink-0"/><span className="text-left text-xs leading-4 sm:text-sm">{range.label}</span><ChevronDown size={15} className="shrink-0"/>
    </button>
    {open && <Modal title="Date range" onDismiss={() => setOpen(false)}>
      <div className="grid gap-1">
        {range.options.map((option,i) => <button key={option.label} type="button"
          className="flex cursor-pointer flex-wrap items-center justify-between gap-1 rounded-lg px-2 py-3 text-left text-sm font-medium hover:bg-slate-50 aria-pressed:bg-blue-50 aria-pressed:text-blue-700"
          aria-pressed={range.start === option.start && range.end === option.end}
          onClick={() => { range.set(i ? option : null); setOpen(false); }}>
          {option.label}<span className="text-xs text-slate-600">{formatDate(option.start)} – {formatDate(option.end)}</span>
        </button>)}
      </div>
      <form className="mt-4 grid gap-3 border-t border-slate-200 pt-4 text-sm" onSubmit={e => {
        e.preventDefault();
        if (!invalid) { range.set({ start, end, label: "" }); setOpen(false); }
      }}>
        <strong>Custom range · up to one year</strong>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Start date" type="date" required value={start} onChange={e => setStart(e.target.value)} />
          <Field label="End date" type="date" required value={end} onChange={e => setEnd(e.target.value)} />
        </div>
        {invalid && <p role="alert" className="text-red-700">{invalid}</p>}
        <Button type="submit" disabled={!!invalid}>Apply range</Button>
      </form>
    </Modal>}
  </>;
}
