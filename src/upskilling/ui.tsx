import * as React from "react";
import { Link, useLocation, useNavigationType } from "react-router";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Eye, EyeOff, FileSearch, Loader2, Maximize2, Pencil, Search, Sparkles, StickyNote, X } from "lucide-react";
import { toast } from "@/store/uiStore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { PlanItem } from "./types";

/* Shared building blocks for the School Upskilling workspaces (on top of the existing ui primitives). */

export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("kicker text-cb-impact", className)}>{children}</p>;
}

export function PageTitle({ kicker, title, sub, actions }: { kicker?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {kicker && <Kicker className="mb-1.5">{kicker}</Kicker>}
        <h1 className="text-[26px] font-semibold leading-tight text-fg">{title}</h1>
        {sub && <p className="mt-1.5 max-w-3xl text-[14px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, sub, action, children, className, bodyClass, icon }: { title?: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string; icon?: React.ReactNode }) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 text-cb-impact [&_svg]:size-4">{icon}</span>}
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
              {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={cn("p-5", bodyClass)}>{children}</div>
    </Card>
  );
}

const PILL = {
  green: "bg-brand-50 text-cb-impact ring-brand-200",
  mint: "bg-cb-mint/60 text-cb-deep ring-cb-green/40",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  grey: "bg-slate-100 text-slate-700 ring-slate-200",
  dark: "bg-cb-deep text-white ring-cb-deep",
  ai: "bg-ai-50 text-ai-700 ring-ai-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
};
export type PillTone = keyof typeof PILL;
export function Pill({ tone = "grey", children, className, dot }: { tone?: PillTone; children: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset [&_svg]:size-3", PILL[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Meter({ value, max = 100, tone = "green", className, label }: { value: number; max?: number; tone?: "green" | "amber" | "red" | "dark"; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const color = { green: "bg-cb-green", amber: "bg-amber-400", red: "bg-red-500", dark: "bg-cb-deep" }[tone];
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cn("h-full rounded-full transition-all duration-500", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** A compact figure. Used sparingly: the platform favours “what needs attention” over statistics. */
export function Figure({ label, value, sub, to, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; to?: string; tone?: "warn" }) {
  const body = (
    <>
      <p className="kicker text-muted">{label}</p>
      <p className={cn("mt-1.5 text-[26px] font-semibold leading-none tabular", tone === "warn" ? "text-amber-700" : "text-fg")}>{value}</p>
      {sub && <p className="mt-1.5 text-[12px] text-muted">{sub}</p>}
    </>
  );
  const cls = "block rounded-xl border border-line bg-surface p-4 shadow-card";
  return to ? <Link to={to} className={cn(cls, "transition hover:border-cb-green")}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Opens every page at the top: switching role or page must not keep the last page's scroll. Going back does. */
export function useScrollTop() {
  const { pathname, hash } = useLocation();
  const back = useNavigationType() === "POP";
  React.useLayoutEffect(() => { if (!back && !hash) window.scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A list of things to do: the first few, the rest on request. */
export function AttentionList({ children, empty = "Nothing waiting for you.", max = 5 }: { children: React.ReactNode; empty?: string; max?: number }) {
  const [all, setAll] = React.useState(false);
  const rows = React.Children.toArray(children);
  if (!rows.length) return <p className="px-2 py-3 text-[13px] text-muted">{empty}</p>;
  return <>{all ? rows : rows.slice(0, max)}{rows.length > max && <button onClick={() => setAll(!all)} aria-expanded={all} className="mx-2 my-2 text-[13px] font-medium text-cb-impact hover:underline">{all ? "Show fewer" : `Show ${rows.length - max} more`}</button>}</>;
}

/** “1 school”, “2 schools”. */
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** “Needs attention” row: the primary way staff home screens surface work. */
export function AttentionRow({ icon, title, sub, to, action, tone = "amber" }: { icon?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; to?: string; action?: React.ReactNode; tone?: "amber" | "red" | "green" | "grey" }) {
  const dot = { amber: "bg-amber-100 text-amber-700", red: "bg-red-100 text-red-700", green: "bg-brand-50 text-cb-impact", grey: "bg-slate-100 text-slate-600" }[tone];
  const inner = (
    <>
      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4", dot)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-fg">{title}</p>
        {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
      </div>
      {action ?? (to && <ArrowRight className="mt-1.5 size-4 shrink-0 text-subtle rtl:rotate-180" />)}
    </>
  );
  const cls = "flex items-start gap-3 rounded-lg px-2 py-2.5";
  return to && !action ? <Link to={to} className={cn(cls, "hover:bg-canvas")}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-muted">{children}</p>;
}

/** Renders teaching-plan bullets exactly as written in the source plan. */
export function PlanItems({ items, className }: { items: PlanItem[]; className?: string }) {
  return (
    <ul className={cn("space-y-1.5", className)}>
      {items.map((it, i) => {
        const text = typeof it === "string" ? it : it.text;
        const sub = typeof it === "string" ? undefined : it.sub;
        return (
          <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-fg/90">
            <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-cb-green" />
            <div className="min-w-0">
              {(() => { const m = /^([^:“"]{2,28}):\s([\s\S]+)$/.exec(text); return m ? <><b className="font-semibold text-fg">{m[1]}:</b> {m[2]}</> : text; })()}
              {sub && <PlanItems items={sub} className="mt-1.5 border-s border-line ps-3 [&_li>span]:bg-line-strong" />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* AI assistant: integrated into staff tasks, output always editable and needs a human decision. */

/** An AI draft. `evidence` lists the records the draft is based on; `reasoning` explains how. */
export interface AIResult { title: string; items: string[]; note?: string; evidence?: string[]; reasoning?: string }

export function useAIRun() {
  const [busy, setBusy] = React.useState<string | null>(null);
  const run = (key: string, fn: () => AIResult, cb: (r: AIResult) => void) => {
    setBusy(key);
    window.setTimeout(() => { setBusy(null); cb(fn()); }, 900 + Math.random() * 500);
  };
  return { busy, run };
}

export function AIChip({ children, onClick, busy, className }: { children: React.ReactNode; onClick: () => void; busy?: boolean; className?: string }) {
  return (
    <button onClick={onClick} disabled={busy} className={cn("inline-flex items-center gap-1.5 rounded-lg border border-ai-200 bg-ai-50 px-2.5 py-1.5 text-[13px] font-medium text-ai-700 transition hover:bg-ai-100 disabled:opacity-60", className)}>
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}{children}
    </button>
  );
}

/** Shows an AI draft. Staff can edit every line, then accept or discard. Nothing is applied automatically. */
export function AIDraftCard({ result, onAccept, onDiscard, acceptLabel = "Use this", className }: { result: AIResult; onAccept: (items: string[]) => void; onDiscard: () => void; acceptLabel?: string; className?: string }) {
  const [items, setItems] = React.useState(result.items);
  const [editing, setEditing] = React.useState(false);
  React.useEffect(() => { setItems(result.items); setEditing(false); }, [result]);
  return (
    <div className={cn("rounded-xl border border-ai-200 bg-ai-50/50 p-4 animate-pop-in", className)}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ai-700"><Sparkles className="size-3.5" />{result.title}</p>
          <p className="mt-0.5 text-[12px] text-ai-700/80">AI draft. Review and edit before using it. Nothing is saved until you accept.</p>
        </div>
        <button onClick={() => setEditing((e) => !e)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-ai-700 hover:bg-ai-100"><Pencil className="size-3" />{editing ? "Done editing" : "Edit"}</button>
      </div>
      {editing ? (
        <div className="space-y-2">
          {items.map((it, i) => (
            <Textarea key={i} rows={2} value={it} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} className="bg-white text-[13px]" />
          ))}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {items.map((it, i) => <li key={i} className="flex gap-2 text-[13px] text-fg/90"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ai-500" />{it}</li>)}
        </ul>
      )}
      {result.note && <p className="mt-2 text-[12px] text-muted">{result.note}</p>}
      {(result.reasoning || result.evidence?.length) && (
        <details className="mt-3 rounded-lg border border-ai-200/70 bg-white/70 px-3 py-2 text-[12px]" open={!!result.evidence?.length && result.evidence.length <= 3}>
          <summary className="cursor-pointer font-medium text-ai-700">Why this suggestion{result.evidence?.length ? ` · based on ${result.evidence.length} record${result.evidence.length > 1 ? "s" : ""}` : ""}</summary>
          {result.reasoning && <p className="mt-1.5 text-fg/80">{result.reasoning}</p>}
          {result.evidence && <ul className="mt-1.5 space-y-1 text-muted">{result.evidence.map((e, i) => <li key={i} className="flex gap-1.5"><FileSearch className="mt-0.5 size-3 shrink-0" />{e}</li>)}</ul>}
        </details>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onAccept(items)}><Check />{acceptLabel}</Button>
        <Button size="sm" variant="ghost" onClick={onDiscard}><X />Discard</Button>
      </div>
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[]; className?: string }) {
  return (
    <div className={cn("inline-flex rounded-lg border border-line bg-surface p-0.5", className)} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cn("rounded-md px-3 py-1.5 text-[13px] font-medium transition", value === o.value ? "bg-cb-deep text-white" : "text-muted hover:text-fg")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: React.ReactNode; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium text-fg">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export const selectCls = "h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-sm text-fg focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

/* ------------------------------------------------------------------ */
/* Search & filters: keep long records findable without long pages */

export function SearchInput({ value, onChange, placeholder = "Search", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-line-strong bg-surface ps-8 pe-2.5 text-sm text-fg placeholder:text-subtle focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100" />
    </div>
  );
}

export function FilterSelect<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string; className?: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className={cn(selectCls, "w-auto min-w-[140px]", className)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Case-insensitive match of a query against several fields. */
export const matches = (q: string, ...fields: (string | undefined | null)[]) => {
  const s = q.trim().toLowerCase();
  return !s || fields.some((f) => f?.toLowerCase().includes(s));
};

/* ------------------------------------------------------------------ */
/* Calendar: month / week / agenda views over dated items */

export type CalTone = "green" | "amber" | "red" | "blue" | "grey" | "ai" | "dark";
export interface CalEvent { id: string; date: string; time?: string; title: string; sub?: string; tone?: CalTone; to?: string; onClick?: () => void }
const CAL_TONE: Record<CalTone, string> = {
  green: "bg-brand-50 text-cb-impact border-brand-200", amber: "bg-amber-50 text-amber-800 border-amber-200", red: "bg-red-50 text-red-700 border-red-200",
  blue: "bg-sky-50 text-sky-800 border-sky-200", grey: "bg-slate-50 text-slate-600 border-slate-200", ai: "bg-ai-50 text-ai-700 border-ai-200", dark: "bg-cb-deep text-white border-cb-deep",
};
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dateOf = (iso: string) => new Date(iso + "T00:00:00");
const plusDays = (iso: string, n: number) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const mondayOf = (iso: string) => { const d = dateOf(iso); const wd = (d.getDay() + 6) % 7; return plusDays(iso, -wd); };

function EventChip({ e, compact }: { e: CalEvent; compact?: boolean }) {
  const cls = cn("block w-full truncate rounded border px-1.5 text-start", compact ? "py-0.5 text-[11px]" : "py-1 text-[12px]", CAL_TONE[e.tone ?? "grey"], (e.to || e.onClick) && "hover:brightness-95");
  const label = <>{e.time && <span className="font-mono">{e.time} </span>}{e.title}</>;
  if (e.to) return <Link to={e.to} className={cls} title={`${e.title}${e.sub ? ` · ${e.sub}` : ""}`}>{label}</Link>;
  if (e.onClick) return <button onClick={e.onClick} className={cls} title={e.title}>{label}</button>;
  return <span className={cls} title={e.title}>{label}</span>;
}

export function CalendarView({ events, today, initialView = "month", legend, className }: { events: CalEvent[]; today: string; initialView?: "month" | "week" | "agenda"; legend?: { tone: CalTone; label: string }[]; className?: string }) {
  const [view, setView] = React.useState(initialView);
  const [cursor, setCursor] = React.useState(today);
  const [selected, setSelected] = React.useState<string | null>(null);
  const byDate = React.useMemo(() => {
    const m: Record<string, CalEvent[]> = {};
    for (const e of events) (m[e.date] ??= []).push(e);
    for (const k in m) m[k].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    return m;
  }, [events]);
  const first = cursor.slice(0, 8) + "01";
  const gridStart = mondayOf(first);
  const month = dateOf(first).getMonth();
  const weekStart = mondayOf(cursor);
  const move = (dir: number) => setCursor(view === "month" ? isoOf(new Date(dateOf(first).getFullYear(), month + dir, 1)) : plusDays(cursor, dir * 7));
  const title = view === "month" ? dateOf(first).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : `${dateOf(weekStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${dateOf(plusDays(weekStart, 6)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const agenda = events.filter((e) => e.date >= today).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? ""))).slice(0, 40);

  return (
    <div className={cn("rounded-xl border border-line bg-surface shadow-card", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
        {view !== "agenda" && (
          <div className="flex items-center gap-1">
            <button onClick={() => move(-1)} className="rounded-md p-1 hover:bg-canvas" aria-label="Previous"><ChevronLeft className="size-4 rtl:rotate-180" /></button>
            <button onClick={() => setCursor(today)} className="rounded-md px-2 py-1 text-[12px] font-medium hover:bg-canvas">Today</button>
            <button onClick={() => move(1)} className="rounded-md p-1 hover:bg-canvas" aria-label="Next"><ChevronRight className="size-4 rtl:rotate-180" /></button>
            <span className="ms-1 text-[14px] font-semibold">{title}</span>
          </div>
        )}
        {view === "agenda" && <span className="text-[14px] font-semibold">Upcoming</span>}
        {legend && <div className="hidden flex-wrap gap-1.5 md:flex">{legend.map((l) => <span key={l.label} className={cn("rounded border px-1.5 py-0.5 text-[11px]", CAL_TONE[l.tone])}>{l.label}</span>)}</div>}
        <Seg className="ms-auto" value={view} onChange={(v) => { setView(v); setSelected(null); }} options={[{ value: "month", label: "Month" }, { value: "week", label: "Week" }, { value: "agenda", label: "Agenda" }]} />
      </div>

      {view === "month" && (
        <div className="p-2">
          <div className="grid grid-cols-7 gap-1 px-0.5 pb-1">{days.map((d) => <span key={d} className="text-center text-[11px] font-medium uppercase text-subtle">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 42 }, (_, i) => plusDays(gridStart, i)).filter((d, i) => i < 35 || dateOf(d).getMonth() === month).map((d) => {
              const evs = byDate[d] ?? [];
              const out = dateOf(d).getMonth() !== month;
              return (
                <button key={d} onClick={() => setSelected(d === selected ? null : d)}
                  className={cn("flex min-h-[74px] flex-col gap-0.5 rounded-lg border p-1 text-start align-top transition", out ? "border-transparent bg-canvas/50 text-subtle" : "border-line hover:border-cb-green", d === selected && "ring-2 ring-cb-green", d === today && "border-cb-green bg-brand-50/40")}>
                  <span className={cn("text-[11px] font-semibold tabular", d === today && "text-cb-impact")}>{dateOf(d).getDate()}</span>
                  {evs.slice(0, 2).map((e) => <span key={e.id} className={cn("block w-full truncate rounded border px-1 text-[10.5px] leading-[16px]", CAL_TONE[e.tone ?? "grey"])}>{e.title}</span>)}
                  {evs.length > 2 && <span className="text-[10.5px] text-muted">+{evs.length - 2} more</span>}
                </button>
              );
            })}
          </div>
          {selected && (
            <div className="mt-2 rounded-lg border border-line bg-canvas/60 p-3">
              <p className="mb-2 text-[13px] font-semibold">{dateOf(selected).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
              {(byDate[selected] ?? []).length ? <div className="space-y-1">{byDate[selected].map((e) => <div key={e.id} className="flex items-center gap-2"><div className="min-w-0 flex-1"><EventChip e={e} /></div>{e.sub && <span className="hidden shrink-0 text-[12px] text-muted sm:inline">{e.sub}</span>}</div>)}</div> : <p className="text-[13px] text-muted">Nothing scheduled.</p>}
            </div>
          )}
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-1 p-2 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => plusDays(weekStart, i)).map((d, i) => (
            <div key={d} className={cn("min-h-[120px] rounded-lg border p-1.5", d === today ? "border-cb-green bg-brand-50/40" : "border-line")}>
              <p className="mb-1 text-[11px] font-semibold uppercase text-subtle">{days[i]} <span className="tabular text-fg">{dateOf(d).getDate()}</span></p>
              <div className="space-y-1">{(byDate[d] ?? []).map((e) => <EventChip key={e.id} e={e} compact />)}</div>
            </div>
          ))}
        </div>
      )}

      {view === "agenda" && (
        <div className="max-h-[440px] divide-y divide-line overflow-y-auto">
          {agenda.length ? agenda.map((e) => (
            <div key={e.id} className="flex items-center gap-3 px-4 py-2">
              <span className="w-20 shrink-0 text-[12px] text-muted tabular">{dateOf(e.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
              <div className="min-w-0 flex-1"><EventChip e={e} /></div>
              {e.sub && <span className="hidden w-48 shrink-0 truncate text-[12px] text-muted md:inline">{e.sub}</span>}
            </div>
          )) : <p className="p-4 text-[13px] text-muted">Nothing upcoming.</p>}
        </div>
      )}
    </div>
  );
}

/** Compact “next up” list: the few dated items that matter this week. */
export function UpcomingList({ events, limit = 5, empty = "Nothing coming up." }: { events: CalEvent[]; limit?: number; empty?: string }) {
  const list = [...events].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? ""))).slice(0, limit);
  if (!list.length) return <p className="text-[13px] text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {list.map((e) => {
        const body = (
          <>
            <span className={cn("flex w-11 shrink-0 flex-col items-center rounded-md border py-0.5 leading-tight", CAL_TONE[e.tone ?? "grey"])}>
              <span className="text-[10px] uppercase">{dateOf(e.date).toLocaleDateString("en-GB", { month: "short" })}</span>
              <span className="text-[15px] font-semibold tabular">{dateOf(e.date).getDate()}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium">{e.title}</span>
              {(e.sub || e.time) && <span className="block truncate text-[12px] text-muted">{[e.time, e.sub].filter(Boolean).join(" · ")}</span>}
            </span>
          </>
        );
        return <li key={e.id}>{e.to ? <Link to={e.to} className="flex items-center gap-3 rounded-md px-1 py-2 hover:bg-canvas">{body}</Link> : <div className="flex items-center gap-3 px-1 py-2">{body}</div>}</li>;
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Context-aware assistant panel: knows where it is, explains its evidence, never acts on its own */

export interface AssistAction { key: string; label: string; run: () => AIResult }

export function AssistantPanel({ title = "AI assistant", context, actions, onAccept, acceptLabel = "Save", ask, className, intro }: {
  title?: string; context: string[]; actions: AssistAction[]; onAccept?: (r: AIResult, items: string[]) => void; acceptLabel?: string;
  ask?: (q: string) => AIResult; className?: string; intro?: React.ReactNode;
}) {
  const { busy, run } = useAIRun();
  const [result, setResult] = React.useState<AIResult | null>(null);
  const [q, setQ] = React.useState("");
  return (
    <div className={cn("rounded-xl border border-ai-200 bg-surface shadow-card", className)}>
      <div className="border-b border-ai-200/70 bg-ai-50/50 px-4 py-3">
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ai-700"><Sparkles className="size-4" />{title}</p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <span className="text-[11px] text-ai-700/80">Knows:</span>
          {context.map((c) => <span key={c} className="rounded-full bg-white px-1.5 py-px text-[11px] text-ai-700 ring-1 ring-ai-200">{c}</span>)}
        </div>
        {intro && <div className="mt-1.5 text-[12px] text-ai-700/80">{intro}</div>}
      </div>
      <div className="p-4">
        <div className="flex flex-wrap gap-1.5">
          {actions.map((a) => <AIChip key={a.key} busy={busy === a.key} onClick={() => run(a.key, a.run, setResult)} className="px-2 py-1 text-[12px]">{a.label}</AIChip>)}
        </div>
        {ask && (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) run("ask", () => ask(q), (r) => { setResult(r); setQ(""); }); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about this context…" className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2.5 text-sm focus:border-ai-300 focus:outline-none focus:ring-2 focus:ring-ai-100" />
            <Button size="sm" type="submit" variant="secondary" disabled={busy === "ask"}>{busy === "ask" ? <Loader2 className="animate-spin" /> : <Sparkles />}Ask</Button>
          </form>
        )}
        {result && <AIDraftCard className="mt-3" result={result} acceptLabel={acceptLabel} onDiscard={() => setResult(null)} onAccept={(items) => { onAccept?.(result, items); setResult(null); }} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Full-screen presenter: real Fullscreen API, keyboard controls, speaker notes */

export interface PresenterSlide { title: string; bullets: string[]; notes?: string }

export function Presenter({ slides, title, start = 0, onClose, dir = "ltr" }: { slides: PresenterSlide[]; title: string; start?: number; onClose: () => void; dir?: "ltr" | "rtl" }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [i, setI] = React.useState(start);
  const [notes, setNotes] = React.useState(false);
  const [isFs, setIsFs] = React.useState(false);
  const n = slides.length;
  const go = React.useCallback((to: number) => setI(Math.max(0, Math.min(n - 1, to))), [n]);
  const close = React.useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); onClose(); }, [onClose]);

  React.useEffect(() => {
    const el = ref.current;
    el?.focus();
    el?.requestFullscreen?.().catch(() => { /* not allowed (e.g. embedded): stays as a full-window overlay */ });
    const onFs = () => { const fs = !!document.fullscreenElement; setIsFs(fs); if (!fs && wasFs.current) onClose(); wasFs.current = fs; };
    const wasFs = { current: false };
    document.addEventListener("fullscreenchange", onFs);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("fullscreenchange", onFs); document.body.style.overflow = prevOverflow; };
  }, [onClose]);

  const onKey = (e: React.KeyboardEvent) => {
    const fwd = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const bwd = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    if ([fwd, "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); go(i + 1); }
    else if ([bwd, "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); go(i - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Escape") close();
    else if (e.key.toLowerCase() === "n") setNotes((x) => !x);
    else if (e.key.toLowerCase() === "f") { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else ref.current?.requestFullscreen?.().catch(() => {}); }
  };
  const s = slides[i];
  return (
    <div ref={ref} tabIndex={-1} onKeyDown={onKey} dir={dir} role="dialog" aria-modal="true" aria-label={`${title}: presentation`}
      className="fixed inset-0 z-[200] flex flex-col bg-cb-deep text-white outline-none">
      <div className="flex items-center gap-3 px-4 py-2 text-[12px] text-white/60 sm:px-8">
        <span className="truncate font-mono">{title}</span>
        <span className="ms-auto hidden sm:inline">← → or Space to move · N notes · F full screen · Esc to exit</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-5 sm:px-12" onClick={(e) => { if ((e.target as HTMLElement).closest("button")) return; go(i + 1); }}>
        <div key={i} className="w-full max-w-6xl animate-fade-in">
          <p className="kicker text-cb-green" style={{ fontSize: "clamp(12px, 1.4vw, 18px)" }}>{i + 1} / {n}</p>
          <h2 className="mt-3 font-semibold leading-[1.08] tracking-tight" style={{ fontSize: "clamp(28px, 5.2vw, 76px)" }}>{s.title}</h2>
          {s.bullets.length > 0 && (
            <ul className="mt-[clamp(16px,3vh,40px)] space-y-[clamp(8px,1.6vh,20px)]" style={{ fontSize: "clamp(17px, 2.4vw, 36px)" }}>
              {s.bullets.map((b, k) => <li key={k} className="flex gap-[0.6em] leading-snug text-white/90"><span className="mt-[0.5em] size-[0.35em] shrink-0 rounded-full bg-cb-green" />{b}</li>)}
            </ul>
          )}
        </div>
      </div>
      {notes && <div className="mx-auto mb-2 w-full max-w-6xl rounded-lg bg-white/10 px-4 py-3 text-[15px] text-white/85"><span className="font-semibold text-cb-green">Notes: </span>{s.notes ?? "No speaker notes for this slide."}</div>}
      <div className="h-1 bg-white/10"><div className="h-full bg-cb-green transition-all" style={{ width: `${((i + 1) / n) * 100}%` }} /></div>
      <div className="flex items-center gap-2 px-4 py-2.5 sm:px-8">
        <button onClick={() => go(i - 1)} disabled={i === 0} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[14px] font-medium hover:bg-white/10 disabled:opacity-30"><ChevronLeft className="size-4 rtl:rotate-180" />Previous</button>
        <button onClick={() => go(i + 1)} disabled={i === n - 1} className="inline-flex items-center gap-1 rounded-lg bg-cb-green px-3 py-2 text-[14px] font-semibold text-cb-deep disabled:opacity-40">Next<ChevronRight className="size-4 rtl:rotate-180" /></button>
        <div className="mx-2 hidden gap-1 md:flex">{slides.map((_, k) => <button key={k} onClick={() => go(k)} aria-label={`Slide ${k + 1}`} className={cn("size-2.5 rounded-full", k === i ? "bg-cb-green" : "bg-white/25 hover:bg-white/50")} />)}</div>
        <span className="ms-auto" />
        <button onClick={() => setNotes((x) => !x)} aria-pressed={notes} className={cn("inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] hover:bg-white/10", notes && "bg-white/10")}><StickyNote className="size-4" />Notes</button>
        {!isFs && <button onClick={() => ref.current?.requestFullscreen?.().catch(() => {})} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] hover:bg-white/10"><Maximize2 className="size-4" />Full screen</button>}
        <button onClick={close} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] hover:bg-white/10"><X className="size-4" />Exit</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sensitive values (guardian contacts, documented accommodations): hidden until deliberately shown */

export function Masked({ value, what, className }: { value: string; what: string; className?: string }) {
  const [shown, setShown] = React.useState(false);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn(!shown && "select-none tracking-widest text-subtle")}>{shown ? value : "•••• ••••"}</span>
      <button type="button" onClick={() => { setShown((s) => !s); if (!shown) toast({ tone: "info", title: `${what} shown`, body: "Access to sensitive information is recorded (prototype)." }); }}
        className="inline-flex items-center gap-0.5 rounded px-1 text-[11px] font-medium text-cb-impact hover:bg-brand-50" aria-label={shown ? `Hide ${what}` : `Show ${what}`}>
        {shown ? <EyeOff className="size-3" /> : <Eye className="size-3" />}{shown ? "Hide" : "Show"}
      </button>
    </span>
  );
}

/** Simple tab strip bound to state (used where the page needs to switch views without leaving it). */
export function TabStrip<T extends string>({ value, onChange, tabs, className }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: React.ReactNode; count?: number }[]; className?: string }) {
  return (
    <div className={cn("mb-5 flex gap-1 overflow-x-auto border-b border-line", className)} role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[14px] font-medium transition", value === t.value ? "border-cb-green text-fg" : "border-transparent text-muted hover:text-fg")}>
          {t.label}{t.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px] tabular", value === t.value ? "bg-cb-mint text-cb-deep" : "bg-slate-100 text-slate-600")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
