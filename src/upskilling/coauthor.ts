import type { AiProvenance, ExperienceType, FlowActivity, Interaction, InteractionType, Lesson, Phase, TeachingMode } from "./types";
import { FORMAT_DEFS, FORMAT_INFO } from "./activityFormats";
import { EXPERIENCE_INFO, EXPERIENCES, MODES } from "./flowui";
import { BEATS, missingBeats, PHASES, phaseOf } from "./phases";
import { PLAN_LIMITS } from "./coauthorPlanContract";
import { PROJECTS } from "./content/projects";
import { sessionCount } from "./signature";
import { validateLesson, type Finding } from "./lessonValidation";
import { conceptFor, conceptsIn, HARD, improveInstruction, newGoalId, reviewLesson, teacherGuidance, type ConceptCard } from "./studioAI";

/* Lesson Studio co-author.

   Three layers, so a real AI provider can replace the scripted one without touching the Studio:
   1. CoAuthorProvider: produces raw suggestions. Its output is treated like a model's: untrusted data.
   2. The checks below: every suggestion is rebuilt from an allowlist of the lesson model's own fields and the
      registered activity formats, then run through the Studio's deterministic lesson checks. Nothing a provider
      returns is executed or rendered as markup, and it can't name components or formats the Studio doesn't have.
   3. coauthorApply.ts: accepting writes the draft with provenance and an undo record. Rejecting changes nothing.

   The scripted provider (rules and a small library of age-appropriate examples) is labelled as a simulated suggestion
   everywhere it appears and never claims sources, evidence or a model. Lesson planning can also use an AI model
   through the server (coauthorRemote.ts); its plans pass through the same checks, and say where they came from. */

export const SIMULATED = "Simulated suggestion";
export const SIMULATED_NOTE = "Prototype: no AI model is connected. Suggestions come from built-in rules and a small library of examples. Check everything before you use it.";

/* ================================================================== */
/* Requests and raw (untrusted) results */

export type FormatChoice = InteractionType | "auto" | "none";
export interface ActivityRequest { phase: Phase; goalId?: string; idea: string; format: FormatChoice }
export interface LessonBrief { topic: string; grade: string; age: string; minutes: number; sessions?: number; context: string; goals: string[]; outcomes: string[]; prerequisites: string[]; materials: string[]; constraints: string }
export type ImproveAction = "simplify" | "age" | "clearer" | "engaging" | "shorten" | "example" | "question";
export interface ImproveRequest { text: string; action: ImproveAction; audience: "student" | "teacher"; topic: string; grade?: string }
export interface QuestionText { prompt: string; options: string[]; answer: number; explain: string }

/** What a provider returns for an activity: any shape. Checked by `checkActivity` before anyone can accept it. */
export type RawActivity = Record<string, unknown>;
export interface RawPlan { title?: unknown; summary?: unknown; goals?: unknown; outcomes?: unknown; prerequisites?: unknown; materials?: unknown; prep?: unknown; rationale?: unknown; phases?: unknown; activities?: unknown }
/** A plan from a provider: the raw (untrusted) plan, where it came from, and anything the provider's own checks noted. */
export interface PlanResult { raw: RawPlan; from: AiProvenance; warnings: string[] }

export interface CoAuthorProvider {
  /** Short, honest label shown with every result. */
  label: string;
  draftActivity(l: Lesson, req: ActivityRequest): Promise<RawActivity>;
  planLesson(l: Lesson, brief: LessonBrief, signal?: AbortSignal): Promise<PlanResult>;
  improveText(req: ImproveRequest): Promise<{ text: string; notes: string[] }>;
  improveQuestion(q: QuestionText, grade?: string): Promise<QuestionText & { notes: string[] }>;
  /** A first version of an activity's teacher guidance, from the activity and lesson (for an empty field). */
  draftGuidance(l: Lesson, a: FlowActivity): Promise<{ text: string; notes: string[] }>;
  reviewLesson(l: Lesson): Promise<ReviewNote[]>;
}

/* ================================================================== */
/* Checking suggestions */

export interface CoIssue { level: "fix" | "check"; text: string }

const tags = /<[^>]*>/g;
/** Plain text only: markup is removed (the Studio renders text, never HTML). */
const str = (x: unknown, max = 1500) => (typeof x === "string" ? x.replace(tags, "").replace(/\s+\n/g, "\n").trim().slice(0, max) : "");
const strs = (x: unknown, n = 12) => (Array.isArray(x) ? x.map((y) => str(y, 400)).filter(Boolean).slice(0, n) : []);
const int = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : undefined);
let ridN = 0;
/** Unique within the page: a counter, so objects made in the same millisecond can't share an id. */
const rid = (p: string) => `${p}${Date.now().toString(36)}${(ridN++).toString(36)}`;
export const newActivityId = () => `a-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e5).toString(36)}`;

/** Each format's configuration, field by field. A key here is all the co-author may set: typed per format, so
    a format added to the registry can't be forgotten. */
const CONFIG: { [K in InteractionType]: (raw: Record<string, unknown>) => Partial<Interaction> } = {
  quiz: (r) => ({ quiz: { options: strs(r.options, 6), answer: int(r.answer, 0, 5) ?? -1, explain: str(r.explain, 400), ...(str(r.concept) ? { concept: str(r.concept, 60) } : {}), ...(str(r.retry) ? { retry: str(r.retry, 300) } : {}) } }),
  order: (r) => ({ order: { items: strs(r.items, 8), ...(str(r.explain) ? { explain: str(r.explain, 400) } : {}), ...(str(r.concept) ? { concept: str(r.concept, 60) } : {}) } }),
  sort: (r) => {
    const groups = strs(r.groups, 4);
    const items = (Array.isArray(r.items) ? r.items : []).slice(0, 12).map((x) => { const o = (x ?? {}) as Record<string, unknown>; return { id: rid("s"), label: str(o.label, 80), group: int(o.group, 0, Math.max(0, groups.length - 1)) ?? 0, ...(str(o.emoji) ? { emoji: str(o.emoji, 8) } : {}), ...(str(o.why) ? { why: str(o.why, 300) } : {}) }; });
    return { sort: { groups, items, ...(str(r.explain) ? { explain: str(r.explain, 400) } : {}), ...(str(r.concept) ? { concept: str(r.concept, 60) } : {}) } };
  },
  events: (r) => ({ events: { objects: (Array.isArray(r.objects) ? r.objects : []).slice(0, 6).map((x) => { const o = (x ?? {}) as Record<string, unknown>; return { id: rid("o"), emoji: str(o.emoji, 8) || "⭐", label: str(o.label, 60), event: str(o.event, 80), response: str(o.response, 160) }; }), ...(str(r.takeaway) ? { takeaway: str(r.takeaway, 300) } : {}) } }),
  visual: (r) => ({ visual: { frames: (Array.isArray(r.frames) ? r.frames : []).slice(0, 8).map((x) => { const o = (x ?? {}) as Record<string, unknown>; return { emoji: str(o.emoji, 8) || "💡", caption: str(o.caption, 120), ...(str(o.text) ? { text: str(o.text, 300) } : {}) }; }), ...(r.steps === true ? { steps: true } : {}) } }),
  code: (r) => ({ code: { tool: r.tool === "scratch" ? "scratch" : "makecode", url: str(r.url, 300), ...(str(r.offline) ? { offline: str(r.offline, 300) } : {}), ...(strs(r.steps).length ? { steps: strs(r.steps, 10) } : {}) } }),
  open: () => ({}),
};
const ALLOWED = new Set(["title", "session", "phase", "type", "mode", "minutes", "studentText", "studentDone", "teacher", "students", "hints", "ask", "askStudents", "resources", "evidence", "goalIds", "interaction", "extension", "visualSteps"]);
const isFormat = (t: unknown): t is InteractionType => typeof t === "string" && t in FORMAT_DEFS;

/** Facts the co-author can't back up: numbers, dates, research claims, absolutes. Flagged for a person to check. */
const CLAIM = /\b(\d{2,}\s?%|(?:19|20)\d\d|research shows|studies show|scientists (?:say|agree)|was invented|million|billion|always|never|proven)\b/i;
export function claimsIn(texts: (string | undefined)[]): string[] {
  return texts.filter((t): t is string => !!t && CLAIM.test(t)).map((t) => t.match(CLAIM)![0]);
}

export interface CheckedActivity {
  activity: FlowActivity;
  issues: CoIssue[];
  /** The provider asked for a format the Studio doesn't have. Must be resolved before accepting. */
  unsupported?: string;
}

/** Rebuilds a provider's activity from the lesson model's own fields and registered formats. */
export function checkActivity(raw: RawActivity, l: Lesson, fallbackPhase: Phase): CheckedActivity {
  const issues: CoIssue[] = [];
  const extra = Object.keys(raw).filter((k) => !ALLOWED.has(k));
  if (extra.length) issues.push({ level: "check", text: `Ignored parts the Studio doesn't use: ${extra.join(", ")}.` });
  const phaseOk = PHASES.some((p) => p.key === raw.phase);
  if (raw.phase !== undefined && !phaseOk) issues.push({ level: "check", text: `Suggested a phase the lesson doesn't have (“${String(raw.phase)}”). It goes into ${PHASES.find((p) => p.key === fallbackPhase)!.name}.` });
  const phase = phaseOk ? (raw.phase as Phase) : fallbackPhase;
  // The lesson says how many sessions there are; a suggestion can only choose between them.
  const sessions = sessionCount(l);
  const session = sessions > 1 ? int(raw.session, 1, sessions) ?? 1 : undefined;
  if (raw.session !== undefined && raw.session !== null && int(raw.session, 1, sessions) === undefined) issues.push({ level: "check", text: `Suggested a session this lesson doesn't have (“${str(String(raw.session), 20)}”). It goes into Session 1.` });
  let unsupported: string | undefined;
  let interaction: Interaction | undefined;
  const ri = raw.interaction as Record<string, unknown> | undefined;
  if (ri && typeof ri === "object") {
    if (isFormat(ri.type)) interaction = { type: ri.type, prompt: str(ri.prompt, 400), ...CONFIG[ri.type](ri) } as Interaction;
    else unsupported = str(ri.type, 40) || "unknown";
  }
  const type: ExperienceType = EXPERIENCES.includes(raw.type as ExperienceType) ? (raw.type as ExperienceType) : interaction ? (EXPERIENCES.find((e) => EXPERIENCE_INFO[e].format === interaction!.type) ?? "interactive") : "explain";
  const mode: TeachingMode = MODES.includes(raw.mode as TeachingMode) ? (raw.mode as TeachingMode) : EXPERIENCE_INFO[type].mode;
  const goals = new Set((l.planning?.goals ?? []).map((g) => g.id));
  const asked = strs(raw.goalIds, 10);
  const unknown = asked.filter((g) => !goals.has(g));
  if (unknown.length) issues.push({ level: "check", text: `Linked to ${unknown.length === 1 ? "a goal" : `${unknown.length} goals`} this lesson doesn't have. Not linked: choose the goals it serves.` });
  const minutes = int(raw.minutes, 1, 120);
  if (raw.minutes !== undefined && minutes === undefined) issues.push({ level: "check", text: "The suggested time wasn't a sensible number of minutes. Set it." });
  const activity: FlowActivity = {
    id: newActivityId(), stage: PHASES.find((p) => p.key === phase)!.name, phase, session, type, mode,
    kind: raw.extension === true ? "challenge" : EXPERIENCE_INFO[type].kind,
    title: str(raw.title, 120), teacher: str(raw.teacher), students: str(raw.students, 600),
    studentText: str(raw.studentText, 800) || undefined, studentDone: str(raw.studentDone, 300) || undefined,
    hints: strs(raw.hints, 4).length ? strs(raw.hints, 4) : undefined,
    ask: strs(raw.ask, 6).length ? strs(raw.ask, 6) : undefined,
    askStudents: raw.askStudents === true && strs(raw.ask).length > 0 ? true : undefined,
    resources: strs(raw.resources, 8).length ? strs(raw.resources, 8) : undefined,
    evidence: str(raw.evidence, 300) || undefined,
    minutes, goalIds: asked.filter((g) => goals.has(g)),
    access: raw.visualSteps === true ? { visualSteps: true } : undefined,
    interaction, modeStatus: "proposed", studentStatus: "proposed", aiDraft: true, aiFields: ["activity"],
  };
  return { activity: JSON.parse(JSON.stringify(activity)), issues, unsupported };
}

/** The Studio's own checks for a candidate activity, as if it were already in the lesson. */
export function candidateFindings(l: Lesson, a: FlowActivity): Finding[] {
  const flow = (l.flow ?? []).filter((x) => x.id !== a.id);
  return reviewLesson({ ...l, flow: [...flow, a] }).filter((f) => f.activityId === a.id);
}

/** Everything that stands between a suggestion and "Accept". */
export function blockers(l: Lesson, c: CheckedActivity): string[] {
  const out: string[] = [];
  if (c.unsupported) out.push(`It uses a format the Studio doesn't have (“${c.unsupported}”). Choose one of the Studio's formats, or no format.`);
  if (c.activity.interaction && !FORMAT_DEFS[c.activity.interaction.type]) out.push("Unknown format.");
  for (const f of candidateFindings(l, c.activity)) if (f.level === "fix") out.push(f.text);
  return out;
}

/* ---------------- Lesson plan proposals ---------------- */

export interface PlanProposal {
  title: string; summary: string;
  /** Existing goals are kept as they are; `isNew` goals get an id now and are only added if you accept them. */
  goals: { id: string; text: string; isNew: boolean }[];
  outcomes: string[]; prerequisites: string[]; materials: string[]; prep: string[];
  phases: { phase: Phase; purpose: string }[];
  activities: CheckedActivity[];
  rationale: string;
  /** Total of the activities' minutes, against the lesson duration. */
  minutes: number; target?: number;
  issues: CoIssue[];
  /** Where the plan came from: recorded with every section that is accepted. */
  from: AiProvenance;
}

export function checkPlan(raw: RawPlan, l: Lesson): PlanProposal {
  const existing = l.planning?.goals ?? [];
  const issues: CoIssue[] = [];
  const goalTexts = strs(raw.goals, 6);
  const newGoals = goalTexts.filter((t) => !existing.some((g) => g.text.trim().toLowerCase() === t.toLowerCase())).map((text) => ({ id: newGoalId(), text, isNew: true }));
  // Activities may point at a new goal by its text ("goal:<text>") until that goal exists.
  const byText = new Map(newGoals.map((g) => [g.text.toLowerCase(), g.id]));
  const withGoals: Lesson = { ...l, planning: { prerequisites: [], ...l.planning, goals: [...existing, ...newGoals] } };
  const activities = (Array.isArray(raw.activities) ? raw.activities : []).slice(0, PLAN_LIMITS.activities).map((x) => {
    const r = { ...(x as RawActivity) };
    r.goalIds = strs(r.goalIds).map((g) => (g.startsWith("goal:") ? byText.get(g.slice(5).toLowerCase()) ?? g : g));
    return checkActivity(r, withGoals, phaseOf({ phase: PHASES.some((p) => p.key === r.phase) ? (r.phase as Phase) : undefined, stage: "", kind: "explain" }));
  });
  const phases = (Array.isArray(raw.phases) ? raw.phases : []).map((p) => p as Record<string, unknown>).filter((p) => PHASES.some((x) => x.key === p.phase)).map((p) => ({ phase: p.phase as Phase, purpose: str(p.purpose, 200) }));
  const minutes = activities.reduce((n, a) => n + (a.activity.minutes ?? 0), 0);
  // The structure is the lesson's, not the plan's: what the plan leaves out stays an empty part for a person to fill.
  for (const m of missingBeats(activities.map(({ activity: a }) => ({ session: a.session, phase: a.phase!, extra: a.kind === "challenge" })), sessionCount(l))) {
    issues.push({ level: "check", text: `The plan has nothing for “${BEATS.find((b) => b.key === m.beat)!.name}”${sessionCount(l) > 1 ? ` in Session ${m.session}` : ""}. Fill that part in yourself.` });
  }
  const target = l.planning?.minutes;
  if (target && Math.abs(minutes - target) > Math.max(5, target * 0.1)) issues.push({ level: "check", text: `The activities add up to ${minutes} minutes; the lesson has ${target}. Adjust the times after adding them.` });
  return {
    title: str(raw.title, 120), summary: str(raw.summary, 300),
    goals: [...existing.map((g) => ({ ...g, isNew: false })), ...newGoals],
    outcomes: strs(raw.outcomes, 8), prerequisites: strs(raw.prerequisites, 6), materials: strs(raw.materials, 10), prep: strs(raw.prep, 8),
    phases, activities, rationale: str(raw.rationale, 1200), minutes, target, issues, from: { source: "simulated" },
  };
}

/** A provider's plan, checked by the Studio. The provider's own notes come first; the Studio's checks decide. */
export async function proposePlan(p: CoAuthorProvider, l: Lesson, brief: LessonBrief, signal?: AbortSignal): Promise<PlanProposal> {
  const r = await p.planLesson(l, brief, signal);
  const checked = checkPlan(r.raw, l);
  return { ...checked, from: r.from, issues: [...r.warnings.map((text) => ({ level: "check" as const, text })), ...checked.issues] };
}

/* ---------------- Improvements ---------------- */

/** A question's wording may change; what counts as the right answer may not. */
export function checkQuestion(before: QuestionText, after: QuestionText): string[] {
  const out: string[] = [];
  if (after.options.length !== before.options.length) out.push("The suggestion changed the number of answers.");
  if (after.answer !== before.answer) out.push("The suggestion moved the right answer.");
  if (after.options.some((o) => !o.trim()) || !after.prompt.trim()) out.push("The suggestion left a question or answer empty.");
  return out;
}

/** Word-level differences, for showing before and after side by side. */
export function wordDiff(a: string, b: string): { before: { w: string; gone: boolean }[]; after: { w: string; added: boolean }[] } {
  const x = a.split(/(\s+)/), y = b.split(/(\s+)/);
  const n = x.length, m = y.length;
  if (n * m > 250000) return { before: x.map((w) => ({ w, gone: false })), after: y.map((w) => ({ w, added: false })) };
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const before: { w: string; gone: boolean }[] = [], after: { w: string; added: boolean }[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) { before.push({ w: x[i], gone: false }); after.push({ w: y[j], added: false }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) before.push({ w: x[i++], gone: !/^\s+$/.test(x[i - 1]) });
    else after.push({ w: y[j++], added: !/^\s+$/.test(y[j - 1]) });
  }
  while (i < n) before.push({ w: x[i++], gone: !/^\s+$/.test(x[i - 1]) });
  while (j < m) after.push({ w: y[j++], added: !/^\s+$/.test(y[j - 1]) });
  return { before, after };
}

/* ---------------- Review ---------------- */

export type Severity = "high" | "medium" | "low";
export interface ReviewNote {
  severity: Severity;
  /** Where in the lesson: an activity (and field), a phase, or the plan. */
  activityId?: string; phase?: Phase; field?: string;
  evidence: string; why: string; suggestion: string;
  /** "check": the Studio's deterministic checks. "co-author": the (simulated) co-author's reading of the lesson. */
  source: "check" | "co-author";
}

const AREA_WHY: Record<Finding["area"], [string, string, string?]> = {
  structure: ["Reviewers and teachers need the basics to judge and plan the lesson.", "Complete it in Plan."],
  goals: ["Without goals, nobody can tell whether an activity has a purpose or what was learned.", "Link each activity to the goal it serves, or add the missing goal in Plan.", "goalIds"],
  flow: ["The order and timing decide whether the lesson fits the period and builds understanding step by step.", "Adjust the phase or the minutes in Design the lesson."],
  clarity: ["Students and teachers act on these words; unclear or missing text means pairs wait for help.", "Write it in short sentences for the person who reads it.", "studentText"],
  age: ["Long sentences and hard words slow down young readers, especially those reading in a second language.", "Shorten the sentences and use everyday words.", "studentText"],
  access: ["Deaf and hard-of-hearing students, and many others, rely on what they can see.", "Add a visual version, captions or picture descriptions.", "access"],
  format: ["A format with missing parts can't be completed by students.", "Complete the format's missing parts.", "interaction"],
  content: ["Screens and links that point at missing content show students an empty or broken step.", "Fix or remove the reference."],
  completion: ["Pairs need to know when they've finished, or they stop early or wait.", "Add a “You're done when…” line.", "studentDone"],
};
const SEV: Record<Finding["level"], Severity> = { fix: "high", check: "medium", info: "low" };

/** The Studio's deterministic findings, in the review's shape. */
export function checkNotes(l: Lesson): ReviewNote[] {
  return validateLesson(l).map((f) => {
    const [why, suggestion, field] = AREA_WHY[f.area];
    return { severity: SEV[f.level], activityId: f.activityId, field: f.activityId ? field : undefined, evidence: f.text, why, suggestion, source: "check" };
  });
}

/* ================================================================== */
/* The scripted provider */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Per concept: a check question, an on-screen activity and build steps. Age 10–12 wording. */
const KIT: Record<string, { quiz: QuestionText & { retry: string }; explore: (c: ConceptCard) => Record<string, unknown>; build: { what: string; steps: string[]; done: string } }> = {
  Events: {
    quiz: { prompt: "Which of these is an event?", options: ["Pressing button A", "Showing a heart on the screen", "A forever loop"], answer: 0, explain: "An event is something that happens. Pressing a button happens, then the program responds.", retry: "Which one is something that happens, not something the program does?" },
    explore: () => ({ type: "events", prompt: "Click each object. What is the event, and what is the response?", objects: [{ emoji: "🅰️", label: "Button A", event: "on button A pressed", response: "shows a smiley 🙂" }, { emoji: "🅱️", label: "Button B", event: "on button B pressed", response: "shows a heart ❤️" }, { emoji: "👋", label: "Shake", event: "on shake", response: "shows a surprised face 😮" }], takeaway: "Each event starts its own response. Nothing happens until the event does." }),
    build: { what: "A badge that reacts to two buttons", steps: ["Drag “on button A pressed” into the workspace", "Put “show icon” inside it and pick a picture", "Add “on button B pressed” with a different picture", "Test both buttons in the simulator", "Download to the micro:bit and test again"], done: "Pressing A and B shows two different pictures on your micro:bit." },
  },
  Loops: {
    quiz: { prompt: "forever: show 😀, then show 😴. What happens?", options: ["It shows 😀 once, then stops", "It keeps switching between 😀 and 😴", "It only shows 😴"], answer: 1, explain: "Forever repeats the steps inside it again and again.", retry: "Look at the word “forever”. When does it stop?" },
    explore: () => ({ type: "order", prompt: "Put the steps in the order the loop runs them.", items: ["Show a big heart", "Pause", "Show a small heart", "Go back to the start of the loop"], explain: "The loop runs its steps in order, then starts again.", concept: "Loops" }),
    build: { what: "A beating heart", steps: ["Drag a “forever” block into the workspace", "Put a big heart and a small heart inside it", "Add a short pause between them", "Watch it beat in the simulator", "Download and watch it on the micro:bit"], done: "The heart keeps beating without pressing anything." },
  },
  Variables: {
    quiz: { prompt: "score starts at 0. You add 1 three times. What is score now?", options: ["0", "1", "3"], answer: 2, explain: "The variable keeps its value and each change adds to it: 0 + 1 + 1 + 1 = 3.", retry: "Count each time 1 is added." },
    explore: () => ({ type: "order", prompt: "Put the step counter in order.", items: ["Set steps to 0", "On shake: change steps by 1", "Show steps on the screen"], explain: "First the box is set, then it changes, then we show what is inside.", concept: "Variables" }),
    build: { what: "A step counter", steps: ["Make a variable called steps", "Set steps to 0 on start", "On shake: change steps by 1", "On button A: show steps", "Test it by shaking the micro:bit"], done: "Shaking adds 1 and button A shows the number." },
  },
  Conditionals: {
    quiz: { prompt: "If it is hotter than 25 °C, the fan turns on. It is 20 °C. What happens?", options: ["The fan turns on", "The fan stays off", "The micro:bit stops"], answer: 1, explain: "20 is not hotter than 25, so the condition is false and the “else” part runs.", retry: "Is 20 hotter than 25?" },
    explore: () => ({ type: "sort", prompt: "The fan turns on if it is hotter than 25 °C. Sort each day.", groups: ["Fan on", "Fan off"], items: [{ emoji: "🔥", label: "30 °C", group: 0, why: "30 is hotter than 25." }, { emoji: "🌤️", label: "20 °C", group: 1, why: "20 is not hotter than 25." }, { emoji: "☀️", label: "27 °C", group: 0, why: "27 is hotter than 25." }, { emoji: "❄️", label: "5 °C", group: 1, why: "5 is not hotter than 25." }], explain: "The condition decides which way the program goes.", concept: "Conditionals" }),
    build: { what: "A temperature alarm", steps: ["Add an “if … then … else” block in “forever”", "Check: temperature > 25", "Then: show a sun; else: show a snowflake", "Test it in the simulator by changing the temperature", "Download and test with your hand on the sensor"], done: "The picture changes when the temperature crosses 25 °C." },
  },
  Sequencing: {
    quiz: { prompt: "Why does the order of blocks matter?", options: ["The computer runs them one after another", "The computer picks a random block", "It doesn't matter"], answer: 0, explain: "The computer follows the steps in order, so changing the order changes what happens.", retry: "Does the computer choose the order, or follow it?" },
    explore: () => ({ type: "order", prompt: "Put the name badge steps in order.", items: ["Show your name", "Show a smile", "Clear the screen"], explain: "The micro:bit runs the blocks from top to bottom.", concept: "Sequencing" }),
    build: { what: "A name badge", steps: ["Drag “show string” into “on start”", "Type your name", "Add “show icon” with a smile under it", "Run it in the simulator", "Change the order and see what happens"], done: "Your name scrolls, then the smile shows." },
  },
  "Input and output": {
    quiz: { prompt: "Which of these is an input on a micro:bit?", options: ["Pressing button A", "The LED lights", "The speaker"], answer: 0, explain: "An input is information you give the computer. The lights and speaker are outputs.", retry: "Which one do you do to the micro:bit?" },
    explore: () => ({ type: "sort", prompt: "Is it a computer? Sort each card.", groups: ["Computer", "Not a computer"], items: [{ emoji: "🧺", label: "Washing machine", group: 0, why: "Buttons in, a program runs, it washes and beeps." }, { emoji: "🪨", label: "Rock", group: 1, why: "No input, no processing, no output." }, { emoji: "📱", label: "Phone", group: 0, why: "Touch in, apps process, screen and sound out." }, { emoji: "🪑", label: "Chair", group: 1, why: "It doesn't process anything." }], explain: "A computer takes input, processes it and gives output.", concept: "Input and output" }),
    build: { what: "A button counter", steps: ["Use “on button A pressed” as the input", "Show a number as the output", "Test it in the simulator", "Download and test it on the micro:bit"], done: "Pressing A changes what the screen shows." },
  },
};

/** What a request asks for, by its words. Words for things the Studio has no format for come back as such, the way
    a model might propose them; the checks then stop them from being accepted. */
function formatFor(idea: string, phase: Phase): InteractionType | "none" | string {
  const t = idea.toLowerCase();
  const unsupported = t.match(/\b(video|simulator|game|drawing|drag and drop|worksheet|3d)\b/)?.[1];
  if (unsupported) return unsupported.replace(/\s+/g, "-");
  if (/\bsort|group|classif|computer or not/.test(t)) return "sort";
  if (/\border|sequence|arrange/.test(t)) return "order";
  if (/\bclick|trigger|tap/.test(t)) return "events";
  if (/\bquiz|question|check|predict/.test(t)) return "quiz";
  if (/\breflect|write|journal/.test(t)) return "open";
  if (/\bcode|makecode|scratch|build|program/.test(t)) return "code";
  if (/\bpicture|visual|explain|story/.test(t)) return "visual";
  if (/\bdiscuss|talk|unplugged|act it out/.test(t)) return "none";
  return ({ intro: "none", warmup: "sort", concept: "visual", handson: "code", wrapup: "quiz" } as Record<Phase, string>)[phase];
}

const usesScratch = (l: Lesson) => /scratch/i.test(`${l.title} ${l.hardware.join(" ")} ${l.focus}`);
const SCRATCH_STEPS = ["Open a new Scratch project", "Start with a “when green flag clicked” block", "Add the blocks from today's lesson", "Click the green flag and test it", "Change one thing and test again"];

function rawFormat(type: string, c: ConceptCard, l: Lesson): Record<string, unknown> | undefined {
  const k = KIT[c.name] ?? KIT.Events;
  const scratch = usesScratch(l);
  switch (type) {
    case "none": return undefined;
    case "quiz": return { type, prompt: k.quiz.prompt, options: k.quiz.options, answer: k.quiz.answer, explain: k.quiz.explain, retry: k.quiz.retry, concept: c.name };
    case "visual": return { type, prompt: `How ${lower(c.name)} work${/s$/.test(c.name) ? "" : "s"}`, frames: c.frames.map((f) => ({ ...f, text: undefined })), steps: false };
    case "code": return { type, prompt: scratch ? `Your own project with ${lower(c.name)}` : k.build.what, tool: scratch ? "scratch" : "makecode", url: scratch ? "https://scratch.mit.edu/projects/editor/" : "https://makecode.microbit.org/", steps: scratch ? SCRATCH_STEPS : k.build.steps };
    case "open": return { type, prompt: c.reflect };
    case "sort": case "order": case "events": {
      const e = k.explore(c);
      if (e.type === type) return e;
      // The concept's own activity is a different format: use the generic one for this concept.
      if (type === "sort") return KIT["Input and output"].explore(c);
      if (type === "order") return { type, prompt: "Put the steps in order.", items: c.frames.map((f) => f.caption), explain: c.explain, concept: c.name };
      return KIT.Events.explore(c);
    }
    default: return { type, prompt: `A ${type.replace("-", " ")} about ${lower(c.name)}` };
  }
}

function scriptedActivity(l: Lesson, req: ActivityRequest, concept?: ConceptCard): RawActivity {
  const goal = l.planning?.goals.find((g) => g.id === req.goalId);
  const c = concept ?? conceptFor(`${req.idea} ${goal?.text ?? ""} ${l.title} ${l.focus} ${l.concepts.join(" ")}`);
  const k = KIT[c.name] ?? KIT.Events;
  const fmt = req.format === "auto" ? formatFor(req.idea, req.phase) : req.format;
  const it = rawFormat(fmt, c, l);
  const extension = /extension|extra|challenge|early finisher/i.test(req.idea);
  const base = {
    phase: req.phase, goalIds: goal ? [goal.id] : [], extension,
    hints: fmt === "code" ? ["Look at which block starts the program.", "Test after each block you add."] : fmt === "quiz" ? ["Read every answer before you choose."] : undefined,
    visualSteps: true,
  };
  const by: Record<string, RawActivity> = {
    none: { title: req.phase === "intro" ? `Why ${/s$/.test(c.name) ? "do" : "does"} ${lower(c.name)} matter?` : `Talk about ${lower(c.name)}`, type: "physical", mode: "teacher", minutes: 6, studentText: `Talk with your partner.\n${c.warmup}`, ask: [c.warmup, `Where have you seen ${lower(c.name)} outside school?`], askStudents: true, teacher: `Ask the question, give pairs a minute to talk, then take two or three answers. Listen for: ${c.explain}`, students: "Talk in pairs, then share with the class." },
    quiz: { title: `Check: ${lower(c.name)}`, type: "assessment", mode: "guided", minutes: 4, studentText: "Read the question with your partner. Choose the best answer.", teacher: "Let pairs answer first, then go through the answer together. Ask one pair to explain why.", students: "Answer the question in pairs." },
    visual: { title: `What ${/s$/.test(c.name) ? "are" : "is"} ${lower(c.name)}?`, type: "explain", mode: "teacher", minutes: 8, studentText: `${c.explain}\nLook at each picture with your partner.`, studentDone: "You can explain the idea in one sentence.", teacher: teacherGuidance({ kind: "explain", mode: "teacher", title: c.name, studentText: c.explain }, l), students: "Watch, then explain the idea to their partner." },
    code: usesScratch(l) ? { title: "Build it in Scratch", type: "coding", mode: "independent", minutes: 20, studentText: "Build it in Scratch with your partner.\nOne of you drags the blocks; the other reads the steps.", studentDone: "Your project runs when you click the green flag.", teacher: "Go through the first step together. Then circulate: ask each pair what the next block will do before they add it.", students: "Build in pairs, swapping roles halfway.", evidence: "The project runs when the flag is clicked." } : { title: `Build it: ${lower(k.build.what)}`, type: "coding", mode: "independent", minutes: 20, studentText: "Build it in MakeCode with your partner.\nThe driver drags the blocks; the navigator reads the steps.", studentDone: k.build.done, teacher: "Go through the first step together. Then circulate: ask each pair what the next block will do before they add it.", students: "Build in pairs, swapping driver and navigator halfway.", evidence: k.build.done, resources: ["1 micro:bit and USB cable per pair"] },
    open: { title: "Reflect", type: "reflection", mode: "guided", minutes: 5, studentText: "Write one or two sentences with your partner.", studentDone: "You saved your answer.", teacher: "Give pairs time to write. Read a few answers aloud, with permission.", students: "Write a short reflection together." },
    sort: { title: `Sort it: ${lower(c.name)}`, type: "interactive", mode: "guided", minutes: 7, studentText: "Look at each card with your partner. Put it in a group, then check.", teacher: "Let pairs sort, then discuss the cards they disagreed on.", students: "Sort the cards in pairs." },
    order: { title: `Put it in order: ${lower(c.name)}`, type: "interactive", mode: "guided", minutes: 6, studentText: "Tap the steps in the right order, then check.", teacher: "Let pairs try, then ask one pair to explain their order.", students: "Order the steps in pairs." },
    events: { title: "Try the events", type: "interactive", mode: "guided", minutes: 6, studentText: "Click each object. Watch what happens.", studentDone: "You clicked every object.", teacher: "Let pairs click all the objects, then ask which event they would use in their project.", students: "Click and watch in pairs." },
  };
  const r = by[fmt] ?? { title: `${fmt.replace("-", " ")}: ${lower(c.name)}`, type: "interactive", mode: "guided", minutes: 8, studentText: `Work with your partner on the ${fmt.replace("-", " ")}.`, teacher: "Introduce the activity and circulate.", students: "Work in pairs." };
  if (extension) Object.assign(r, { title: `Extension: ${lower(String(r.title))}`, minutes: 10, studentText: `Finished early? ${r.studentText}` });
  return { ...base, ...r, ...(it ? { interaction: it } : {}) };
}

/** A project the built-in library knows, from the words in the brief. */
const projectFor = (l: Lesson, b: LessonBrief) => PROJECTS.find((p) => p.match.test(`${b.topic} ${l.title}`));

function scriptedPlan(l: Lesson, b: LessonBrief): RawPlan {
  const cs = conceptsIn(`${b.topic} ${b.goals.join(" ")} ${b.outcomes.join(" ")} ${l.concepts.join(" ")}`);
  const main = cs[0] ?? conceptFor(b.topic);
  const second = cs[1];
  const total = b.minutes || l.planning?.minutes || 60;
  const unplugged = /\b(no devices|unplugged|no laptops|no computers)\b/i.test(b.constraints + b.materials.join(" "));
  const offline = /\b(no internet|offline)\b/i.test(b.constraints + b.context);
  const goals = b.goals.length ? b.goals : (cs.length ? cs : [main]).map((c) => `Explain ${lower(c.name)} with an everyday example and use ${/s$|and/.test(c.name) ? "them" : "it"} in a program`);
  // Which goal an activity serves: by what the activity asks of students (explain, use, design), then by concept.
  const ROLE: Record<string, RegExp> = { explain: /\b(explain|describe|name|identify|recogni[sz]e|understand)\b/i, use: /\b(use|try|respond|apply|predict)\b/i, design: /\b(design|build|create|make|program)\b/i };
  const goalRef = (c: ConceptCard, role?: string) => {
    const lead = role ? new RegExp(`^\\s*${ROLE[role].source}`, "i") : undefined;
    const pick = <T,>(list: T[], text: (g: T) => string) => (lead && list.find((g) => lead.test(text(g))))
      || (role && list.find((g) => ROLE[role].test(text(g)) && conceptsIn(text(g)).some((x) => x.name === c.name)))
      || (role && list.find((g) => ROLE[role].test(text(g)))) || list.find((g) => conceptsIn(text(g)).some((x) => x.name === c.name)) || list[0];
    const existing = pick(l.planning?.goals ?? [], (g) => g.text);
    if (existing) return [existing.id];
    const t = pick(goals, (g) => g);
    return t ? [`goal:${t}`] : [];
  };
  const mk = (phase: Phase, format: FormatChoice, idea: string, c = main, minutes?: number, role?: string): RawActivity => {
    const r = scriptedActivity({ ...l, planning: { goals: [], prerequisites: [], ...l.planning } }, { phase, idea, format }, c);
    return { ...r, goalIds: goalRef(c, role), minutes: minutes ?? r.minutes };
  };
  const n = Math.max(1, b.sessions ?? sessionCount(l));
  const per = Math.max(10, Math.round(total / n));
  const project = unplugged ? undefined : projectFor(l, b);
  const inSession = (k: number, acts: RawActivity[]) => acts.map((a) => ({ ...a, session: k }));
  const wrap = (c: ConceptCard) => mk("wrapup", "quiz", "check", c, undefined, "explain");
  const reflect = mk("wrapup", "open", "reflect", main, undefined, "design");
  const build = (c: ConceptCard) => (unplugged ? { ...mk("handson", "none", "act it out", c, undefined, "use"), title: `Act it out: ${lower(c.name)}`, type: "physical" } : mk("handson", "code", "build", c, undefined, "design"));
  const opening: RawActivity[] = [
    mk("intro", "none", "hook", main, undefined, "explain"),
    { ...mk("warmup", main.name === "Input and output" ? "sort" : "quiz", "warm-up", main, undefined, "explain"), title: `What do we already know about ${lower(main.name)}?` },
    mk("concept", "visual", "explain", main, undefined, "explain"),
  ];
  const explore = mk("concept", main.name === "Events" ? "events" : main.name === "Input and output" ? "sort" : "order", "explore", main, undefined, "use");
  const extension = { ...mk("handson", "code", "extension challenge", second ?? main, undefined, "design"), extension: true };
  /** A later session: remember, add one idea (or make the project better), check. */
  const later = (k: number): RawActivity[] => {
    const c = cs[k - 1];
    const recap = { ...mk("warmup", "none", "recap", c ?? main, 5, "explain"), title: "What did we make last time?", studentText: "Open your project from last time.\nTell your partner what it does.", ask: ["What does your project do?", "What would you like to add today?"], teacher: "Let pairs open last session's project and show it to another pair. Take two ideas for what to add today." };
    const better = { ...build(main), title: `Make it better (${k})`, studentText: "Add something new to your project with your partner.\nTest it after every change.", studentDone: "Your project does one new thing.", interaction: undefined };
    return c ? [recap, mk("concept", "visual", "explain", c, undefined, "explain"), build(c), wrap(c)] : [recap, explore, better, reflect];
  };
  let acts: RawActivity[];
  if (project) {
    // A project from the library: its own sessions, then time to improve it.
    const link = (goal: number) => ((l.planning?.goals ?? []).length ? goalRef(conceptFor(project.goals[goal]), "use") : b.goals.length ? goalRef(conceptFor(project.goals[goal])) : [`goal:${project.goals[goal]}`]);
    const own = project.sessions.slice(0, n).flatMap((xs, i) => inSession(i + 1, xs.map(({ goal, ...a }) => ({ ...a, goalIds: link(goal) }))));
    acts = [...own, ...Array.from({ length: Math.max(0, n - project.sessions.length) }, (_, i) => i + project.sessions.length + 1).flatMap((k) => inSession(k, later(Math.max(k, cs.length + 1))))];
  } else if (n === 1) {
    acts = [...opening, explore, ...(second ? [mk("concept", "visual", "explain", second, undefined, "explain")] : []), build(main), ...(total >= 60 && !unplugged ? [extension] : []), wrap(main), reflect];
  } else {
    acts = [...inSession(1, [...opening, build(main), wrap(main)]), ...Array.from({ length: n - 1 }, (_, i) => i + 2).flatMap((k) => { const xs = later(k); return inSession(k, k === n && !xs.includes(reflect) ? [...xs, reflect] : xs); })];
  }
  if (offline) for (const a of acts) { const it = a.interaction as Record<string, unknown> | undefined; if (it?.type === "code") it.offline = "Use the offline editor installed on the laptop (check it works before the lesson)."; }
  // Fit the times to each session: making keeps the largest share.
  for (let k = 1; k <= n; k++) {
    const own = acts.filter((a) => (a.session ?? 1) === k);
    const target = n === 1 ? total : per;
    const scale = target / own.reduce((m, a) => m + Number(a.minutes ?? 5), 0);
    for (const a of own) a.minutes = Math.max(3, Math.round(Number(a.minutes ?? 5) * scale));
    const drift = target - own.reduce((m, a) => m + Number(a.minutes), 0);
    const most = own.find((a) => a.phase === "handson" && a.extension !== true) ?? own[own.length - 1];
    if (most) most.minutes = Math.max(3, Number(most.minutes) + drift);
  }
  const scratch = usesScratch(l);
  const devices = unplugged ? ["Printed cards for each pair"] : scratch ? ["A laptop or tablet per pair with Scratch open"] : ["1 micro:bit and USB cable per pair", "A laptop per pair with MakeCode open", ...(main.name === "Input and output" ? ["Printed device cards"] : [])];
  return {
    title: cs.length > 1 ? `${cs[0].name} and ${lower(cs[1].name)}` : b.topic.trim() ? b.topic.trim().replace(/^./, (x) => x.toUpperCase()).slice(0, 60) : main.name,
    summary: project ? project.summary : `Pairs meet ${lower(main.name)}${second ? ` and ${lower(second.name)}` : ""} through everyday examples, try ${/s$/.test(main.name) ? "them" : "it"} on screen, then ${unplugged ? "act it out" : scratch ? "build it in Scratch" : "build it on the micro:bit"}.`,
    goals: project && !b.goals.length ? project.goals : goals,
    outcomes: project ? project.outcomes : (cs.length ? cs : [main]).map((c) => `Students can give an everyday example of ${lower(c.name)} and point to it in their program.`),
    prerequisites: b.prerequisites.length ? b.prerequisites : unplugged ? [] : [scratch ? "Can open Scratch and run a project" : "Can open MakeCode and run a program in the simulator"],
    materials: [...b.materials, ...devices.filter((d) => !b.materials.some((m) => m.toLowerCase().includes(d.split(" ")[1]?.toLowerCase() ?? "")))],
    prep: [
      ...(unplugged ? ["Print and cut a set of cards for each pair"] : [...(scratch ? [] : ["Charge the micro:bits and check each USB cable"]), `Open ${offline ? "the offline editor" : scratch ? "Scratch" : "MakeCode"} on every laptop and run a test program`]),
      "Try every activity once yourself, in the Student Portal preview",
      ...(acts.some((a) => (a.interaction as Record<string, unknown> | undefined)?.type === "sort") ? ["Decide how you will discuss the cards pairs disagree on"] : []),
    ],
    phases: PHASES.map((p) => ({ phase: p.key, purpose: { intro: "Hook: a question students recognise from everyday life", warmup: "Find out what pairs already know", concept: `Explain ${lower(main.name)} with pictures, then let pairs try it on screen`, handson: unplugged ? "Act it out in pairs" : scratch ? "Build it in Scratch in pairs" : "Build it on the micro:bit in pairs", wrapup: "Check understanding, then reflect" }[p.key] })),
    activities: acts,
    rationale: `The lesson moves from the familiar to the new: an everyday question first, then a quick check of what pairs already know. The idea is explained with pictures before pairs try it on screen, so they have words for what they see. Building comes after that, when pairs know what they are aiming for${acts.some((a) => a.extension === true) ? ", with an extension for pairs who finish early" : ""}. It ends with a check and a reflection, so the teacher sees what was understood. Times are fitted to ${total} minutes${n > 1 ? ` over ${n} sessions` : ""}, with the largest share for hands-on work.${b.constraints.trim() ? ` Your instructions were taken into account where the prototype's rules recognise them (devices, internet); check the rest yourself.` : ""}`,
  };
}

const FILLER = /\b(just|really|basically|actually|very|simply|please note that|it is important to note that)\s+/gi;
function scriptedImprove(r: ImproveRequest): { text: string; notes: string[] } {
  const c = conceptsIn(`${r.text} ${r.topic}`)[0];
  const t = r.text.trim();
  const sentences = (s: string) => s.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  switch (r.action) {
    case "simplify": return improveInstruction(t);
    case "age": {
      const s = improveInstruction(t);
      let out = s.text.replace(/\bstudents\b/gi, "you").replace(/\bthe student\b/gi, "you").replace(/\btheir partner\b/gi, "your partner");
      const notes = [...s.notes.filter((n) => !n.startsWith("Already"))];
      if (out !== s.text) notes.push("Talks to the student (“you”), not about them");
      out = sentences(out).map((x) => (x.split(/\s+/).length > 12 ? x.replace(/,\s+/, ".\n").replace(/\.\n(\w)/, (_m, ch: string) => `.\n${ch.toUpperCase()}`) : x)).join(" ");
      return { text: out, notes: notes.length ? notes : ["Already suits the age group: no change needed"] };
    }
    case "clearer": {
      const xs = sentences(improveInstruction(t).text);
      if (xs.length < 2) return { text: xs.join(" "), notes: ["One step only: no change to the layout"] };
      return { text: xs.map((x, i) => `${i + 1}. ${x}`).join("\n"), notes: ["One step per line, numbered, so pairs can keep their place"] };
    }
    case "engaging": {
      if (!c) return { text: t, notes: ["The prototype has no example question for this topic. Try “Add an example” or edit by hand."] };
      const hook = r.audience === "student" ? c.warmup : `Open with a question: “${c.warmup}”`;
      return { text: `${hook}\n${t}`, notes: [r.audience === "student" ? "Starts with a question from everyday life" : "Adds an opening question for the teacher to ask"] };
    }
    case "shorten": {
      const xs = sentences(t.replace(FILLER, ""));
      const keep = xs.slice(0, 2).join(" ");
      const notes = [...(t.match(FILLER) ? ["Removed filler words"] : []), ...(xs.length > 2 ? [`Kept the first two sentences (of ${xs.length}). Check nothing important was cut.`] : [])];
      return { text: keep, notes: notes.length ? notes : ["Already short: no change needed"] };
    }
    case "example": {
      if (!c) return { text: t, notes: ["The prototype has no example for this topic. Add one by hand."] };
      if (t.includes(c.example)) return { text: t, notes: ["Already has the example"] };
      return { text: `${t}\nFor example: ${lower(c.example)}`, notes: [`Added an everyday example of ${lower(c.name)}`] };
    }
    case "question": {
      let q = improveInstruction(t).text.replace(/[.!]$/, "");
      if (!/\?$/.test(q)) q = `${q}?`;
      return { text: q, notes: ["Worded as a question, with simpler words"] };
    }
  }
}

function scriptedQuestion(q: QuestionText): QuestionText & { notes: string[] } {
  const notes: string[] = [];
  let prompt = improveInstruction(q.prompt).text.trim();
  if (!/[?:]$/.test(prompt)) { prompt = `${prompt.replace(/[.!]$/, "")}?`; notes.push("The question ends with a question mark"); }
  if (prompt !== q.prompt) notes.push("Simpler wording in the question");
  const options = q.options.map((o) => { const x = improveInstruction(o).text.replace(/\.$/, "").trim(); return x.charAt(0).toUpperCase() + x.slice(1); });
  if (options.some((o, i) => o !== q.options[i])) notes.push("Answers written the same way (capital letter, no full stop)");
  const explain = improveInstruction(q.explain).text;
  if (explain !== q.explain) notes.push("Simpler explanation");
  return { prompt, options, answer: q.answer, explain, notes: notes.length ? [...notes, "The right answer is unchanged"] : ["Already clear: no change needed"] };
}

/** The co-author's own reading of the lesson: sequencing, time, language, materials, coverage. Heuristics. */
function scriptedReview(l: Lesson): ReviewNote[] {
  const out: ReviewNote[] = [];
  const flow = l.flow ?? [];
  const ph = flow.map((a, i) => phaseOf(a, i));
  const total = flow.reduce((n, a) => n + (a.minutes ?? 0), 0);
  const n = (p: Phase) => ph.filter((x) => x === p).length;
  if (n("handson") && !n("concept")) out.push({ severity: "medium", phase: "concept", evidence: `${n("handson")} hands-on activit${n("handson") === 1 ? "y" : "ies"}, nothing in Concept.`, why: "Pairs build before anything is explained, so they may copy blocks without knowing why.", suggestion: "Add a short explanation with pictures before the hands-on work.", source: "co-author" });
  if (flow.length && !n("wrapup")) out.push({ severity: "medium", phase: "wrapup", evidence: "No activity in Wrap-up & reflection.", why: "Without a check or reflection, neither students nor the teacher see what was understood.", suggestion: "Add a short knowledge check and a reflection at the end.", source: "co-author" });
  for (let i = 2; i < flow.length; i++) if (flow[i].mode === "teacher" && flow[i - 1].mode === "teacher" && flow[i - 2].mode === "teacher") {
    out.push({ severity: "low", activityId: flow[i].id, evidence: `Three teacher-led parts in a row: “${flow[i - 2].title}”, “${flow[i - 1].title}”, “${flow[i].title}”.`, why: "Long stretches of listening are hard for 10–12 year olds; attention drops.", suggestion: "Turn one of them into a short pair task, or move one later.", source: "co-author" });
    break;
  }
  const hands = flow.filter((_, i) => ph[i] === "handson").reduce((s, a) => s + (a.minutes ?? 0), 0);
  if (total >= 30 && hands < total * 0.25 && n("handson")) out.push({ severity: "low", phase: "handson", evidence: `Hands-on time is ${hands} of ${total} minutes.`, why: "Pairs learn programming by doing it; a short build leaves little time to test and fix.", suggestion: "Give hands-on work at least a third of the lesson.", source: "co-author" });
  for (const a of flow) if ((a.minutes ?? 0) > 30) out.push({ severity: "low", activityId: a.id, field: "minutes", evidence: `“${a.title}” runs ${a.minutes} minutes.`, why: "Long activities without a checkpoint make it hard for the teacher to see who is stuck.", suggestion: "Split it into two parts with a check in between.", source: "co-author" });
  for (const a of flow) {
    if (a.studentText && /\b(students will|the students|students should)\b/i.test(a.studentText)) out.push({ severity: "medium", activityId: a.id, field: "studentText", evidence: `“${a.studentText.slice(0, 80)}…”`, why: "Student instructions are read by students; text about “students” sounds like a teacher's note.", suggestion: "Write it to the student: “You…”, “With your partner…”.", source: "co-author" });
    if (a.studentText && HARD.some(([re]) => new RegExp(re.source, "i").test(a.studentText!))) {
      const w = HARD.map(([re]) => a.studentText!.match(new RegExp(re.source, "i"))?.[0]).filter(Boolean);
      out.push({ severity: "low", activityId: a.id, field: "studentText", evidence: `Words like “${w.slice(0, 3).join("”, “")}” in “${a.title}”.`, why: `Everyday words suit ${l.planning?.grade ?? "Grade 5–6"} readers better.`, suggestion: "Ask the co-author to simplify the language, or swap the words.", source: "co-author" });
    }
  }
  const mats = [...l.plan.materials.map((m) => (typeof m === "string" ? m : m.label)), ...flow.flatMap((a) => a.resources ?? [])].join(" ").toLowerCase();
  const text = flow.map((a) => `${a.title} ${a.studentText ?? ""} ${a.teacher} ${a.interaction?.type ?? ""}`).join(" ").toLowerCase();
  if (/micro:bit|makecode|code/.test(text) && !/micro:bit|microbit/.test(mats) && flow.some((a) => a.interaction?.type === "code")) out.push({ severity: "medium", field: "materials", evidence: "Activities use the micro:bit or MakeCode; the materials don't list devices.", why: "Teachers prepare from the materials list; a missing device is found out in the lesson.", suggestion: "Add the devices (e.g. 1 micro:bit and cable per pair) in Plan.", source: "co-author" });
  if (/\bcard|print/.test(text) && !/\bcard|print/.test(mats)) out.push({ severity: "low", field: "materials", evidence: "An activity mentions cards or printing; the materials don't.", why: "Printed materials need preparing before the lesson.", suggestion: "Add them to the materials in Plan.", source: "co-author" });
  if (flow.some((a) => a.interaction?.type === "code") && !(l.planning?.prerequisites ?? []).length) out.push({ severity: "low", field: "prerequisites", evidence: "Pairs code in this lesson; no prerequisites are listed.", why: "Teachers need to know whether the class has used the editor before.", suggestion: "Add what pairs should already be able to do (e.g. open MakeCode and run a program).", source: "co-author" });
  const words = (s: string) => new Set(s.toLowerCase().match(/[a-z:]{5,}/g) ?? []);
  for (const o of l.plan.outcomes) {
    const ow = [...words(o)].filter((w) => !["students", "student", "their", "about", "using", "which"].includes(w));
    if (ow.length && !ow.some((w) => text.includes(w))) out.push({ severity: "low", field: "outcomes", evidence: `Outcome “${o}” shares no key words with any activity.`, why: "An outcome nothing in the lesson works towards is unlikely to be met.", suggestion: "Check an activity covers it, or reword the outcome.", source: "co-author" });
  }
  for (const a of flow) {
    const g = (l.planning?.goals ?? []).filter((x) => a.goalIds?.includes(x.id));
    if (g.length !== 1) continue;
    const gw = [...words(g[0].text)];
    const aw = `${a.title} ${a.studentText ?? ""} ${a.teacher} ${a.interaction?.prompt ?? ""}`.toLowerCase();
    if (gw.length >= 3 && !gw.some((w) => aw.includes(w)) && !conceptsIn(aw).some((c) => conceptsIn(g[0].text).some((x) => x.name === c.name))) out.push({ severity: "low", activityId: a.id, field: "goalIds", evidence: `“${a.title}” is linked to “${g[0].text}”, but its text doesn't mention it.`, why: "The link may be a leftover, or the activity may not show students what the goal is about.", suggestion: "Check the link, or make the connection explicit in the instructions.", source: "co-author" });
  }
  for (const a of flow) if (a.studentLinks?.some((k) => k.kind === "video") && !a.access?.captions) out.push({ severity: "medium", activityId: a.id, field: "access", evidence: `“${a.title}” links a video; captions aren't confirmed.`, why: "Deaf and hard-of-hearing students can't follow a video without captions.", suggestion: "Check the video has captions, then tick it in Accessibility.", source: "co-author" });
  const claims = flow.flatMap((a) => claimsIn([a.studentText, a.interaction?.prompt, a.interaction?.quiz?.explain]).map((w) => ({ a, w })));
  for (const { a, w } of claims.slice(0, 3)) out.push({ severity: "low", activityId: a.id, evidence: `“${a.title}” says “${w}”.`, why: "The co-author can't check facts; it has no sources.", suggestion: "Check this statement before students see it.", source: "co-author" });
  return out;
}

export const scriptedProvider: CoAuthorProvider = {
  label: SIMULATED,
  async draftActivity(l, req) { await wait(650); return scriptedActivity(l, req); },
  async planLesson(l, b) {
    await wait(900);
    if (!b.topic.trim() && !b.goals.length) throw new Error("There is nothing to plan from yet: add a topic or at least one goal.");
    const known = projectFor(l, b) || conceptsIn(`${b.topic} ${b.goals.join(" ")} ${b.outcomes.join(" ")} ${l.concepts.join(" ")}`).length;
    return { raw: scriptedPlan(l, b), from: { source: "simulated" }, warnings: known ? [] : ["The built-in library has no example for this topic, so this is a general lesson about events. Use it for its shape and change the words."] };
  },
  async improveText(r) {
    await wait(500);
    if (!r.text.trim()) throw new Error("This text is empty. Write a first version, then ask for improvements.");
    return scriptedImprove(r);
  },
  async improveQuestion(q) { await wait(500); return scriptedQuestion(q); },
  async draftGuidance(l, a) {
    await wait(500);
    return { text: teacherGuidance(a, l), notes: ["A first version from the activity's kind, title and student instructions", "Add what you know about your class: who needs help, how long it really takes"] };
  },
  async reviewLesson(l) { await wait(700); return scriptedReview(l); },
};

/** The provider in use. A real one implements CoAuthorProvider; nothing else in the Studio changes. */
export const coAuthor: CoAuthorProvider = scriptedProvider;

/** The brief from what the lesson already says. */
export function briefFrom(l: Lesson): LessonBrief {
  const p = l.planning;
  return {
    topic: l.focus || l.title, grade: p?.grade ?? "", age: p?.ageGroup ?? "", minutes: p?.minutes ?? 0, sessions: sessionCount(l), context: p?.context ?? "",
    goals: (p?.goals ?? []).map((g) => g.text), outcomes: l.plan.outcomes, prerequisites: p?.prerequisites ?? [],
    materials: l.plan.materials.map((m) => (typeof m === "string" ? m : m.label)), constraints: "",
  };
}

export const formatName = (t: InteractionType) => FORMAT_INFO[t].name;
