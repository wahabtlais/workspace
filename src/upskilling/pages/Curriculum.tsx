import * as React from "react";
import { Link, useLocation, useParams } from "react-router";
import { AlertTriangle, ArrowDown, ArrowUp, BookOpen, Check, CheckCircle2, ClipboardCheck, ChevronLeft, CircleDot, Eye, FileText, Languages, Layers, ListChecks, MessageSquare, Paperclip, Plus, Presentation, Rocket, Search, Sparkles, Trash2, Users, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { fmtDate, useT } from "../i18n";
import { INTERACTIVES } from "../interactives";
import { newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import { STUDENT_CONTENT } from "../content/student";
import { TODAY } from "../seed";
import type { InteractiveKey, Lang, Lesson, LessonFeedback, MCQ, StudentLesson, TranslationStatus } from "../types";
import { count, AIChip, AIDraftCard, AttentionList, AttentionRow, Empty, Field, FilterSelect, Kicker, PageTitle, Panel, Pill, SearchInput, Seg, useAIRun, type AIResult, type PillTone } from "../ui";
import { SlideDeck, StudentPreview, TeachingPlanView, SessionsView } from "./Shared";
import { StudioDashTop } from "./StudioDash";
import { LessonFlowEditor } from "../flowui";
import { StudentScreens } from "./StudentScreens";
import { ID_PREFIX, idsOf, newItemId } from "../content/items";
import { missingParts } from "../signature";
import { CheckBuilder, CompetencyPicker, FeedbackResponse, markEdited, pendingVersion, ResourcesTab, StatusPill, StrategyEditor, VersionWorkflow } from "./Studio";

const TR_TONE: Record<TranslationStatus, PillTone> = { published: "green", in_review: "blue", ai_draft: "ai", missing: "red" };
const TR_LABEL: Record<TranslationStatus, string> = { published: "Published", in_review: "In review", ai_draft: "AI draft · needs review", missing: "Missing" };

/* Consistency findings an AI check returns over the real Stage 1 plans. Every finding is a suggestion:
   the Curriculum Manager decides, and nothing in the source plan is changed automatically. */
interface Finding { id: string; lessonId?: string; severity: "fix" | "check" | "info"; title: string; detail: string }
const FINDINGS: Finding[] = [
  { id: "f1", lessonId: "l-classroom-buddy", severity: "check", title: "Two names for the same project", detail: "The lesson is titled “Classroom Buddy”, but the overview and Activity 3 say “Room Buddy”. Students and teachers may think these are different projects. Choose one name for the student-facing lesson." },
  { id: "f2", lessonId: "l-classroom-buddy", severity: "fix", title: "Typo in a sample-code link label", detail: "In the source document, Activity 2’s “Sample Code (conditionals)” label reads “makecode.microbit.o+rg/_A0uWL8WVsW99”. The link itself works; the visible text has a stray “+”." },
  { id: "f3", lessonId: "l-name-badge", severity: "check", title: "Outcome wording differs from the activity", detail: "Outcome 5 says “Design and program an Name Badge that shows emotions”. The activity shows a name and a smiley. Consider “a Name Badge that shows their name and an emotion icon” (and “a” instead of “an”)." },
  { id: "f4", lessonId: "l-step-counter", severity: "info", title: "Wrap-up has no guiding questions", detail: "Lessons 1, 2 and 4 give specific reflection questions; Lesson 3’s wrap-up is general. Suggested: “What did the steps variable store?” and “What happens to steps when you shake the micro:bit?”" },
  { id: "f5", lessonId: "l-classroom-buddy", severity: "info", title: "Fixed threshold vs. “adjust to the room”", detail: "Activity 2 notes that thresholds should match the room, but the code steps always use 20. A “threshold” variable would let students change it in one place." },
  { id: "f6", lessonId: "l-step-counter", severity: "info", title: "Session 1 timing (from teacher feedback)", detail: "Teachers report the X-O variables game takes ~20 minutes, so coding doesn’t start in session 1. Consider a suggested time for the game in the plan." },
];

const SIMPLER: Record<string, string> = {
  Input: "Input is anything you give to a computer: a button press, a touch, a shake.",
  Processor: "The processor is the computer’s brain. It reads your code and decides what to do.",
  Output: "Output is what the computer does back: lights, sounds, words, movement.",
  Sequencing: "Sequencing means order. The micro:bit does block 1, then block 2, then block 3.",
  Event: "An event is a “when” — when button A is pressed, do this.",
  Loop: "A loop means “do it again” — without writing the same blocks again.",
  Variable: "A variable is a labelled box. The label is its name; what’s inside is its value.",
  Accelerometer: "The accelerometer feels movement, like your inner ear when you spin or jump.",
  Conditional: "A conditional is an “if”: if it’s hot, do this; otherwise, do that.",
};
const ACTIVITIES: Record<string, string[]> = {
  "l-name-badge": ["Unplugged “human robot” (5 min): one student reads three instruction cards in order to a partner who acts them out. Swap the cards and see what changes: sequencing without a computer.", "Gallery walk: pairs leave their badge running on the desk; classmates press A and guess whose it is."],
  "l-emoji-story": ["Clap loop warm-up: “clap, clap, stomp” × 4. Ask how you would write it once and repeat it.", "Emoji charades: one pair shows only the icons, the class guesses the message before the countdown ends."],
  "l-step-counter": ["Score-keeper relay: groups keep a “score” variable on a mini whiteboard and update it after each round, saying the name and the new value aloud.", "Predict the steps: each student guesses their step count for 30 seconds of marching, then compares with the micro:bit."],
  "l-classroom-buddy": ["Human thermostat: one student is the DHT11 (reads a temperature card), one is the micro:bit (checks the rule), one is the fan (moves only if hot).", "Threshold debate: as a class, agree what temperature is “too hot” for your classroom and use it in the code."],
};
const EXTRA_Q: Record<string, string[]> = {
  "l-name-badge": ["What does the micro:bit do first when you press A? | The first block at the top* | The last block | A random block", "Which part shows the output? | The LED grid* | Button A | The USB port"],
  "l-emoji-story": ["You want the story to start when you shake the micro:bit. Which block? | on shake* | repeat 4 times | show string", "A loop is set to repeat 3 times. How many times does the note flash? | 3* | 1 | 100"],
  "l-step-counter": ["Why do we set steps to 0 in “on start”? | So counting starts from zero* | To switch on the LEDs | To make it shake", "You walk 10 steps of 65 cm. How far is that? | 650 cm* | 75 cm | 10 cm"],
  "l-classroom-buddy": ["The rule is temp > 25. It is 25°C. Which branch runs? | else* | then | both", "Which part creates movement? | The servo* | The DHT11 | The OLED"],
};

/* ------------------------------------------------------------------ */

export function StudioHome() {
  const d = useUpData();
  const ai = useAIRun();
  const [findings, setFindings] = React.useState<Finding[] | null>(null);
  const [resolved, setResolved] = React.useState<string[]>([]);
  const newFb = d.lessonFeedback.filter((f) => f.status === "new");
  const toReview = d.lessons.flatMap((l) => (["ar", "fr"] as const).filter((x) => l.translations[x] === "ai_draft" || l.translations[x] === "in_review").map((x) => ({ l, x })));
  // Where each lesson's next version stands: a lesson with a version in progress counts there; otherwise it is published.
  const stateOf = (l: Lesson): Lesson["status"] => pendingVersion(l)?.status ?? l.status;
  const PIPE: { key: Lesson["status"]; label: string }[] = [
    { key: "draft", label: "Draft" },
    { key: "in_review", label: "In review" },
    { key: "approved", label: "Approved" },
    { key: "published", label: "Published" },
  ];
  const waiting = d.lessons.filter((l) => ["in_review", "approved"].includes(pendingVersion(l)?.status ?? ""));
  const openComments = (l: Lesson) => (l.reviewComments ?? []).filter((c) => !c.resolved).length;
  // A lesson waiting for review says so once, with its comments.
  const comments = d.lessons.filter((l) => !waiting.includes(l)).map((l) => ({ l, n: openComments(l) })).filter((x) => x.n);
  const fbBy = d.lessons.map((l) => ({ l, n: newFb.filter((f) => f.lessonId === l.id).length })).filter((x) => x.n);
  const noFlow = d.lessons.filter((l) => !l.flow?.length && l.stageId !== "stage-pilot");
  return (
    <div>
      <StudioDashTop />

      <Panel title="Where every lesson is" icon={<Layers />} className="mb-5">
        <ol className="grid gap-3 md:grid-cols-4">
          {PIPE.map((p, i) => {
            const ls = d.lessons.filter((l) => stateOf(l) === p.key);
            return (
              <li key={p.key} className={cn("rounded-xl p-3", ["bg-slate-50", "bg-sky-50", "bg-emerald-50/70", "bg-cb-mint/40"][i])}>
                <div className="flex items-baseline justify-between"><p className="text-[13.5px] font-semibold">{p.label}</p><span className="font-mono text-[20px] font-bold">{ls.length}</span></div>
                <ul className="mt-2 space-y-1">{ls.slice(0, 5).map((l) => { const pv = pendingVersion(l); return (
                  <li key={l.id}><Link to={`/studio/lessons/${l.id}${p.key === "in_review" || p.key === "approved" ? "?step=review" : ""}`} className="block truncate rounded-lg bg-surface px-2 py-1 text-[12.5px] ring-1 ring-line hover:ring-cb-green">
                    <b>{l.title}</b> <span className="text-muted">v{(pv?.version ?? l.version).replace("-draft", "")}</span></Link></li>
                ); })}{ls.length > 5 && <li className="px-2 text-[11.5px] text-muted">+{ls.length - 5} more</li>}</ul>
              </li>
            );
          })}
        </ol>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <LessonLibrary stateOf={stateOf} />
        <div className="space-y-5">
          <Panel title="Needs your attention" bodyClass="px-3 py-2">
            <AttentionList>
            {waiting.map((l) => { const pv = pendingVersion(l)!; return <AttentionRow key={l.id} tone={pv.status === "approved" ? "green" : "amber"} icon={<Rocket />} title={`${pv.status === "approved" ? "Ready to publish" : "Review"}: ${l.title} v${pv.version.replace("-draft", "")}`} sub={openComments(l) ? `${openComments(l)} open comment${openComments(l) > 1 ? "s" : ""}` : undefined} to={`/studio/lessons/${l.id}?step=${pv.status === "approved" ? "publish" : "review"}`} />; })}
            {comments.map(({ l, n }) => <AttentionRow key={`c-${l.id}`} icon={<MessageSquare />} title={`To change: ${l.title}`} sub={`${n} open comment${n > 1 ? "s" : ""}`} to={`/studio/lessons/${l.id}?step=review`} />)}
            {fbBy.map(({ l, n }) => <AttentionRow key={`f-${l.id}`} icon={<Users />} title={`From classrooms: ${l.title}`} sub={`${n} new note${n > 1 ? "s" : ""}`} to={`/studio/lessons/${l.id}?step=review`} />)}
            {toReview.map(({ l, x }) => <AttentionRow key={`t-${l.id}-${x}`} tone="grey" icon={<Languages />} title={`${x === "ar" ? "Arabic" : "French"} translation to review: ${l.title}`} sub={TR_LABEL[l.translations[x]]} to="/studio/translations" />)}
            {noFlow.map((l) => <AttentionRow key={`n-${l.id}`} tone="grey" icon={<FileText />} title={`No activities yet: ${l.title}`} to={`/studio/lessons/${l.id}?step=design`} />)}
            </AttentionList>
          </Panel>
          <Panel title="Check the whole stage" sub="Scripted prototype assistant" icon={<Sparkles />}>
            {!findings ? (
              <div className="space-y-3">
                <AIChip busy={ai.busy === "scan"} onClick={() => ai.run("scan", () => ({ title: "", items: [] }), () => setFindings(FINDINGS))}><Search className="size-3.5" />Find gaps in Stage 1</AIChip>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[12px] text-ai-700">{findings.length - resolved.length} findings · suggestions only, the plans are unchanged</p>
                {findings.map((f) => (
                  <div key={f.id} className={cn("rounded-lg border p-3 transition", resolved.includes(f.id) ? "border-line opacity-50" : f.severity === "fix" ? "border-red-200 bg-red-50/50" : f.severity === "check" ? "border-amber-200 bg-amber-50/50" : "border-line bg-canvas")}>
                    <div className="flex items-start gap-2">
                      {f.severity === "fix" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" /> : <CircleDot className="mt-0.5 size-4 shrink-0 text-amber-600" />}
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold">{f.title}</p>
                        <p className="mt-0.5 text-[12px] text-muted">{f.detail}</p>
                        <div className="mt-2 flex gap-2">
                          {f.lessonId && <Link to={`/studio/lessons/${f.lessonId}`} className="text-[12px] font-medium text-cb-impact hover:underline">Open lesson</Link>}
                          <button onClick={() => setResolved((r) => (r.includes(f.id) ? r.filter((x) => x !== f.id) : [...r, f.id]))} className="text-[12px] font-medium text-muted hover:text-fg">{resolved.includes(f.id) ? "Reopen" : "Mark as handled"}</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

    </div>
  );
}

/** Every lesson, searchable and filterable by stage, grade and status, grouped by stage and unit. */
function LessonLibrary({ stateOf }: { stateOf: (l: Lesson) => Lesson["status"] }) {
  const d = useUpData();
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<"all" | Lesson["status"]>("all");
  const [stageId, setStageId] = React.useState("all");
  const [grade, setGrade] = React.useState("all");
  const stages = [d.stage, ...d.otherStages];
  const gradeOf = (l: Lesson) => l.planning?.grade ?? (stages.find((s) => s.id === l.stageId)?.grades.length ? `Grades ${stages.find((s) => s.id === l.stageId)!.grades.join("–")}` : "Pilot classes");
  const grades = [...new Set(stages.flatMap((s) => s.grades))].sort();
  const hit = (l: Lesson) => (status === "all" || stateOf(l) === status) && (stageId === "all" || l.stageId === stageId)
    && (grade === "all" || gradeOf(l).includes(grade))
    && (!q.trim() || [l.title, l.focus, ...l.concepts, ...(l.planning?.goals.map((g) => g.text) ?? [])].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  const shown = d.lessons.filter(hit);
  return (
    <Panel title="Lesson library" icon={<BookOpen />} sub={`${shown.length} of ${d.lessons.length} lessons`} bodyClass="p-0">
      <div className="flex flex-wrap gap-2 border-b border-line p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search title, concept or goal" className="min-w-[200px] flex-1" />
        <FilterSelect label="Stage" value={stageId} onChange={setStageId} options={[{ value: "all", label: "All stages" }, ...stages.map((s) => ({ value: s.id, label: s.title.split(":")[0] }))]} />
        <FilterSelect label="Grade" value={grade} onChange={setGrade} options={[{ value: "all", label: "All grades" }, ...grades.map((g) => ({ value: String(g), label: `Grade ${g}` }))]} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "draft", label: "Draft" }, { value: "in_review", label: "In review" }, { value: "approved", label: "Approved" }, { value: "published", label: "Published" }]} />
      </div>
      {!shown.length ? <div className="p-4"><Empty>No lesson matches. Clear a filter or search for another word.</Empty></div> : stages.map((st) => {
        const ls = shown.filter((l) => l.stageId === st.id);
        if (!ls.length) return null;
        return (
          <div key={st.id}>
            {st.parts.map((p) => {
              const pl = ls.filter((l) => l.partId === p.id).sort((a, b) => a.number - b.number);
              if (!pl.length) return null;
              return (
                <div key={p.id} className="border-b border-line last:border-0">
                  <p className="kicker bg-canvas px-4 py-2 text-muted">{p.title.startsWith(st.title.split(":")[0]) ? "" : `${st.title.split(":")[0]} · `}{p.title} · {p.kit}</p>
                  <ul className="divide-y divide-line">{pl.map((l) => {
                    return (
                      <li key={l.id}><Link to={`/studio/lessons/${l.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-cb-deep font-mono font-bold text-cb-green">{l.number}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold">{l.title}</span>
                          <span className="block text-[12px] text-muted">{gradeOf(l)}{l.concepts.length ? ` · ${l.concepts.join(", ")}` : ""}</span>
                        </span>
                        <span className="flex flex-wrap gap-1.5">
                          <StatusPill l={l} />
                        </span>
                      </Link></li>
                    );
                  })}</ul>
                </div>
              );
            })}
          </div>
        );
      })}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */

export function StudioLesson() {
  const { lessonId = "" } = useParams();
  const d = useUpData();
  const hash = useLocation().hash.slice(1);
  const l = d.lessons.find((x) => x.id === lessonId);
  if (!l) return <Empty>Lesson not found.</Empty>;
  const fb = d.lessonFeedback.filter((f) => f.lessonId === l.id);
  return (
    <div>
      <Link to="/studio" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Curriculum</Link>
      <PageTitle kicker={`${([d.stage, ...d.otherStages].find((s) => s.id === l.stageId)?.title ?? "").split(":")[0]} · Lesson ${l.number} · v${l.version}`} title={l.title} sub={l.focus}
        actions={<><StatusPill l={l} />{(["ar", "fr"] as const).map((x) => <Pill key={x} tone={TR_TONE[l.translations[x]]}>{x.toUpperCase()}: {TR_LABEL[l.translations[x]]}</Pill>)}</>} />
      <Tabs key={hash ? "flow" : "default"} defaultValue={hash ? "flow" : "student"}>
        <TabsList className="mb-5">
          <TabsTrigger value="plan"><span className="flex items-center gap-1.5"><FileText className="size-4" />Teaching plan</span></TabsTrigger>
          <TabsTrigger value="flow"><span className="flex items-center gap-1.5"><ClipboardCheck className="size-4" />Lesson flow ({l.flow?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="student"><span className="flex items-center gap-1.5"><Users className="size-4" />Student experience</span></TabsTrigger>
          <TabsTrigger value="slides"><span className="flex items-center gap-1.5"><Presentation className="size-4" />Slides</span></TabsTrigger>
          <TabsTrigger value="strategies"><span className="flex items-center gap-1.5"><Layers className="size-4" />Strategies ({l.strategies.length})</span></TabsTrigger>
          <TabsTrigger value="resources"><span className="flex items-center gap-1.5"><Paperclip className="size-4" />Resources ({l.resources.length})</span></TabsTrigger>
          <TabsTrigger value="translations"><span className="flex items-center gap-1.5"><Languages className="size-4" />Translations</span></TabsTrigger>
          <TabsTrigger value="publish"><span className="flex items-center gap-1.5"><Rocket className="size-4" />Review & publish</span></TabsTrigger>
          <TabsTrigger value="feedback"><span className="flex items-center gap-1.5"><MessageSquare className="size-4" />Feedback ({fb.length})</span></TabsTrigger>
        </TabsList>
        <TabsContent value="plan"><PlanTab l={l} /></TabsContent>
        <TabsContent value="flow"><LessonFlowEditor l={l} save={(flow, summary) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; x.flow = flow; markEdited(x, summary); })} /></TabsContent>
        <TabsContent value="student"><StudentTab l={l} /></TabsContent>
        <TabsContent value="slides"><SlideDeck l={l} /></TabsContent>
        <TabsContent value="strategies"><StrategyEditor l={l} /></TabsContent>
        <TabsContent value="resources"><ResourcesTab l={l} /></TabsContent>
        <TabsContent value="translations"><TranslationTab l={l} /></TabsContent>
        <TabsContent value="publish"><PublishTab l={l} /></TabsContent>
        <TabsContent value="feedback"><FeedbackList items={fb} /></TabsContent>
      </Tabs>
    </div>
  );
}

export function PlanTab({ l }: { l: Lesson }) {
  const [edit, setEdit] = React.useState(false);
  const [overview, setOverview] = React.useState(l.plan.overview);
  const [outcomes, setOutcomes] = React.useState(l.plan.outcomes.join("\n"));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-4 py-3 text-[13px] text-muted">
        <span>{l.source === "Created in studio" ? "Created in the studio." : l.source === "Prototype draft" ? "Draft from the Scratch live-coding prototype. No approved teaching plan yet: the plan below is built from the lesson flow." : "Source: Tech Sprouts “Digital Tech_Intro (26/27)” lesson plan. Text is kept as written."} Edits create a new version for review.</span>
        <Button size="sm" variant={edit ? "primary" : "secondary"} onClick={() => { if (edit) { upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; x.plan.overview = overview; x.plan.outcomes = outcomes.split("\n").map((s) => s.trim()).filter(Boolean); markEdited(x, "Overview and outcomes edited"); }); notify("Saved in a new version", "Submit it for review under Review & publish."); } setEdit(!edit); }}>{edit ? <><Check />Save</> : "Edit overview & outcomes"}</Button>
      </div>
      {edit && (
        <Panel title="Editing">
          <div className="space-y-3"><Field label="Overview"><Textarea rows={4} value={overview} onChange={(e) => setOverview(e.target.value)} /></Field><Field label="Learning outcomes (one per line)"><Textarea rows={6} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} /></Field></div>
        </Panel>
      )}
      <CompetencyPicker l={l} />
      <SessionsView l={l} />
      <TeachingPlanView l={l} />
    </div>
  );
}

/* ---------------- Student experience + assistant ---------------- */

export function StudentTab({ l }: { l: Lesson }) {
  const c = l.student.en!;
  const mapped = !!l.portal && !!l.flow?.length;
  const [view, setView] = React.useState<"screens" | "edit" | "preview">(mapped ? "screens" : "edit");
  const updC = (fn: (s: StudentLesson) => void) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; fn(x.student.en!); markEdited(x, "Student experience edited"); });
  /* Add, remove or reorder key ideas and build steps. Each item keeps its stable id, so activity screens and
     students' ticked steps stay attached to the same item. Translations line up by position, so they move too. */
  const restructure = (kind: "concepts" | "steps", op: "up" | "down" | "remove" | "add", i: number) => upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === l.id)!;
    const en = x.student.en!;
    const ids = idsOf(en, kind);
    const removed = op === "remove" ? ids[i] : undefined;
    const apply = <T,>(arr: T[] | undefined, blank: T) => {
      if (!arr) return;
      const j = op === "up" ? i - 1 : i + 1;
      if (op === "add") arr.push(blank);
      else if (op === "remove") { if (i < arr.length) arr.splice(i, 1); }
      else if (j >= 0 && j < arr.length && i < arr.length) [arr[i], arr[j]] = [arr[j], arr[i]];
    };
    for (const lang of ["en", "ar", "fr"] as const) {
      const sl = x.student[lang];
      if (!sl) continue;
      if (kind === "concepts") apply(sl.understand.concepts, { name: lang === "en" ? "New key idea" : "", idea: "", example: "", ...(lang === "en" ? { id: newItemId(ID_PREFIX[l.id] ?? l.id, "concepts") } : {}) });
      else apply(sl.build.steps, lang === "en" ? "New step" : "");
    }
    if (kind === "steps") { en.build.stepIds = ids; apply(en.build.stepIds, newItemId(ID_PREFIX[l.id] ?? l.id, "steps")); }
    if (removed) x.flow?.forEach((a) => a.screens?.forEach((sc) => { if (sc.kind === kind && sc.items) sc.items = sc.items.filter((id) => id !== removed); }));
    if (op === "add") for (const lang of ["ar", "fr"] as const) if (x.translations[lang] === "published") x.translations[lang] = "in_review";
    markEdited(x, op === "add" ? `${kind === "steps" ? "Build step" : "Key idea"} added` : op === "remove" ? `${kind === "steps" ? "Build step" : "Key idea"} removed` : `${kind === "steps" ? "Build steps" : "Key ideas"} reordered`);
  });
  const itemTools = (kind: "concepts" | "steps", i: number, n: number) => (
    <span className="flex shrink-0 items-start gap-0.5">
      <button disabled={i === 0} onClick={() => restructure(kind, "up", i)} className="rounded p-1 text-muted hover:bg-canvas disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
      <button disabled={i === n - 1} onClick={() => restructure(kind, "down", i)} className="rounded p-1 text-muted hover:bg-canvas disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
      <button onClick={() => restructure(kind, "remove", i)} className="rounded p-1 text-muted hover:text-red-700" aria-label="Remove"><Trash2 className="size-3.5" /></button>
    </span>
  );
  return (
    <div className={cn("grid gap-5", view !== "screens" && "xl:grid-cols-[1fr_340px]")}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Seg value={view} onChange={setView} options={[...(mapped ? [{ value: "screens" as const, label: "By activity" }] : []), { value: "edit", label: "Edit content" }, { value: "preview", label: <span className="flex items-center gap-1.5"><Eye className="size-4" />Student preview</span> }]} />
          <p className="text-[12px] text-muted">English is the source. Translations follow in the Translations tab.</p>
        </div>
        {view === "screens" ? <StudentScreens l={l} /> : view === "preview" ? <StudentPreview l={l} /> : (
          <>
            <Panel title="1 · Discover" sub="The real-world problem or story behind the project">
              <div className="space-y-3">
                <Field label="Hook"><Input value={c.discover.hook} onChange={(e) => updC((s) => { s.discover.hook = e.target.value; })} /></Field>
                <div className="grid gap-2">{c.discover.story.map((st, i) => <div key={i} className="flex gap-2"><Input value={st.emoji} className="w-14 text-center" onChange={(e) => updC((s) => { s.discover.story[i].emoji = e.target.value; })} /><Input value={st.text} onChange={(e) => updC((s) => { s.discover.story[i].text = e.target.value; })} /></div>)}</div>
                <Field label="Question to think about"><Input value={c.discover.question} onChange={(e) => updC((s) => { s.discover.question = e.target.value; })} /></Field>
              </div>
            </Panel>
            <Panel title="2 · Understand" sub="Concepts explored through interaction, prediction and experiment">
              <div className="space-y-3">
                {c.understand.concepts.map((k, i) => (
                  <div key={k.id ?? i} className="grid gap-2 rounded-lg border border-line p-3 md:grid-cols-[160px_1fr_auto]">
                    <Input value={k.name} onChange={(e) => updC((s) => { s.understand.concepts[i].name = e.target.value; })} className="font-semibold" />
                    <div className="space-y-2"><Textarea rows={2} value={k.idea} onChange={(e) => updC((s) => { s.understand.concepts[i].idea = e.target.value; })} /><Input value={k.example} onChange={(e) => updC((s) => { s.understand.concepts[i].example = e.target.value; })} /></div>
                    {itemTools("concepts", i, c.understand.concepts.length)}
                  </div>
                ))}
                <Button size="sm" variant="secondary" onClick={() => restructure("concepts", "add", 0)}><Plus />Add key idea</Button>
                <div>
                  <p className="mb-1.5 text-[13px] font-medium">Interactive explorations</p>
                  <div className="flex flex-wrap gap-1.5">{(Object.keys(INTERACTIVES) as InteractiveKey[]).map((k) => { const on = c.understand.interactives.includes(k) || c.discover.interactive === k; return <button key={k} onClick={() => updC((s) => { s.understand.interactives = on ? s.understand.interactives.filter((x) => x !== k) : [...s.understand.interactives, k]; })} className={cn("rounded-full border px-2.5 py-1 text-[12px]", on ? "border-cb-impact bg-cb-mint/50 text-cb-deep" : "border-line text-muted hover:bg-canvas")}>{on && <Check className="me-1 inline size-3" />}{INTERACTIVES[k].label}</button>; })}</div>
                </div>
              </div>
            </Panel>
            <Panel title="3 · Build" sub="Practical project with MakeCode / Scratch links">
              <div className="space-y-2">
                <Field label="Project"><Input value={c.build.project} onChange={(e) => updC((s) => { s.build.project = e.target.value; })} /></Field>
                <p className="text-[13px] font-medium">Steps</p>
                {c.build.steps.map((st, i) => <div key={c.build.stepIds?.[i] ?? i} className="flex gap-2"><span className="mt-2 w-5 font-mono text-[13px] text-cb-impact">{i + 1}</span><Textarea rows={1} value={st} onChange={(e) => updC((s) => { s.build.steps[i] = e.target.value; })} />{itemTools("steps", i, c.build.steps.length)}</div>)}
                <Button size="sm" variant="secondary" onClick={() => restructure("steps", "add", 0)}><Plus />Add step</Button>
                <p className="text-[11.5px] text-subtle">Steps and key ideas keep their identity when moved, so the activities that show them and students' ticks follow them. New items need translating.</p>
                <p className="pt-2 text-[13px] font-medium">Links</p>
                <ul className="space-y-1 text-[13px]">{c.build.links.map((k) => <li key={k.url} className="flex gap-2"><Pill tone={k.kind === "makecode" ? "mint" : "grey"}>{k.kind}</Pill><a href={k.url} target="_blank" rel="noreferrer" className="truncate text-cb-impact hover:underline">{k.label}</a></li>)}</ul>
              </div>
            </Panel>
            <CheckBuilder l={l} />
          </>
        )}
      </div>
      {view !== "screens" && <Assistant l={l} />}
    </div>
  );
}

function Assistant({ l }: { l: Lesson }) {
  const ai = useAIRun();
  const [res, setRes] = React.useState<{ kind: string; r: AIResult } | null>(null);
  const [concept, setConcept] = React.useState(l.student.en!.understand.concepts[0]?.name ?? "");
  const c = l.student.en!;
  const findings = FINDINGS.filter((f) => f.lessonId === l.id);
  const actions: { k: string; label: string; icon: React.ReactNode; run: () => AIResult }[] = [
    { k: "simplify", label: "Explain a concept more simply", icon: <Wand2 className="size-3.5" />, run: () => ({ title: `Simpler explanation: ${concept}`, items: [SIMPLER[concept] ?? SIMPLER[Object.keys(SIMPLER).find((k) => concept.toLowerCase().includes(k.toLowerCase())) ?? ""] ?? `${concept}: ${c.understand.concepts.find((k) => k.name === concept)?.idea.split(".")[0]}. Think of it like something you use every day.`], note: "Grade 5–6 reading level. Replaces the concept’s explanation if you accept." }) },
    { k: "activity", label: "Suggest activities & examples", icon: <Sparkles className="size-3.5" />, run: () => ({ title: "Activity ideas", items: ACTIVITIES[l.id] ?? [], note: "Fits the lesson’s outcomes. Accepted ideas are added to the student’s challenge as an option." }) },
    { k: "questions", label: "Suggest knowledge-check questions", icon: <ListChecks className="size-3.5" />, run: () => ({ title: "Knowledge-check questions", items: EXTRA_Q[l.id] ?? [], note: "Format: question | options (the correct one ends with *). Edit before adding." }) },
    { k: "gaps", label: "Check this lesson for gaps", icon: <Search className="size-3.5" />, run: () => ({ title: "Gaps & inconsistencies", items: findings.length ? findings.map((f) => `${f.title}: ${f.detail}`) : ["No inconsistencies found between outcomes, activities and student content."], note: "Suggestions only. Nothing has been changed." }) },
  ];
  const accept = (items: string[]) => {
    if (!res) return;
    if (res.kind === "simplify") upUpdate((d) => { const k = d.lessons.find((y) => y.id === l.id)!.student.en!.understand.concepts.find((x) => x.name === concept); if (k) k.idea = items[0]; });
    if (res.kind === "activity") upUpdate((d) => { const s = d.lessons.find((y) => y.id === l.id)!.student.en!; s.build.challenge = [s.build.challenge, ...items].filter(Boolean).join(" Or: "); });
    if (res.kind === "questions") upUpdate((d) => {
      const s = d.lessons.find((y) => y.id === l.id)!.student.en!;
      const qs: MCQ[] = items.map((line) => { const [q, ...opts] = line.split("|").map((x) => x.trim()); const answer = Math.max(0, opts.findIndex((o) => o.endsWith("*"))); return { q, options: opts.map((o) => o.replace(/\*$/, "")), answer, explain: "" }; }).filter((q) => q.q && q.options.length > 1);
      s.check = [...(s.check ?? []), ...qs];
    });
    if (res.kind !== "gaps") { upUpdate((d) => { d.aiDrafts.push({ id: newId("ai"), lessonId: l.id, kind: res.kind, title: res.r.title, body: items, status: "accepted", at: TODAY }); }); notify("Added to the lesson after your review", "Translations are marked for update."); }
    setRes(null);
  };
  return (
    <div className="space-y-3 xl:sticky xl:top-6 xl:self-start">
      <div className="rounded-xl border border-ai-200 bg-ai-50/40 p-4">
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ai-700"><Sparkles className="size-4" />Assistant</p>
        <p className="mt-0.5 text-[12px] text-muted">Helps with drafting. Everything stays editable and needs your approval.</p>
        <label className="mt-3 block text-[12px] text-muted">Concept<select value={concept} onChange={(e) => setConcept(e.target.value)} className="mt-0.5 h-8 w-full rounded-md border border-line bg-white px-2 text-[13px] text-fg">{c.understand.concepts.map((k) => <option key={k.name}>{k.name}</option>)}</select></label>
        <div className="mt-3 flex flex-col gap-2">{actions.map((a) => <AIChip key={a.k} busy={ai.busy === a.k} onClick={() => ai.run(a.k, a.run, (r) => setRes({ kind: a.k, r }))} className="justify-start">{a.label}</AIChip>)}</div>
      </div>
      {res && <AIDraftCard result={res.r} onAccept={accept} onDiscard={() => setRes(null)} acceptLabel={res.kind === "gaps" ? "Noted" : "Review done, add"} />}
    </div>
  );
}

/* ---------------- Translations ---------------- */

export function TranslationTab({ l }: { l: Lesson }) {
  const [lang, setLang] = React.useState<Exclude<Lang, "en">>(l.translations.fr === "ai_draft" ? "fr" : "ar");
  const ai = useAIRun();
  const status = l.translations[lang];
  const tr = l.student[lang] ?? (status === "ai_draft" ? STUDENT_CONTENT[lang][l.id] : undefined);
  const en = l.student.en!;
  const ensure = () => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; if (!x.student[lang]) x.student[lang] = structuredClone(STUDENT_CONTENT[lang][l.id]); });
  const set = (fn: (s: StudentLesson) => void) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; if (!x.student[lang]) x.student[lang] = structuredClone(STUDENT_CONTENT[lang][l.id]); fn(x.student[lang]!); if (x.translations[lang] === "published") x.translations[lang] = "in_review"; });
  const setStatus = (s: TranslationStatus, msg: string) => { ensure(); upUpdate((d) => { d.lessons.find((y) => y.id === l.id)!.translations[lang] = s; }); notify(msg); };
  const rows: { label: string; en: string; get: (s: StudentLesson) => string; put: (s: StudentLesson, v: string) => void }[] = [
    { label: "Title", en: en.title, get: (s) => s.title, put: (s, v) => { s.title = v; } },
    { label: "Tagline", en: en.tagline, get: (s) => s.tagline, put: (s, v) => { s.tagline = v; } },
    { label: "Discover · hook", en: en.discover.hook, get: (s) => s.discover.hook, put: (s, v) => { s.discover.hook = v; } },
    { label: "Discover · question", en: en.discover.question, get: (s) => s.discover.question, put: (s, v) => { s.discover.question = v; } },
    ...en.understand.concepts.map((k, i) => ({ label: `Concept · ${k.name}`, en: k.idea, get: (s: StudentLesson) => s.understand.concepts[i]?.idea ?? "", put: (s: StudentLesson, v: string) => { s.understand.concepts[i].idea = v; } })),
    ...en.build.steps.map((st, i) => ({ label: `Build · step ${i + 1}`, en: st, get: (s: StudentLesson) => s.build.steps[i] ?? "", put: (s: StudentLesson, v: string) => { s.build.steps[i] = v; } })),
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Seg value={lang} onChange={setLang} options={[{ value: "ar", label: "العربية (AR)" }, { value: "fr", label: "Français (FR)" }]} />
        <Pill tone={TR_TONE[status]}>{TR_LABEL[status]}</Pill>
        <span className="ms-auto flex flex-wrap gap-2">
          {status === "missing" && <AIChip busy={ai.busy === "tr"} onClick={() => ai.run("tr", () => ({ title: "", items: [] }), () => setStatus("ai_draft", "AI translation drafted. Review it before publishing."))}>Draft translation with AI</AIChip>}
          {(status === "ai_draft" || status === "in_review") && <Button onClick={() => setStatus("published", `${lang === "ar" ? "Arabic" : "French"} translation published. Students now see it.`)}><Check />Approve & publish</Button>}
          {status === "ai_draft" && <Button variant="secondary" onClick={() => setStatus("in_review", "Sent to a native-speaking reviewer")}>Send to reviewer</Button>}
        </span>
      </div>
      {status === "ai_draft" && <p className="rounded-xl border border-ai-200 bg-ai-50 px-4 py-3 text-[13px] text-ai-700"><Sparkles className="me-1 inline size-4" />This translation was drafted with AI and has not been reviewed. Students keep seeing English until it is approved. Edit any line below.</p>}
      {tr ? (
        <Panel bodyClass="p-0">
          <div className="grid grid-cols-[140px_1fr_1fr] border-b border-line bg-canvas text-[12px] font-medium text-muted"><span className="px-4 py-2">Field</span><span className="px-4 py-2">English (source)</span><span className="px-4 py-2">{lang === "ar" ? "العربية" : "Français"}</span></div>
          <div className="divide-y divide-line">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[140px_1fr_1fr] items-start">
                <span className="px-4 py-3 text-[12px] font-medium text-muted">{r.label}</span>
                <p className="px-4 py-3 text-[13px]">{r.en}</p>
                <div className="px-3 py-2"><Textarea rows={2} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} value={r.get(tr)} onChange={(e) => set((s) => r.put(s, e.target.value))} className={cn("text-[13px]", lang === "ar" && "font-[family-name:var(--font-arabic)]")} /></div>
              </div>
            ))}
          </div>
        </Panel>
      ) : <Empty>No translation yet.</Empty>}
      <p className="text-[12px] text-muted">Interactive labels and buttons are translated in the platform’s interface strings. MakeCode block names stay in English, as they appear in the editor.</p>
    </div>
  );
}

/* ---------------- Review & publish ---------------- */

export function PublishTab({ l }: { l: Lesson }) {
  const d = useUpData();
  // A lesson in a pilot stage can be released incomplete (as its first release was): gaps are shown, not blocking.
  const pilot = d.otherStages.some((st) => st.pilot && st.id === l.stageId);
  // A lesson written in the Studio is its activities: teachers and students get those on screen, in English. Slides
  // and translations can follow, so they don't hold back its first release.
  const studioMade = l.source === "Created in studio" && !!l.flow?.length;
  const missing = missingParts(l);
  const checks: { ok: boolean; t: string; soft?: boolean; pilot?: boolean; note?: string }[] = [
    ...(l.experience ? [] : [{ ok: !missing.length, t: missing.length ? `Learn together, Make it, Look back: ${missing.map((m) => m.text).join(" ")}` : `Learn together, Make it, Look back: every part is filled in${l.sessions > 1 ? ", in every session" : ""}` }]),
    { ok: !!(l.plan.overview || (studioMade && l.focus)) && l.plan.outcomes.length > 0, t: "Teaching plan: overview and outcomes" },
    { ok: l.sessionPlan.length === l.sessions, t: `Session split matches ${l.sessions} session${l.sessions === 1 ? "" : "s"}` },
    l.experience ? { ok: true, t: "Student experience: lesson content (questions, steps, challenge)" } : { ok: !!l.student.en, t: "Student experience in English (Discover · Understand · Build)" },
    { ok: l.slides.length > 0, t: `Class slides (${l.slides.length})`, ...(studioMade ? { soft: true, note: "optional: the activities are the lesson" } : {}) },
    { ok: l.strategies.length > 0, t: "At least one teaching strategy selected", soft: true, note: "optional" },
    { ok: l.competencies.length > 0, t: "Mapped to framework competencies", soft: true, note: "optional" },
    { ok: l.translations.ar === "published", t: "Arabic translation reviewed", ...(studioMade ? { soft: true } : {}) },
    { ok: l.translations.fr === "published", t: "French translation reviewed", soft: true },
    { ok: !FINDINGS.some((f) => f.lessonId === l.id && f.severity === "fix"), t: "No blocking issues from the consistency check", soft: true },
  ].map((c, i) => (pilot && !c.ok && !c.soft && (i > 0 || !!l.experience) ? { ...c, soft: true, pilot: true } : c));
  const blocking = checks.filter((c) => !c.ok && !c.soft);
  // What doesn't hold a release back is folded away, so a ready lesson looks ready.
  const extras = checks.filter((c) => !c.ok && c.soft && !c.pilot);
  const row = (c: (typeof checks)[number]) => <li key={c.t} className="flex items-start gap-2 text-[14px]">{c.ok ? <CheckCircle2 className="mt-0.5 size-4 text-cb-impact" /> : <AlertTriangle className={cn("mt-0.5 size-4", c.soft ? "text-amber-500" : "text-red-600")} />}<span className={cn(!c.ok && !c.soft && "font-medium text-red-800")}>{c.t}{!c.ok && c.soft && <span className="text-muted">{c.pilot ? " (pilot release: can publish, needed before the full programme)" : c.note ? ` (${c.note})` : " (can publish; students fall back to English)"}</span>}</span></li>;
  const accepted = d.aiDrafts.filter((a) => a.lessonId === l.id);
  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Panel title="Ready to publish?" icon={<ListChecks />}>
        <ul className="space-y-2">{checks.filter((c) => c.ok || !c.soft || c.pilot).map(row)}</ul>
        {extras.length > 0 && <details className="mt-3 text-[13.5px]"><summary className="cursor-pointer font-medium text-cb-impact">{count(extras.length, "optional extra")} to add later</summary><ul className="mt-2 space-y-2">{extras.map(row)}</ul></details>}
        <VersionWorkflow l={l} blocked={blocking.length > 0} />
      </Panel>
      <Panel title="What changed in this version" icon={<FileText />}>
        {l.status === "published" && !accepted.length ? <Empty>No pending changes.</Empty> : (
          <ul className="space-y-2 text-[13px]">
            {l.id === "l-classroom-buddy" && ["Split into 3 sessions following Activities 1–3", "Student experience: Discover story, conditional simulation, step-by-step build per session", "Arabic translation reviewed; French drafted with AI"].map((x) => <li key={x}>• {x}</li>)}
            {accepted.map((a) => <li key={a.id} className="flex gap-1.5"><Sparkles className="mt-0.5 size-3.5 text-ai-500" />{a.title} <span className="text-muted">(AI-assisted, reviewed)</span></li>)}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/* ---------------- Feedback ---------------- */

export function FeedbackList({ items }: { items: LessonFeedback[] }) {
  const lk = useUpLookup();
  const { lang } = useT();
  if (!items.length) return <Empty>No feedback yet.</Empty>;
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <div key={f.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-line bg-surface p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-muted">{lk.staffName(f.from)} · {f.role === "sum" ? "School Upskilling Manager" : f.role}{f.category ? ` · ${f.category}` : ""} · {fmtDate(f.date, lang)} · <Link to={`/studio/lessons/${f.lessonId}`} className="text-cb-impact hover:underline">{lk.lesson(f.lessonId).title}</Link></p>
            <p className="mt-1 whitespace-pre-line text-[14px]">{f.text}</p>
            {f.evidence && <p className="mt-0.5 text-[12px] text-muted">Evidence: {f.evidence}</p>}
            <FeedbackResponse f={f} />
          </div>
          <Seg value={f.status} onChange={(s) => upUpdate((d) => { d.lessonFeedback.find((x) => x.id === f.id)!.status = s; })} options={[{ value: "new", label: "New" }, { value: "planned", label: "Planned" }, { value: "done", label: "Done" }]} />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function StudioTranslations() {
  const d = useUpData();
  return (
    <div>
      <PageTitle title="Translations" sub="Student-facing content in Arabic and French. English is the source. Untranslated or unreviewed lessons fall back to English for students." />
      <Panel bodyClass="p-0">
        <table className="w-full text-[14px]">
          <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Lesson</th><th className="px-4 py-2 text-start font-medium">English</th><th className="px-4 py-2 text-start font-medium">العربية</th><th className="px-4 py-2 text-start font-medium">Français</th><th /></tr></thead>
          <tbody className="divide-y divide-line">
            {d.lessons.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-medium">L{l.number} · {l.title}</td>
                <td className="px-4 py-3"><Pill tone="green">Source</Pill></td>
                {(["ar", "fr"] as const).map((x) => <td key={x} className="px-4 py-3"><Pill tone={TR_TONE[l.translations[x]]}>{TR_LABEL[l.translations[x]]}</Pill></td>)}
                <td className="px-4 py-3 text-end"><Button size="sm" variant="secondary" asChild><Link to={`/studio/lessons/${l.id}`}>Open</Link></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-[12px] text-muted">Tip: open a lesson → Translations tab to compare side by side, edit, and approve.</p>
    </div>
  );
}

export function StudioInsights() {
  const d = useUpData();
  const lk = useUpLookup();
  const stats = d.lessons.map((l) => {
    const ps = d.progress.filter((p) => p.lessonId === l.id);
    const done = ps.filter((p) => p.stage === "done");
    const nQ = l.student.en?.check?.length ?? 0;
    const avg = done.filter((p) => p.checkScore !== undefined).reduce((a, p) => a + (p.checkScore ?? 0), 0) / Math.max(1, done.filter((p) => p.checkScore !== undefined).length);
    const stuck = ps.filter((p) => p.stage !== "done");
    return { l, started: ps.length, done: done.length, avg: nQ ? Math.round((avg / nQ) * 100) : null, stuck };
  });
  const reflections = d.progress.filter((p) => p.reflection).slice(0, 5);
  return (
    <div>
      <PageTitle title="Feedback & insights" sub="What teachers, trainers and students are telling us about each lesson: the curriculum improvement loop." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <Panel title="Student signals per lesson" sub="From lesson progress and optional knowledge checks" icon={<Users />}>
          <div className="space-y-4">
            {stats.map((s) => (
              <div key={s.l.id}>
                <div className="flex items-baseline justify-between"><Link to={`/studio/lessons/${s.l.id}`} className="text-[14px] font-medium hover:underline">L{s.l.number} · {s.l.title}</Link><span className="text-[12px] text-muted">{s.done}/{s.started} finished{s.avg !== null && s.done ? ` · check ${s.avg}%` : ""}</span></div>
                <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-slate-100">{s.started > 0 && <><div className="bg-cb-green" style={{ width: `${(s.done / s.started) * 100}%` }} /><div className="bg-amber-300" style={{ width: `${(s.stuck.length / s.started) * 100}%` }} /></>}</div>
                {s.stuck.length > 0 && <p className="mt-1 text-[12px] text-amber-800">{s.stuck.length} students still in {[...new Set(s.stuck.map((p) => p.stage))].join(" / ")}</p>}
                {s.started === 0 && <p className="mt-1 text-[12px] text-muted">Not taught yet.</p>}
              </div>
            ))}
          </div>
          {reflections.length > 0 && <div className="mt-5 border-t border-line pt-4"><Kicker>Recent student reflections</Kicker>{reflections.map((r) => <p key={r.studentId + r.lessonId} className="mt-2 text-[13px] italic">“{r.reflection}” <span className="not-italic text-muted">· {lk.lesson(r.lessonId).title}</span></p>)}</div>}
        </Panel>
        <Panel title="From teachers, trainers and School Upskilling" sub="Respond to close the loop. The sender sees your response." icon={<MessageSquare />} action={<Button size="sm" variant="ghost" asChild><Link to="/studio/assessments">Assessment results</Link></Button>}><FeedbackList items={[...d.lessonFeedback].sort((a, b) => b.date.localeCompare(a.date))} /></Panel>
      </div>
    </div>
  );
}
