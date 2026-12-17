import * as React from "react";
import { AlertTriangle, ArrowRight, Check, CircleDot, Eye, History, Info, Layers, ListChecks, Loader2, RotateCcw, Sparkles, Target, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { AiActivityField, AiProvenance, FlowActivity, Lesson, Phase } from "../types";
import { Field, selectCls } from "../ui";
import { notify } from "../store";
import { blankInteraction, FORMAT_INFO, FORMATS } from "../activityFormats";
import { EXPERIENCE_INFO, MODE_INFO, MODES } from "../flowui";
import { PHASES, phaseOf, sessionOf } from "../phases";
import { sessionCount } from "../signature";
import { InteractionForm, ListEditor } from "../formatEditors";
import {
  blockers, briefFrom, candidateFindings, checkActivity, checkNotes, checkQuestion, claimsIn, coAuthor, proposePlan, SIMULATED, SIMULATED_NOTE, wordDiff,
  type CheckedActivity, type FormatChoice, type ImproveAction, type LessonBrief, type PlanProposal, type QuestionText, type ReviewNote,
} from "../coauthor";
import { CoAuthorError, planProviderFor, usePlanStatus } from "../coauthorRemote";
import type { PlanStatus } from "../coauthorPlanContract";
import { acceptActivities, acceptField, acceptLessonText, acceptList, AI_FIELD_NAME, getField, undoChange } from "../coauthorApply";
import { ActivityPreviewCard } from "./StudioPreview";

/* The co-author panel in the Lesson Studio. It knows the lesson, the step and the activity being worked on, and
   offers five things: plan the lesson, draft an activity, improve some text, review the lesson, and the list of
   accepted suggestions (with undo). Every result is a proposal: nothing reaches the lesson until a person
   accepts it, and accepting only changes the working draft. */

export type CoTask = "plan" | "activity" | "improve" | "review" | "history";
export interface CoContext { task: CoTask; activityId?: string; phase?: Phase; session?: number; goalId?: string; field?: AiActivityField; format?: FormatChoice; idea?: string }

const TASKS: { key: CoTask; name: string; icon: typeof Target }[] = [
  { key: "plan", name: "Plan", icon: Target }, { key: "activity", name: "Activity", icon: Layers }, { key: "improve", name: "Improve", icon: Wand2 },
  { key: "review", name: "Review", icon: ListChecks }, { key: "history", name: "Changes", icon: History },
];

export function SimBadge({ className }: { className?: string }) {
  return <span title={SIMULATED_NOTE} className={cn("inline-flex items-center gap-1 rounded-full bg-ai-50 px-2 py-0.5 text-[11px] font-semibold text-ai-700 ring-1 ring-ai-200", className)}><Sparkles className="size-3" />{SIMULATED}</span>;
}

const MODEL_NOTE = "Plan uses an AI model through this site's server; the other co-author tasks are still simulated. The Studio checks every plan before you see it, but the model can still be wrong: check everything before you use it.";
/** Real generation, labelled as such (with the model, once known). */
function ModelBadge({ model, label, className }: { model?: string; label?: string; className?: string }) {
  return <span title={model ? `Written by ${model}. ${MODEL_NOTE}` : MODEL_NOTE} className={cn("inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-300", className)}><Sparkles className="size-3" />{label ?? `AI model${model ? ` · ${model}` : ""}`}</span>;
}
/** The co-author's badge outside the panel: says when planning uses an AI model. */
export function CoAuthorBadge({ className }: { className?: string }) {
  const status = usePlanStatus();
  return status?.available ? <ModelBadge label="Plan: AI model" className={className} /> : <SimBadge className={className} />;
}
const HISTORY_NOTE = "Each change says where it came from: the simulated co-author, or an AI model (lesson plans only).";
/** For simulated suggestions while the server offers a model (other tasks, or the simulated planner by choice). */
const TASK_SIMULATED_NOTE = "These suggestions are simulated: they come from built-in rules and a small library of examples, not the AI model (only Plan can use it). Check everything before you use it.";
/** The badge for a result, from where it came from. */
export const SourceBadge = ({ from }: { from: AiProvenance }) => (from.source === "model" ? <ModelBadge model={from.model} /> : <SimBadge />);

/** A small mark next to content the co-author wrote and nobody has marked reviewed yet. */
export function AiTag({ on }: { on?: boolean }) {
  if (!on) return null;
  return <span className="ms-1.5 inline-flex items-center gap-0.5 rounded bg-ai-50 px-1.5 align-middle text-[10.5px] font-semibold text-ai-700" title="Suggested by the co-author and accepted. Check it, then mark it reviewed."><Sparkles className="size-2.5" />Co-author</span>;
}

type Run<T> = { state: "idle" } | { state: "busy" } | { state: "error"; message: string; retryable: boolean } | { state: "done"; value: T };
function useRun<T>() {
  const [r, setR] = React.useState<Run<T>>({ state: "idle" });
  const alive = React.useRef(true);
  // One request at a time: a second click while one is running does nothing.
  const busy = React.useRef(false);
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async (fn: () => Promise<T>) => {
    if (busy.current) return;
    busy.current = true;
    setR({ state: "busy" });
    try { const value = await fn(); if (alive.current) setR({ state: "done", value }); }
    catch (e) { if (alive.current) setR({ state: "error", message: e instanceof Error ? e.message : "Something went wrong.", retryable: e instanceof CoAuthorError ? e.retryable : true }); }
    finally { busy.current = false; }
  };
  return [r, run, setR] as const;
}
const Busy = ({ what, model }: { what: string; model?: boolean }) => <p role="status" className="flex items-center gap-2 rounded-xl bg-ai-50/60 p-3 text-[13px] text-ai-700"><Loader2 className="size-4 animate-spin" />{what} <span className="text-muted">{model ? "(AI model: this can take a minute)" : "(simulated)"}</span></p>;
const Failed = ({ message, retry, retryable = true, children }: { message: string; retry: () => void; retryable?: boolean; children?: React.ReactNode }) => (
  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-900">
    <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{message}</p>
    <div className="mt-1 flex flex-wrap items-center gap-2">{retryable && <Button size="sm" variant="ghost" onClick={retry}><RotateCcw />Try again</Button>}{children}</div>
  </div>
);
const Issues = ({ fix, check }: { fix: string[]; check: string[] }) => (!fix.length && !check.length ? null : (
  <ul className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 text-[12.5px]">
    {fix.map((t) => <li key={`f${t}`} className="flex items-start gap-1.5 text-red-900"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-red-600" />{t}</li>)}
    {check.map((t) => <li key={`c${t}`} className="flex items-start gap-1.5 text-amber-950"><CircleDot className="mt-0.5 size-3.5 shrink-0 text-amber-600" />{t}</li>)}
  </ul>
));

/** Shown after accepting: what happened, with an undo that asks first if the content changed since. */
function Accepted({ l, changeId, text, children }: { l: Lesson; changeId: string; text: string; children?: React.ReactNode }) {
  const c = l.aiChanges?.find((x) => x.id === changeId);
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-cb-mint/40 px-3 py-2 text-[13px]">
      {c?.undone ? <><RotateCcw className="size-4 text-muted" /><span>Undone. The lesson is as it was before.</span></> : <>
        <Check className="size-4 text-cb-impact" /><span className="flex-1">{text}</span>{children}
        <Button size="sm" variant="ghost" onClick={() => undo(l.id, changeId)}><RotateCcw />Undo</Button>
      </>}
    </div>
  );
}
function undo(lessonId: string, changeId: string) {
  let r = undoChange(lessonId, changeId);
  if (!r.ok && r.canForce && window.confirm(r.reason)) r = undoChange(lessonId, changeId, true);
  if (r.ok) notify("Undone", "The co-author's change was taken out of the draft.");
  else if (!r.canForce) notify("Can't undo", r.reason, "warning");
}

/* ================================================================== */

export function CoAuthorPanel({ l, ctx, onTask, onClose, openActivity, openStep }: {
  l: Lesson; ctx: CoContext; onTask: (c: CoContext) => void; onClose: () => void;
  openActivity: (id: string, field?: string) => void; openStep: (step: "plan" | "design") => void;
}) {
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => { ref.current?.focus(); }, []);
  React.useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const cur = l.flow?.find((a) => a.id === ctx.activityId);
  const live = (l.aiChanges ?? []).filter((c) => !c.undone).length;
  // Lesson planning can use an AI model when the server offers it; the person can still choose the simulated planner.
  const status = usePlanStatus();
  const [preferSimulated, setPreferSimulated] = React.useState(false);
  const planModel = !!status?.available && !preferSimulated;
  const modelPlan = ctx.task === "plan" && planModel;
  // The change list can hold both kinds: it says so instead of showing one source.
  const mixedHistory = ctx.task === "history" && (planModel || (l.aiChanges ?? []).some((c) => c.source === "model"));
  return (
    <aside ref={ref} tabIndex={-1} aria-label="Co-author" className="fixed inset-y-0 start-0 z-50 flex w-screen max-w-full flex-col border-s border-line bg-surface shadow-2xl outline-none sm:start-auto sm:end-0 sm:w-[560px] sm:max-w-none">
      <header className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-ai-600" />
          <h2 className="text-[16px] font-semibold">Co-author</h2>
          {modelPlan ? <ModelBadge /> : mixedHistory ? null : <SimBadge />}
          <button onClick={onClose} className="ms-auto rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-fg" aria-label="Close the co-author"><X className="size-5" /></button>
        </div>
        <p className="mt-1 truncate text-[12.5px] text-muted">Working on <b className="text-fg">{l.title}</b>{cur ? <> · <b className="text-fg">{cur.title}</b></> : null}</p>
        <nav aria-label="Co-author tasks" className="mt-2 flex gap-1 overflow-x-auto">
          {TASKS.map((t) => (
            <button key={t.key} onClick={() => onTask({ ...ctx, task: t.key })} aria-current={ctx.task === t.key ? "page" : undefined}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium", ctx.task === t.key ? "bg-cb-deep text-white" : "text-muted hover:bg-canvas hover:text-fg")}>
              <t.icon className="size-4" />{t.name}{t.key === "history" && live ? <span className={cn("rounded-full px-1.5 text-[11px]", ctx.task === t.key ? "bg-white/20" : "bg-canvas")}>{live}</span> : null}
            </button>
          ))}
        </nav>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        <p className="flex items-start gap-1.5 text-[11.5px] text-muted"><Info className="mt-0.5 size-3.5 shrink-0" />{modelPlan ? MODEL_NOTE : mixedHistory ? HISTORY_NOTE : status?.available ? TASK_SIMULATED_NOTE : SIMULATED_NOTE} Nothing changes in the lesson until you accept it, and accepting only changes the draft.</p>
        {ctx.task === "plan" && <PlanTask key={l.id} l={l} openStep={openStep} status={status} preferSimulated={preferSimulated} setPreferSimulated={setPreferSimulated} />}
        {ctx.task === "activity" && <ActivityTask key={`${ctx.session}-${ctx.phase}-${ctx.goalId}-${ctx.format}-${ctx.idea}`} l={l} ctx={ctx} openActivity={openActivity} />}
        {ctx.task === "improve" && <ImproveTask key={`${ctx.activityId}-${ctx.field}`} l={l} ctx={ctx} />}
        {ctx.task === "review" && <ReviewTask l={l} openActivity={openActivity} openStep={openStep} improve={(activityId, field) => onTask({ task: "improve", activityId, field })} />}
        {ctx.task === "history" && <HistoryTask l={l} openActivity={openActivity} />}
      </div>
    </aside>
  );
}

/* ================================================================== */
/* Activity */

function ActivityTask({ l, ctx, openActivity }: { l: Lesson; ctx: CoContext; openActivity: (id: string) => void }) {
  const goals = l.planning?.goals ?? [];
  const flow = l.flow ?? [];
  const unserved = goals.find((g) => !flow.some((a) => a.goalIds?.includes(g.id)));
  const [phase, setPhase] = React.useState<Phase>(ctx.phase ?? (ctx.activityId ? phaseOf(flow.find((a) => a.id === ctx.activityId) ?? { stage: "", kind: "explain" }) : "concept"));
  const sessions = sessionCount(l);
  const near = flow.find((a) => a.id === ctx.activityId);
  const [session, setSession] = React.useState(ctx.session ?? (near ? sessionOf(near) : 1));
  const [goalId, setGoalId] = React.useState(ctx.goalId ?? unserved?.id ?? goals[0]?.id ?? "");
  const [format, setFormat] = React.useState<FormatChoice>(ctx.format ?? "auto");
  const [idea, setIdea] = React.useState(ctx.idea ?? "");
  const [r, run, setR] = useRun<CheckedActivity>();
  const [done, setDone] = React.useState<{ changeId: string; id: string; dropped: number } | null>(null);
  const suggest = () => { setDone(null); run(async () => checkActivity({ ...(await coAuthor.draftActivity(l, { phase, goalId: goalId || undefined, idea, format })), ...(sessions > 1 ? { session } : {}) }, l, phase)); };
  return (
    <div className="space-y-3">
      <p className="text-[13px]">A new activity for one phase, built from the Studio's own formats. You review it, try it as a student, then insert it.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {sessions > 1 && <Field label="Session"><select className={selectCls} value={session} onChange={(e) => setSession(Number(e.target.value))}>{Array.from({ length: sessions }, (_, i) => <option key={i} value={i + 1}>Session {i + 1}</option>)}</select></Field>}
        <Field label="Phase"><select className={selectCls} value={phase} onChange={(e) => setPhase(e.target.value as Phase)}>{PHASES.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</select></Field>
        <Field label="For the goal">{goals.length ? <select className={selectCls} value={goalId} onChange={(e) => setGoalId(e.target.value)}><option value="">No particular goal</option>{goals.map((g, i) => <option key={g.id} value={g.id}>G{i + 1} · {g.text}</option>)}</select> : <p className="py-2 text-[12.5px] text-muted">No goals yet (add them in Plan).</p>}</Field>
        <Field label="Format"><select className={selectCls} value={format} onChange={(e) => setFormat(e.target.value as FormatChoice)}><option value="auto">Let the co-author choose</option>{FORMATS.map((t) => <option key={t} value={t}>{FORMAT_INFO[t].name}</option>)}<option value="none">No on-screen format (discussion, unplugged)</option></select></Field>
        <Field label="What it should be about (optional)"><Input value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. pairs sort devices: computer or not" /></Field>
      </div>
      <Button onClick={suggest} disabled={r.state === "busy"}><Sparkles />{r.state === "done" ? "Suggest another" : "Suggest an activity"}</Button>
      {r.state === "busy" && <Busy what="Drafting an activity…" />}
      {r.state === "error" && <Failed message={r.message} retry={suggest} />}
      {done && <Accepted l={l} changeId={done.changeId} text={`Inserted into ${PHASES.find((p) => p.key === phase)?.name}.${done.dropped ? ` ${done.dropped} goal link(s) dropped: the goal isn't in the lesson.` : ""}`}><Button size="sm" variant="secondary" onClick={() => openActivity(done.id)}>Open it<ArrowRight className="rtl:rotate-180" /></Button></Accepted>}
      {r.state === "done" && !done && (
        <ActivityReview l={l} value={r.value} onChange={(v) => setR({ state: "done", value: v })} onDiscard={() => { setR({ state: "idle" }); notify("Suggestion discarded", "The lesson is unchanged.", "info"); }}
          onAccept={() => { const a = r.value.activity; const res = acceptActivities(l.id, [a], `Added “${a.title}” to ${PHASES.find((p) => p.key === (a.phase ?? phase))?.name}`); setDone({ changeId: res.changeId, id: res.ids[0], dropped: res.dropped }); setR({ state: "idle" }); }} />
      )}
    </div>
  );
}

/** A suggested activity, fully editable, checked as you edit, with the Student Portal's own renderer. */
function ActivityReview({ l, value, onChange, onAccept, onDiscard, compact }: { l: Lesson; value: CheckedActivity; onChange: (v: CheckedActivity) => void; onAccept?: () => void; onDiscard?: () => void; compact?: boolean }) {
  const a = value.activity;
  const set = (p: Partial<FlowActivity>) => onChange({ ...value, activity: { ...a, ...p } });
  const [preview, setPreview] = React.useState(!compact);
  const goals = l.planning?.goals ?? [];
  const block = blockers(l, value);
  const checks = [...value.issues.filter((i) => i.level === "check").map((i) => i.text), ...candidateFindings(l, a).filter((f) => f.level === "check").map((f) => f.text),
    ...claimsIn([a.studentText, a.interaction?.prompt, a.interaction?.quiz?.explain]).map((w) => `Says “${w}”: the co-author can't check facts. Check it before students see it.`)];
  const fixes = [...value.issues.filter((i) => i.level === "fix").map((i) => i.text), ...block];
  return (
    <div className="space-y-3 rounded-2xl border border-ai-200 bg-ai-50/30 p-3">
      <div className="flex items-center gap-2"><SimBadge /><span className="text-[12px] text-muted">Edit anything before you insert it.</span></div>
      <div className="grid gap-2 sm:grid-cols-[1fr_150px_90px]">
        <Field label="Title"><Input value={a.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Phase"><select className={selectCls} value={a.phase} onChange={(e) => { const ph = e.target.value as Phase; set({ phase: ph, stage: PHASES.find((p) => p.key === ph)!.name }); }}>{PHASES.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</select></Field>
        <Field label="Minutes"><Input type="number" min={1} value={a.minutes ?? ""} onChange={(e) => set({ minutes: Number(e.target.value) || undefined })} /></Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Who leads"><select className={selectCls} value={a.mode} onChange={(e) => set({ mode: e.target.value as FlowActivity["mode"] })}>{MODES.map((m) => <option key={m} value={m}>{MODE_INFO[m].name}</option>)}</select></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-[13px]"><input type="checkbox" checked={a.kind === "challenge"} onChange={(e) => set({ kind: e.target.checked ? "challenge" : EXPERIENCE_INFO[a.type ?? "explain"].kind })} />Optional extension</label>
      </div>
      <div>
        <p className="text-[13px] font-medium">Goals it serves</p>
        {goals.length ? <div className="mt-1 flex flex-wrap gap-1.5">{goals.map((g, i) => { const on = a.goalIds?.includes(g.id); return <button key={g.id} onClick={() => set({ goalIds: on ? a.goalIds!.filter((x) => x !== g.id) : [...(a.goalIds ?? []), g.id] })} aria-pressed={on} className={cn("rounded-full border px-2 py-0.5 text-start text-[12px]", on ? "border-cb-impact bg-cb-mint/40" : "border-line text-muted hover:text-fg")}><b>G{i + 1}</b> {g.text}</button>; })}</div> : <p className="text-[12px] text-muted">The lesson has no goals yet.</p>}
      </div>
      <p className="rounded-lg bg-cb-mint/50 px-2 py-1 text-[12px] font-semibold text-cb-deep">Students see</p>
      <Field label="Student instructions"><Textarea rows={3} value={a.studentText ?? ""} onChange={(e) => set({ studentText: e.target.value || undefined })} /></Field>
      <Field label="You're done when…"><Input value={a.studentDone ?? ""} onChange={(e) => set({ studentDone: e.target.value || undefined })} /></Field>
      <ListEditor label="Hints" items={a.hints ?? []} onChange={(h) => set({ hints: h.length ? h : undefined })} max={4} addLabel="Add a hint" />
      <div className="space-y-2">
        <p className="text-[13px] font-medium">Format</p>
        {value.unsupported ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[12.5px] text-red-900">
            <p className="flex items-start gap-1.5"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />The co-author suggested “{value.unsupported}”, which isn't one of the Studio's formats. It can't be inserted like this.</p>
            <select className={cn(selectCls, "mt-2")} value="" onChange={(e) => onChange({ ...value, unsupported: undefined, activity: { ...a, interaction: e.target.value === "none" ? undefined : blankInteraction(e.target.value as NonNullable<FlowActivity["interaction"]>["type"]) } })} aria-label="Choose a format instead">
              <option value="" disabled>Choose a format instead…</option>{FORMATS.map((t) => <option key={t} value={t}>{FORMAT_INFO[t].name}</option>)}<option value="none">No on-screen format</option>
            </select>
          </div>
        ) : (
          <select className={selectCls} value={a.interaction?.type ?? "none"} aria-label="Format"
            onChange={(e) => set({ interaction: e.target.value === "none" ? undefined : a.interaction?.type === e.target.value ? a.interaction : blankInteraction(e.target.value as NonNullable<FlowActivity["interaction"]>["type"]) })}>
            {FORMATS.map((t) => <option key={t} value={t}>{FORMAT_INFO[t].name}</option>)}<option value="none">No on-screen format</option>
          </select>
        )}
        {a.interaction && <div className="rounded-xl border border-line bg-surface p-2.5"><InteractionForm it={a.interaction} onChange={(it) => set({ interaction: it })} /></div>}
      </div>
      <p className="rounded-lg bg-slate-100 px-2 py-1 text-[12px] font-semibold text-slate-700">Only teachers see</p>
      <Field label="Teacher guidance"><Textarea rows={3} value={a.teacher} onChange={(e) => set({ teacher: e.target.value })} /></Field>
      <Issues fix={fixes} check={checks} />
      <div>
        <button onClick={() => setPreview(!preview)} aria-expanded={preview} className="inline-flex min-h-8 items-center gap-1.5 text-[13px] font-medium text-cb-impact hover:underline"><Eye className="size-4" />{preview ? "Hide the student view" : "Try it as a student"}</button>
        {preview && <div className="mt-2"><ActivityPreviewCard l={l} a={a} /></div>}
      </div>
      {(onAccept || onDiscard) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-ai-200 pt-3">
          {onAccept && <Button onClick={onAccept} disabled={fixes.length > 0}><Check />Insert into {PHASES.find((p) => p.key === a.phase)?.name}</Button>}
          {onDiscard && <Button variant="ghost" onClick={onDiscard}>Discard</Button>}
          {fixes.length > 0 && <span className="text-[12px] text-red-800">Fix the red items to insert it.</span>}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Plan */

const BRIEF_FIELDS: { key: keyof LessonBrief; label: string; list?: boolean; number?: boolean; placeholder?: string }[] = [
  { key: "topic", label: "Topic" }, { key: "grade", label: "Grade" }, { key: "age", label: "Age range" }, { key: "minutes", label: "Duration (minutes)", number: true },
  { key: "context", label: "Learning context", placeholder: "Who the class is, the room, what came before" }, { key: "goals", label: "Learning goals", list: true }, { key: "outcomes", label: "Expected outcomes", list: true },
  { key: "prerequisites", label: "Prerequisites", list: true }, { key: "materials", label: "Materials and devices", list: true },
];
const empty = (v: unknown) => (Array.isArray(v) ? v.length === 0 : !v);

function PlanTask({ l, openStep, status, preferSimulated, setPreferSimulated }: {
  l: Lesson; openStep: (s: "plan" | "design") => void; status?: PlanStatus; preferSimulated: boolean; setPreferSimulated: (v: boolean) => void;
}) {
  const from = React.useMemo(() => briefFrom(l), [l]);
  const [brief, setBrief] = React.useState<LessonBrief>(from);
  const [editing, setEditing] = React.useState<Set<string>>(new Set());
  const [r, run, setR] = useRun<PlanProposal>();
  const provider = planProviderFor(status, preferSimulated);
  const model = provider !== coAuthor;
  // Leaving the panel cancels a plan being written (the server stops waiting for the model too).
  const abort = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => abort.current?.abort(), []);
  // The brief stays as typed whatever happens: a failed request never clears it.
  const suggest = () => { const c = new AbortController(); abort.current = c; run(() => proposePlan(provider, l, brief, c.signal)); };
  const known = BRIEF_FIELDS.filter((f) => !empty(from[f.key]) && !editing.has(f.key));
  const ask = BRIEF_FIELDS.filter((f) => empty(from[f.key]) || editing.has(f.key));
  const show = (v: unknown) => (Array.isArray(v) ? v.join(" · ") : String(v));
  const input = (f: (typeof BRIEF_FIELDS)[number]) => {
    const v = brief[f.key];
    if (f.list) return <Textarea rows={2} value={(v as string[]).join("\n")} onChange={(e) => setBrief({ ...brief, [f.key]: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} placeholder="One per line" />;
    return <Input type={f.number ? "number" : "text"} value={f.number ? (v as number) || "" : (v as string)} onChange={(e) => setBrief({ ...brief, [f.key]: f.number ? Number(e.target.value) || 0 : e.target.value })} placeholder={f.placeholder} />;
  };
  return (
    <div className="space-y-3">
      <p className="text-[13px]">A structured plan from your lesson's brief: goals, a sequence of activities across the phases, timings, materials and preparation. Use the sections you want; each is added on its own.</p>
      {status?.available && (
        <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 text-[12.5px]">
          <p className="flex flex-wrap items-center gap-2">{model ? <ModelBadge /> : <SimBadge />}<span>{model ? "Plans are written by an AI model and checked by the Studio before you see them." : "Using the simulated planner (built-in rules)."}</span></p>
          <label className="flex items-center gap-2 text-muted"><input type="checkbox" checked={preferSimulated} disabled={r.state === "busy"} onChange={(e) => setPreferSimulated(e.target.checked)} />Use the simulated planner instead</label>
        </div>
      )}
      {known.length > 0 && (
        <div className="rounded-xl border border-line p-2.5">
          <p className="text-[12px] font-semibold text-muted">From your lesson</p>
          <dl className="mt-1 space-y-1 text-[12.5px]">{known.map((f) => (
            <div key={f.key} className="flex gap-2"><dt className="w-32 shrink-0 text-muted">{f.label}</dt><dd className="min-w-0 flex-1 truncate" title={show(from[f.key])}>{show(from[f.key])}</dd><button onClick={() => setEditing(new Set([...editing, f.key]))} className="shrink-0 text-[12px] font-medium text-cb-impact hover:underline">Change</button></div>
          ))}</dl>
        </div>
      )}
      {ask.length > 0 && (
        <div className="space-y-2">
          {known.length > 0 && <p className="text-[12px] text-muted">Not in the lesson yet (optional). Changes here only shape the suggestion; your plan changes when you add a section.</p>}
          {ask.map((f) => <Field key={f.key} label={f.label}>{input(f)}</Field>)}
        </div>
      )}
      <Field label="Anything else the co-author should know? (optional)" hint="Classroom constraints or special instructions, e.g. “no internet”, “no devices this week”."><Textarea rows={2} value={brief.constraints} onChange={(e) => setBrief({ ...brief, constraints: e.target.value })} /></Field>
      <Button onClick={suggest} disabled={r.state === "busy" || !status}><Sparkles />{!status ? "Checking the planner…" : r.state === "done" ? "Suggest again" : "Suggest a lesson plan"}</Button>
      {r.state === "busy" && <Busy what={model ? "Planning the lesson with the AI model…" : "Planning the lesson…"} model={model} />}
      {r.state === "error" && (
        <Failed message={r.message} retry={suggest} retryable={r.retryable}>
          {model && <Button size="sm" variant="ghost" onClick={() => setPreferSimulated(true)}>Use the simulated planner instead</Button>}
        </Failed>
      )}
      {r.state === "done" && <PlanReview l={l} p={r.value} onChange={(p) => setR({ state: "done", value: p })} openStep={openStep} />}
    </div>
  );
}

type SectionKey = "basics" | "goals" | "outcomes" | "prerequisites" | "materials" | "prep" | "sequence";

function Section({ title, sub, done, children, actions }: { title: string; sub?: string; done?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-3">
      <h3 className="text-[13.5px] font-semibold">{title}</h3>
      {sub && <p className="text-[12px] text-muted">{sub}</p>}
      <div className="mt-2">{children}</div>
      {done ?? (actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>)}
    </section>
  );
}

/** A list section: each suggested item can be edited and left out before it is added. */
function ListSection({ l, from, title, sub, items, field, have, onDone, done }: { l: Lesson; from: AiProvenance; title: string; sub?: string; items: string[]; field: "outcomes" | "prerequisites" | "materials" | "prep"; have: string[]; onDone: (id: string) => void; done?: string }) {
  const [rows, setRows] = React.useState(items.map((t) => ({ t, on: !have.some((h) => h.toLowerCase() === t.toLowerCase()) })));
  const n = rows.filter((x) => x.on && x.t.trim()).length;
  return (
    <Section title={title} sub={sub} done={done ? <div className="mt-2"><Accepted l={l} changeId={done} text={`Added to ${AI_FIELD_NAME[field]}.`} /></div> : undefined}
      actions={<><Button size="sm" disabled={!n} onClick={() => { const r = acceptList(l.id, field, rows.filter((x) => x.on && x.t.trim()).map((x) => ({ text: x.t.trim() })), `Added ${n} ${AI_FIELD_NAME[field]}`, from); if (r.added) onDone(r.changeId); else notify("Nothing new to add", "These are already in the lesson.", "info"); }}><Check />Add {n} to the lesson</Button></>}>
      {!rows.length ? <p className="text-[12.5px] text-muted">No suggestions.</p> : (
        <ul className="space-y-1">{rows.map((x, i) => { const dup = have.some((h) => h.toLowerCase() === x.t.toLowerCase()); return (
          <li key={i} className="flex items-center gap-2">
            <input type="checkbox" checked={x.on} disabled={dup} onChange={(e) => setRows(rows.map((y, k) => (k === i ? { ...y, on: e.target.checked } : y)))} aria-label={`Include: ${x.t}`} />
            <Input value={x.t} onChange={(e) => setRows(rows.map((y, k) => (k === i ? { ...y, t: e.target.value } : y)))} className="h-8 text-[13px]" disabled={dup} />
            {dup && <span className="shrink-0 text-[11px] text-muted">already there</span>}
          </li>
        ); })}</ul>
      )}
    </Section>
  );
}

function PlanReview({ l, p, onChange, openStep }: { l: Lesson; p: PlanProposal; onChange: (p: PlanProposal) => void; openStep: (s: "plan" | "design") => void }) {
  const [done, setDone] = React.useState<Partial<Record<SectionKey | "title" | "focus", string>>>({});
  const finish = (k: SectionKey | "title" | "focus", id: string) => setDone((d) => ({ ...d, [k]: id }));
  const [title, setTitle] = React.useState(p.title);
  const [summary, setSummary] = React.useState(p.summary);
  const [goals, setGoals] = React.useState(p.goals.filter((g) => g.isNew).map((g) => ({ ...g, on: true })));
  const [pick, setPick] = React.useState<Set<number>>(new Set(p.activities.map((a, i) => (blockers(l, a).length ? -1 : i)).filter((i) => i >= 0)));
  const [open, setOpen] = React.useState<number | null>(null);
  const lessonGoals = new Set((l.planning?.goals ?? []).map((g) => g.id));
  const materials = l.plan.materials.map((m) => (typeof m === "string" ? m : m.label));
  const goalName = (id: string) => { const i = (l.planning?.goals ?? []).findIndex((g) => g.id === id); if (i >= 0) return `G${i + 1}`; const g = p.goals.find((x) => x.id === id); return g ? `suggested goal “${g.text.slice(0, 40)}…”` : "a goal that isn't in the lesson"; };
  const chosen = p.activities.filter((_, i) => pick.has(i));
  const pendingLinks = chosen.flatMap((c) => c.activity.goalIds ?? []).filter((g) => !lessonGoals.has(g));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><SourceBadge from={p.from} /><span className="text-[12.5px] text-muted">{p.activities.length} activities · {p.minutes} min{p.target ? ` of ${p.target}` : ""}</span></div>
      <Issues fix={[]} check={p.issues.map((i) => i.text)} />

      <Section title="Title and topic" sub="Each replaces what the lesson has now, only if you choose it.">
        <div className="space-y-2">
          <Field label={<>Title <span className="font-normal text-muted">(now: {l.title})</span></>}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          {done.title ? <Accepted l={l} changeId={done.title} text="Title changed." /> : <Button size="sm" variant="secondary" disabled={!title.trim() || title === l.title} onClick={() => finish("title", acceptLessonText(l.id, "title", title.trim(), `Lesson title: “${title.trim()}”`, p.from))}><Check />Use this title</Button>}
          <Field label={<>Summary, as the lesson's topic <span className="font-normal text-muted">(now: {l.focus || "none"})</span></>}><Textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
          {done.focus ? <Accepted l={l} changeId={done.focus} text="Topic changed." /> : <Button size="sm" variant="secondary" disabled={!summary.trim() || summary === l.focus} onClick={() => finish("focus", acceptLessonText(l.id, "focus", summary.trim(), "Lesson topic from the plan summary", p.from))}><Check />Use as the topic</Button>}
        </div>
      </Section>

      <Section title="Learning goals" sub={p.goals.some((g) => !g.isNew) ? "Your goals stay as they are; new suggestions are added after them." : undefined}
        done={done.goals ? <div className="mt-2"><Accepted l={l} changeId={done.goals} text="Goals added." /></div> : undefined}
        actions={goals.length ? <Button size="sm" disabled={!goals.some((g) => g.on && g.text.trim())} onClick={() => { const r = acceptList(l.id, "goals", goals.filter((g) => g.on && g.text.trim()).map((g) => ({ id: g.id, text: g.text.trim() })), `Added ${goals.filter((g) => g.on).length} goals`, p.from); if (r.added) finish("goals", r.changeId); }}><Check />Add {goals.filter((g) => g.on && g.text.trim()).length} goals</Button> : undefined}>
        <ul className="space-y-1">
          {p.goals.filter((g) => !g.isNew).map((g) => <li key={g.id} className="flex items-center gap-2 text-[13px] text-muted"><Check className="size-3.5" />{g.text} <span className="text-[11px]">(yours)</span></li>)}
          {goals.map((g, i) => (
            <li key={g.id} className="flex items-center gap-2">
              <input type="checkbox" checked={g.on} onChange={(e) => setGoals(goals.map((x, k) => (k === i ? { ...x, on: e.target.checked } : x)))} aria-label={`Include goal: ${g.text}`} />
              <Input value={g.text} onChange={(e) => setGoals(goals.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))} className="h-8 text-[13px]" />
            </li>
          ))}
          {!goals.length && <li className="text-[12.5px] text-muted">No new goals suggested.</li>}
        </ul>
      </Section>

      <ListSection l={l} from={p.from} title="Expected outcomes" items={p.outcomes} field="outcomes" have={l.plan.outcomes} onDone={(id) => finish("outcomes", id)} done={done.outcomes} />
      <ListSection l={l} from={p.from} title="Prerequisites" items={p.prerequisites} field="prerequisites" have={l.planning?.prerequisites ?? []} onDone={(id) => finish("prerequisites", id)} done={done.prerequisites} />
      <ListSection l={l} from={p.from} title="Materials and devices" items={p.materials} field="materials" have={materials} onDone={(id) => finish("materials", id)} done={done.materials} />
      <ListSection l={l} from={p.from} title="Teacher preparation" sub="Shown in Plan, under preparation notes." items={p.prep} field="prep" have={l.planning?.prep ?? []} onDone={(id) => finish("prep", id)} done={done.prep} />

      <Section title="Phases and activity sequence" sub="Tick the activities to add. Each goes to the end of its phase; nothing already in the lesson is moved or removed."
        done={done.sequence ? <div className="mt-2"><Accepted l={l} changeId={done.sequence} text="Activities added."><Button size="sm" variant="secondary" onClick={() => openStep("design")}>See the lesson<ArrowRight className="rtl:rotate-180" /></Button></Accepted></div> : undefined}
        actions={<>
          <Button size="sm" disabled={!chosen.length} onClick={() => {
            const r = acceptActivities(l.id, chosen.map((c) => c.activity), `Added ${chosen.length} activities from a lesson plan`, p.from);
            finish("sequence", r.changeId);
            if (r.dropped) notify("Some goal links were left out", `${r.dropped} link(s) pointed at suggested goals you haven't added. Link them in each activity.`, "warning");
          }}><Check />Add {chosen.length} activities</Button>
          {pendingLinks.length > 0 && !done.sequence && <span className="text-[12px] text-amber-800">{pendingLinks.length} link(s) point at suggested goals not in the lesson yet: add the goals first, or the links are left out.</span>}
        </>}>
        <ul className="mb-2 space-y-0.5 text-[12.5px]">{p.phases.map((x) => <li key={x.phase}><b>{PHASES.find((y) => y.key === x.phase)?.name}:</b> <span className="text-muted">{x.purpose}</span></li>)}</ul>
        <ol className="space-y-1.5">{p.activities.map((c, i) => {
          const b = blockers(l, c);
          return (
            <li key={c.activity.id} className="rounded-lg border border-line p-2">
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={pick.has(i)} disabled={b.length > 0} onChange={(e) => { const s = new Set(pick); if (e.target.checked) s.add(i); else s.delete(i); setPick(s); }} aria-label={`Include: ${c.activity.title}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">{c.activity.title}{c.activity.kind === "challenge" && <span className="ms-1 rounded bg-amber-50 px-1 text-[10.5px] text-amber-800">extra</span>}</p>
                  <p className="text-[12px] text-muted">{sessionCount(l) > 1 ? `Session ${sessionOf(c.activity)} · ` : ""}{PHASES.find((x) => x.key === c.activity.phase)?.name} · {c.activity.minutes ?? "?"} min · {c.activity.interaction ? FORMAT_INFO[c.activity.interaction.type].name : "no on-screen format"}{c.activity.goalIds?.length ? ` · ${c.activity.goalIds.map(goalName).join(", ")}` : " · no goal"}</p>
                  {b.length > 0 && <p className="mt-1 text-[12px] text-red-800">Can't be added yet: {b[0]}</p>}
                </div>
                <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="shrink-0 text-[12px] font-medium text-cb-impact hover:underline">{open === i ? "Close" : "Review"}</button>
              </div>
              {open === i && <div className="mt-2"><ActivityReview l={{ ...l, planning: { prerequisites: [], ...l.planning, goals: [...(l.planning?.goals ?? []), ...goals.map(({ id, text }) => ({ id, text }))] } }} value={c} compact onChange={(v) => onChange({ ...p, activities: p.activities.map((x, k) => (k === i ? v : x)) })} /></div>}
            </li>
          );
        })}</ol>
      </Section>

      <Section title="Why this sequence"><p className="whitespace-pre-line text-[13px]">{p.rationale}</p><p className="mt-1 text-[11.5px] text-muted">{p.from.source === "model" ? "The AI model's reasoning." : "The co-author's reasoning, from built-in rules."} It is not evidence that the lesson works: try it in the student preview and with a class.</p></Section>
    </div>
  );
}

/* ================================================================== */
/* Improve */

const TARGETS: { field: AiActivityField; name: string; audience: "student" | "teacher" }[] = [
  { field: "studentText", name: "Student instructions", audience: "student" }, { field: "studentDone", name: "You're done when…", audience: "student" },
  { field: "prompt", name: "Question or prompt", audience: "student" }, { field: "quiz", name: "Question and answers (knowledge check)", audience: "student" },
  { field: "teacher", name: "Teacher guidance", audience: "teacher" }, { field: "students", name: "What students do (for the teacher)", audience: "teacher" },
];
const ACTIONS: { key: ImproveAction; name: string; question?: boolean }[] = [
  { key: "simplify", name: "Simplify the language" }, { key: "age", name: "Suit the age group" }, { key: "clearer", name: "Clearer steps" }, { key: "engaging", name: "More engaging" },
  { key: "shorten", name: "Shorter" }, { key: "example", name: "Add an example" }, { key: "question", name: "Better question wording", question: true },
];
const textOf = (a: FlowActivity, f: AiActivityField) => { const v = getField(a, f); return typeof v === "string" ? v : ""; };

function ImproveTask({ l, ctx }: { l: Lesson; ctx: CoContext }) {
  const flow = l.flow ?? [];
  const [id, setId] = React.useState(ctx.activityId ?? flow[0]?.id ?? "");
  const a = flow.find((x) => x.id === id);
  const available = TARGETS.filter((t) => a && (t.field === "quiz" ? a.interaction?.type === "quiz" && !!a.interaction.quiz : t.field === "prompt" ? !!a.interaction && a.interaction.type !== "quiz" : true));
  const [field, setField] = React.useState<AiActivityField>(ctx.field && available.some((t) => t.field === ctx.field) ? ctx.field : available[0]?.field ?? "studentText");
  const target = available.find((t) => t.field === field) ?? available[0];
  const [r, run, setR] = useRun<{ action: ImproveAction | "draft"; text?: string; q?: QuestionText; notes: string[] }>();
  const [done, setDone] = React.useState<string | null>(null);
  const [last, setLast] = React.useState<ImproveAction | "draft">("simplify");
  if (!flow.length) return <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">The lesson has no activities yet. Draft one in “Activity”, or add one in Design the lesson.</p>;
  const current = a && target ? textOf(a, target.field) : "";
  const q: QuestionText | undefined = a?.interaction?.quiz && target?.field === "quiz" ? { prompt: a.interaction.prompt, options: a.interaction.quiz.options, answer: a.interaction.quiz.answer, explain: a.interaction.quiz.explain } : undefined;
  // An empty field can't be improved. Teacher guidance alone can be drafted from the activity (still reviewed and accepted).
  const empty = !q && !current.trim();
  const canDraft = empty && target?.field === "teacher";
  const go = (action: ImproveAction | "draft") => {
    setDone(null); setLast(action);
    if (action === "draft") { if (a) run(async () => ({ action, ...(await coAuthor.draftGuidance(l, a)) })); return; }
    run(async () => (q ? await coAuthor.improveQuestion(q, l.planning?.grade).then(({ notes, ...nq }) => ({ action, q: nq, notes })) : { action, ...(await coAuthor.improveText({ text: current, action, audience: target!.audience, topic: `${l.title} ${l.focus} ${l.concepts.join(" ")}`, grade: l.planning?.grade })) }));
  };
  return (
    <div className="space-y-3">
      <p className="text-[13px]">Better wording for one piece of text. You see the original and the suggestion side by side, and you decide.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Activity"><select className={selectCls} value={id} onChange={(e) => { setId(e.target.value); setR({ state: "idle" }); setDone(null); }}>{flow.map((x) => <option key={x.id} value={x.id}>{x.title || "Untitled activity"}</option>)}</select></Field>
        <Field label="Text"><select className={selectCls} value={target?.field} onChange={(e) => { setField(e.target.value as AiActivityField); setR({ state: "idle" }); setDone(null); }}>{available.map((t) => <option key={t.field} value={t.field}>{t.name}{t.audience === "teacher" ? " · teachers" : " · students"}</option>)}</select></Field>
      </div>
      {q ? (
        <div className="rounded-xl bg-canvas p-2.5 text-[13px]"><p className="font-medium">{q.prompt}</p><ol className="mt-1 list-[upper-alpha] ps-5">{q.options.map((o, i) => <li key={i}>{o}{i === q.answer && <span className="ms-1 rounded bg-cb-mint px-1 text-[10.5px] font-semibold text-cb-deep">right answer</span>}</li>)}</ol></div>
      ) : <p className={cn("whitespace-pre-line rounded-xl bg-canvas p-2.5 text-[13px]", !current && "italic text-muted")}>{current || "This text is empty."}</p>}
      {canDraft ? (
        <button onClick={() => go("draft")} disabled={r.state === "busy"} className="inline-flex items-center gap-1 rounded-lg border border-ai-200 bg-ai-50 px-2.5 py-1.5 text-[12.5px] font-medium text-ai-700 hover:bg-ai-100 disabled:opacity-50"><Sparkles className="size-3.5" />Draft it from the activity</button>
      ) : empty ? <p className="text-[12.5px] text-muted">There is nothing to improve yet. Write a first version in the activity, then come back.</p> : (
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="How to improve it">
        {ACTIONS.filter((x) => (q ? x.key === "question" || x.key === "simplify" : !x.question || target?.field === "prompt")).map((x) => (
          <button key={x.key} onClick={() => go(x.key)} disabled={r.state === "busy"} className="inline-flex items-center gap-1 rounded-lg border border-ai-200 bg-ai-50 px-2.5 py-1.5 text-[12.5px] font-medium text-ai-700 hover:bg-ai-100 disabled:opacity-50"><Wand2 className="size-3.5" />{x.name}</button>
        ))}
      </div>
      )}
      {r.state === "busy" && <Busy what={last === "draft" ? "Drafting…" : "Rewriting…"} />}
      {r.state === "error" && <Failed message={r.message} retry={() => go(last)} />}
      {done && <Accepted l={l} changeId={done} text={`${target?.name} updated in the draft.`} />}
      {r.state === "done" && !done && a && target && (
        q && r.value.q ? <QuestionCompare before={q} after={r.value.q} notes={r.value.notes} onDiscard={() => setR({ state: "idle" })}
          onAccept={(after) => setDone(acceptField(l.id, a.id, "quiz", { prompt: after.prompt, quiz: { ...a.interaction!.quiz!, options: after.options, explain: after.explain } }, `Improved the question in “${a.title}”`))} />
          : <TextCompare before={current} after={r.value.text ?? current} notes={r.value.notes} onDiscard={() => setR({ state: "idle" })}
            onAccept={(after) => setDone(acceptField(l.id, a.id, target.field, after, r.value.action === "draft" ? `Drafted teacher guidance for “${a.title}”` : `${ACTIONS.find((x) => x.key === r.value.action)?.name}: ${target.name.toLowerCase()} in “${a.title}”`))} />
      )}
    </div>
  );
}

function Diff({ a, b, side }: { a: string; b: string; side: "before" | "after" }) {
  const d = wordDiff(a, b);
  return <p className="whitespace-pre-line text-[13px] leading-relaxed">{side === "before" ? d.before.map((x, i) => <span key={i} className={cn(x.gone && "rounded bg-red-100 text-red-900 line-through decoration-red-400")}>{x.w}</span>) : d.after.map((x, i) => <span key={i} className={cn(x.added && "rounded bg-cb-mint/70 text-cb-deep")}>{x.w}</span>)}</p>;
}

function TextCompare({ before, after, notes, onAccept, onDiscard }: { before: string; after: string; notes: string[]; onAccept: (t: string) => void; onDiscard: () => void }) {
  const [edit, setEdit] = React.useState(false);
  const [text, setText] = React.useState(after);
  const same = text.trim() === before.trim();
  const claims = claimsIn([text]).filter((w) => !claimsIn([before]).includes(w));
  return (
    <div className="space-y-2 rounded-2xl border border-ai-200 bg-ai-50/30 p-3">
      <SimBadge />
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line"><p className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-muted">Original</p><Diff a={before} b={text} side="before" /></div>
        <div className="rounded-xl bg-surface p-2.5 ring-1 ring-ai-200"><p className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-ai-700">Suggested</p>{edit ? <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit the suggestion" /> : <Diff a={before} b={text} side="after" />}</div>
      </div>
      <div><p className="text-[12px] font-semibold">What changed</p><ul className="list-disc ps-5 text-[12.5px]">{notes.map((n) => <li key={n}>{n}</li>)}</ul></div>
      <Issues fix={[]} check={claims.map((w) => `Says “${w}”: the co-author can't check facts. Check it before using it.`)} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => onAccept(text.trim())} disabled={same || !text.trim()}><Check />Use the suggestion</Button>
        <Button variant="ghost" onClick={() => setEdit(!edit)}>{edit ? "Done editing" : "Edit it first"}</Button>
        <Button variant="ghost" onClick={() => { onDiscard(); notify("Suggestion discarded", "The text is unchanged.", "info"); }}>Discard</Button>
        {same && <span className="text-[12px] text-muted">No change suggested.</span>}
      </div>
    </div>
  );
}

function QuestionCompare({ before, after, notes, onAccept, onDiscard }: { before: QuestionText; after: QuestionText; notes: string[]; onAccept: (q: QuestionText) => void; onDiscard: () => void }) {
  const [q, setQ] = React.useState(after);
  const problems = checkQuestion(before, q);
  const same = JSON.stringify(q) === JSON.stringify(before);
  return (
    <div className="space-y-2 rounded-2xl border border-ai-200 bg-ai-50/30 p-3">
      <SimBadge />
      <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line">
        <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">Question</p>
        <div className="mt-1 grid gap-2 sm:grid-cols-2"><Diff a={before.prompt} b={q.prompt} side="before" /><Input value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} aria-label="Suggested question" /></div>
        <p className="mt-2 text-[11.5px] font-semibold uppercase tracking-wide text-muted">Answers</p>
        <ol className="mt-1 space-y-1">{before.options.map((o, i) => (
          <li key={i} className="grid items-center gap-2 sm:grid-cols-2">
            <span className="text-[13px]"><Diff a={o} b={q.options[i] ?? ""} side="before" /></span>
            <span className="flex items-center gap-1.5"><Input value={q.options[i] ?? ""} onChange={(e) => setQ({ ...q, options: q.options.map((x, k) => (k === i ? e.target.value : x)) })} aria-label={`Suggested answer ${i + 1}`} className="h-8 text-[13px]" />{i === before.answer && <span className="shrink-0 rounded bg-cb-mint px-1 text-[10.5px] font-semibold text-cb-deep">right</span>}</span>
          </li>
        ))}</ol>
        <p className="mt-2 text-[12px] text-muted">The right answer stays answer {String.fromCharCode(65 + before.answer)}. The co-author can only change wording.</p>
        <p className="mt-2 text-[11.5px] font-semibold uppercase tracking-wide text-muted">Explanation after a right answer</p>
        <div className="mt-1 grid gap-2 sm:grid-cols-2"><Diff a={before.explain} b={q.explain} side="before" /><Textarea rows={2} value={q.explain} onChange={(e) => setQ({ ...q, explain: e.target.value })} aria-label="Suggested explanation" /></div>
      </div>
      <div><p className="text-[12px] font-semibold">What changed</p><ul className="list-disc ps-5 text-[12.5px]">{notes.map((n) => <li key={n}>{n}</li>)}</ul></div>
      <Issues fix={problems} check={[]} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => onAccept(q)} disabled={problems.length > 0 || same}><Check />Use the suggestion</Button>
        <Button variant="ghost" onClick={() => { onDiscard(); notify("Suggestion discarded", "The question is unchanged.", "info"); }}>Discard</Button>
        {same && <span className="text-[12px] text-muted">No change suggested.</span>}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Review */

const SEV_STYLE: Record<ReviewNote["severity"], [string, string]> = { high: ["Fix", "bg-red-100 text-red-800"], medium: ["Check", "bg-amber-100 text-amber-900"], low: ["Consider", "bg-slate-100 text-slate-700"] };
const IMPROVABLE: Record<string, AiActivityField> = { studentText: "studentText", studentDone: "studentDone", teacher: "teacher" };

function ReviewTask({ l, openActivity, openStep, improve }: { l: Lesson; openActivity: (id: string, field?: string) => void; openStep: (s: "plan" | "design") => void; improve: (activityId: string, field: AiActivityField) => void }) {
  const [r, run] = useRun<ReviewNote[]>();
  const [show, setShow] = React.useState<"all" | "check" | "co-author">("all");
  const go = () => run(async () => [...checkNotes(l), ...(await coAuthor.reviewLesson(l))]);
  const order = { high: 0, medium: 1, low: 2 };
  const flow = l.flow ?? [];
  return (
    <div className="space-y-3">
      <p className="text-[13px]">The Studio's own checks, plus the co-author's reading of the sequence, timing, language, materials and goal coverage. Each finding says where, what it saw, why it matters and what you could do. Nothing is changed for you.</p>
      <Button onClick={go} disabled={r.state === "busy"}><ListChecks />{r.state === "done" ? "Review again" : "Review this lesson"}</Button>
      {r.state === "busy" && <Busy what="Reading the lesson…" />}
      {r.state === "error" && <Failed message={r.message} retry={go} />}
      {r.state === "done" && (() => {
        const all = [...r.value].sort((a, b) => order[a.severity] - order[b.severity]);
        const list = all.filter((n) => show === "all" || n.source === show);
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]" role="group" aria-label="Show">
              {(["all", "check", "co-author"] as const).map((k) => <button key={k} onClick={() => setShow(k)} aria-pressed={show === k} className={cn("rounded-lg px-2 py-1", show === k ? "bg-cb-deep text-white" : "bg-canvas hover:bg-line")}>{k === "all" ? `All (${all.length})` : k === "check" ? `Studio checks (${all.filter((n) => n.source === "check").length})` : `Co-author notes (${all.filter((n) => n.source === "co-author").length})`}</button>)}
            </div>
            {!list.length && <p className="rounded-xl bg-cb-mint/30 p-3 text-[13px]">Nothing found by these checks.</p>}
            <ul className="space-y-2">{list.map((n, i) => {
              const a = flow.find((x) => x.id === n.activityId);
              const where = [n.phase ? PHASES.find((p) => p.key === n.phase)?.name : a ? PHASES.find((p) => p.key === phaseOf(a, flow.indexOf(a)))?.name : "Lesson plan", a ? `“${a.title}”` : undefined, n.field ? AI_FIELD_NAME[n.field] ?? n.field : undefined].filter(Boolean).join(" · ");
              const field = n.field ? IMPROVABLE[n.field] : undefined;
              return (
                <li key={i} className="rounded-xl border border-line p-2.5 text-[13px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn("rounded px-1.5 text-[11px] font-semibold", SEV_STYLE[n.severity][1])}>{SEV_STYLE[n.severity][0]}</span>
                    <span className="text-[12px] font-medium">{where}</span>
                    <span className="ms-auto text-[11px] text-muted">{n.source === "check" ? "Studio check" : "Co-author (simulated)"}</span>
                  </div>
                  <p className="mt-1"><b>Seen:</b> {n.evidence}</p>
                  <p className="text-muted"><b className="text-fg">Why it matters:</b> {n.why}</p>
                  <p><b>Suggestion:</b> {n.suggestion}</p>
                  <div className="mt-1 flex flex-wrap gap-3 text-[12.5px] font-medium">
                    {a ? <button onClick={() => openActivity(a.id, n.field)} className="min-h-8 text-cb-impact hover:underline">Go to the activity</button> : <button onClick={() => openStep(n.phase ? "design" : "plan")} className="min-h-8 text-cb-impact hover:underline">Go to {n.phase ? "Design the lesson" : "Plan"}</button>}
                    {a && field && <button onClick={() => improve(a.id, field)} className="min-h-8 text-ai-700 hover:underline">Improve it with the co-author</button>}
                  </div>
                </li>
              );
            })}</ul>
            <p className="rounded-xl bg-canvas p-2.5 text-[12px] text-muted">These checks look at what is written in the lesson. Finding nothing doesn't mean the lesson is pedagogically sound or fully accessible: try it in the student preview, and ask a colleague or a teacher to read it.</p>
          </div>
        );
      })()}
    </div>
  );
}

/* ================================================================== */
/* Accepted changes */

function HistoryTask({ l, openActivity }: { l: Lesson; openActivity: (id: string) => void }) {
  const list = [...(l.aiChanges ?? [])].reverse();
  if (!list.length) return <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">No co-author suggestions have been accepted in this lesson. Accepted suggestions are listed here, and each can be undone.</p>;
  return (
    <div className="space-y-2">
      <p className="text-[13px]">Every suggestion accepted in this lesson, newest first. Undo takes a change back out of the draft; if someone edited the content since, you're asked first.</p>
      <ul className="space-y-1.5">{list.map((c) => {
        const actId = c.change.op === "setActivityField" ? c.change.activityId : c.change.op === "addActivities" ? c.change.ids.find((id) => l.flow?.some((a) => a.id === id)) : undefined;
        return (
          <li key={c.id} className={cn("rounded-xl border p-2.5 text-[13px]", c.undone ? "border-line opacity-60" : "border-ai-200")}>
            <p className="font-medium">{c.summary}</p>
            <p className="text-[12px] text-muted">Accepted by {c.by} · {c.at} · {c.source === "model" ? `AI model${c.model ? ` (${c.model}${c.provider ? ` via ${c.provider}` : ""})` : ""}` : SIMULATED.toLowerCase()}{c.undone ? ` · undone by ${c.undone.by}, ${c.undone.at}` : ""}</p>
            {!c.undone && <div className="mt-1 flex gap-3 text-[12.5px] font-medium">
              <button onClick={() => undo(l.id, c.id)} className="inline-flex min-h-8 items-center gap-1 text-red-700 hover:underline"><RotateCcw className="size-3.5" />Undo</button>
              {actId && <button onClick={() => openActivity(actId)} className="min-h-8 text-cb-impact hover:underline">Open the activity</button>}
            </div>}
          </li>
        );
      })}</ul>
    </div>
  );
}
