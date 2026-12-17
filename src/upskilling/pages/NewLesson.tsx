import * as React from "react";
import { Link, useNavigate } from "react-router";
import { AlertTriangle, BookCopy, Check, ChevronLeft, Eye, Loader2, PenLine, RotateCcw, Sparkles, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { upUpdate, useUpData } from "../store";
import type { FlowActivity, Lesson } from "../types";
import { Field, PageTitle, Panel, Seg, selectCls } from "../ui";
import { newGoalId } from "../studioAI";
import { blockers, briefFrom, proposePlan, type CheckedActivity, type PlanProposal } from "../coauthor";
import { CoAuthorError, planProviderFor, usePlanStatus } from "../coauthorRemote";
import { acceptActivities, acceptLessonText, acceptList } from "../coauthorApply";
import { placeInPhase } from "../phases";
import { ideasOf, MAX_SESSIONS } from "../signature";
import { CoAuthorBadge, SourceBadge } from "./CoAuthorPanel";
import { ActivityLine, LessonBoard, PartsStatus, stepName } from "./LessonBoard";
import { LessonPreview } from "./StudioPreview";
import { createLesson, emptyLesson } from "./Studio";

/* Create a lesson. One short form, with the lesson's fixed structure in view from the start: Learn together, Make it,
   Look back, in every session. The person fills the parts in themselves or asks the co-author for a first version,
   which they see in the same structure, can try as a student, and only then turn into a draft lesson.
   The co-author goes through the same provider, checks and apply path as everywhere else in the Studio. */

type Run = { state: "idle" } | { state: "busy" } | { state: "error"; message: string; retryable: boolean } | { state: "done"; plan: PlanProposal };

export function StudioNew() {
  const d = useUpData();
  const navigate = useNavigate();
  const stages = [d.stage, ...d.otherStages];
  const [stageId, setStageId] = React.useState(d.stage.id);
  const stage = stages.find((s) => s.id === stageId)!;
  const [title, setTitle] = React.useState("");
  const [about, setAbout] = React.useState("");
  const [grade, setGrade] = React.useState("Grade 5");
  const [sessions, setSessions] = React.useState(1);
  const [per, setPer] = React.useState("45");
  const [other, setOther] = React.useState<"template" | "framework" | null>(null);
  const [run, setRun] = React.useState<Run>({ state: "idle" });
  const [preview, setPreview] = React.useState<string | null>(null);
  const [preferSimulated, setPreferSimulated] = React.useState(false);
  const status = usePlanStatus();
  const provider = planProviderFor(status, preferSimulated);
  const model = !!status?.available && !preferSimulated;
  const abort = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => abort.current?.abort(), []);
  const form = React.useRef<HTMLDivElement>(null);
  const result = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (run.state === "done") result.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, [run.state]);

  const name = title.trim();
  const each = Math.max(0, Math.min(Math.floor(240 / sessions), Number(per) || 0));
  const total = each * sessions || undefined;
  const scratch = /scratch/i.test(`${title} ${about}`);
  /** The lesson as it would be created: the structure, with nothing in it. Not saved. */
  const shell = React.useMemo((): Lesson => {
    const l = emptyLesson("new-lesson", name || "New lesson", sessions);
    return { ...l, focus: about.trim(), hardware: scratch ? ["Scratch"] : l.hardware, planning: { grade: grade.trim() || undefined, minutes: total, goals: [], prerequisites: [] } };
  }, [name, about, grade, sessions, total, scratch]);

  const ask = async () => {
    const c = new AbortController();
    abort.current = c;
    setRun({ state: "busy" });
    try { const plan = await proposePlan(provider, shell, { ...briefFrom(shell), topic: about.trim() ? `${name}. ${about.trim()}` : name }, c.signal); if (!c.signal.aborted) setRun({ state: "done", plan }); }
    catch (e) { if (!c.signal.aborted) setRun({ state: "error", message: e instanceof Error ? e.message : "Something went wrong.", retryable: e instanceof CoAuthorError ? e.retryable : true }); }
  };
  const stop = () => { abort.current?.abort(); setRun({ state: "idle" }); };

  /** Creates the draft with what the person decided; everything else is added by the caller. */
  const create = () => {
    const id = createLesson(stageId, name, sessions);
    upUpdate((dd) => {
      const x = dd.lessons.find((y) => y.id === id)!;
      x.focus = about.trim(); x.hardware = shell.hardware; x.planning = JSON.parse(JSON.stringify(shell.planning));
      if (x.portal) x.portal.environment = scratch ? "Scratch" : "MakeCode + micro:bit";
    });
    return id;
  };
  const open = (id: string) => navigate(`/studio/lessons/${id}?step=design`);

  // The suggestion, as a lesson: only activities that pass the Studio's checks go in. A part the co-author left out,
  // or got wrong, stays an empty part for the person to fill.
  const plan = run.state === "done" ? run.plan : undefined;
  const draft = React.useMemo(() => {
    if (!plan) return undefined;
    const withGoals: Lesson = { ...shell, focus: plan.summary || shell.focus, planning: { ...shell.planning!, goals: plan.goals.map(({ id, text }) => ({ id, text })) } };
    const left: { c: CheckedActivity; why: string }[] = [];
    const ok = plan.activities.filter((c) => { const b = blockers(withGoals, c); if (b.length) left.push({ c, why: b[0] }); return !b.length; }).map((c) => c.activity);
    const flow = ok.reduce<FlowActivity[]>((f, a) => placeInPhase([...f, a], a.id, a.phase!), []);
    return { l: { ...withGoals, flow, concepts: ideasOf(flow) } as Lesson, left };
  }, [plan, shell]);
  const accept = () => {
    if (!plan || !draft) return;
    const id = create();
    const list = (xs: string[]) => xs.map((text) => ({ text }));
    if (plan.summary) acceptLessonText(id, "focus", plan.summary, "Lesson summary", plan.from);
    acceptList(id, "goals", plan.goals.map(({ id: g, text }) => ({ id: g, text })), `Added ${plan.goals.length} goals`, plan.from);
    if (plan.outcomes.length) acceptList(id, "outcomes", list(plan.outcomes), "Added outcomes", plan.from);
    if (plan.prerequisites.length) acceptList(id, "prerequisites", list(plan.prerequisites), "Added prerequisites", plan.from);
    if (plan.materials.length) acceptList(id, "materials", list(plan.materials), "Added materials", plan.from);
    if (plan.prep.length) acceptList(id, "prep", list(plan.prep), "Added preparation notes", plan.from);
    acceptActivities(id, draft.l.flow!, `Filled in the lesson: ${draft.l.flow!.length} activities`, plan.from);
    upUpdate((dd) => { const x = dd.lessons.find((y) => y.id === id)!; x.concepts = ideasOf(x.flow ?? []); });
    open(id);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/studio" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Curriculum</Link>
      <PageTitle kicker="Lesson Studio" title="New lesson" sub="Name it, then fill in the three parts yourself or with AI." />
      <div ref={form} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <fieldset disabled={run.state === "busy"} className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <Field label="Lesson name"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rock Paper Scissors" className="h-11 text-[16px] font-medium" autoFocus /></Field>
            <Field label="What will students learn or make? (optional)"><Textarea rows={3} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="e.g. The micro:bit picks rock, paper or scissors, then keeps the score" /></Field>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Grade"><Input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. Grade 5" /></Field>
              <Field label="Minutes in a session"><Input type="number" min={10} max={Math.floor(240 / sessions)} value={per} onChange={(e) => setPer(e.target.value)} /></Field>
            </div>
            <div><p className="mb-1 text-[13px] font-medium">Sessions</p><Seg value={String(sessions)} onChange={(v) => { setSessions(Number(v)); setRun({ state: "idle" }); }} options={Array.from({ length: MAX_SESSIONS }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} /></div>
            <Field label="Stage"><select className={selectCls} value={stageId} onChange={(e) => setStageId(e.target.value)}>{stages.map((s) => <option key={s.id} value={s.id}>{s.title}{s.status === "implementing" ? " (being taught)" : ""}</option>)}</select></Field>
          </div>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Button onClick={ask} disabled={!name || run.state === "busy" || !status} className="bg-ai-600 text-white hover:bg-ai-700">{run.state === "busy" ? <Loader2 className="animate-spin" /> : <Sparkles />}{run.state === "done" ? "Try again with AI" : "Fill it in with AI"}</Button>
          <Button variant="secondary" onClick={() => open(create())} disabled={!name || run.state === "busy"}><PenLine />Build it myself</Button>
          <CoAuthorBadge />
          {!name && <span className="text-[12.5px] text-muted">Give the lesson a name to start.</span>}
        </div>
        {run.state === "busy" && <p role="status" className="mt-3 flex items-center gap-2 text-[13.5px] text-ai-700">{model ? "The AI model is filling in the parts. This can take a minute." : "Filling in the parts…"}<button onClick={stop} className="font-medium underline">Stop</button></p>}
        {run.state === "error" && (
          <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-[13.5px] text-red-900">
            <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{run.message}</p>
            <div className="mt-1 flex flex-wrap gap-2">{run.retryable && <Button size="sm" variant="ghost" onClick={ask}><RotateCcw />Try again</Button>}{model && <Button size="sm" variant="ghost" onClick={() => { setPreferSimulated(true); setRun({ state: "idle" }); }}>Use the built-in examples instead</Button>}</div>
          </div>
        )}
      </div>

      <div ref={result} className="mt-5 scroll-mt-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[17px] font-semibold">{draft ? "First version" : "Every lesson has these parts"}</h2>
          {plan && <SourceBadge from={plan.from} />}
          {draft && <PartsStatus l={draft.l} className="ms-auto" />}
        </div>
        {plan && draft && (
          <div className="mb-3 space-y-2 text-[13.5px]">
            {plan.summary && <p>{plan.summary}</p>}
            {[...plan.issues.map((i) => i.text), ...draft.left.map((x) => `“${x.c.activity.title || "An activity"}” was left out: ${x.why}`)].map((t) => <p key={t} className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-amber-950"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />{t}</p>)}
          </div>
        )}
        <LessonBoard l={draft?.l ?? shell} perSession={each || undefined}
          card={(a) => (
            <li><button onClick={() => setPreview(a.id)} className="w-full rounded-lg bg-surface p-2.5 text-start shadow-card ring-1 ring-line transition hover:ring-cb-green">
              {stepName(a) && <span className="block text-[11px] font-semibold text-sky-800">{stepName(a)}</span>}
              <span className="block text-[13.5px] font-semibold leading-snug">{a.title}</span><ActivityLine a={a} />
            </button></li>
          )} />
        {draft && plan && (
          <div className="sticky bottom-3 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur">
            <Button onClick={accept} disabled={!name}><Check />Use this and start editing</Button>
            <Button variant="secondary" onClick={() => setPreview(draft.l.flow![0]?.id ?? "")} disabled={!draft.l.flow!.length}><Eye />Try it as a student</Button>
            <Button variant="ghost" onClick={() => setRun({ state: "idle" })}>Discard</Button>
            <span className="text-[12.5px] text-muted">Check every activity before you publish: AI can be wrong.</span>
          </div>
        )}
      </div>

      {!draft && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">Or start from:
            <button onClick={() => setOther(other === "template" ? null : "template")} aria-expanded={other === "template"} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium", other === "template" ? "border-cb-impact bg-cb-mint/40 text-fg" : "border-line hover:text-fg")}><BookCopy className="size-4" />an existing lesson</button>
            <button onClick={() => setOther(other === "framework" ? null : "framework")} aria-expanded={other === "framework"} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium", other === "framework" ? "border-cb-impact bg-cb-mint/40 text-fg" : "border-line hover:text-fg")}><Waypoints className="size-4" />the competencies</button>
          </div>
          {other === "template" && <div className="mt-3"><FromLesson lessons={d.lessons} title={name} stageId={stageId} open={open} /></div>}
          {other === "framework" && <div className="mt-3"><FromFramework name={name} create={create} open={open} grades={stage.grades} /></div>}
        </div>
      )}
      {preview !== null && draft && <LessonPreview l={draft.l} startAt={preview || undefined} onClose={() => setPreview(null)} />}
    </div>
  );
}

function FromLesson({ lessons, title, stageId, open }: { lessons: Lesson[]; title: string; stageId: string; open: (id: string) => void }) {
  // A lesson with a runtime of its own (Dancing Ballerina) can't be copied as activities.
  const list = lessons.filter((x) => !x.experience);
  const [tpl, setTpl] = React.useState(list[0]?.id ?? "");
  const copy = () => {
    const src = list.find((x) => x.id === tpl)!;
    const id = createLesson(stageId, title);
    upUpdate((dd) => {
      const x = dd.lessons.find((y) => y.id === id)!;
      const c = JSON.parse(JSON.stringify({ plan: src.plan, flow: src.flow ?? [], student: src.student, planning: src.planning, concepts: src.concepts, competencies: src.competencies, hardware: src.hardware, strategies: src.strategies, strategyContent: src.strategyContent, sessionPlan: src.sessionPlan })) as Partial<Lesson>;
      // `moments` are the screens of the lesson's own runtime (Name Badge); a copy runs in the shared player.
      Object.assign(x, c, { focus: `Based on ${src.title}`, sessions: src.sessions, checkEnabled: src.checkEnabled, reflectEnabled: src.reflectEnabled, flow: c.flow!.map(({ moments: _m, ...a }) => ({ ...a, id: `${a.id}-${Date.now().toString(36)}`, modeStatus: "proposed", studentStatus: "proposed", screensStatus: "proposed" })) });
      if (x.student.en) x.student = { en: { ...x.student.en, title } };
    });
    open(id);
  };
  return (
    <Panel title="Copy an existing lesson" icon={<BookCopy />} sub="Its activities, content and plan, as a new draft with the name above.">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1"><Field label="Lesson to copy"><select className={selectCls} value={tpl} onChange={(e) => setTpl(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{x.title} (v{x.version})</option>)}</select></Field></div>
        <Button disabled={!title || !tpl} title={title ? undefined : "Name the new lesson first"} onClick={copy}><Check />Copy it</Button>
      </div>
    </Panel>
  );
}

function FromFramework({ name, create, open, grades }: { name: string; create: () => string; open: (id: string) => void; grades: number[] }) {
  const fw = useUpData().frameworks.find((f) => f.kind === "internal");
  const [comps, setComps] = React.useState<string[]>([]);
  if (!fw) return null;
  return (
    <Panel title="Start from competencies" icon={<Waypoints />} sub="The ones you pick become the lesson's first goals.">
      <div className="flex flex-wrap gap-1.5">{fw.competencies.map((c) => { const on = comps.includes(c.id); return <button key={c.id} onClick={() => setComps((cs) => (cs.includes(c.id) ? cs.filter((x) => x !== c.id) : [...cs, c.id]))} aria-pressed={on} title={c.strand} className={cn("rounded-full border px-2.5 py-1 text-start text-[12.5px]", on ? "border-cb-impact bg-cb-mint/40" : "border-line text-muted hover:text-fg")}>{c.text}</button>; })}</div>
      <Button className="mt-3" disabled={!name || !comps.length} title={name ? undefined : "Name the new lesson first"} onClick={() => {
        const id = create();
        upUpdate((dd) => { const x = dd.lessons.find((y) => y.id === id)!; x.competencies = comps; x.planning!.goals = comps.map((cid) => ({ id: newGoalId(), text: fw.competencies.find((c) => c.id === cid)!.text })); x.planning!.grade ??= grades.length ? `Grade ${grades.join("–")}` : undefined; });
        open(id);
      }}><Check />Create with these goals</Button>
    </Panel>
  );
}
