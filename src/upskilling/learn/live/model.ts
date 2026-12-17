/* Dancing Ballerina: a classroom live-coding lesson in Scratch.

   The structure of the lesson and its technical settings: the order and kind of the moments, the Scratch
   scripts each moment shows, and what counts as trying a challenge idea. Everything students read and answer
   is curriculum content (content.ts, Lesson.experience) and reaches classes through published versions.
   DRAFT LESSON FLOW: no approved Dancing Ballerina teaching plan is in the repository yet. */

import type { TeachingMode } from "../../types";
import type { IdeaId } from "./content";

export const BALLERINA = "/learn-next/ballerina";
/** The lesson in the curriculum data (Curriculum Manager, Teacher Portal). */
export const LIVE_LESSON_ID = "l-ballerina";

export const LIVE_LESSON = { environment: "Scratch", format: "Classroom Live Coding" };

/* ---------------- learning modes ---------------- */

/** The three teaching modes (shared with the curriculum: types.ts TeachingMode). One lesson moves between them.
    The mode of each moment is read from the curriculum lesson flow; ACTIVITY gives the default. */
export type Mode = TeachingMode;
/** What is happening in class right now (teacher pacing, brief §7). */
export type Activity = "explain" | "demo" | "question" | "discuss" | "reflect" | "setup" | "codealong" | "fix" | "explore";

export const ACTIVITY: Record<Activity, { mode: Mode; label: string; line: string }> = {
  explain: { mode: "teacher", label: "Your teacher is explaining", line: "Listen, and look at the board." },
  demo: { mode: "teacher", label: "Your teacher is showing how", line: "Watch first. You'll build it next." },
  question: { mode: "teacher", label: "Your teacher asks the class", line: "Think first, then choose your answer." },
  discuss: { mode: "teacher", label: "Class discussion", line: "Share your ideas with the class." },
  reflect: { mode: "teacher", label: "Class reflection", line: "Think about what you learned today." },
  setup: { mode: "guided", label: "Get set up", line: "Follow the steps in Scratch." },
  codealong: { mode: "guided", label: "Code along", line: "Build the same code in Scratch." },
  fix: { mode: "guided", label: "Fix the bug", line: "Find what's wrong, then fix it." },
  explore: { mode: "independent", label: "Your turn to explore", line: "Try your own ideas. Your teacher is here if you need help." },
};


/* ---------------- Scratch blocks ---------------- */

export type Blk = (
  | { op: "flag" }
  | { op: "move"; n: number }
  | { op: "next" }
  | { op: "wait"; s: number }
  | { op: "bounce" }
  | { op: "color"; n: number }
  | { op: "forever"; body: Blk[] }
) & { fresh?: boolean };
/** A script: the first block is the hat block. */
export type Script = Blk[];

export type Category = "events" | "motion" | "looks" | "control";
export const catOf = (b: Blk): Category =>
  b.op === "flag" ? "events" : b.op === "move" || b.op === "bounce" ? "motion" : b.op === "next" || b.op === "color" ? "looks" : "control";

const flag: Blk = { op: "flag" };
export const S_FLAG: Script = [{ ...flag, fresh: true }];
export const S_MOVE10: Script = [flag, { op: "move", n: 10, fresh: true }];
export const S_MOVE50: Script = [flag, { op: "move", n: 50, fresh: true }];
export const S_NEXT3: Script = [flag, { op: "next", fresh: true }, { op: "next", fresh: true }, { op: "next", fresh: true }];
export const S_STEPS: Script = [flag, { op: "next" }, { op: "wait", s: 0.5, fresh: true }, { op: "next" }, { op: "wait", s: 0.5, fresh: true }, { op: "next" }, { op: "wait", s: 0.5, fresh: true }];
export const S_FOREVER: Script = [flag, { op: "forever", fresh: true, body: [{ op: "next" }, { op: "wait", s: 0.5 }] }];
export const S_BUGGY: Script = [flag, { op: "forever", body: [{ op: "next" }] }];
export const S_PREVIEW: Script = [flag, { op: "forever", body: [{ op: "next" }, { op: "wait", s: 0.5 }] }];

/* ---------------- the student's own dance (independent practice) ---------------- */

export type Backdrop = "plain" | "theatre" | "park" | "night";
export interface Sandbox { wait: number; move: number | null; bounce: boolean; color: number | null; backdrop: Backdrop }
export const DEFAULT_SANDBOX: Sandbox = { wait: 0.5, move: null, bounce: false, color: null, backdrop: "plain" };

export function sandboxScript(sb: Sandbox): Script {
  const body: Blk[] = [{ op: "next" }];
  if (sb.move !== null) body.push({ op: "move", n: sb.move });
  if (sb.bounce) body.push({ op: "bounce" });
  if (sb.color !== null) body.push({ op: "color", n: sb.color });
  body.push({ op: "wait", s: sb.wait });
  return [flag, { op: "forever", body }];
}

/** When a challenge idea counts as tried, from the student's dance. The ideas' wording is curriculum content. */
export const IDEA_TESTS: Record<IdeaId, (s: Sandbox) => boolean> = {
  faster: (s) => s.wait < 0.5,
  travel: (s) => (s.move ?? 0) !== 0,
  edge: (s) => (s.move ?? 0) !== 0 && s.bounce,
  colour: (s) => s.color !== null || s.backdrop !== "plain",
};

export function changesOf(sb: Sandbox): string[] {
  const c: string[] = [];
  if (sb.wait !== DEFAULT_SANDBOX.wait) c.push(sb.wait < DEFAULT_SANDBOX.wait ? "She dances faster" : "She dances slower");
  if (sb.move) c.push("She travels across the stage");
  if (sb.bounce) c.push("She turns at the edge");
  if (sb.color !== null) c.push("She changes colour");
  if (sb.backdrop !== "plain") c.push(`New backdrop: ${sb.backdrop}`);
  return c;
}

/* ---------------- scenes and moments ---------------- */

export type Companion =
  | { kind: "preview" }
  | { kind: "sprite" }
  | { kind: "costumes" }
  | { kind: "sandbox"; readOnly?: boolean }
  | { kind: "code"; role: "demo" | "build" | "fix"; script: Script; run: "open" | "after" | "none"; fixed?: Script; caption?: string };

export interface LiveMoment {
  id: string;
  act: Activity;
  /** Label of the main button. */
  next?: string;
  companion?: Companion;
}
export interface LiveScene { id: string; moments: LiveMoment[] }

/** Order and kind of the moments. Titles, goals and guide lines are curriculum content (content.ts). */
export const LIVE_SCENES: LiveScene[] = [
  { id: "s1", moments: [
    { id: "s1.1", act: "explain", companion: { kind: "preview" } },
    { id: "s1.2", act: "question", companion: { kind: "preview" } },
    { id: "s1.3", act: "setup", companion: { kind: "sprite" }, next: "I'm ready" },
  ] },
  { id: "s2", moments: [
    { id: "s2.1", act: "demo", companion: { kind: "code", role: "demo", script: S_FLAG, run: "none" } },
    { id: "s2.2", act: "question", companion: { kind: "code", role: "demo", script: S_FLAG, run: "after" } },
    { id: "s2.3", act: "codealong", companion: { kind: "code", role: "build", script: S_FLAG, run: "none" }, next: "I've finished coding" },
  ] },
  { id: "s3", moments: [
    { id: "s3.1", act: "demo", companion: { kind: "code", role: "demo", script: S_MOVE10, run: "open" } },
    { id: "s3.2", act: "question", companion: { kind: "code", role: "demo", script: S_MOVE50, run: "after" } },
    { id: "s3.3", act: "codealong", companion: { kind: "code", role: "build", script: S_MOVE10, run: "open", caption: "Run it here to see what yours should do." }, next: "I've finished coding" },
  ] },
  { id: "s4", moments: [
    { id: "s4.1", act: "explain", companion: { kind: "costumes" } },
    { id: "s4.2", act: "question", companion: { kind: "code", role: "demo", script: S_NEXT3, run: "after" } },
    { id: "s4.3", act: "codealong", companion: { kind: "code", role: "build", script: S_STEPS, run: "open" }, next: "I've finished coding" },
  ] },
  { id: "s5", moments: [
    { id: "s5.1", act: "discuss", companion: { kind: "code", role: "demo", script: S_STEPS, run: "none" } },
    { id: "s5.2", act: "codealong", companion: { kind: "code", role: "build", script: S_FOREVER, run: "open" }, next: "I've finished coding" },
    { id: "s5.3", act: "fix", companion: { kind: "code", role: "fix", script: S_BUGGY, fixed: S_FOREVER, run: "open" } },
  ] },
  { id: "s6", moments: [
    { id: "s6.1", act: "explore", companion: { kind: "sandbox" }, next: "I've finished" },
    { id: "s6.2", act: "discuss", companion: { kind: "sandbox", readOnly: true } },
    { id: "s6.3", act: "reflect", companion: { kind: "sandbox", readOnly: true }, next: "Finish the lesson" },
  ] },
];

/** Which point of a demonstration highlights which block of its script (by position). */
export const DEMO_HL: Record<string, (number | undefined)[]> = { "s2.1": [0, 0, undefined], "s3.1": [undefined, 1, undefined] };

export const LIVE_FLOW = LIVE_SCENES.flatMap((scene) => scene.moments.map((m) => ({ scene, m })));
export const LIVE_FIRST = LIVE_FLOW[0].m.id;
export const flowIndex = (id: string) => Math.max(0, LIVE_FLOW.findIndex((f) => f.m.id === id));
export const modeOf = (m: LiveMoment) => ACTIVITY[m.act].mode;
