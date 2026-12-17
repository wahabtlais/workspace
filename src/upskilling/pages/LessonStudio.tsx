import * as React from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookCopy, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleDot, Copy, Eye, Hand, Info, Layers, LayoutGrid, ListChecks, MessageSquare, Monitor, Plus, Presentation, Rocket, Sparkles, Target, Trash2, Users, Wand2, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import type { AiActivityField, AiChange, ExperienceType, FlowActivity, Lesson, Phase, ReviewComment, StudentLink, TeachingMode } from "../types";
import { AIChip, Empty, Field, PageTitle, Panel, Pill, Seg, selectCls } from "../ui";
import { ConfirmPill, EXPERIENCE_INFO, EXPERIENCES, experienceOf, LessonFlowView, MODE_INFO, MODES } from "../flowui";
import { blankInteraction, FORMAT_INFO, FORMATS } from "../activityFormats";
import { InteractionForm, ListEditor } from "../formatEditors";
import { ActivityPreviewCard, LessonPreview } from "./StudioPreview";
import { newGoalId, PHASES, phaseOf, reviewLesson, type Finding } from "../studioAI";
import { AiTag, CoAuthorBadge, CoAuthorPanel, type CoContext } from "./CoAuthorPanel";
import { AI_FIELD_NAME, markReviewed } from "../coauthorApply";
import { BEATS, beatOf, placeInPhase, sessionOf, stageFor, type Beat } from "../phases";
import { lessonParts, MAX_SESSIONS, missingParts, moveToPart, PHASE_FOR, sessionCount, setSessions, shiftInPart, type LessonPart } from "../signature";
import { ActivityLine, LessonBoard, Minutes, PartsStatus, stepName } from "./LessonBoard";
import { latestRelease, versionUse } from "../versions";
import { lessonItems } from "../pairs";
import { TODAY } from "../seed";
import { CompetencyPicker, FeedbackResponse, markEdited, pendingVersion, ResourcesTab, StatusPill, STATUS_LABEL, StrategyEditor } from "./Studio";
import { FeedbackList, PublishTab, StudentTab, TranslationTab } from "./Curriculum";
import { SlideDeck } from "./Shared";
import { MethodBadge, MethodPicker, methodsAt } from "../methods";
import { StudentScreens } from "./StudentScreens";

/* Lesson Studio: one workspace from idea to published lesson.
   Plan → Design the lesson → Build activities → Review (with Student and Teacher Portal previews) → Publish.
   Every edit goes into the working draft (a new version for review); published releases never change, and
   classes already teaching a lesson keep their version. The assistant drafts; the Curriculum Manager decides. */

type Step = "plan" | "design" | "activities" | "review" | "publish" | "materials";
const STEPS: { key: Step; name: string; icon: typeof Target }[] = [
  { key: "plan", name: "Plan", icon: Target },
  { key: "design", name: "Design the lesson", icon: LayoutGrid },
  { key: "activities", name: "Build activities", icon: Layers },
  { key: "review", name: "Review", icon: Eye },
  { key: "publish", name: "Approve & publish", icon: Rocket },
  { key: "materials", name: "Materials", icon: BookCopy },
];

const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);
const save = (id: string, fn: (x: Lesson) => void, summary: string) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === id)!; fn(x); markEdited(x, summary); });
const saveFlow = (id: string, flow: FlowActivity[], summary: string) => save(id, (x) => { x.flow = flow; }, summary);


/* ================================================================== */

export function LessonStudio() {
  const { lessonId = "" } = useParams();
  const d = useUpData();
  const [params, setParams] = useSearchParams();
  // Links from the other portals point at an activity (#activityId): open it in "Build activities".
  const hash = useLocation().hash.slice(1);
  const step = (params.get("step") as Step) || (hash ? "activities" : "plan");
  const [pv, setPv] = React.useState<{ at?: string; override?: FlowActivity } | null>(null);
  const [co, setCo] = React.useState<CoContext | null>(null);
  const l = d.lessons.find((x) => x.id === lessonId);
  if (!l) return <Empty>Lesson not found.</Empty>;
  const preview = (at?: string, override?: FlowActivity) => setPv({ at, override });
  const findings = reviewLesson(l);
  const go = (s: Step, extra?: Record<string, string>) => setParams({ step: s, ...(extra ?? {}) });
  // The co-author knows where you are: the step, and the activity open in "Build activities".
  const here = step === "activities" ? (params.get("a") ?? (hash || l.flow?.[0]?.id)) : undefined;
  const openCo: OpenCo = (c) => setCo({ activityId: here, ...c });
  const narrow = () => window.matchMedia("(max-width: 639px)").matches;
  const openActivity = (id: string, field?: string) => { go("activities", { a: id, ...(field ? { f: field } : {}) }); if (narrow()) setCo(null); };
  const done: Record<Step, boolean> = {
    plan: !!l.title && !!l.planning?.goals.length && l.plan.outcomes.length > 0,
    design: (l.flow?.length ?? 0) > 0 && !missingParts(l).length,
    activities: (l.flow?.length ?? 0) > 0 && !findings.some((f) => f.level === "fix" && (f.area === "clarity" || f.area === "format")),
    review: !findings.some((f) => f.level === "fix"),
    publish: l.status === "published" && !pendingVersion(l),
    materials: l.slides.length > 0 && l.translations.ar === "published",
  };
  const p = pendingVersion(l);
  return (
    <div>
      <Link to="/studio" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Curriculum</Link>
      <PageTitle kicker={`Lesson Studio · ${([d.stage, ...d.otherStages].find((s) => s.id === l.stageId)?.title ?? "").split(":")[0]} · Lesson ${l.number}`} title={l.title} sub={l.focus}
        actions={<><Button size="sm" onClick={() => (co ? setCo(null) : openCo({ task: step === "review" ? "review" : step === "activities" ? "improve" : step === "design" ? "activity" : "plan" }))} aria-expanded={!!co} className="bg-ai-600 text-white hover:bg-ai-700"><Sparkles />Co-author</Button><Button variant="secondary" size="sm" onClick={() => preview()}><Eye />Preview as a student</Button><StatusPill l={l} />{p && l.status === "published" && <span className="text-[12px] text-muted">Editing v{p.version.replace("-draft", "")}; v{l.version} stays live</span>}</>} />
      <div className={cn("grid gap-5 lg:grid-cols-[220px_1fr]", co && "xl:pe-[560px]")}>
        <nav aria-label="Lesson Studio steps" className="lg:sticky lg:top-4 lg:self-start">
          <ol className="flex gap-1 overflow-x-auto lg:flex-col">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const on = s.key === step;
              return (
                <li key={s.key} className="shrink-0">
                  <button onClick={() => go(s.key)} aria-current={on ? "step" : undefined} className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start transition", on ? "bg-cb-deep text-white" : "hover:bg-canvas")}>
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold", on ? "bg-white/15" : done[s.key] ? "bg-cb-mint text-cb-deep" : "bg-canvas text-muted")}>{done[s.key] && !on ? <Check className="size-3.5" /> : i < 5 ? i + 1 : <Icon className="size-3.5" />}</span>
                    <span className="min-w-0 text-[14.5px] font-semibold leading-tight">{s.name}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 hidden px-3 text-[11.5px] text-subtle lg:block">Your edits start a new version. Classes keep theirs.</p>
        </nav>
        <div className="min-w-0">
          {step === "plan" && <PlanStep l={l} next={() => go("design")} openCo={openCo} />}
          {step === "design" && <DesignStep l={l} open={(id) => go("activities", { a: id })} next={() => go("activities")} openCo={openCo} />}
          {step === "activities" && <ActivitiesStep l={l} selected={params.get("a") ?? (hash || undefined)} focusField={params.get("f") ?? undefined} select={(id) => go("activities", { a: id })} preview={preview} openCo={openCo} />}
          {step === "review" && <ReviewStep l={l} findings={findings} open={(id) => go("activities", { a: id })} preview={preview} openCo={openCo} />}
          {step === "publish" && <PublishStep l={l} />}
          {step === "materials" && <MaterialsStep l={l} />}
        </div>
      </div>
      {pv && <LessonPreview l={l} startAt={pv.at} override={pv.override} onClose={() => setPv(null)} />}
      {co && <CoAuthorPanel l={l} ctx={co} onTask={setCo} onClose={() => setCo(null)} openActivity={openActivity} openStep={(s) => { go(s); if (narrow()) setCo(null); }} />}
    </div>
  );
}

/* ---------------- Co-author shortcuts (contextual, inside each step) ---------------- */

type OpenCo = (c: Omit<CoContext, "activityId"> & { activityId?: string }) => void;

/** Entry points into the co-author for this step. The co-author proposes; nothing changes until you accept. */
function CoShortcuts({ intro, actions }: { intro: string; actions: { label: string; run: () => void }[] }) {
  return (
    <div className="rounded-2xl border border-ai-200 bg-ai-50/40 p-3">
      <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-ai-700"><Sparkles className="size-4" />Co-author<CoAuthorBadge className="ms-auto" /></p>
      <p className="mt-0.5 text-[12px] text-muted">{intro}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{actions.map((a) => <AIChip key={a.label} onClick={a.run}>{a.label}</AIChip>)}</div>
    </div>
  );
}

/** Who accepted co-author content here, and when: the latest change still in place. */
function lastChange(l: Lesson, activityId?: string): AiChange | undefined {
  const live = [...(l.aiChanges ?? [])].reverse().filter((c) => !c.undone);
  if (activityId) return live.find((c) => (c.change.op === "addActivities" && c.change.ids.includes(activityId)) || (c.change.op === "setActivityField" && c.change.activityId === activityId));
  // Lesson fields: the latest plan-level change, else the lesson's own drafting (e.g. "drafted from an idea").
  return live.find((c) => c.change.op === "setLessonText" || c.change.op === "addToList") ?? live.at(-1);
}

/** Shown on content the co-author wrote until a person marks it reviewed. Survives save and reload (it is stored on the lesson). */
function Provenance({ l, fields, activityId, onReviewed, see }: { l: Lesson; fields: string[]; activityId?: string; onReviewed: () => void; see: () => void }) {
  if (!fields.length) return null;
  const c = lastChange(l, activityId);
  return (
    <div role="note" className="flex flex-wrap items-center gap-2 rounded-xl border border-ai-200 bg-ai-50/50 px-3 py-2 text-[12.5px]">
      <Sparkles className="size-4 shrink-0 text-ai-600" />
      <span className="min-w-0 flex-1"><b>{c?.source === "model" ? `AI model suggestion${c.model ? ` (${c.model})` : ""}` : "Co-author suggestion (simulated)"}</b>{c ? <>, accepted by {c.by} on {c.at}</> : null}: {fields.map((f) => AI_FIELD_NAME[f] ?? f).join(", ")}. Check it, then mark it reviewed.</span>
      <Button size="sm" variant="secondary" onClick={onReviewed}><Check />Mark reviewed</Button>
      <Button size="sm" variant="ghost" onClick={see}>See changes</Button>
    </div>
  );
}

/** Keeps a local form value in step with the store when something else (the co-author, an undo) changes it.
    Untouched fields follow the store; for edited list fields, new lines are added to what you typed. */
function useStoreSync(src: string, set: React.Dispatch<React.SetStateAction<string>>, list?: boolean) {
  const prev = React.useRef(src);
  React.useEffect(() => {
    const was = prev.current;
    prev.current = src;
    if (was === src) return;
    set((cur) => (cur === was ? src : list ? [...lines(cur), ...lines(src).filter((x) => !lines(cur).includes(x) && !lines(was).includes(x))].join("\n") : cur));
  }, [src, set, list]);
}

/* ================================================================== */
/* 1 · Plan */

function PlanStep({ l, next, openCo }: { l: Lesson; next: () => void; openCo: OpenCo }) {
  const pl = l.planning ?? { goals: [], prerequisites: [] };
  const [title, setTitle] = React.useState(l.title);
  const [focus, setFocus] = React.useState(l.focus);
  const [grade, setGrade] = React.useState(pl.grade ?? "");
  const [age, setAge] = React.useState(pl.ageGroup ?? "");
  // Teachers think in sessions; the lesson stores how long all of them take together.
  const perNow = pl.minutes ? String(Math.round(pl.minutes / l.sessions)) : "";
  const [sessions, setSess] = React.useState(l.sessions);
  const [per, setPer] = React.useState(perNow);
  const [goals, setGoals] = React.useState(pl.goals);
  const [outcomes, setOutcomes] = React.useState(l.plan.outcomes.join("\n"));
  const [prereq, setPrereq] = React.useState(pl.prerequisites.join("\n"));
  const [context, setContext] = React.useState(pl.context ?? "");
  const textMaterials = l.plan.materials.filter((m): m is string => typeof m === "string");
  const linkMaterials = l.plan.materials.filter((m) => typeof m !== "string");
  const [materials, setMaterials] = React.useState(textMaterials.join("\n"));
  const [prep, setPrep] = React.useState((pl.prep ?? []).join("\n"));
  React.useEffect(() => { setGoals(l.planning?.goals ?? []); }, [l.planning?.goals]);
  useStoreSync(l.title, setTitle);
  useStoreSync(l.focus, setFocus);
  useStoreSync(l.plan.outcomes.join("\n"), setOutcomes, true);
  useStoreSync(pl.prerequisites.join("\n"), setPrereq, true);
  useStoreSync(textMaterials.join("\n"), setMaterials, true);
  useStoreSync((pl.prep ?? []).join("\n"), setPrep, true);
  const ai = (f: NonNullable<Lesson["aiFields"]>[number]) => l.aiFields?.includes(f);
  const dirty = title !== l.title || focus !== l.focus || grade !== (pl.grade ?? "") || age !== (pl.ageGroup ?? "") || sessions !== l.sessions || per !== perNow || JSON.stringify(goals) !== JSON.stringify(pl.goals) || outcomes !== l.plan.outcomes.join("\n") || prereq !== pl.prerequisites.join("\n") || context !== (pl.context ?? "") || materials !== textMaterials.join("\n") || prep !== (pl.prep ?? []).join("\n");
  const commit = () => {
    let refused: string | undefined;
    save(l.id, (x) => {
      if (sessions !== x.sessions) refused = setSessions(x, sessions);
      x.title = title.trim() || x.title; x.focus = focus.trim();
      x.planning = { ...x.planning, grade: grade.trim() || undefined, ageGroup: age.trim() || undefined, minutes: sessions !== l.sessions || per !== perNow ? (Number(per) || 0) * x.sessions || undefined : x.planning?.minutes, goals: goals.filter((g) => g.text.trim()), prerequisites: lines(prereq), context: context.trim() || undefined, prep: lines(prep).length ? lines(prep) : undefined };
      x.plan.outcomes = lines(outcomes);
      x.plan.materials = [...lines(materials), ...x.plan.materials.filter((m) => typeof m !== "string")];
    }, "Lesson planning updated");
    if (refused) { setSess(l.sessions); notify("The number of sessions stays the same", refused, "warning"); }
    else notify("Planning saved in the draft");
  };
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <Panel title="Plan the lesson" icon={<Target />}>
        {l.aiFields?.length ? <div className="mb-3"><Provenance l={l} fields={l.aiFields} onReviewed={() => { markReviewed(l.id); notify("Marked reviewed", "The co-author marks are cleared. The change history is kept."); }} see={() => openCo({ task: "history" })} /></div> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={<>Lesson title<AiTag on={ai("title")} /></>}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label={<>Topic<AiTag on={ai("focus")} /></>}><Input value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. Events: making programs react" /></Field>
          <Field label="Grade"><Input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. Grade 5" /></Field>
          <Field label="Age group"><Input value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 10–11 years" /></Field>
          <div><p className="mb-1 text-[13px] font-medium">Sessions</p>{l.experience ? <p className="py-2 text-sm">{l.sessions}</p> : <Seg value={String(sessions)} onChange={(v) => setSess(Number(v))} options={Array.from({ length: Math.max(MAX_SESSIONS, l.sessions) }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} />}</div>
          <Field label="Minutes in a session"><Input type="number" min={5} value={per} onChange={(e) => setPer(e.target.value)} placeholder="e.g. 45" /></Field>
          <Field label={<>Prerequisites (one per line)<AiTag on={ai("prerequisites")} /></>}><Textarea rows={2} value={prereq} onChange={(e) => setPrereq(e.target.value)} placeholder="What students should already know" /></Field>
          <Field label="Learning context" hint="For teachers and reviewers: the class, the room and devices, what came before."><Textarea rows={2} value={context} onChange={(e) => setContext(e.target.value)} placeholder="e.g. Pairs share one laptop and one micro:bit. Students met events last lesson." /></Field>
          <Field label={<>Required materials and resources (one per line)<AiTag on={ai("materials")} /></>} hint={linkMaterials.length ? `${linkMaterials.length} linked resource(s) from the resource library are kept as they are.` : "Devices, printouts, cards: what the teacher prepares."}><Textarea rows={2} value={materials} onChange={(e) => setMaterials(e.target.value)} placeholder="e.g. 1 micro:bit per pair" /></Field>
          <Field label={<>Teacher preparation (one per line)<AiTag on={ai("prep")} /></>} hint="What the teacher does before the lesson: test devices, print cards, prepare the board."><Textarea rows={2} value={prep} onChange={(e) => setPrep(e.target.value)} placeholder="e.g. Test each micro:bit with a quick program" /></Field>
        </div>
        <div className="mt-4">
          <p className="mb-1 text-[13px] font-medium">Learning goals<AiTag on={ai("goals")} /></p>
          <p className="mb-2 text-[12px] text-muted">What students will understand or be able to do. Activities link to these goals.</p>
          <ul className="space-y-1.5">
            {goals.map((g, i) => (
              <li key={g.id} className="flex gap-2"><span className="mt-2 font-mono text-[12px] text-muted">G{i + 1}</span><Input value={g.text} onChange={(e) => setGoals(goals.map((x) => (x.id === g.id ? { ...x, text: e.target.value } : x)))} /><button onClick={() => setGoals(goals.filter((x) => x.id !== g.id))} aria-label="Remove goal" className="rounded p-2 text-muted hover:text-red-600"><Trash2 className="size-4" /></button></li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => setGoals([...goals, { id: newGoalId(), text: "" }])}><Plus />Add a goal</Button>
            {!goals.length && l.plan.outcomes.length > 0 && <Button size="sm" variant="secondary" onClick={() => setGoals(l.plan.outcomes.map((o) => ({ id: newGoalId(), text: o })))}>Use the plan's outcomes as goals</Button>}
          </div>
        </div>
        <div className="mt-4"><Field label={<>Expected outcomes (one per line)<AiTag on={ai("outcomes")} /></>} hint="What you will see students do by the end of the lesson."><Textarea rows={5} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} /></Field></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={!dirty} onClick={commit}><Check />Save planning</Button>
          <Button variant="ghost" onClick={() => { if (dirty) commit(); next(); }}>Next: design the lesson<ArrowRight className="rtl:rotate-180" /></Button>
        </div>
      </Panel>
      <div className="space-y-4">
        <CoShortcuts intro="You choose what to keep. Nothing is replaced on its own." actions={[
          { label: "Suggest a lesson plan", run: () => { if (dirty) commit(); openCo({ task: "plan" }); } },
          { label: "Suggest an activity for a goal", run: () => { if (dirty) commit(); openCo({ task: "activity", goalId: goals.find((g) => !(l.flow ?? []).some((a) => a.goalIds?.includes(g.id)))?.id }); } },
          { label: "Review the lesson", run: () => openCo({ task: "review" }) },
        ]} />
        <CompetencyPicker l={l} />
      </div>
    </div>
  );
}

/* ================================================================== */
/* 2 · Design the lesson: what goes into each of its three parts */

/** The kinds of activity that fit each part. The editor can still change an activity to any kind. */
const FITS: Record<Beat, ExperienceType[]> = {
  learn: ["explain", "demo", "interactive", "assessment", "physical", "simulation"],
  make: ["coding", "simulation", "physical"],
  back: ["assessment", "reflection", "interactive"],
};

/** A session's name, as teachers and students see it. */
function SessionName({ l, n }: { l: Lesson; n: number }) {
  const now = l.sessionPlan.find((s) => s.n === n)?.title ?? "";
  const [v, setV] = React.useState(now);
  useStoreSync(now, setV);
  const keep = () => { if (v.trim() !== now) save(l.id, (x) => { const s = x.sessionPlan.find((y) => y.n === n); if (s) s.title = v.trim(); else x.sessionPlan.push({ n, title: v.trim(), covers: [] }); }, `Session ${n} renamed`); };
  return <Input value={v} onChange={(e) => setV(e.target.value)} onBlur={keep} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} placeholder="Name this session" aria-label={`Name of session ${n}`} className="h-8 w-56 text-[13px]" />;
}

function DesignStep({ l, open, next, openCo }: { l: Lesson; open: (id: string) => void; next: () => void; openCo: OpenCo }) {
  const flow = l.flow ?? [];
  const many = sessionCount(l) > 1;
  const [drag, setDrag] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState<string | null>(null);
  const keyOf = (p: LessonPart) => `${p.session}-${p.beat}`;
  const label = (p: LessonPart) => `${many ? `Session ${p.session}, ` : ""}${p.name}`;
  const total = flow.reduce((n, a) => n + (a.minutes ?? 0), 0);
  const add = (p: LessonPart, type: ExperienceType) => {
    const e = EXPERIENCE_INFO[type];
    const phase: Phase = p.beat === "learn" && type === "physical" ? "warmup" : PHASE_FOR[p.beat];
    const a: FlowActivity = { id: `a-${Date.now().toString(36)}`, stage: PHASES.find((x) => x.key === phase)!.name, phase, type, title: `New ${e.label.toLowerCase()}`, kind: e.kind, mode: e.mode, teacher: "", students: "", minutes: 5, modeStatus: "to_confirm", studentStatus: "to_confirm", screensStatus: "to_confirm", ...(e.format ? { interaction: blankInteraction(e.format) } : {}) };
    saveFlow(l.id, placeInPhase([...flow, a], a.id, phase, many ? p.session : undefined), `Activity added: ${a.title}`);
    setAdding(null);
    open(a.id);
  };
  const move = (id: string, p: LessonPart) => saveFlow(l.id, moveToPart(l, id, p.session, p.beat), `Activity moved to ${label(p)}`);
  const shift = (id: string, dir: -1 | 1) => saveFlow(l.id, shiftInPart(flow, id, dir), "Activity order changed");
  const remove = (a: FlowActivity) => { if (window.confirm(`Remove “${a.title}” from the draft? Published versions keep it.`)) { removeActivity(l.id, a.id); notify("Activity removed from the draft"); } };
  const copy = (a: FlowActivity) => { duplicateActivity(l.id, a.id); notify("Activity duplicated", "The copy is right after the original."); };
  const ai = (p: LessonPart) => openCo({ task: "activity", phase: PHASE_FOR[p.beat], session: p.session });
  const tool = "rounded p-1 hover:bg-canvas hover:text-fg disabled:opacity-25";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-[17px] font-semibold">Design the lesson</h2>
        <PartsStatus l={l} />
        {!many && <Minutes time={total} of={l.planning?.minutes} />}
      </div>
      <LessonBoard l={l} perSession={l.planning?.minutes ? Math.round(l.planning.minutes / l.sessions) : undefined}
        sessionTitle={(n) => <SessionName l={l} n={n} />}
        onDrop={(p) => { if (drag && !p.items.some((a) => a.id === drag)) move(drag, p); setDrag(null); }}
        card={(a, { part, k, parts }) => {
          const i = parts.indexOf(part);
          return (
            <li draggable onDragStart={() => setDrag(a.id)} onDragEnd={() => setDrag(null)} className="group relative cursor-grab rounded-lg bg-surface p-2.5 shadow-card ring-1 ring-line active:cursor-grabbing">
              <button onClick={() => open(a.id)} className="block w-full text-start">
                {stepName(a) && <span className="block text-[11px] font-semibold text-sky-800">{stepName(a)}</span>}
                <span className="block text-[13.5px] font-semibold leading-snug hover:underline">{a.title || "Untitled activity"}</span>
                <ActivityLine a={a} />
                {methodsAt(l, a).filter((m) => m !== "explore").length > 0 && <span className="mt-1 flex flex-wrap gap-1">{methodsAt(l, a).filter((m) => m !== "explore").map((m) => <MethodBadge key={m} m={m} size="sm" />)}</span>}
                {(a.aiDraft || !!a.aiFields?.length) && <span className="ms-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-ai-700" title="Written by the co-author and not checked by a person yet"><Sparkles className="size-3" />Check it</span>}
              </button>
              <div className="absolute inset-x-1.5 bottom-1 flex rounded-md bg-surface text-muted opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:static pointer-coarse:mt-1 pointer-coarse:opacity-100">
                <button onClick={() => shift(a.id, -1)} disabled={k === 0} aria-label={`Move “${a.title}” up`} className={tool}><ArrowUp className="size-3.5" /></button>
                <button onClick={() => shift(a.id, 1)} disabled={k === part.items.length - 1} aria-label={`Move “${a.title}” down`} className={tool}><ArrowDown className="size-3.5" /></button>
                <button onClick={() => move(a.id, parts[i - 1])} disabled={!parts[i - 1]} title={parts[i - 1] && `Move to ${label(parts[i - 1])}`} aria-label={`Move “${a.title}” to ${parts[i - 1] ? label(parts[i - 1]) : "the part before"}`} className={tool}><ArrowLeft className="size-3.5 rtl:rotate-180" /></button>
                <button onClick={() => move(a.id, parts[i + 1])} disabled={!parts[i + 1]} title={parts[i + 1] && `Move to ${label(parts[i + 1])}`} aria-label={`Move “${a.title}” to ${parts[i + 1] ? label(parts[i + 1]) : "the next part"}`} className={tool}><ArrowRight className="size-3.5 rtl:rotate-180" /></button>
                <button onClick={() => copy(a)} aria-label={`Duplicate “${a.title}”`} className={cn(tool, "ms-auto")}><Copy className="size-3.5" /></button>
                <button onClick={() => remove(a)} aria-label={`Remove “${a.title}”`} className={cn(tool, "hover:text-red-600")}><Trash2 className="size-3.5" /></button>
              </div>
            </li>
          );
        }}
        add={(p) => adding === keyOf(p) ? (
          <ul className="mt-2 space-y-0.5 rounded-lg bg-surface p-1.5 shadow-card ring-1 ring-line" aria-label={`Add to ${label(p)}`}>
            {FITS[p.beat].map((t) => { const e = EXPERIENCE_INFO[t]; return <li key={t}><button onClick={() => add(p, t)} title={e.blurb} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-[13px] hover:bg-canvas"><e.icon className="size-4 shrink-0 text-cb-impact" />{e.label}</button></li>; })}
            <li className="border-t border-line pt-0.5"><button onClick={() => setAdding(null)} className="w-full rounded px-2 py-1 text-start text-[12.5px] text-muted hover:bg-canvas">Cancel</button></li>
          </ul>
        ) : (
          <div className="mt-2 flex gap-1.5">
            <button onClick={() => setAdding(keyOf(p))} aria-label={`Add an activity to ${label(p)}`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong bg-white/50 py-1.5 text-[12.5px] font-medium hover:border-cb-impact hover:text-cb-impact"><Plus className="size-3.5" />Add</button>
            <button onClick={() => ai(p)} aria-label={`Draft an activity for ${label(p)} with AI`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-dashed border-ai-200 bg-white/50 py-1.5 text-[12.5px] font-medium text-ai-700 hover:bg-ai-50"><Sparkles className="size-3.5" />Ask AI</button>
          </div>
        )} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={next} disabled={!flow.length}>Next: build the activities<ArrowRight className="rtl:rotate-180" /></Button>
        <AIChip onClick={() => openCo({ task: "plan" })}>Suggest a whole plan</AIChip>
        <AIChip onClick={() => openCo({ task: "review" })}>Check the order and timing</AIChip>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 3 · Build activities */

type Preview = (at?: string, override?: FlowActivity) => void;

/** Copies an activity (new id, so its answers are kept apart) and places the copy right after it, in the same phase. */
function duplicateActivity(lessonId: string, id: string): string {
  const nid = `a-${Date.now().toString(36)}`;
  upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === lessonId)!;
    const f = (x.flow ??= []);
    const i = f.findIndex((a) => a.id === id);
    if (i < 0) return;
    const copy: FlowActivity = { ...JSON.parse(JSON.stringify(f[i])), id: nid, title: `${f[i].title} (copy)`, phase: phaseOf(f[i], i) };
    f.splice(i + 1, 0, copy);
    markEdited(x, `Activity duplicated: ${f[i].title}`);
  });
  return nid;
}

function removeActivity(lessonId: string, id: string) {
  upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === lessonId)!;
    const a = x.flow?.find((y) => y.id === id);
    if (!a) return;
    x.flow = x.flow!.filter((y) => y.id !== id);
    markEdited(x, `Activity removed: ${a.title}`);
  });
}

function ActivitiesStep({ l, selected, focusField, select, preview, openCo }: { l: Lesson; selected?: string; focusField?: string; select: (id: string) => void; preview: Preview; openCo: OpenCo }) {
  const flow = l.flow ?? [];
  const cur = flow.find((a) => a.id === selected) ?? flow[0];
  if (!flow.length) return <div className="space-y-3"><Empty>No activities yet. Add them in “Design the lesson”, or draft one with the co-author.</Empty><div className="text-center"><AIChip onClick={() => openCo({ task: "activity" })}><Sparkles className="size-3.5" />Draft an activity with the co-author</AIChip></div></div>;
  return (
    <div className="grid gap-4 xl:grid-cols-[230px_1fr]">
      <nav aria-label="Activities" className="space-y-3">
        {lessonParts(l).map((p) => {
          if (!p.items.length) return null;
          return (
            <div key={`${p.session}-${p.beat}`}>
              <p className="kicker px-1 text-muted">{sessionCount(l) > 1 ? `Session ${p.session} · ` : ""}{p.name}</p>
              <ul className="mt-1 space-y-0.5">{p.items.map((a) => (
                <li key={a.id}><button onClick={() => select(a.id)} aria-current={cur?.id === a.id} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-[13px]", cur?.id === a.id ? "bg-cb-deep text-white" : "hover:bg-canvas")}>
                  <span className="min-w-0 flex-1 truncate">{a.title || "Untitled activity"}</span>{a.kind === "challenge" && <span className={cn("text-[10.5px]", cur?.id === a.id ? "text-white/70" : "text-muted")}>extra</span>}{(a.aiDraft || !!a.aiFields?.length) && <Sparkles aria-label="Has co-author content" className={cn("size-3.5", cur?.id === a.id ? "text-white/70" : "text-ai-500")} />}{a.interaction && <CircleDot className="size-3 opacity-60" />}
                </button></li>
              ))}</ul>
            </div>
          );
        })}
      </nav>
      {cur && <ActivityEditor key={cur.id} l={l} orig={cur} select={select} preview={preview} openCo={openCo} focusField={focusField} />}
    </div>
  );
}

/** A divider that says who sees the panels below it. */
function Audience({ who }: { who: "students" | "teachers" }) {
  const s = who === "students";
  return (
    <div className={cn("flex items-center gap-2 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold", s ? "bg-cb-mint/50 text-cb-deep" : "bg-slate-100 text-slate-700")}>
      {s ? <Monitor className="size-4" /> : <Presentation className="size-4" />}
      {s ? "Students see this, in the Student Portal" : "Only teachers and trainers see this, in the Teacher Portal"}
    </div>
  );
}

const LINK_KIND: Record<NonNullable<StudentLink["kind"]>, string> = { reading: "Page to read", video: "Video", project: "Project or tool" };

/** JSON with sorted keys, so two copies of the same activity compare equal whatever order their keys are in. */
const stable = (v: unknown) => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x));

function ActivityEditor({ l, orig, select, preview, openCo, focusField }: { l: Lesson; orig: FlowActivity; select: (id: string) => void; preview: Preview; openCo: OpenCo; focusField?: string }) {
  const [a, setA] = React.useState<FlowActivity>(orig);
  const dirty = stable(a) !== stable(orig);
  // When the stored activity changes underneath (a co-author suggestion accepted, an undo, "mark reviewed"),
  // take the changed parts into the form and keep the person's other unsaved edits.
  const prevOrig = React.useRef(orig);
  React.useEffect(() => {
    const was = prevOrig.current;
    prevOrig.current = orig;
    if (was === orig) return;
    const keys = [...new Set([...Object.keys(was), ...Object.keys(orig)])] as (keyof FlowActivity)[];
    const changed = keys.filter((k) => stable(was[k]) !== stable(orig[k]));
    if (changed.length) setA((x) => ({ ...x, ...Object.fromEntries(changed.map((k) => [k, orig[k]])) }));
  }, [orig]);
  React.useEffect(() => {
    if (!focusField) return;
    const el = document.getElementById(`ed-${focusField}`);
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  }, [focusField]);
  const improve = (field: AiActivityField) => { if (dirty) setA(persist(a, true)); openCo({ task: "improve", activityId: a.id, field }); };
  const aiOn = (f: string) => !!a.aiFields?.includes(f);
  const set = (p: Partial<FlowActivity>) => setA((x) => ({ ...x, ...p }));
  const flow = l.flow ?? [];
  const idx = flow.findIndex((x) => x.id === a.id);
  const phase = phaseOf(a, idx);
  const sessions = sessionCount(l);
  const persist = (act: FlowActivity, quiet?: boolean) => {
    const next = { ...act };
    // Changed wording needs approval again.
    if (orig.studentStatus === "confirmed" && next.studentText !== orig.studentText) next.studentStatus = "proposed";
    upUpdate((d) => {
      const x = d.lessons.find((y) => y.id === l.id)!;
      const k = (x.flow ?? []).findIndex((y) => y.id === act.id);
      if (k < 0) return; // removed meanwhile
      const moved = phaseOf(next, k) !== phaseOf(x.flow![k], k) || sessionOf(next) !== sessionOf(x.flow![k]);
      x.flow![k] = next;
      // A new phase or session: the activity joins the end of it, so the lesson stays in teaching order.
      if (moved) x.flow = placeInPhase(JSON.parse(JSON.stringify(x.flow)), next.id, phaseOf(next, k));
      markEdited(x, `Activity edited: ${next.title}`);
    });
    if (!quiet) notify("Activity saved in the draft");
    return next;
  };
  const commit = () => setA(persist(a));
  // Unsaved changes are kept when you open another activity or another step.
  const latest = React.useRef({ a, dirty });
  latest.current = { a, dirty };
  React.useEffect(() => () => {
    if (!latest.current.dirty) return;
    persist(latest.current.a, true);
    notify("Changes kept", `“${latest.current.a.title}” was saved in the draft.`);
  }, []);
  const duplicate = () => { if (dirty) setA(persist(a, true)); const nid = duplicateActivity(l.id, a.id); notify("Activity duplicated", "The copy is right after the original. Rename it."); select(nid); };
  const remove = () => {
    if (!window.confirm(`Remove “${a.title}” from the draft? Published versions keep it.`)) return;
    const near = flow[idx + 1] ?? flow[idx - 1];
    latest.current.dirty = false;
    removeActivity(l.id, a.id);
    notify("Activity removed from the draft");
    if (near) select(near.id);
  };
  const goals = l.planning?.goals ?? [];
  const issues = React.useMemo(() => reviewLesson({ ...l, flow: flow.map((x) => (x.id === a.id ? a : x)) }).filter((f) => f.activityId === a.id && f.level !== "info"), [l, flow, a]);
  const extra = a.kind === "challenge";
  const links = a.studentLinks ?? [];
  const setLink = (i: number, p: Partial<StudentLink>) => set({ studentLinks: links.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <div className="grid gap-4 min-[1760px]:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <Panel title={a.title || "Activity"} icon={<Layers />} sub={`${sessions > 1 ? `Session ${sessionOf(a)} · ` : ""}${BEATS.find((b) => b.key === beatOf(a, idx))!.name} · activity ${idx + 1} of ${flow.length}`}
          action={<span className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => preview(a.id, a)}><Eye />Preview</Button>
            <Button size="sm" variant="ghost" onClick={duplicate}><Copy />Duplicate</Button>
            <Button size="sm" variant="ghost" onClick={remove} className="hover:text-red-600"><Trash2 />Remove</Button>
          </span>}>
          {a.aiFields?.length ? <div className="mb-3"><Provenance l={l} fields={a.aiFields} activityId={a.id} onReviewed={() => { markReviewed(l.id, a.id); notify("Marked reviewed", "The co-author marks are cleared. The change history is kept."); }} see={() => openCo({ task: "history" })} /></div> : null}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">{a.aiDraft && !a.aiFields?.length && <button onClick={() => set({ aiDraft: false })} className="rounded-full bg-ai-50 px-2 py-0.5 text-[11.5px] font-semibold text-ai-700 hover:bg-ai-100" title="Mark as reviewed by a person">AI draft · mark reviewed</button>}<ConfirmPill status={a.modeStatus} what="Mode" /><ConfirmPill status={a.studentStatus} what="Instructions" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={<>Title<AiTag on={aiOn("title")} /></>} hint="Students see it as the heading."><Input id="ed-title" value={a.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Part of the lesson"><select className={selectCls} value={phase} onChange={(e) => { const ph = e.target.value as Phase; set({ phase: ph, stage: stageFor(a, ph) }); }}>{BEATS.map((b) => <optgroup key={b.key} label={b.name}>{PHASES.filter((p) => beatOf({ phase: p.key, stage: "", kind: "explain" }) === b.key).map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</optgroup>)}</select></Field>
            {sessions > 1 && <Field label="Session"><select className={selectCls} value={sessionOf(a)} onChange={(e) => set({ session: Number(e.target.value) })}>{Array.from({ length: sessions }, (_, i) => <option key={i} value={i + 1}>Session {i + 1}</option>)}</select></Field>}
            <Field label="Learning experience" hint={EXPERIENCE_INFO[experienceOf(a)].blurb}><select className={selectCls} value={experienceOf(a)} onChange={(e) => { const t = e.target.value as ExperienceType; set({ type: t, kind: extra ? "challenge" : EXPERIENCE_INFO[t].kind }); }}>{EXPERIENCES.map((t) => <option key={t} value={t}>{EXPERIENCE_INFO[t].label}</option>)}</select></Field>
            <Field label="Minutes"><Input id="ed-minutes" type="number" min={1} value={a.minutes ?? ""} onChange={(e) => set({ minutes: Number(e.target.value) || undefined })} /></Field>
          </div>
          <div className="mt-3">
            <p className="mb-1 text-[13px] font-medium">Who leads</p>
            <Seg value={a.mode} onChange={(m: TeachingMode) => set({ mode: m, modeStatus: "confirmed" })} options={MODES.map((m) => ({ value: m, label: MODE_INFO[m].name }))} />
            <p className="mt-1 text-[11.5px] text-muted">Choosing a mode here confirms it (you are the Curriculum Manager).</p>
          </div>
          <div className="mt-3">
            <p className="mb-1 text-[13px] font-medium">{tt("Teaching methods")}</p>
            <MethodPicker value={methodsAt(l, a)} onChange={(v) => set({ methods: v })} />
            <p className="mt-1 text-[11.5px] text-muted">{tt("Teachers and students see these labels on the activity.")}</p>
          </div>
          <label className="mt-3 flex items-start gap-2 text-[13.5px]"><input type="checkbox" className="mt-1" checked={extra} onChange={(e) => set({ kind: e.target.checked ? "challenge" : EXPERIENCE_INFO[experienceOf({ ...a, kind: "explore" })].kind })} />
            <span><b>Optional extension</b><span className="block text-[12px] text-muted">For pairs who finish early. Students can skip it; the lesson counts as complete without it.</span></span></label>
          <div className="mt-3">
            <p className="text-[13px] font-medium">Goals this activity serves</p>
            {goals.length ? <div className="mt-1 flex flex-wrap gap-1.5">{goals.map((g, i) => { const on = a.goalIds?.includes(g.id); return <button key={g.id} onClick={() => set({ goalIds: on ? a.goalIds!.filter((x) => x !== g.id) : [...(a.goalIds ?? []), g.id] })} aria-pressed={on} className={cn("rounded-full border px-2.5 py-1 text-start text-[12.5px]", on ? "border-cb-impact bg-cb-mint/40" : "border-line text-muted hover:text-fg")}><b>G{i + 1}</b> {g.text}</button>; })}</div>
              : <p className="mt-1 text-[12.5px] text-muted">The lesson has no goals yet. Add them in Plan, then link each activity to the goals it serves.</p>}
          </div>
        </Panel>

        {issues.length > 0 && (
          <div role="status" className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <p className="text-[13px] font-semibold text-amber-950">Checks for this activity</p>
            <ul className="mt-1 space-y-0.5">{issues.map((f) => <li key={f.text} className="flex items-start gap-2 text-[13px]">{f.level === "fix" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-red-600" /> : <CircleDot className="mt-0.5 size-3.5 shrink-0 text-amber-600" />}{f.text}</li>)}</ul>
          </div>
        )}

        <Audience who="students" />
        <Panel title="Instructions for students" icon={<Monitor />}>
          <Field label={<>What students read<AiTag on={aiOn("studentText")} /></>} hint="Written to the student. Short sentences, everyday words."><Textarea id="ed-studentText" rows={3} value={a.studentText ?? ""} onChange={(e) => set({ studentText: e.target.value })} /></Field>
          <div className="mt-2 flex flex-wrap gap-2">
            <AIChip onClick={() => improve("studentText")}><Wand2 className="size-3.5" />Improve with the co-author</AIChip>
            {a.studentStatus !== "confirmed" && a.studentText && <Button size="sm" variant="ghost" onClick={() => set({ studentStatus: "confirmed" })}><Check />Confirm instructions</Button>}
          </div>
          <div className="mt-3"><Field label={<>You're done when…<AiTag on={aiOn("studentDone")} /></>} hint="How students know they have finished. Leave empty if the curriculum doesn't define one: students then see no such line."><Input id="ed-studentDone" value={a.studentDone ?? ""} onChange={(e) => set({ studentDone: e.target.value || undefined })} placeholder="e.g. Your story runs in the simulator." /></Field></div>
          <div className="mt-3"><ListEditor label="Hints (optional)" hint="Shown together when a pair asks for a hint. Nudge, don't give the answer." items={a.hints ?? []} onChange={(h) => set({ hints: h.length ? h : undefined })} max={4} addLabel="Add a hint" placeholder={() => "e.g. Look at which block starts the program."} /></div>
          <div className="mt-3">
            <p className="text-[13px] font-medium">Links for students (optional)</p>
            <p className="text-[12px] text-muted">Pages, videos or projects that are already online. They open in a new tab; nothing is uploaded.</p>
            <div className="mt-1.5 space-y-1.5">{links.map((x, i) => (
              <div key={i} className="grid grid-cols-[1fr_28px] gap-1.5 sm:grid-cols-[1fr_1.3fr_150px_28px]">
                <Input value={x.label} onChange={(e) => setLink(i, { label: e.target.value })} placeholder="Button text, e.g. Watch: what is an event?" aria-label={`Link ${i + 1} text`} />
                <button onClick={() => set({ studentLinks: links.filter((_, k) => k !== i) })} className="rounded p-1 text-muted hover:text-red-600 sm:order-last" aria-label={`Remove link ${i + 1}`}><Trash2 className="size-4" /></button>
                <Input value={x.url} onChange={(e) => setLink(i, { url: e.target.value })} placeholder="https://…" aria-label={`Link ${i + 1} address`} />
                <select className={selectCls} value={x.kind ?? "reading"} onChange={(e) => setLink(i, { kind: e.target.value as StudentLink["kind"] })} aria-label={`Link ${i + 1} type`}>{Object.entries(LINK_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </div>
            ))}</div>
            <Button size="sm" variant="ghost" className="mt-1" onClick={() => set({ studentLinks: [...links, { label: "", url: "", kind: "reading" }] })}><Plus />Add a link</Button>
          </div>
          <label className="mt-3 flex items-start gap-2 text-[13.5px]"><input type="checkbox" className="mt-1" checked={!!a.askStudents} onChange={(e) => set({ askStudents: e.target.checked || undefined })} />
            <span><b>Show the discussion questions to students</b><span className="block text-[12px] text-muted">The teacher's “Questions to ask” (below) appear on the students' screen as a “Talk with your partner” card.</span></span></label>
        </Panel>

        <Panel title="Interactive format" icon={<Hand />} sub="Optional">
          <div className="grid gap-2 sm:grid-cols-3">
            {FORMATS.map((t) => { const F = FORMAT_INFO[t]; const on = a.interaction?.type === t; return (
              <button key={t} onClick={() => {
                const cur = a.interaction;
                const filled = cur && JSON.stringify(cur) !== JSON.stringify(blankInteraction(cur.type));
                if (filled && !window.confirm(on ? `Remove the ${F.name.toLowerCase()} from this activity? Its content is lost.` : `Replace the ${FORMAT_INFO[cur.type].name.toLowerCase()} with ${F.name.toLowerCase()}? Its content is lost.`)) return;
                set({ interaction: on ? undefined : blankInteraction(t) });
              }} aria-pressed={on}
                className={cn("rounded-xl border p-2.5 text-start transition", on ? "border-cb-impact bg-cb-mint/30 ring-1 ring-cb-impact" : "border-line hover:border-cb-green")}>
                <span className="flex items-center gap-1.5 text-[13px] font-semibold"><F.icon className="size-4 text-cb-impact" />{F.name}</span>
                <span className="mt-0.5 block text-[11.5px] text-muted">{F.blurb}</span>
              </button>
            ); })}
          </div>
          {!a.interaction && <p className="mt-2 text-[12.5px] text-muted">No format: students see the instructions{a.screens?.length ? " and the lesson screens" : ""} only. Pick one above to add something to do on screen.</p>}
          {(aiOn("prompt") || aiOn("quiz")) && <p className="mt-2 text-[12px] text-ai-700"><Sparkles className="me-1 inline size-3.5" />The {aiOn("quiz") ? "question and answers were" : "question was"} suggested by the co-author (simulated). The right answer was not changed.</p>}
          {a.interaction && (a.interaction.type === "quiz" ? !!a.interaction.quiz : true) && <div className="mt-3"><AIChip onClick={() => improve(a.interaction!.type === "quiz" ? "quiz" : "prompt")}><Wand2 className="size-3.5" />Improve the question with the co-author</AIChip></div>}
          {a.interaction && <div className="mt-3 rounded-xl border border-line p-3"><InteractionForm it={a.interaction} onChange={(it) => set({ interaction: it })} /></div>}
        </Panel>

        <Audience who="teachers" />
        <Panel title="Teacher guidance" icon={<Presentation />}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={<>What the teacher does<AiTag on={aiOn("teacher")} /></>}><Textarea id="ed-teacher" rows={3} value={a.teacher} onChange={(e) => set({ teacher: e.target.value })} /></Field>
            <Field label={<>What students do (described for the teacher)<AiTag on={aiOn("students")} /></>}><Textarea id="ed-students" rows={3} value={a.students} onChange={(e) => set({ students: e.target.value })} /></Field>
            <Field label="Questions to ask (one per line)"><Textarea rows={3} value={(a.ask ?? []).join("\n")} onChange={(e) => set({ ask: lines(e.target.value) })} /></Field>
            <Field label="Materials for this activity (one per line)"><Textarea rows={3} value={(a.resources ?? []).join("\n")} onChange={(e) => set({ resources: lines(e.target.value) })} /></Field>
            <Field label="What the teacher looks for"><Input value={a.evidence ?? ""} onChange={(e) => set({ evidence: e.target.value || undefined })} placeholder="Evidence that pairs got it" /></Field>
          </div>
          <div className="mt-2"><AIChip onClick={() => improve("teacher")}><Wand2 className="size-3.5" />{a.teacher.trim() ? "Improve teacher guidance with the co-author" : "Draft teacher guidance with the co-author"}</AIChip></div>
        </Panel>

        <Panel title="Accessibility" icon={<Hand />} sub="For deaf students, and everyone who learns better with pictures.">
          <div className="space-y-2 text-[13.5px]">
            <label className="flex items-center gap-2"><input id="ed-access" type="checkbox" checked={!!a.access?.visualSteps} onChange={(e) => set({ access: { ...a.access, visualSteps: e.target.checked } })} />Instructions are shown visually, not only spoken</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!a.access?.captions} onChange={(e) => set({ access: { ...a.access, captions: e.target.checked } })} />Every video or recorded explanation has captions</label>
            <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
              <Field label="Sign-language version (link)" hint="Only where deaf educators have produced one. Sign languages differ by community."><Input value={a.access?.signVideo ?? ""} onChange={(e) => set({ access: { ...a.access, signVideo: e.target.value || undefined } })} placeholder="https://…" /></Field>
              <Field label="Sign language"><Input value={a.access?.signLanguage ?? ""} onChange={(e) => set({ access: { ...a.access, signLanguage: e.target.value || undefined } })} placeholder="e.g. Lebanese Sign Language" /></Field>
            </div>
            <Field label="Notes for teachers"><Input value={a.access?.notes ?? ""} onChange={(e) => set({ access: { ...a.access, notes: e.target.value || undefined } })} placeholder="e.g. Face the class when explaining; write key words on the board" /></Field>
            <p className="text-[12px] text-muted">Picture descriptions (alt text) are written with each picture, in the format above.</p>
          </div>
        </Panel>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface/95 px-3 py-2 shadow-card backdrop-blur">
          <Button disabled={!dirty} onClick={commit}><Check />Save activity</Button>
          <Button variant="ghost" disabled={!dirty} onClick={() => setA(orig)}>Undo changes</Button>
          <span className="text-[12px] text-muted">{dirty ? "Unsaved changes (kept if you switch activity)" : "Saved in the draft"}</span>
        </div>
      </div>
      <div className="space-y-2 min-[1760px]:sticky min-[1760px]:top-4 min-[1760px]:self-start">
        <div className="flex items-center justify-between"><p className="kicker text-muted">Student Portal preview</p><button onClick={() => preview(a.id, a)} className="text-[12.5px] font-medium text-cb-impact hover:underline">Open full screen</button></div>
        <ActivityPreviewCard l={l} a={a} />
      </div>
    </div>
  );
}

/* ================================================================== */
/* 4 · Review */

const AREA: Record<Finding["area"], string> = { structure: "Lesson details", goals: "Goals", flow: "Progression", clarity: "Clarity", age: "Age suitability", access: "Accessibility", format: "Interactive formats", content: "Lesson screens and content", completion: "Completion" };

function ReviewStep({ l, findings, open, preview, openCo }: { l: Lesson; findings: Finding[]; open: (id: string) => void; preview: Preview; openCo: OpenCo }) {
  const d = useUpData();
  const fbNew = d.lessonFeedback.filter((f) => f.lessonId === l.id && f.status === "new").length;
  // New feedback on a published lesson is why people come here; otherwise start with the checks.
  const [view, setView] = React.useState<"student" | "teacher" | "checks" | "classroom">(fbNew && l.status === "published" ? "classroom" : "checks");
  const [i, setI] = React.useState(0);
  const flow = l.flow ?? [];
  const a = flow[Math.min(i, flow.length - 1)];
  const by = (lv: Finding["level"]) => findings.filter((f) => f.level === lv).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Seg value={view} onChange={setView} options={[{ value: "checks", label: <span className="inline-flex items-center gap-1.5"><ListChecks className="size-4" />Checks</span> }, { value: "classroom", label: <span className="inline-flex items-center gap-1.5"><Users className="size-4" />From classrooms{fbNew ? <span className="rounded-full bg-amber-100 px-1.5 text-[11px] text-amber-800">{fbNew}</span> : null}</span> }, { value: "student", label: <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" />Student Portal</span> }, { value: "teacher", label: <span className="inline-flex items-center gap-1.5"><Presentation className="size-4" />Teacher Portal</span> }]} />
        {(view === "student" || view === "teacher") && <span className="text-[12.5px] text-muted">A preview of your draft.</span>}
      </div>
      {view === "classroom" && <FromClassrooms l={l} open={open} />}
      {view === "checks" && <ReviewComments l={l} open={open} />}
      {view === "checks" && (
        <Panel title="Lesson review" icon={<ListChecks />}
          action={<span className="flex gap-1.5"><Pill tone={by("fix") ? "red" : "green"}>{by("fix")} to fix</Pill><Pill tone={by("check") ? "amber" : "grey"}>{by("check")} to check</Pill><Pill>{by("info")} notes</Pill></span>}>
          {!findings.length ? <p className="flex items-center gap-2 text-[14px] text-cb-impact"><CheckCircle2 className="size-4" />No issues found.</p> : (
            <div className="space-y-4">
              {(Object.keys(AREA) as Finding["area"][]).map((ar) => {
                const fs = findings.filter((f) => f.area === ar);
                if (!fs.length) return null;
                return (
                  <section key={ar}>
                    <h3 className="mb-1 text-[13.5px] font-semibold">{AREA[ar]}</h3>
                    <ul className="space-y-1">{fs.map((f) => (
                      <li key={f.text} className="flex items-start gap-2 text-[13.5px]">
                        {f.level === "fix" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" /> : f.level === "check" ? <CircleDot className="mt-0.5 size-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 size-4 shrink-0 text-muted" />}
                        <span className="flex-1">{f.text}</span>
                        {f.activityId && <button onClick={() => open(f.activityId!)} className="shrink-0 text-[12.5px] font-medium text-cb-impact hover:underline">Open</button>}
                      </li>
                    ))}</ul>
                  </section>
                );
              })}
            </div>
          )}
        </Panel>
      )}
      {view === "student" && (a ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
          <div className="mx-auto w-full max-w-xl">
            <ActivityPreviewCard l={l} a={a} />
            <div className="mt-3 flex items-center justify-between">
              <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft className="rtl:rotate-180" />Back</Button>
              <span className="text-[13px] text-muted">{i + 1} of {flow.length}</span>
              <Button variant="ghost" disabled={i >= flow.length - 1} onClick={() => setI(i + 1)}>Next<ChevronRight className="rtl:rotate-180" /></Button>
            </div>
          </div>
          <div className="space-y-2">
            <Button className="w-full" onClick={() => preview(a.id)}><Eye />Play the whole lesson</Button>
            <ol className="space-y-0.5 text-[13px]">{flow.map((x, k) => <li key={x.id}><button onClick={() => setI(k)} className={cn("w-full rounded-lg px-2 py-1 text-start", k === i ? "bg-cb-deep text-white" : "hover:bg-canvas")}>{k + 1}. {x.title}</button></li>)}</ol>
          </div>
        </div>
      ) : <Empty>No activities yet.</Empty>)}
      {view === "teacher" && <LessonFlowView l={l} audience="trainer" />}
      <CoShortcuts intro="Reads the whole lesson and points out what to check." actions={[
        { label: "Review with the co-author", run: () => openCo({ task: "review" }) },
        { label: "Improve an activity's wording", run: () => openCo({ task: "improve", activityId: flow[0]?.id }) },
      ]} />
    </div>
  );
}

/* ================================================================== */
/* 5 · Approve & publish */

function PublishStep({ l }: { l: Lesson }) {
  const d = useUpData();
  const { lang } = useT();
  const p = pendingVersion(l);
  const stage = l.status === "published" && !p ? 3 : p?.status === "approved" ? 2 : p?.status === "in_review" ? 1 : 0;
  const use = versionUse(d.classes, l);
  const steps = ["Draft", "In review", "Approved", "Published"];
  return (
    <div className="space-y-4">
      <Panel title="Where this lesson is" icon={<Rocket />}>
        <ol className="flex flex-wrap items-center gap-2">
          {steps.map((s, i) => (
            <React.Fragment key={s}>
              <li className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold", i < stage ? "bg-cb-mint text-cb-deep" : i === stage ? "bg-cb-deep text-white" : "bg-canvas text-muted")}>{i < stage && <Check className="size-3.5" />}{s}</li>
              {i < steps.length - 1 && <ChevronRight className="size-4 text-subtle rtl:rotate-180" />}
            </React.Fragment>
          ))}
        </ol>
        <p className="mt-2 text-[12.5px] text-muted">Only a person can approve and publish.</p>
      </Panel>
      <PublishTab l={l} />
      <Panel title="Where each version is taught" icon={<Waypoints />}>
        <p className="text-[13px]">Latest release: <b>{latestRelease(l) ? `v${latestRelease(l)!.version} · ${fmtDate(latestRelease(l)!.date, lang)}` : "not published yet"}</b></p>
        <ul className="mt-2 space-y-1 text-[13px]">{Object.entries(use).map(([v, ks]) => <li key={v}><b>v{v}</b>: {ks.map((k) => `${d.schools.find((s) => s.id === k.schoolId)?.name} ${k.grade}${k.section}`).join(", ")}</li>)}</ul>
        {!Object.keys(use).length && <p className="mt-1 text-[13px] text-muted">No class has started this lesson yet.{latestRelease(l) ? " The Project Manager assigns published lessons to classes in Curriculum delivery; teachers and trainers then see it in their upcoming lessons." : ""}</p>}
        {p && <p className="mt-2 text-[12.5px] text-muted">Next version v{p.version.replace("-draft", "")}: <Pill tone={STATUS_LABEL[p.status].tone}>{STATUS_LABEL[p.status].label}</Pill></p>}
      </Panel>
    </div>
  );
}

/* ================================================================== */
/* Materials: the content editors that sit around the lesson flow */

function MaterialsStep({ l }: { l: Lesson }) {
  const d = useUpData();
  const [m, setM] = React.useState<"content" | "screens" | "slides" | "strategies" | "resources" | "translations" | "feedback">("content");
  const fb = d.lessonFeedback.filter((f) => f.lessonId === l.id);
  return (
    <div>
      <Seg className="mb-4" value={m} onChange={setM} options={[
        { value: "content", label: "Student content" }, { value: "screens", label: "Student screens" }, { value: "slides", label: `Slides (${l.slides.length})` }, { value: "strategies", label: "Strategies" },
        { value: "resources", label: `Resources (${l.resources.length})` }, { value: "translations", label: "Translations" }, { value: "feedback", label: `Feedback (${fb.length})` },
      ]} />
      {m === "content" && <StudentTab l={l} />}
      {m === "screens" && <StudentScreens l={l} />}
      {m === "slides" && <SlideDeck l={l} />}
      {m === "strategies" && <StrategyEditor l={l} />}
      {m === "resources" && <ResourcesTab l={l} />}
      {m === "translations" && <TranslationTab l={l} />}
      {m === "feedback" && <FeedbackList items={fb} />}
    </div>
  );
}

/* ================================================================== */
/* Review comments and what classrooms say */

const ROLE_NAME: Record<ReviewComment["role"], string> = { curriculum: "Curriculum Manager", sum: "School Upskilling Manager", trainer: "Trainer", teacher: "Teacher" };

/** Comments on the version being reviewed. The Curriculum Manager answers by changing the draft, then resolves them. */
function ReviewComments({ l, open }: { l: Lesson; open: (activityId: string) => void }) {
  const { lang } = useT();
  const [text, setText] = React.useState("");
  const [act, setAct] = React.useState("");
  const [showDone, setShowDone] = React.useState(false);
  const all = l.reviewComments ?? [];
  const list = all.filter((c) => showDone || !c.resolved);
  const version = (pendingVersion(l)?.version ?? l.version).replace("-draft", "");
  const upd = (fn: (cs: ReviewComment[]) => void) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; fn((x.reviewComments ??= [])); });
  const add = () => { upd((cs) => cs.push({ id: newId("rc"), by: "Yasmin Awad", role: "curriculum", at: TODAY, text: text.trim(), version, ...(act ? { activityId: act } : {}) })); setText(""); setAct(""); notify("Comment added"); };
  return (
    <Panel title="Review comments" icon={<MessageSquare />} sub={pendingVersion(l) ? `On v${version}. Reviewers comment; you change the draft and resolve.` : `For the next version of this lesson (v${version} is published). Change the lesson, then resolve.`} action={all.some((c) => c.resolved) ? <button onClick={() => setShowDone(!showDone)} className="text-[12.5px] text-muted hover:text-fg">{showDone ? "Hide resolved" : `Show resolved (${all.filter((c) => c.resolved).length})`}</button> : undefined}>
      {!list.length ? <p className="text-[13px] text-muted">No open comments.</p> : (
        <ul className="space-y-2">{list.map((c) => { const a = l.flow?.find((x) => x.id === c.activityId); return (
          <li key={c.id} className={cn("rounded-xl border p-3", c.resolved ? "border-line opacity-60" : "border-amber-200 bg-amber-50/40")}>
            <p className="text-[12px] text-muted"><b className="text-fg">{c.by}</b> · {ROLE_NAME[c.role]} · {fmtDate(c.at, lang)} · v{c.version}{a ? <> · on <button onClick={() => open(a.id)} className="font-medium text-cb-impact hover:underline">{a.title}</button></> : null}</p>
            <p className="mt-1 text-[13.5px]">{c.text}</p>
            <button onClick={() => upd((cs) => { const x = cs.find((y) => y.id === c.id)!; x.resolved = !x.resolved; })} className="mt-1 text-[12px] font-medium text-cb-impact hover:underline">{c.resolved ? "Reopen" : "Mark resolved"}</button>
          </li>
        ); })}</ul>
      )}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Field label="Add a comment"><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="What should change, and why" className="min-w-[260px]" /></Field>
        <Field label="About"><select className={cn(selectCls, "w-auto")} value={act} onChange={(e) => setAct(e.target.value)}><option value="">The whole lesson</option>{(l.flow ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></Field>
        <Button size="sm" disabled={!text.trim()} onClick={add}>Comment</Button>
      </div>
    </Panel>
  );
}

/** What happened when the lesson was taught: pairs' answers across classes, and feedback from teachers and trainers.
    This is where classroom evidence turns into the next version. */
function FromClassrooms({ l, open }: { l: Lesson; open: (activityId: string) => void }) {
  const d = useUpData();
  const lk = useUpLookup();
  const rs = d.responses.filter((r) => r.lessonId === l.id);
  const fb = d.lessonFeedback.filter((f) => f.lessonId === l.id);
  const classes = new Set(rs.map((r) => r.classId));
  const learners = new Set(rs.map((r) => r.learnerId));
  const rows = lessonItems(l).map((it) => {
    const mine = rs.filter((r) => r.itemKey === it.key);
    const marked = mine.filter((r) => r.correct !== undefined);
    const right = marked.filter((r) => r.correct).length;
    return { it, n: mine.length, pct: marked.length ? Math.round((right / marked.length) * 100) : null, toReview: mine.filter((r) => r.kind === "text" && !r.review).length, understood: mine.filter((r) => r.review?.state === "understood").length };
  }).filter((x) => x.n);
  const hardest = rows.filter((x) => x.pct !== null).sort((a, b) => a.pct! - b.pct!)[0];
  const toComment = (text: string, activityId?: string) => {
    upUpdate((dd) => { const x = dd.lessons.find((y) => y.id === l.id)!; (x.reviewComments ??= []).push({ id: newId("rc"), by: "Yasmin Awad", role: "curriculum", at: TODAY, text, version: (pendingVersion(x)?.version ?? x.version).replace("-draft", ""), ...(activityId ? { activityId } : {}) }); });
    notify("Added to the review comments", "Change the draft, then publish a new version.");
  };
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="How pairs answered" icon={<Users />} sub={rows.length ? `${learners.size} pair${learners.size === 1 ? "" : "s"} in ${classes.size} class${classes.size === 1 ? "" : "es"} (${[...classes].map((c) => lk.className(c)).join(", ")})` : undefined}>
        {!rows.length ? <Empty>No answers yet. Once classes are taught this lesson, the pairs' answers to its questions show here.</Empty> : (
          <div className="space-y-2">
            {rows.map((x) => (
              <div key={x.it.key} className="rounded-lg border border-line p-2.5">
                <p className="text-[13px] font-medium">{x.it.question}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <span>{x.n} answer{x.n === 1 ? "" : "s"}</span>
                  {x.pct !== null && <><span className="h-1.5 w-28 overflow-hidden rounded-full bg-black/[0.06]"><span className={cn("block h-full", x.pct < 60 ? "bg-amber-400" : "bg-cb-green")} style={{ width: `${x.pct}%` }} /></span><span className={cn(x.pct < 60 && "font-semibold text-amber-800")}>{x.pct}% right first time</span></>}
                  {x.it.kind === "text" && <span>{x.understood} understood · {x.toReview} waiting for the teacher</span>}
                  <button onClick={() => open(x.it.activityId)} className="ms-auto font-medium text-cb-impact hover:underline">Open activity</button>
                </div>
              </div>
            ))}
            {hardest && hardest.pct! < 80 && (
              <div className="rounded-lg bg-amber-50 p-2.5 text-[13px] text-amber-950">
                <b>Hardest question:</b> “{hardest.it.question}” ({hardest.pct}% right first time).
                <Button size="sm" variant="secondary" className="ms-2" onClick={() => toComment(`From classroom results: only ${hardest.pct}% of pairs answered “${hardest.it.question}” right first time. Add a worked example before it.`, hardest.it.activityId)}>Plan a change</Button>
              </div>
            )}
          </div>
        )}
      </Panel>
      <Panel title="Feedback from teachers and trainers" icon={<MessageSquare />}>
        {fb.length ? <div className="space-y-2">{fb.map((f) => (
          <div key={f.id} className="rounded-xl border border-line p-4">
            <p className="text-[12.5px] text-muted">{lk.staffName(f.from)} · {f.role}</p>
            <p className="mt-1 text-[15px]">{f.text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {f.status === "new"
                ? <Button size="sm" onClick={() => { toComment(`From ${lk.staffName(f.from)}'s feedback: ${f.text}`); upUpdate((dd) => { dd.lessonFeedback.find((x) => x.id === f.id)!.status = "planned"; }); }}><Check />Plan it in the next version</Button>
                : <Pill tone={f.status === "done" ? "green" : "blue"}>{f.status === "done" ? "Done" : "Planned for the next version"}</Pill>}
              <FeedbackResponse f={f} />
            </div>
          </div>
        ))}</div> : <Empty>No feedback on this lesson yet. Teachers send it from the lesson in the Teacher Portal.</Empty>}
      </Panel>
    </div>
  );
}
