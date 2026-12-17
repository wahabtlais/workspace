import * as React from "react";
import { Link } from "react-router";
import { ArrowRight, Check, CircleDashed, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task, TaskState } from "./programme";
import { tt } from "./i18n";

/* The pieces every staff home page is built from: a welcome band, coloured number cards, rings and task lists.
   A colour stands for a subject (teaching green, assessment sky, training violet, equipment orange) and is always next
   to words and an icon, so nothing depends on seeing the colour. */

export type Tone = "green" | "sky" | "violet" | "orange" | "amber" | "rose" | "slate";
export const TONE: Record<Tone, { soft: string; tile: string; text: string; bar: string; stroke: string; edge: string }> = {
  green: { soft: "bg-emerald-50 ring-emerald-200", tile: "bg-emerald-600 text-white", text: "text-emerald-900", bar: "bg-emerald-500", stroke: "stroke-emerald-500", edge: "border-s-emerald-500" },
  sky: { soft: "bg-sky-50 ring-sky-200", tile: "bg-sky-600 text-white", text: "text-sky-900", bar: "bg-sky-500", stroke: "stroke-sky-500", edge: "border-s-sky-500" },
  violet: { soft: "bg-violet-50 ring-violet-200", tile: "bg-violet-600 text-white", text: "text-violet-900", bar: "bg-violet-500", stroke: "stroke-violet-500", edge: "border-s-violet-500" },
  orange: { soft: "bg-orange-50 ring-orange-200", tile: "bg-orange-500 text-white", text: "text-orange-900", bar: "bg-orange-500", stroke: "stroke-orange-500", edge: "border-s-orange-500" },
  amber: { soft: "bg-amber-50 ring-amber-200", tile: "bg-amber-400 text-amber-950", text: "text-amber-900", bar: "bg-amber-400", stroke: "stroke-amber-400", edge: "border-s-amber-400" },
  rose: { soft: "bg-rose-50 ring-rose-200", tile: "bg-rose-600 text-white", text: "text-rose-900", bar: "bg-rose-500", stroke: "stroke-rose-500", edge: "border-s-rose-500" },
  slate: { soft: "bg-slate-50 ring-slate-200", tile: "bg-slate-600 text-white", text: "text-slate-800", bar: "bg-slate-400", stroke: "stroke-slate-400", edge: "border-s-slate-300" },
};

/** The welcome at the top of a home page. `children`: the one or two things to do now. */
export function Band({ kicker, title, sub, children, side, className }: { kicker?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; side?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-cb-deep via-[#0f4a3a] to-[#14615a] text-white shadow-card", className)}>
      <span aria-hidden className="absolute -end-16 -top-24 size-72 rounded-full bg-cb-green/15" />
      <span aria-hidden className="absolute -bottom-28 end-40 size-56 rounded-full bg-white/5" />
      <div className="relative flex flex-wrap items-center gap-6 p-6 sm:p-7">
        <div className="min-w-[240px] flex-1">
          {kicker && <p className="text-[13px] font-semibold text-cb-green">{kicker}</p>}
          <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{title}</h1>
          {sub && <p className="mt-1.5 max-w-2xl text-[15px] text-white/80">{sub}</p>}
          {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
        </div>
        {side}
      </div>
    </section>
  );
}

/** A share of something, as a ring with the number in the middle. */
export function Ring({ part, tone = "green", size = 56, children, label, onDark }: { part: number; tone?: Tone; size?: number; children?: React.ReactNode; label?: string; onDark?: boolean }) {
  const r = 16, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, part));
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(p * 100)}%`}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4.5" className={onDark ? "stroke-white/15" : "stroke-black/[0.07]"} />
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={`${p * c} ${c}`} className={cn("transition-all duration-700", onDark ? "stroke-cb-green" : TONE[tone].stroke, p === 0 && "opacity-0")} />
      </svg>
      <span className="relative text-[12.5px] font-bold tabular">{children ?? `${Math.round(p * 100)}%`}</span>
    </span>
  );
}

/** One coloured number. `part` draws how much of the whole it is. */
export function Stat({ icon, label, value, sub, tone = "green", to, part }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone; to?: string; part?: number }) {
  const t = TONE[tone];
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl [&_svg]:size-[18px]", t.tile)}>{icon}</span>
        <span className={cn("text-[13.5px] font-semibold leading-tight", t.text)}>{label}</span>
      </span>
      <span className="mt-3 block text-[28px] font-bold leading-none tabular text-fg">{value}</span>
      {part !== undefined && <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden><span className={cn("block h-full rounded-full transition-all duration-700", t.bar)} style={{ width: `${Math.max(0, Math.min(1, part)) * 100}%` }} /></span>}
      {sub && <span className="mt-2 block text-[12.5px] leading-snug text-fg/65">{sub}</span>}
    </>
  );
  const cls = cn("block rounded-2xl p-4 ring-1", t.soft);
  return to ? <Link to={to} className={cn(cls, "transition hover:-translate-y-0.5 hover:shadow-card")}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Stats({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>{children}</div>;
}

/** A titled part of a dashboard, without a box around it. */
export function Part({ title, sub, action, children, className }: { title: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("mb-6", className)}>
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-[18px] font-bold leading-tight">{title}</h2>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}
export const MoreLink = ({ to, children }: { to: string; children: React.ReactNode }) => <Link to={to} className="inline-flex items-center gap-1 text-[13px] font-semibold text-cb-impact hover:underline">{children}<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>;

/* ---------------- tasks ---------------- */

const STATE: Record<TaskState, { label: string; icon: React.ReactNode; chip: string; bar: string }> = {
  done: { get label() { return tt("Done"); }, icon: <Check />, chip: "bg-emerald-100 text-emerald-900", bar: "bg-emerald-500" },
  going: { get label() { return tt("In progress"); }, icon: <CircleDashed />, chip: "bg-sky-100 text-sky-900", bar: "bg-sky-500" },
  late: { get label() { return tt("Needs attention"); }, icon: <TriangleAlert />, chip: "bg-amber-100 text-amber-950", bar: "bg-amber-400" },
};
export function TaskState_({ state }: { state: TaskState }) {
  const s = STATE[state];
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold [&_svg]:size-3", s.chip)}>{s.icon}{s.label}</span>;
}

/** What somebody has to do, and how far it is. */
export function TaskList({ tasks, className }: { tasks: Task[]; className?: string }) {
  return (
    <ul className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {tasks.map((t) => {
        const s = STATE[t.state];
        return (
          <li key={t.key} className="rounded-xl bg-canvas px-3 py-2">
            <div className="flex items-center gap-2 text-[13px]">
              <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full [&_svg]:size-3", s.chip)} title={s.label} aria-label={s.label}>{s.icon}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{t.label}</span>
              <span className="font-semibold tabular">{t.value}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden><div className={cn("h-full rounded-full", s.bar)} style={{ width: `${t.part * 100}%` }} /></div>
          </li>
        );
      })}
    </ul>
  );
}
