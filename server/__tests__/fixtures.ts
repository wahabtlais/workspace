import { EDITOR_HOME, type PlanApiRequest } from "../../src/upskilling/coauthorPlanContract";

/* Shared test data for the co-author API: a fake OpenRouter and a plan that passes every check. Not a real key. */

export const KEY = "sk-or-v1-TESTKEY-0000-never-real-0000";
export const MODEL = "test-vendor/test-model";

export const REQUEST: PlanApiRequest = {
  lessonId: "l-test",
  brief: { topic: "Events: make the micro:bit react", grade: "6", age: "11–12", minutes: 45, context: "Pairs share a laptop.", goals: [], outcomes: [], prerequisites: [], materials: ["micro:bit per pair"], constraints: "" },
  lessonGoals: [{ id: "g-1", text: "Explain what an event is" }],
};

/** A plan that passes every server check, in the shape the schema asks for (nulls for optional fields).
    `goalId` is the existing goal the activities link to. */
export function validPlan(goalId = "g-1"): Record<string, unknown> {
  const act = (o: Record<string, unknown>) => ({ studentText: "", studentDone: null, teacher: "Guide the class.", students: "Pairs work together.", hints: [], ask: [], goalIds: [goalId], extension: false, interaction: null, ...o });
  return {
    title: "Events: make it react", summary: "Pairs discover events and build a reacting program.",
    goals: ["Use an event block to make a program react"], outcomes: ["Students can name an event in their program"], prerequisites: ["Can open MakeCode"],
    materials: ["micro:bit per pair"], prep: ["Charge the micro:bits"], rationale: "From the familiar to the new.",
    phases: [{ phase: "intro", purpose: "Hook" }, { phase: "concept", purpose: "Explain events" }, { phase: "handson", purpose: "Build" }],
    activities: [
      act({ title: "What makes things happen?", phase: "intro", type: "explain", mode: "teacher", minutes: 5, ask: ["What happens when you press a doorbell?"] }),
      act({ title: "Which one is an event?", phase: "warmup", type: "assessment", mode: "independent", minutes: 5, studentText: "Choose the event.", interaction: { type: "quiz", prompt: "Which one is an event?", options: ["Pressing button A", "The colour blue"], answer: 0, explain: "Pressing a button is something that happens." } }),
      act({ title: "Try the events", phase: "concept", type: "interactive", mode: "guided", minutes: 10, studentText: "Click each object and watch.", interaction: { type: "events", prompt: "Click each object.", objects: [{ emoji: "🔔", label: "Bell", event: "when clicked", response: "It rings." }], takeaway: "An event makes something happen." } }),
      act({ title: "Build a reacting badge", phase: "handson", type: "coding", mode: "guided", minutes: 20, studentText: "Build it in MakeCode.", goalIds: ["goal:Use an event block to make a program react"], interaction: { type: "code", prompt: "Make the micro:bit react to button A.", tool: "makecode", url: EDITOR_HOME.makecode, steps: ["Add an on button A pressed block"] } }),
      act({ title: "What did your program react to?", phase: "wrapup", type: "reflection", mode: "independent", minutes: 5, studentText: "Write one sentence.", interaction: { type: "open", prompt: "Which event did you use?" } }),
    ],
  };
}

export type Call = { url: string; init: RequestInit; body: Record<string, unknown> };
/** A fake OpenRouter: answers each call with the next reply (the last one repeats). */
export function fakeOpenRouter(replies: (() => Response | Promise<Response>)[]) {
  const calls: Call[] = [];
  const fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init, body: JSON.parse(String(init.body)) });
    return replies[Math.min(calls.length - 1, replies.length - 1)]();
  };
  return { fetch, calls };
}

/** A successful chat completion whose message content is the given plan (or text). */
export const completion = (content: unknown, extra: Record<string, unknown> = {}) => () => new Response(JSON.stringify({
  id: "gen-1", model: MODEL, choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content: typeof content === "string" ? content : JSON.stringify(content) } }],
  usage: { prompt_tokens: 1000, completion_tokens: 2000, total_tokens: 3000, cost: 0.01 }, ...extra,
}), { status: 200, headers: { "Content-Type": "application/json" } });

/** An OpenRouter error response; its message includes the key and internal detail, which must never reach the browser. */
export const httpError = (status: number, headers: Record<string, string> = {}) => () => new Response(JSON.stringify({ error: { code: status, message: `provider says ${KEY} internal detail` } }), { status, headers: { "Content-Type": "application/json", ...headers } });
