import type { FlowActivity, FlowKind, Phase } from "./types";

/* The five learning phases of a lesson in the Lesson Studio, in teaching order. */

export const PHASES: { key: Phase; name: string; blurb: string; kind: FlowKind }[] = [
  { key: "intro", name: "Introduction", blurb: "Hook and purpose", kind: "discuss" },
  { key: "warmup", name: "Warm-up", blurb: "Activate what students know", kind: "question" },
  { key: "concept", name: "Concept", blurb: "Explain and show", kind: "explain" },
  { key: "handson", name: "Hands-on", blurb: "Students build, test and explore", kind: "steps" },
  { key: "wrapup", name: "Wrap-up & reflection", blurb: "Check and reflect", kind: "reflect" },
];

/** The phase an activity belongs to: as set, else from its stage name and kind. */
export function phaseOf(a: Pick<FlowActivity, "phase" | "stage" | "kind">, index = 1): Phase {
  if (a.phase) return a.phase;
  const st = a.stage.toLowerCase();
  if (st.includes("warm")) return "warmup";
  if (st.includes("wrap") || a.kind === "reflect" || a.kind === "check") return "wrapup";
  if (st.includes("intro") || (index === 0 && (a.kind === "discuss" || a.kind === "setup"))) return "intro";
  if (["explain", "demo", "question"].includes(a.kind)) return "concept";
  return "handson";
}

export const sessionOf = (a: Pick<FlowActivity, "session">) => a.session ?? 1;

/** Moves an activity into a phase (and, if given, another session), keeping the teaching order: session by session,
    and by phase inside each session. */
export function placeInPhase(flow: FlowActivity[], id: string, phase: Phase, session?: number): FlowActivity[] {
  const item = flow.find((a) => a.id === id);
  if (!item) return flow;
  const rest = flow.filter((a) => a.id !== id);
  const order = PHASES.map((p) => p.key);
  const ranks = rest.map((a, i) => sessionOf(a) * 10 + order.indexOf(phaseOf(a, i)));
  const mine = (session ?? sessionOf(item)) * 10 + order.indexOf(phase);
  const lastSame = ranks.lastIndexOf(mine);
  const firstLater = ranks.findIndex((r) => r > mine);
  const at = lastSame >= 0 ? lastSame + 1 : firstLater >= 0 ? firstLater : rest.length;
  return [...rest.slice(0, at), { ...item, phase, stage: stageFor(item, phase), ...(session ? { session } : {}) }, ...rest.slice(at)];
}

/** The stage label students see: follows the phase unless the author named the stage themselves. */
export const stageFor = (a: FlowActivity, phase: Phase) => (PHASES.some((p) => p.name === a.stage) ? PHASES.find((p) => p.key === phase)!.name : a.stage);

/* The CodeBrave lesson signature, as students see it: the class learns together, makes something in the coding
   tool, then comes back to look at what they learned. Read from the five phases, so every lesson has it. */

export type Beat = "learn" | "make" | "back";
export const BEATS: { key: Beat; name: string }[] = [
  { key: "learn", name: "Learn together" },
  { key: "make", name: "Make it" },
  { key: "back", name: "Look back" },
];
export function beatOf(a: Pick<FlowActivity, "phase" | "stage" | "kind">, index = 1): Beat {
  const p = phaseOf(a, index);
  return p === "handson" ? "make" : p === "wrapup" ? "back" : "learn";
}

/** The parts a plan leaves out, session by session: every session needs something to learn together and something to
    make, and the lesson ends by looking back. (Earlier sessions always end with the quick tap, so a question there is
    a bonus.) Extras for pairs who finish early don't count. Used on the server too: plain data only. */
export function missingBeats(acts: { session?: number; phase: Phase; extra?: boolean }[], sessions: number): { session: number; beat: Beat }[] {
  const out: { session: number; beat: Beat }[] = [];
  for (let n = 1; n <= sessions; n++) for (const { key } of BEATS) {
    if (key === "back" && n < sessions) continue;
    if (!acts.some((a) => !a.extra && (a.session ?? 1) === n && beatOf({ phase: a.phase, stage: "", kind: "explain" }) === key)) out.push({ session: n, beat: key });
  }
  return out;
}
