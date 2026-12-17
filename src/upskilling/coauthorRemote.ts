import * as React from "react";
import type { Lesson } from "./types";
import { scriptedProvider, type CoAuthorProvider, type LessonBrief, type PlanResult, type RawPlan } from "./coauthor";
import { BRIEF_LIMITS, CLIENT_HEADER, CLIENT_NAME, PLAN_API, type PlanApiRequest, type PlanApiResponse, type PlanStatus, type StatusApiResponse } from "./coauthorPlanContract";

/* Lesson planning with an AI model, through the server's co-author API (server/coauthor). The browser never sees
   the provider, its key or its settings: it sends a brief and gets back an untrusted plan, which the Studio checks
   (checkPlan) like any other suggestion. Only planning uses the model; the other co-author tasks stay simulated.

   Which planner runs is the server's configuration: if the server says AI planning is available, Plan uses it
   (people can still choose the simulated planner). A static host without the API means simulated. */

/** A failure the Studio can show as it is. */
export class CoAuthorError extends Error {
  constructor(message: string, public retryable: boolean, public code?: string) { super(message); }
}

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;
const OFF: PlanStatus = { available: false, provider: "simulated", reason: "This site has no co-author API." };
const plain = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/<[^>]*>/g, "").trim().slice(0, max) : "");

/** Whether the server can plan with a model. Anything but a well-formed JSON answer (a static host answers with the
    app's own page) means no. */
export async function fetchPlanStatus(f: Fetcher = fetch): Promise<PlanStatus> {
  try {
    const r = await f(PLAN_API.status, { headers: { Accept: "application/json", [CLIENT_HEADER]: CLIENT_NAME } });
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("application/json")) return OFF;
    const b = (await r.json()) as Partial<StatusApiResponse>;
    if (!b?.plan || typeof b.plan.available !== "boolean") return OFF;
    return { available: b.plan.available, provider: plain(b.plan.provider, 40) || "simulated", ...(b.plan.reason ? { reason: plain(b.plan.reason, 200) } : {}) };
  } catch {
    return OFF;
  }
}

/** The request: the brief and the lesson's goals, trimmed to the server's limits. Nothing else about the lesson, and
    nothing about learners, is sent. */
export function planRequest(l: Lesson, b: LessonBrief): PlanApiRequest {
  const t = (s: string, n: number) => s.trim().slice(0, n);
  const ls = (xs: string[], n: number) => xs.map((x) => t(x, BRIEF_LIMITS.item)).filter(Boolean).slice(0, n);
  return {
    lessonId: l.id,
    brief: {
      topic: t(b.topic, BRIEF_LIMITS.topic), grade: t(b.grade, BRIEF_LIMITS.grade), age: t(b.age, BRIEF_LIMITS.age),
      minutes: Math.max(0, Math.min(BRIEF_LIMITS.minutesMax, Math.round(b.minutes || 0))), sessions: Math.max(1, Math.min(BRIEF_LIMITS.sessions, Math.round(b.sessions || 1))), context: t(b.context, BRIEF_LIMITS.context),
      goals: ls(b.goals, BRIEF_LIMITS.goals), outcomes: ls(b.outcomes, BRIEF_LIMITS.outcomes), prerequisites: ls(b.prerequisites, BRIEF_LIMITS.prerequisites),
      materials: ls(b.materials, BRIEF_LIMITS.materials), constraints: t(b.constraints, BRIEF_LIMITS.constraints),
    },
    lessonGoals: (l.planning?.goals ?? []).slice(0, BRIEF_LIMITS.lessonGoals).map((g) => ({ id: g.id, text: t(g.text, BRIEF_LIMITS.item) })),
  };
}

/** Plans through the server. The wait covers a model call and one correction. */
export function remotePlanner(f: Fetcher = (i, init) => fetch(i, init), timeoutMs = 210_000): CoAuthorProvider["planLesson"] {
  return async (l, brief, signal): Promise<PlanResult> => {
    const ctl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutMs);
    const stop = () => ctl.abort();
    signal?.addEventListener("abort", stop);
    let r: Response;
    try {
      r = await f(PLAN_API.plan, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", [CLIENT_HEADER]: CLIENT_NAME }, body: JSON.stringify(planRequest(l, brief)), signal: ctl.signal });
    } catch {
      if (timedOut) throw new CoAuthorError("The AI model took too long to answer. Try again.", true, "timeout");
      if (signal?.aborted) throw new CoAuthorError("Cancelled.", false, "cancelled");
      throw new CoAuthorError("The Studio couldn't reach the server. Check your connection and try again.", true, "network");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
    }
    let body: PlanApiResponse;
    try { body = (await r.json()) as PlanApiResponse; } catch { throw new CoAuthorError("The server sent an answer the Studio couldn't read. Try again.", true, "unreadable"); }
    if (!body || body.ok !== true) {
      const e = body && body.ok === false ? body.error : undefined;
      throw new CoAuthorError(plain(e?.message, 600) || "The plan couldn't be written. Try again.", e ? !!e.retryable : true, e?.code);
    }
    if (!body.plan || typeof body.plan !== "object") throw new CoAuthorError("The server sent no plan. Try again.", true, "unreadable");
    return {
      raw: body.plan as RawPlan,
      from: { source: "model", provider: plain(body.meta?.provider, 40) || "AI provider", model: plain(body.meta?.model, 100) || "unknown model" },
      warnings: Array.isArray(body.meta?.warnings) ? body.meta.warnings.map((w) => plain(w, 300)).filter(Boolean).slice(0, 10) : [],
    };
  };
}

/** The co-author with model planning: every other task stays simulated. */
export const modelPlanningProvider: CoAuthorProvider = { ...scriptedProvider, label: "AI model", planLesson: remotePlanner() };

/** The planner to use: the model when the server offers it and the person hasn't chosen the simulated one. */
export function planProviderFor(status: PlanStatus | undefined, preferSimulated: boolean): CoAuthorProvider {
  return status?.available && !preferSimulated ? modelPlanningProvider : scriptedProvider;
}

let pending: Promise<PlanStatus> | undefined;
/** The server's planning status, asked once per page load. Undefined while asking. */
export function usePlanStatus(): PlanStatus | undefined {
  const [s, set] = React.useState<PlanStatus>();
  React.useEffect(() => {
    let live = true;
    (pending ??= fetchPlanStatus()).then((v) => { if (live) set(v); });
    return () => { live = false; };
  }, []);
  return s;
}
