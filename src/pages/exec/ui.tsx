/* Shared building blocks for the co-founder workspace. Status is never colour-only: every badge has an icon and a word. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bot, Check, CheckCircle2, CircleAlert, CircleDashed, Loader2, Minus, Sparkles, TriangleAlert, X, XCircle } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { Tooltip } from "@/components/ui/overlay";
import { useData } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { fmt, HEALTH_LABEL, indicatorHealth, PERIOD, pctOf, previousValue, type Health, type LiveIndicator } from "@/lib/exec";

export const HEALTH_TONE: Record<Health, Tone> = { on: "success", risk: "warning", off: "danger" };
const HEALTH_ICON = { on: CheckCircle2, risk: TriangleAlert, off: XCircle };
export const PROGRESS_TONE = { on: "success", risk: "warning", off: "danger" } as const;

export function HealthBadge({ health, label }: { health: Health; label?: string }) {
  const Icon = HEALTH_ICON[health];
  return <Badge tone={HEALTH_TONE[health]}><Icon />{label ?? HEALTH_LABEL[health]}</Badge>;
}

/** Badge for any status word used in the leadership workspace, with a matching icon. */
const STATUS: Record<string, { tone: Tone; icon: typeof Check }> = {
  "On track": { tone: "success", icon: CheckCircle2 }, Completed: { tone: "success", icon: CheckCircle2 }, Done: { tone: "success", icon: CheckCircle2 }, Approved: { tone: "success", icon: CheckCircle2 }, Published: { tone: "success", icon: CheckCircle2 }, Resolved: { tone: "neutral", icon: CheckCircle2 }, Answered: { tone: "success", icon: CheckCircle2 }, Held: { tone: "neutral", icon: CheckCircle2 },
  "At risk": { tone: "warning", icon: TriangleAlert }, Pending: { tone: "warning", icon: CircleDashed }, "Info requested": { tone: "info", icon: CircleDashed }, "Under review": { tone: "warning", icon: CircleDashed }, Mitigating: { tone: "warning", icon: CircleDashed }, "In progress": { tone: "info", icon: CircleDashed }, Open: { tone: "info", icon: CircleDashed }, Upcoming: { tone: "info", icon: CircleDashed },
  Delayed: { tone: "danger", icon: XCircle }, Late: { tone: "danger", icon: XCircle }, Declined: { tone: "danger", icon: XCircle }, Escalated: { tone: "danger", icon: CircleAlert }, Overdue: { tone: "danger", icon: CircleAlert },
  Draft: { tone: "neutral", icon: CircleDashed }, Deferred: { tone: "neutral", icon: Minus }, Archived: { tone: "neutral", icon: Minus }, Closed: { tone: "neutral", icon: Minus }, "Not started": { tone: "neutral", icon: CircleDashed },
};
export function StatusPill({ status, label }: { status: string; label?: string }) {
  const s = STATUS[status] ?? { tone: "neutral" as Tone, icon: CircleDashed };
  return <Badge tone={s.tone}><s.icon />{label ?? status}</Badge>;
}

export function ProvenanceTag({ illustrative }: { illustrative: boolean }) {
  return illustrative
    ? <Tooltip label="Entered manually for the prototype; not calculated from platform records."><span className="inline-flex cursor-help items-center gap-1 rounded border border-dashed border-line-strong px-1.5 py-px text-[10.5px] font-medium uppercase tracking-wide text-subtle">Illustrative</span></Tooltip>
    : <Tooltip label="Calculated from platform records and updated as programs record their work."><span className="inline-flex cursor-help items-center gap-1 rounded bg-canvas px-1.5 py-px text-[10.5px] font-medium uppercase tracking-wide text-muted"><span className="size-1.5 rounded-full bg-emerald-500" />Live</span></Tooltip>;
}

/** KPI card: value, target, progress, period, comparison, status and source, linking to the evidence. */
export function KpiCard({ i, compact }: { i: LiveIndicator; compact?: boolean }) {
  const h = indicatorHealth(i);
  const prev = previousValue(i);
  const delta = prev ? Math.round((i.current - prev.value) * 10) / 10 : undefined;
  return (
    <Link to={`/results/${i.id}`} className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-snug text-muted">{i.name}</p>
        <span className="shrink-0 text-[11px] tabular text-subtle">{i.code}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="tabular text-[26px] font-semibold leading-none text-fg">{fmt(i.current, i.unit)}</span>
        <span className="text-[13px] text-muted">of {fmt(i.target, i.unit)}</span>
      </div>
      <Progress value={pctOf(i)} tone={PROGRESS_TONE[h]} className="mt-3" />
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <HealthBadge health={h} label={`${HEALTH_LABEL[h]} · ${pctOf(i)}%`} />
        {!compact && delta !== undefined && delta !== 0 && (
          <span className={cn("inline-flex items-center text-[11.5px] font-medium", delta > 0 ? "text-emerald-700" : "text-red-700")}>{delta > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}{Math.abs(delta)}{i.unit === "%" ? " pts" : ""} vs {prev!.period.slice(0, 3)}</span>
        )}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11.5px] text-subtle">
        <span className="truncate">{PERIOD[i.id] ?? "2026–27"}</span>
        <ProvenanceTag illustrative={i.illustrative} />
      </div>
    </Link>
  );
}

export function SectionTitle({ title, sub, action, icon }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-fg [&_svg]:size-4 [&_svg]:text-muted">{icon}{title}</h2>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>
      {action}
    </div>
  );
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:underline">{children}<ArrowRight className="size-3.5" /></Link>;
}

/** Filter chips with counts. */
export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition", value === o.value ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line bg-surface text-muted hover:text-fg")}>
          {o.label}{o.count !== undefined && <span className="tabular text-[12px] opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return <label className={cn("block text-[13px] font-medium text-fg", className)}>{label}<div className="mt-1">{children}</div>{hint && <span className="mt-1 block text-[11.5px] font-normal text-subtle">{hint}</span>}</label>;
}
export const selectCls = "h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-[14px] focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

export function StaffSelect({ value, onChange, filter }: { value: string; onChange: (v: string) => void; filter?: (dep: string) => boolean }) {
  const d = useData();
  return <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>{d.staff.filter((s) => !filter || filter(s.department)).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.title}</option>)}</select>;
}

/* ---------------- Specialised agent runner ---------------- */

/**
 * A specialised agent doing visible multi-step work inside the page. It never changes records:
 * the result is shown for review, and only the user's "Apply" confirms it.
 */
export function AgentRunner<R>({ agent, purpose, steps, run, render, applyLabel, onApply, startLabel = "Run", disabled, autoStart }: {
  agent: string; purpose: string; steps: string[]; run: () => R; render: (r: R) => ReactNode; applyLabel?: string; onApply?: (r: R) => void; startLabel?: string; disabled?: boolean; autoStart?: boolean;
}) {
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "applied">("idle");
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<R>();
  const timers = useRef<number[]>([]);
  const paused = useData().agentPolicies.find((a) => a.name === agent)?.paused;
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const start = () => {
    setPhase("running"); setStep(0);
    steps.forEach((_, i) => timers.current.push(window.setTimeout(() => setStep(i + 1), 420 * (i + 1))));
    timers.current.push(window.setTimeout(() => { setResult(run()); setPhase("done"); }, 420 * steps.length + 250));
  };
  useEffect(() => { if (autoStart && !paused) start(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <div className="rounded-xl border border-ai-200 bg-ai-50/40">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ai-600 text-white"><Bot className="size-4" /></span>
        <div className="min-w-0 flex-1"><p className="text-[13.5px] font-semibold text-ai-900">{agent}</p><p className="text-[12px] text-ai-800/80">{purpose}</p></div>
        {phase === "idle" && (paused ? <Link to="/ai/agents" className="text-[12.5px] font-medium text-amber-800 hover:underline">Paused by leadership · manage</Link> : <Button size="sm" className="bg-ai-600 hover:bg-ai-700" onClick={start} disabled={disabled}><Sparkles /> {startLabel}</Button>)}
        {(phase === "done" || phase === "applied") && <Button size="sm" variant="ghost" onClick={start}>Run again</Button>}
      </div>
      {phase !== "idle" && (
        <div className="border-t border-ai-200/70 bg-surface/70 px-4 py-3">
          <ol className="flex flex-wrap gap-x-4 gap-y-1">{steps.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-1.5 text-[12px]", i < step ? "text-fg" : "text-subtle")}>
              {i < step ? <Check className="size-3.5 text-emerald-600" /> : phase === "running" && i === step ? <Loader2 className="size-3.5 animate-spin text-ai-600" /> : <CircleDashed className="size-3.5" />}{s}
            </li>
          ))}</ol>
          {result !== undefined && phase !== "running" && (
            <div className="mt-3 animate-fade-in">
              {render(result)}
              {onApply && phase === "done" && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <Button size="sm" onClick={() => { onApply(result); setPhase("applied"); }}><Check /> {applyLabel ?? "Apply"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setPhase("idle"); setResult(undefined); }}><X /> Discard</Button>
                  <span className="text-[11.5px] text-muted">Nothing changes until you apply it.</span>
                </div>
              )}
              {phase === "applied" && <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-[12.5px] text-emerald-700"><CheckCircle2 className="size-4" /> Applied. You can edit it like anything you wrote yourself.</p>}
            </div>
          )}
        </div>
      )}
      <p className="border-t border-ai-200/70 px-4 py-1.5 text-[11px] text-ai-800/70">Simulated agent · uses only records your role can see · logged in AI & your data</p>
    </div>
  );
}

/** Small inline row of key facts. */
export function Facts({ items, stack }: { items: [string, ReactNode][]; stack?: boolean }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-3", stack ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3")}>
      {items.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="mt-0.5 text-[14px] text-fg">{v}</dd></div>)}
    </dl>
  );
}

export function Timeline({ items, name }: { items: { at: string; by?: string; text: string }[]; name: (id?: string) => string }) {
  if (!items.length) return <p className="text-[13px] text-muted">No history yet.</p>;
  return (
    <ol className="space-y-3 border-s border-line ps-4">
      {[...items].reverse().map((h, i) => (
        <li key={i} className="relative text-[13px]">
          <span className="absolute -start-[21px] top-1.5 size-2.5 rounded-full border-2 border-surface bg-brand-400" />
          <p className="text-fg">{h.text}</p>
          <p className="text-[11.5px] text-subtle">{h.by ? `${name(h.by)} · ` : ""}{new Date(h.at.length === 10 ? h.at + "T00:00:00" : h.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
        </li>
      ))}
    </ol>
  );
}
