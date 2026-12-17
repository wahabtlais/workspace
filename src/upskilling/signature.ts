import type { FlowActivity, Lesson, Phase } from "./types";
import { BEATS, beatOf, phaseOf, placeInPhase, sessionOf, stageFor, type Beat } from "./phases";

/* The CodeBrave lesson structure, the same for every lesson whoever writes it, with or without AI:
   every session is Learn together → Make it → Look back, and ends with the quick tap (Got it / Nearly / Not yet).
   The parts themselves can't be added, removed or renamed; people and the co-author only fill them in. A lesson with
   an empty part can't be published (publishBlock, checked by the publish action itself, not only by its button).
   No store or React here: the checks, the Studio and the tests use the same rule. */

export type PartState =
  | "ready"
  /** Nothing in it yet, and the lesson needs it. */
  | "empty"
  /** It has an activity, but nothing for students or the teacher to act on yet. */
  | "unfinished"
  /** Look back of an earlier session: the quick tap is always there, a question is a bonus. */
  | "tap";
export interface LessonPart { session: number; beat: Beat; name: string; items: FlowActivity[]; state: PartState }

const nameOf = (b: Beat) => BEATS.find((x) => x.key === b)!.name;
/** An activity says what happens: words for students or the teacher, or screens of its own. A title alone doesn't. */
const written = (a: FlowActivity) => !!a.title.trim() && !!(a.studentText?.trim() || a.teacher?.trim() || a.screens?.length || a.moments?.length);

type Structured = Pick<Lesson, "sessions" | "flow" | "experience">;
export const sessionCount = (l: Pick<Lesson, "sessions" | "flow">) => Math.max(1, l.sessions || 1, ...(l.flow ?? []).map(sessionOf));

/** Every part of every session, in order, with the activities in it. */
export function lessonParts(l: Structured): LessonPart[] {
  const flow = l.flow ?? [];
  const n = sessionCount(l);
  return Array.from({ length: n }, (_, k) => k + 1).flatMap((session) => BEATS.map(({ key }): LessonPart => {
    const items = flow.filter((a, i) => sessionOf(a) === session && beatOf(a, i) === key);
    const core = items.filter((a) => a.kind !== "challenge");
    const state: PartState = core.some(written) ? "ready" : key === "back" && session < n ? "tap" : core.length ? "unfinished" : "empty";
    return { session, beat: key, name: nameOf(key), items, state };
  }));
}

export interface MissingPart { session: number; beat: Beat; text: string }
/** What still stands between a lesson and the CodeBrave structure. Lessons with a runtime of their own (Dancing
    Ballerina, taught live) carry the three parts in that runtime, so this doesn't apply to them. */
export function missingParts(l: Structured): MissingPart[] {
  if (l.experience) return [];
  const many = sessionCount(l) > 1;
  return lessonParts(l).filter((p) => p.state === "empty" || p.state === "unfinished").map((p) => {
    const where = many ? `Session ${p.session}: “${p.name}”` : `“${p.name}”`;
    return { session: p.session, beat: p.beat, text: p.state === "empty" ? `${where} is empty.` : `${where} has an activity with no instructions yet.` };
  });
}

/** Why a lesson can't be published, if its structure isn't complete. */
export function publishBlock(l: Structured): string | undefined {
  const m = missingParts(l);
  return m.length ? `Fill in every part first. ${m.map((x) => x.text).join(" ")}` : undefined;
}

/* ---------------- Moving activities around the structure ---------------- */

/** Where a new activity goes when only the part is known. */
export const PHASE_FOR: Record<Beat, Phase> = { learn: "concept", make: "handson", back: "wrapup" };

/** Moves an activity to a part. Inside "Learn together" it keeps its own phase (introduction, warm-up or concept). */
export function moveToPart(l: Pick<Lesson, "sessions" | "flow">, id: string, session: number, beat: Beat): FlowActivity[] {
  const flow = l.flow ?? [];
  const i = flow.findIndex((a) => a.id === id);
  if (i < 0) return flow;
  const phase = beatOf(flow[i], i) === beat ? phaseOf(flow[i], i) : PHASE_FOR[beat];
  return placeInPhase(flow, id, phase, sessionCount(l) > 1 ? session : undefined);
}

/** Moves an activity one place earlier or later inside its part. The phases stay where they are, so the first
    activity of a session still opens it. */
export function shiftInPart(flow: FlowActivity[], id: string, dir: -1 | 1): FlowActivity[] {
  const part = flow.map((a, i) => `${sessionOf(a)}-${beatOf(a, i)}`);
  const ph = flow.map((a, i) => phaseOf(a, i));
  const i = flow.findIndex((a) => a.id === id);
  let j = i + dir;
  while (j >= 0 && j < flow.length && part[j] !== part[i]) j += dir;
  if (i < 0 || j < 0 || j >= flow.length) return flow;
  const f = [...flow];
  f[i] = { ...flow[j], phase: ph[i], stage: stageFor(flow[j], ph[i]) };
  f[j] = { ...flow[i], phase: ph[j], stage: stageFor(flow[i], ph[j]) };
  return f;
}

/* ---------------- Sessions ---------------- */

export const MAX_SESSIONS = 4;

/** Sets how many sessions a lesson takes (call it on a draft inside upUpdate). It never drops work: if a session that
    would go still has activities, nothing changes and the reason comes back. */
export function setSessions(l: Lesson, n: number): string | undefined {
  const left = (l.flow ?? []).filter((a) => sessionOf(a) > n);
  if (left.length) return `${left.length === 1 ? `“${left[0].title}” is` : `${left.length} activities are`} after Session ${n}. Move or remove ${left.length === 1 ? "it" : "them"} first.`;
  l.sessionPlan = Array.from({ length: n }, (_, k) => l.sessionPlan.find((s) => s.n === k + 1) ?? { n: k + 1, title: "", covers: [] });
  l.sessions = n;
  return undefined;
}

/** What teachers read before the lesson, filled from the activities where nobody wrote it: what each session covers,
    and the overview. Called when a version is published; anything already written stays. */
export function completePlan(l: Lesson) {
  if (!l.plan.overview.trim()) l.plan.overview = l.focus;
  for (const s of l.sessionPlan) if (!s.covers.length) s.covers = (l.flow ?? []).filter((a) => sessionOf(a) === s.n).map((a) => a.title);
}

/** The ideas a lesson's questions check, for the quick tap and the teacher's class view. */
export const ideasOf = (flow: FlowActivity[]) => [...new Set(flow.map((a) => a.interaction?.quiz?.concept ?? a.interaction?.order?.concept ?? a.interaction?.sort?.concept).filter((c): c is string => !!c))];
