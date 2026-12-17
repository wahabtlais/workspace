import * as React from "react";
import { Link, useLocation } from "react-router";
import { ArrowDown, ArrowUp, Bug, Check, ChevronRight, CircleHelp, ClipboardCheck, Code, Cpu, Footprints, Hammer, Laptop, Lightbulb, ListChecks, MessagesSquare, MonitorPlay, MousePointerClick, Pencil, Plus, Presentation, Sparkles, Target, Trash2, Trophy, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { useUp } from "./store";
import { useClassLesson } from "./versions";
import type { ConfirmStatus, ExperienceType, FlowActivity, FlowKind, InteractionType, Lesson, TeachingMode } from "./types";
import { BEATS, beatOf, type Beat } from "./phases";
import { lessonPath } from "./PortalSwitcher";
import { MethodBadge, MethodPicker, methodsAt } from "./methods";
import { tt } from "./i18n";
import { Empty, Field, Panel, Pill, Seg, type PillTone } from "./ui";
import { ActivityTallyBar, ClassPicker, ClassProgressPanel, groupBySession, PaceButton, screenLines, useClassActivity, useTeacherClasses } from "./progressui";

/* Teaching modes, shared by the Curriculum Manager, the Teacher Portal and the Student Portal.
   One set of names, colours and icons everywhere. */

export const MODES: TeachingMode[] = ["teacher", "guided", "independent"];

export const MODE_INFO: Record<TeachingMode, { name: string; short: string; teacher: string; student: string }> = {
  teacher: { get name() { return tt("Teacher-led"); }, get short() { return tt("Teacher-led"); }, get teacher() { return tt("You lead: explain, demonstrate, ask the class."); }, get student() { return tt("Your teacher leads this part. Watch, listen and answer."); } },
  guided: { get name() { return tt("Guided practice"); }, get short() { return tt("Guided"); }, get teacher() { return tt("Students work along with you, step by step. You set the pace and check screens."); }, get student() { return tt("Follow the steps with your class."); } },
  independent: { get name() { return tt("Independent practice"); }, get short() { return tt("On your own"); }, get teacher() { return tt("Students work on their own or in pairs. You circulate and help."); }, get student() { return tt("Your turn. Your teacher is here if you need help."); } },
};

export const MODE_STYLE: Record<TeachingMode, { ribbon: string; dot: string; pill: string; kicker: string; bar: string }> = {
  teacher: { ribbon: "bg-[#fff0ea]", dot: "bg-[#ff7a59] text-white", pill: "bg-[#fff0ea] text-[#8f2f14] ring-[#ffcdb9]", kicker: "text-[#c2410c]", bar: "bg-[#ff7a59]" },
  guided: { ribbon: "bg-[#e3f9ee]", dot: "bg-cb-green text-cb-deep", pill: "bg-[#e3f9ee] text-cb-deep ring-cb-green/40", kicker: "text-cb-impact", bar: "bg-cb-green" },
  independent: { ribbon: "bg-[#ecf0ff]", dot: "bg-[#5b7cfa] text-white", pill: "bg-[#ecf0ff] text-[#2846a8] ring-[#c9d5fb]", kicker: "text-[#3b5bdb]", bar: "bg-[#5b7cfa]" },
};

export const MODE_ICON: Record<TeachingMode, typeof Presentation> = { teacher: Presentation, guided: Hammer, independent: Sparkles };

/** Learning experiences, as the curriculum team plans a lesson. Each starts an activity with a sensible kind,
    teaching mode and native format; everything stays editable. */
export const EXPERIENCES: ExperienceType[] = ["explain", "demo", "interactive", "simulation", "coding", "physical", "assessment", "reflection"];
export const EXPERIENCE_INFO: Record<ExperienceType, { label: string; blurb: string; icon: typeof Presentation; kind: FlowKind; mode: TeachingMode; format?: InteractionType; tone: string }> = {
  explain: { label: "Explanation & visuals", blurb: "The teacher explains with pictures and examples", icon: Presentation, kind: "explain", mode: "teacher", format: "visual", tone: "bg-violet-100 text-violet-800" },
  demo: { label: "Teacher demonstration", blurb: "The teacher shows how, step by step", icon: MonitorPlay, kind: "demo", mode: "teacher", tone: "bg-orange-100 text-orange-800" },
  interactive: { label: "Interactive activity", blurb: "Pairs click, sort or try it on screen", icon: MousePointerClick, kind: "explore", mode: "guided", format: "events", tone: "bg-sky-100 text-sky-800" },
  simulation: { label: "Simulation", blurb: "Try it in a simulator before the real device", icon: Cpu, kind: "codealong", mode: "guided", format: "code", tone: "bg-cyan-100 text-cyan-800" },
  coding: { label: "Coding project", blurb: "Pairs build in MakeCode or Scratch", icon: Code, kind: "explore", mode: "independent", format: "code", tone: "bg-emerald-100 text-emerald-800" },
  physical: { label: "Physical classroom activity", blurb: "Unplugged: move, act it out, use cards", icon: Footprints, kind: "discuss", mode: "teacher", tone: "bg-amber-100 text-amber-800" },
  assessment: { label: "Assessment", blurb: "Check understanding with a question", icon: ListChecks, kind: "check", mode: "guided", format: "quiz", tone: "bg-rose-100 text-rose-800" },
  reflection: { label: "Reflection", blurb: "Pairs write what they learned", icon: Lightbulb, kind: "reflect", mode: "guided", format: "open", tone: "bg-lime-100 text-lime-800" },
};

/** The experience an activity is, as set in the Lesson Studio, else read from its kind and format. */
export function experienceOf(a: Pick<FlowActivity, "type" | "kind" | "interaction">): ExperienceType {
  if (a.type) return a.type;
  const f = a.interaction?.type;
  if (f === "quiz" || f === "order") return "assessment";
  if (f === "open") return "reflection";
  if (f === "events" || f === "sort") return "interactive";
  if (f === "visual") return "explain";
  const byKind: Record<FlowKind, ExperienceType> = { explain: "explain", demo: "demo", question: "explain", discuss: "explain", setup: "coding", codealong: "coding", steps: "coding", fix: "coding", challenge: "coding", explore: "interactive", check: "assessment", reflect: "reflection" };
  return byKind[a.kind];
}

export function ExperienceBadge({ a, className }: { a: Pick<FlowActivity, "type" | "kind" | "interaction">; className?: string }) {
  const e = EXPERIENCE_INFO[experienceOf(a)];
  return <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-px text-[10.5px] font-semibold", e.tone, className)}><e.icon className="size-3" />{e.label}</span>;
}

/** Activity kinds: a teacher-facing label and what students see in the portal. */
export const KIND_INFO: Record<FlowKind, { label: string; student: string; icon: typeof Presentation }> = {
  explain: { label: "Explain", student: "Your teacher is explaining", icon: Presentation },
  demo: { label: "Demonstrate", student: "Your teacher is showing how", icon: Presentation },
  question: { label: "Class question", student: "Your teacher asks the class", icon: CircleHelp },
  discuss: { label: "Discussion", student: "Talk about it", icon: MessagesSquare },
  setup: { label: "Set up", student: "Get set up", icon: Laptop },
  codealong: { label: "Code along", student: "Code along", icon: Hammer },
  steps: { label: "Guided steps", student: "Follow the steps", icon: Footprints },
  fix: { label: "Test & fix", student: "Test and fix", icon: Bug },
  challenge: { label: "Challenge", student: "Extra challenge", icon: Trophy },
  explore: { label: "Explore / build", student: "Your turn", icon: Sparkles },
  check: { label: "Check", student: "Check your understanding", icon: ListChecks },
  reflect: { label: "Reflect", student: "Think about your learning", icon: Lightbulb },
};

/* ---------------- data helpers ---------------- */

/** A lesson's flow as the class receives it (its published release, never the working draft; see classDelivery).
    Used by the Student Portal runtime. */
export function useLessonFlow(lessonId: string, classId: string | undefined) {
  return useClassLesson(lessonId, classId)?.flow;
}

/** Student Portal moment id → the curriculum activity that covers it, in the class's release. */
export function useMomentActivities(lessonId: string, classId: string | undefined) {
  const flow = useLessonFlow(lessonId, classId);
  return React.useMemo(() => {
    const map: Record<string, FlowActivity> = {};
    flow?.forEach((a) => a.moments?.forEach((m) => { map[m] = a; }));
    return map;
  }, [flow]);
}

export function modeCounts(flow: FlowActivity[]) {
  return MODES.map((m) => ({ mode: m, n: flow.filter((a) => a.mode === m).length }));
}

/** The picture for each part of a lesson, the same for students, teachers and the Studio. */
export const BEAT_ICON: Record<Beat, typeof Presentation> = { learn: Users, make: Hammer, back: Lightbulb };

/** Group consecutive activities under their stage (keeps teaching order). */
function byStage(flow: FlowActivity[]) {
  const groups: { stage: string; items: FlowActivity[] }[] = [];
  flow.forEach((a) => { const g = groups[groups.length - 1]; if (g && g.stage === a.stage) g.items.push(a); else groups.push({ stage: a.stage, items: [a] }); });
  return groups;
}

/** The activity named in the URL hash (deep links between portals): scrolls it into view. */
function useHashActivity() {
  const hash = useLocation().hash.slice(1);
  React.useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(`act-${hash}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
    return () => window.clearTimeout(t);
  }, [hash]);
  return hash;
}

/** Small cross-portal links for one activity. */
function CrossLinks({ l, a, to }: { l: Lesson; a: FlowActivity; to: ("teacher" | "student" | "curriculum")[] }) {
  const label = { teacher: "Teacher run sheet", student: "Student screen", curriculum: "Edit in Curriculum Manager" } as const;
  const shown = to.filter((p) => p !== "student" || hasStudentScreens(l, a) || !l.portal);
  if (!shown.length) return null;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {shown.map((p) => <Link key={p} to={lessonPath(l, p, a.id)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-cb-impact hover:underline">{label[p]}<ChevronRight className="size-3.5 rtl:rotate-180" /></Link>)}
    </span>
  );
}

/* ---------------- small components ---------------- */

export function ModeBadge({ mode, className, short }: { mode: TeachingMode; className?: string; short?: boolean }) {
  const Icon = MODE_ICON[mode];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold ring-1 ring-inset", MODE_STYLE[mode].pill, className)}>
      <Icon className="size-3.5" />{short ? MODE_INFO[mode].short : MODE_INFO[mode].name}
    </span>
  );
}

/** The lesson's mode mix as one bar, in teaching order. */
export function ModeStrip({ flow, className }: { flow: FlowActivity[]; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full" role="img" aria-label={modeCounts(flow).map((c) => `${c.n} ${MODE_INFO[c.mode].name}`).join(", ")}>
        {flow.map((a) => <span key={a.id} title={`${a.title} · ${MODE_INFO[a.mode].name}`} className={cn("h-full flex-1 border-e border-white last:border-0", MODE_STYLE[a.mode].bar)} />)}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
        {modeCounts(flow).map((c) => <span key={c.mode} className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", MODE_STYLE[c.mode].bar)} />{MODE_INFO[c.mode].name} · {c.n}</span>)}
      </div>
    </div>
  );
}

export function ModeLegend({ audience }: { audience: "teacher" | "student" }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-3">
      {MODES.map((m) => {
        const Icon = MODE_ICON[m];
        return (
          <li key={m} className={cn("flex items-start gap-2.5 rounded-xl p-3", MODE_STYLE[m].ribbon)}>
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", MODE_STYLE[m].dot)}><Icon className="size-4" /></span>
            <div><p className={cn("text-[13px] font-bold", MODE_STYLE[m].kicker)}>{MODE_INFO[m].name}</p><p className="text-[12.5px] leading-snug text-fg/80">{MODE_INFO[m][audience]}</p></div>
          </li>
        );
      })}
    </ul>
  );
}

/** What students read for an activity. Kinds worded around the teacher ("Your teacher is explaining")
    only fit Teacher-led; if the curriculum gives them another mode, use wording for that mode. */
const TEACHER_WORDED: FlowKind[] = ["explain", "demo", "question"];
export function studentLabel(a: Pick<FlowActivity, "kind" | "mode">) {
  if (a.mode !== "teacher" && TEACHER_WORDED.includes(a.kind)) return a.mode === "guided" ? "Follow along" : "Your turn";
  return KIND_INFO[a.kind].student;
}

/** Student Portal: what kind of moment this is, from the curriculum. Compact, one line. */
/* ---------------- curriculum approval status (shared by all three portals) ---------------- */

/** One vocabulary for the approval status of a teaching mode, student instructions or student screens.
    Missing = proposed: nothing is approved until the Curriculum Manager confirms it. */
export const CONFIRM_INFO: Record<ConfirmStatus, { label: string; tone: PillTone; meaning: string }> = {
  confirmed: { label: "Confirmed", tone: "green", meaning: "Approved by curriculum." },
  proposed: { label: "Proposed", tone: "grey", meaning: "Drafted from the plan, not yet approved by curriculum." },
  to_confirm: { label: "Awaiting confirmation", tone: "amber", meaning: "An open curriculum question, not yet decided." },
};
export const confirmOf = (x?: ConfirmStatus) => CONFIRM_INFO[x ?? "proposed"];
/** Read-only status pill. `what` prefixes the label (e.g. "Mode"). */
export function ConfirmPill({ status, what, className }: { status?: ConfirmStatus; what?: string; className?: string }) {
  const c = confirmOf(status);
  return <span title={c.meaning} className={className}><Pill tone={c.tone}>{what ? `${what}: ${c.label.toLowerCase()}` : c.label}</Pill></span>;
}
/** What staff are told when an activity has no completion check in the curriculum. */
export const NO_DONE_STAFF = "Awaiting curriculum confirmation (not in the source).";

/** The mode ribbon on a student screen. `withText` adds the curriculum's student instruction for the activity
    (for players that have no other place for it). */
export function StudentModeRibbon({ activity, className, withText }: { activity: FlowActivity; className?: string; withText?: boolean }) {
  const st = MODE_STYLE[activity.mode];
  const Icon = KIND_INFO[activity.kind].icon;
  return (
    <div className={cn("flex items-center gap-2.5 rounded-2xl px-3 py-2", st.ribbon, className)}>
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl", st.dot)}><Icon className="size-4" /></span>
      <p className="min-w-0 text-[14px] leading-tight">
        <span className={cn("me-1.5 text-[11px] font-bold uppercase tracking-wider", st.kicker)}>{MODE_INFO[activity.mode].name}</span>
        <span className="font-semibold text-fg">{studentLabel(activity)}</span>
        {!withText && <span className="hidden text-muted md:inline"> · {MODE_INFO[activity.mode].student}</span>}
        {withText && <span className="mt-0.5 block text-[14px] font-normal leading-snug text-fg/80">{activity.studentText || MODE_INFO[activity.mode].student}</span>}
      </p>
    </div>
  );
}

/* ---------------- Teacher Portal: run sheet ---------------- */

/** Has student screens in the new Student Portal (moment lessons or project-format lessons). */
export const hasStudentScreens = (l: Lesson, a: FlowActivity) => !!l.portal && (!!a.moments?.length || !!a.screens);

/** The activities under the part of the lesson they belong to (Learn together, Make it, Look back), in teaching order.
    A lesson with a runtime of its own keeps its own stages. */
function byPart(l: Lesson, items: FlowActivity[]): { key: string; name: string; icon?: typeof Presentation; items: FlowActivity[] }[] {
  if (l.experience) return byStage(items).map((g, i) => ({ key: `${g.stage}-${i}`, name: g.stage, items: g.items }));
  const out: { key: string; name: string; icon?: typeof Presentation; items: FlowActivity[]; beat: Beat }[] = [];
  for (const a of items) {
    const beat = beatOf(a, l.flow!.indexOf(a));
    if (out.at(-1)?.beat === beat) out.at(-1)!.items.push(a);
    else out.push({ key: `${beat}-${out.length}`, beat, name: BEATS.find((b) => b.key === beat)!.name, icon: BEAT_ICON[beat], items: [a] });
  }
  return out;
}

/** What to teach from: the lesson's parts, one line per activity. One activity is open at a time, with what to do, what
    to ask and what students see. It opens on the activity the class is at. */
export function LessonFlowView({ l, audience = "teacher", classId: fixedClass }: { l: Lesson; audience?: "teacher" | "trainer"; classId?: string }) {
  const flow = l.flow;
  const hash = useHashActivity();
  const classes = useTeacherClasses();
  const paces = useUp((s) => s.data.classPace);
  // The class whose progress is shown: one already under way in this lesson, else the teacher's first class.
  const [pickedClass, setClassId] = React.useState(() => (classes.find((c) => paces.some((p) => p.classId === c.id && p.lessonId === l.id)) ?? classes[0])?.id);
  // A page that already chose the class (the teaching guide) passes it in; then there is no second picker.
  const classId = fixedClass ?? pickedClass;
  const live = audience === "teacher" && !!l.portal && !!classId;
  const { students, tally, pace } = useClassActivity(live ? classId : undefined, l.id);
  const [picked, setOpen] = React.useState<string | null | undefined>(hash || undefined);
  React.useEffect(() => { if (hash) setOpen(hash); }, [hash]);
  const [grid, setGrid] = React.useState(false);
  if (!flow?.length) return <Empty>This lesson has no activities yet.</Empty>;
  const open = picked === undefined ? (live && pace?.activityId) || flow[0].id : picked;
  const begun = live && Object.values(tally).some((t) => t.completed + t.started + t.needs_help + t.skipped > 0);
  const inClass = live && (begun || !!pace || classes.find((c) => c.id === classId)?.openLessonId === l.id);
  return (
    <div className="space-y-5">
      {live && (begun || !fixedClass) && (
        <div className="flex flex-wrap items-center gap-2">
          {!fixedClass && <ClassPicker value={classId} onChange={setClassId} />}
          {begun && <Button size="sm" variant="secondary" onClick={() => setGrid(!grid)} aria-expanded={grid}><ClipboardCheck />{grid ? "Hide who has done what" : "Who has done what"}</Button>}
        </div>
      )}
      {begun && grid && classId && <ClassProgressPanel l={l} classId={classId} />}
      {groupBySession(flow).map((sg) => (
        <div key={sg.key} className="space-y-3">
          {sg.title && <h3 className="text-[17px] font-semibold">{sg.title}{l.sessionPlan.find((x) => x.n === sg.n)?.title ? <span className="font-normal text-muted"> · {l.sessionPlan.find((x) => x.n === sg.n)!.title}</span> : null}</h3>}
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {byPart(l, sg.items).map((g) => {
            const mins = g.items.reduce((n, a) => n + (a.kind === "challenge" ? 0 : a.minutes ?? 0), 0);
            return (
              <section key={g.key} className="border-b border-line last:border-b-0">
                <h4 className="flex items-center gap-2 bg-cb-mint/40 px-4 py-2.5 text-[15px] font-bold text-cb-deep">{g.icon && <g.icon className="size-5" />}{g.name}{mins > 0 && <span className="ms-auto text-[13px] font-medium">{mins} min</span>}</h4>
                <ol className="divide-y divide-line">
                  {g.items.map((a) => <GuideRow key={a.id} l={l} a={a} open={open === a.id} toggle={() => setOpen(open === a.id ? null : a.id)} audience={audience} lit={hash === a.id}
                    status={inClass && classId ? <><ActivityTallyBar t={tally[a.id]} total={students.length} /><PaceButton classId={classId} lessonId={l.id} activityId={a.id} here={pace?.activityId === a.id} /></> : undefined}
                    help={live ? tally[a.id]?.help.map((s) => s.name) : undefined} />)}
                </ol>
              </section>
            );
          })}
          </div>
        </div>
      ))}
    </div>
  );
}

function GuideRow({ l, a, open, toggle, audience, lit, status, help }: { l: Lesson; a: FlowActivity; open: boolean; toggle: () => void; audience: "teacher" | "trainer"; lit: boolean; status?: React.ReactNode; help?: string[] }) {
  const Icon = KIND_INFO[a.kind].icon;
  const sees = open && l.portal ? screenLines(l, a) : [];
  const more = [["Tips", a.hints?.join(" ")], ["Have ready", a.resources?.join(" · ")], ["Look for", a.evidence]].filter((x): x is [string, string] => !!x[1]);
  return (
    <li id={`act-${a.id}`} className={cn("scroll-mt-24", lit && "ring-2 ring-inset ring-cb-impact")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <button onClick={toggle} aria-expanded={open} className="flex min-w-[240px] flex-1 items-center gap-3 text-start">
          <ChevronRight className={cn("size-4 shrink-0 text-muted transition rtl:rotate-180", open && "rotate-90 rtl:rotate-90")} />
          <Icon className="size-5 shrink-0 text-cb-impact" />
          <span className="min-w-0"><span className="block text-[15.5px] font-semibold leading-snug">{a.title}</span><span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">{MODE_INFO[a.mode].name}{a.minutes ? ` · ${a.minutes} min` : ""}{methodsAt(l, a).filter((m) => m !== "explore").map((m) => <MethodBadge key={m} m={m} size="sm" />)}</span></span>
        </button>
        {status}
      </div>
      {open && (
        <div className="grid gap-x-6 gap-y-3 px-4 pb-4 ps-[60px] text-[14.5px] lg:grid-cols-[1.35fr_1fr]">
          <div className="space-y-3">
            {a.teacher && <div><p className="text-[12.5px] font-semibold text-muted">{audience === "teacher" ? "You" : "Teacher"}</p><p>{a.teacher}</p></div>}
            {a.ask?.length ? <div><p className="text-[12.5px] font-semibold text-muted">Ask</p><ul className="space-y-0.5">{a.ask.map((q) => <li key={q} className="font-medium">“{q}”</li>)}</ul></div> : null}
            {help?.length ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-950"><b>Needs help:</b> {help.join(", ")}</p> : null}
            {a.gap && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-950"><b>To confirm:</b> {a.gap}</p>}
          </div>
          <div className="space-y-2 rounded-xl bg-canvas p-3 text-[14px]">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted"><Laptop className="size-4" />{a.studentText && l.portal ? "Students read" : "Students"}</p>
            <p className="whitespace-pre-line">{(l.portal && a.studentText) || a.students}</p>
            {a.studentDone && <p className="flex items-start gap-1.5"><Check className="mt-0.5 size-4 shrink-0 text-cb-impact" />{a.studentDone}</p>}
            {l.portal && <CrossLinks l={l} a={a} to={["student"]} />}
          </div>
          {(more.length > 0 || sees.length > 0) && (
            <details className="text-[13.5px] lg:col-span-2">
              <summary className="cursor-pointer font-medium text-cb-impact">More: tips, materials and screens</summary>
              <dl className="mt-2 space-y-1.5">{more.map(([k, v]) => <div key={k}><dt className="inline font-semibold">{k}: </dt><dd className="inline text-muted">{v}</dd></div>)}
                {sees.length > 0 && <div><dt className="inline font-semibold">Student screens: </dt><dd className="inline text-muted">{sees.map((x) => x.label).join(", ")}</dd></div>}
              </dl>
            </details>
          )}
        </div>
      )}
    </li>
  );
}

/* ---------------- Curriculum Manager: editor ---------------- */

const KINDS = Object.keys(KIND_INFO) as FlowKind[];
const selectCls = "h-9 w-full rounded-lg border border-line bg-surface px-2 text-[13.5px]";
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** Edit the lesson flow. `save` writes through the studio's versioning (markEdited). */
export function LessonFlowEditor({ l, save }: { l: Lesson; save: (flow: FlowActivity[], summary: string) => void }) {
  const flow = l.flow ?? [];
  const hash = useHashActivity();
  const [editing, setEditing] = React.useState<string | null>(null);
  const update = (id: string, patch: Partial<FlowActivity>, summary: string) => save(flow.map((a) => (a.id === id ? { ...a, ...patch } : a)), summary);
  const move = (i: number, d: -1 | 1) => { const f = [...flow]; const [x] = f.splice(i, 1); f.splice(i + d, 0, x); save(f, "Lesson flow reordered"); };
  const add = () => {
    const id = `${l.id}-a${Date.now().toString(36)}`;
    const stage = flow[flow.length - 1]?.stage ?? "Activity 1";
    save([...flow, { id, stage, title: "New activity", kind: "explain", mode: "teacher", modeStatus: "to_confirm", studentStatus: "to_confirm", teacher: "", students: "", gap: "New activity: teacher and student instructions to write.", ...(flow.some((x) => x.screens) ? { screens: [], screensStatus: "to_confirm" as const } : {}) }], "Activity added to the lesson flow");
    setEditing(id);
  };
  const withoutMoments = l.portal ? flow.filter((a) => !hasStudentScreens(l, a)) : [];
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {flow.length === 0 && <Empty>No activities yet. Add the first one: choose who leads it, then write what the teacher does and what students do.</Empty>}
        {flow.map((a, i) => (
          <div key={a.id} id={`act-${a.id}`} className={cn("scroll-mt-24 rounded-xl border-s-4 bg-surface shadow-card ring-1", hash === a.id ? "ring-2 ring-cb-impact" : "ring-line", a.mode === "teacher" ? "border-s-[#ff7a59]" : a.mode === "guided" ? "border-s-cb-green" : "border-s-[#5b7cfa]")}>
            <div className="flex flex-wrap items-center gap-2 px-4 py-3">
              <span className="font-mono text-[12px] text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1"><p className="text-[14.5px] font-semibold">{a.title}</p><p className="text-[12px] text-muted">{a.session ? `Session ${a.session} · ` : ""}{a.stage} · {KIND_INFO[a.kind].label}{a.moments?.length ? ` · ${a.moments.length} student screen${a.moments.length > 1 ? "s" : ""}` : ""}{a.gap ? " · to confirm" : ""}</p></div>
              <Seg value={a.mode} onChange={(m) => update(a.id, { mode: m, modeStatus: "confirmed" }, `Teaching mode of “${a.title}” set to ${MODE_INFO[m].name}`)} options={MODES.map((m) => ({ value: m, label: <span className="flex items-center gap-1 text-[12px]">{React.createElement(MODE_ICON[m], { className: "size-3.5" })}<span className="hidden sm:inline">{MODE_INFO[m].short}</span></span> }))} />
              <ConfirmPill status={a.modeStatus} what="Mode" />
              <div className="flex items-center">
                <button disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-muted hover:bg-canvas disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-4" /></button>
                <button disabled={i === flow.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-muted hover:bg-canvas disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-4" /></button>
                <button onClick={() => setEditing(editing === a.id ? null : a.id)} className="rounded p-1 text-muted hover:bg-canvas" aria-label={editing === a.id ? "Close" : "Edit activity"}>{editing === a.id ? <X className="size-4" /> : <Pencil className="size-4" />}</button>
              </div>
            </div>
            {editing === a.id ? <ActivityForm a={a} onSave={(p) => { update(a.id, p, `Activity “${p.title ?? a.title}” edited`); setEditing(null); }} onDelete={() => { save(flow.filter((x) => x.id !== a.id), `Activity “${a.title}” removed`); setEditing(null); }} /> : (
              <div className="grid gap-3 border-t border-line px-4 py-2.5 text-[13px] md:grid-cols-2">
                <p><span className="kicker me-1 text-muted">Teacher</span>{a.teacher || <span className="text-amber-700">Not written yet</span>}</p>
                <p><span className="kicker me-1 text-muted">Students</span>{a.students || <span className="text-amber-700">Not written yet</span>}</p>
                <div className="flex flex-wrap items-center gap-2 md:col-span-2"><span className="kicker text-muted">{tt("Methods")}</span><MethodPicker value={methodsAt(l, a)} onChange={(v) => update(a.id, { methods: v }, `Methods of “${a.title}”: ${v.length ? v.join(", ") : "none"}`)} /></div>
                <div className="md:col-span-2"><CrossLinks l={l} a={a} to={["teacher", "student"]} /></div>
              </div>
            )}
          </div>
        ))}
        <Button variant="secondary" onClick={add}><Plus />Add activity</Button>
      </div>
      <div className="space-y-4">
        <Panel title="Teaching modes" sub="Choose the mode for each activity. It is not set by the stage." icon={<Target />}>
          <div className="space-y-3">
            {flow.length > 0 && <ModeStrip flow={flow} />}
            <ul className="space-y-2 text-[12.5px]">
              {MODES.map((m) => <li key={m} className="flex gap-2"><ModeBadge mode={m} short /><span className="text-muted">{MODE_INFO[m].teacher}</span></li>)}
            </ul>
          </div>
        </Panel>
        <Panel title="Where it shows" icon={<Check />}>
          <ul className="space-y-1.5 text-[12.5px] text-muted">
            <li><b className="text-fg">Teacher Portal:</b> Lesson flow tab, as a run sheet.</li>
            <li><b className="text-fg">Student Portal:</b> {l.portal ? <>each screen shows its activity's mode. What students see for each activity is set in the Student experience tab. <Link to={l.portal.path} className="font-medium text-cb-impact hover:underline">Open the student lesson</Link></> : "this lesson isn't in the Student Portal yet."}</li>
          </ul>
          {withoutMoments.length > 0 && <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[12px]">{withoutMoments.length} activit{withoutMoments.length > 1 ? "ies" : "y"} with no student screen: {withoutMoments.map((a) => a.title).join(", ")}. Students won't see these in the portal.</p>}
        </Panel>
      </div>
    </div>
  );
}

function ActivityForm({ a, onSave, onDelete }: { a: FlowActivity; onSave: (p: Partial<FlowActivity>) => void; onDelete: () => void }) {
  const [f, setF] = React.useState({ title: a.title, stage: a.stage, kind: a.kind, teacher: a.teacher, students: a.students, ask: (a.ask ?? []).join("\n"), resources: (a.resources ?? []).join("\n"), hints: (a.hints ?? []).join("\n"), evidence: a.evidence ?? "", minutes: a.minutes ? String(a.minutes) : "", gap: a.gap ?? "", session: a.session ? String(a.session) : "", objective: a.objective ?? "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-3 border-t border-line bg-canvas/40 px-4 py-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_80px_80px]">
        <Field label="Activity name"><Input value={f.title} onChange={set("title")} /></Field>
        <Field label="Stage or section"><Input value={f.stage} onChange={set("stage")} /></Field>
        <Field label="Type"><select className={selectCls} value={f.kind} onChange={set("kind")}>{KINDS.map((k) => <option key={k} value={k}>{KIND_INFO[k].label}</option>)}</select></Field>
        <Field label="Session"><Input inputMode="numeric" value={f.session} onChange={set("session")} placeholder="–" /></Field>
        <Field label="Minutes"><Input inputMode="numeric" value={f.minutes} onChange={set("minutes")} placeholder="–" /></Field>
      </div>
      <Field label="Learning objective" hint="Only if the curriculum states one for this activity."><Input value={f.objective} onChange={set("objective")} /></Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="What the teacher does" hint="Explain, demonstrate, ask, circulate."><Textarea rows={3} value={f.teacher} onChange={set("teacher")} /></Field>
        <Field label="What students do (for the teacher)" hint="Run-sheet text. Students never see it: their instructions are written in Student experience."><Textarea rows={3} value={f.students} onChange={set("students")} /></Field>
        <Field label="Questions to ask (one per line)"><Textarea rows={3} value={f.ask} onChange={set("ask")} /></Field>
        <Field label="Resources (one per line)"><Textarea rows={3} value={f.resources} onChange={set("resources")} /></Field>
        <Field label="Hints and tips (one per line)"><Textarea rows={2} value={f.hints} onChange={set("hints")} /></Field>
        <Field label="Done when" hint="What the teacher looks for, or what the portal records."><Textarea rows={2} value={f.evidence} onChange={set("evidence")} /></Field>
      </div>
      <Field label="To confirm" hint="Anything the source plan doesn't give yet. Clear it once settled."><Input value={f.gap} onChange={set("gap")} /></Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => onSave({ title: f.title.trim() || a.title, stage: f.stage.trim() || a.stage, kind: f.kind, teacher: f.teacher.trim(), students: f.students.trim(), ask: lines(f.ask), resources: lines(f.resources), hints: lines(f.hints), evidence: f.evidence.trim() || undefined, minutes: Number(f.minutes) || undefined, gap: f.gap.trim() || undefined, session: Number(f.session) || undefined, objective: f.objective.trim() || undefined })}><Check />Save activity</Button>
        <Button size="sm" variant="ghost" onClick={onDelete} className="ms-auto text-red-700"><Trash2 />Remove</Button>
      </div>
    </div>
  );
}
