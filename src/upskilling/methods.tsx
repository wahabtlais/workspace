import { FlaskConical, MonitorPlay, Users, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FlowActivity, Lesson, StrategyKey } from "./types";
import { tt } from "./i18n";

/* The teaching methods CodeBrave uses, and where each one happens in a lesson. One answer for everyone: the student's
   screen, the teacher's guide, the trainer and the Curriculum Manager all read it from here. */

export interface MethodInfo {
  label: string; icon: LucideIcon;
  /** One line for staff. */
  staff: string;
  /** One line for students. */
  student: string;
  chip: string; solid: string; soft: string; bar: string;
}
export const METHODS: Record<StrategyKey, MethodInfo> = {
  live: {
    get label() { return tt("Live coding"); }, icon: MonitorPlay, get staff() { return tt("The teacher builds it step by step; students say what comes next."); }, get student() { return tt("Your teacher codes. You say what comes next."); },
    chip: "bg-orange-100 text-orange-900 ring-orange-200", solid: "bg-orange-500 text-white", soft: "bg-orange-50 ring-orange-200 text-orange-950", bar: "bg-orange-400",
  },
  primm: {
    get label() { return tt("PRIMM"); }, icon: Workflow, get staff() { return tt("Predict, Run, Investigate, Modify, Make."); }, get student() { return tt("Guess first. Then run it, look inside, change it and make your own."); },
    chip: "bg-sky-100 text-sky-900 ring-sky-200", solid: "bg-sky-600 text-white", soft: "bg-sky-50 ring-sky-200 text-sky-950", bar: "bg-sky-500",
  },
  pair: {
    get label() { return tt("Pair programming"); }, icon: Users, get staff() { return tt("One drives, one navigates; they swap on the timer."); }, get student() { return tt("One drives, one navigates. Then you swap."); },
    chip: "bg-violet-100 text-violet-900 ring-violet-200", solid: "bg-violet-600 text-white", soft: "bg-violet-50 ring-violet-200 text-violet-950", bar: "bg-violet-500",
  },
  explore: {
    get label() { return tt("Try it out"); }, icon: FlaskConical, get staff() { return tt("Students explore the idea with a simulation before they code."); }, get student() { return tt("Play with it and see what happens."); },
    chip: "bg-emerald-100 text-emerald-900 ring-emerald-200", solid: "bg-emerald-600 text-white", soft: "bg-emerald-50 ring-emerald-200 text-emerald-950", bar: "bg-emerald-500",
  },
};
export const METHOD_ORDER: StrategyKey[] = ["live", "primm", "pair", "explore"];

/* Where the methods of the existing lessons happen. A lesson made in the Lesson Studio says it on the activity itself
   (`methods`); otherwise it is read from what the activity is. */
const PLACED: Record<string, StrategyKey[]> = {
  "nb-sort": ["explore"], "nb-ipo": ["explore"], "nb-primm": ["primm"], "nb-roles": ["pair"], "nb-build": ["pair"],
  "es-warm": ["explore"], "es-events": ["live"], "es-loops": ["primm"], "es-build": [], "es-try": [],
  "sc-accel": ["explore"], "sc-var": ["primm"], "sc-build": ["live", "pair"], "sc-own": ["pair"],
  "cb-warm": ["explore"], "cb-wire": ["pair"], "cb-cond": ["explore"], "cb-ifelse": ["primm"], "cb-led": ["pair"], "cb-servo-add": ["pair"],
};

type Act = Pick<FlowActivity, "id" | "kind" | "mode" | "interaction" | "screens" | "methods">;

function readFrom(a: Act): StrategyKey[] {
  if (a.kind === "demo" || (a.kind === "codealong" && a.mode !== "independent")) return ["live"];
  if (a.interaction?.type === "events" || a.screens?.some((s) => s.kind === "interactive")) return ["explore"];
  if (a.interaction?.type === "code" || a.kind === "steps") return ["pair"];
  return [];
}

/** The methods used in one activity. Only methods the Curriculum Manager chose for the lesson, once any are chosen. */
export function methodsAt(l: Pick<Lesson, "strategies">, a: Act): StrategyKey[] {
  const found = a.methods ?? PLACED[a.id] ?? readFrom(a);
  return l.strategies.length && !a.methods ? found.filter((m) => l.strategies.includes(m)) : found;
}

/** Every method a lesson uses, in a fixed order, with the activities that use it. */
export function methodsOf(l: Pick<Lesson, "strategies" | "flow">): { key: StrategyKey; at: FlowActivity[] }[] {
  const flow = l.flow ?? [];
  return METHOD_ORDER.map((key) => ({ key, at: flow.filter((a) => methodsAt(l, a).includes(key)) }))
    .filter((m) => m.at.length || l.strategies.includes(m.key));
}

export function MethodBadge({ m, size = "md", className }: { m: StrategyKey; size?: "sm" | "md"; className?: string }) {
  const { icon: Icon, label, chip, staff } = METHODS[m];
  return (
    <span title={staff} className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset", size === "sm" ? "px-2 py-0.5 text-[11.5px]" : "px-2.5 py-1 text-[12.5px]", chip, className)}>
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} />{label}
    </span>
  );
}

/** Toggles to choose the methods of one activity. The choice is stored on the activity and replaces the guess. */
export function MethodPicker({ value, onChange }: { value: StrategyKey[]; onChange: (v: StrategyKey[]) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={tt("Teaching methods")}>
      {METHOD_ORDER.map((m) => { const on = value.includes(m); const { icon: Icon, label, chip, staff } = METHODS[m]; return (
        <button key={m} type="button" aria-pressed={on} title={staff} onClick={() => onChange(on ? value.filter((x) => x !== m) : METHOD_ORDER.filter((x) => x === m || value.includes(x)))}
          className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ring-inset transition", on ? chip : "bg-surface text-muted ring-line hover:text-fg")}>
          <Icon className="size-3.5" />{label}
        </button>
      ); })}
    </div>
  );
}

/** The labels of a lesson. `main`: only the three main methods, unless the lesson has none of them. */
export function MethodBadges({ l, size, main, className }: { l: Pick<Lesson, "strategies" | "flow">; size?: "sm" | "md"; main?: boolean; className?: string }) {
  const all = methodsOf(l).map((m) => m.key);
  const shown = main && all.some((k) => k !== "explore") ? all.filter((k) => k !== "explore") : all;
  return shown.length ? <span className={cn("inline-flex flex-wrap gap-1.5", className)}>{shown.map((k) => <MethodBadge key={k} m={k} size={size} />)}</span> : null;
}

/** How students work in a lesson: one card per method, in words for them. */
export function MethodCards({ l }: { l: Pick<Lesson, "strategies" | "flow"> }) {
  const list = methodsOf(l);
  if (!list.length) return null;
  return (
    <section aria-labelledby="how-h">
      <h2 id="how-h" className="mb-3 text-[19px] font-bold">{tt("How you'll work")}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map(({ key }) => { const m = METHODS[key]; return (
          <li key={key} className={cn("rounded-3xl p-4 ring-1", m.soft)}>
            <span className={cn("flex size-10 items-center justify-center rounded-2xl", m.solid)}><m.icon className="size-5" /></span>
            <p className="mt-2.5 text-[16.5px] font-bold">{m.label}</p><p className="text-[14.5px] leading-snug opacity-85">{m.student}</p>
          </li>
        ); })}
      </ul>
    </section>
  );
}
