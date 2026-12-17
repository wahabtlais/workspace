import type { ExperienceType, Phase, TeachingMode } from "./types";

/* The contract between the Lesson Studio and the server's lesson-planning endpoint (server/coauthor).
   Plain data and types only: no React, no store, so the server can use it too.

   The browser sends a brief built from the lesson's own planning fields; the server builds the model prompt
   itself. A request can't carry a prompt, a model name, generation settings or any learner data. */

export const PLAN_API = { status: "/api/coauthor/status", plan: "/api/coauthor/plan" } as const;
/** Sent with every request. A cross-site page can't add it without a CORS preflight, which the server never grants. */
export const CLIENT_HEADER = "X-CodeBrave-Client";
export const CLIENT_NAME = "lesson-studio";

/** Size limits for a planning request, checked again on the server. */
export const BRIEF_LIMITS = {
  topic: 300, grade: 40, age: 40, context: 1500, constraints: 1000, item: 300,
  goals: 8, outcomes: 10, prerequisites: 8, materials: 15, minutesMax: 240, sessions: 4, lessonGoals: 12, bodyBytes: 32_000,
} as const;

/** What the model may produce, checked on the server and again (as the final authority) by checkPlan. */
export const PLAN_LIMITS = { activities: 20, goals: 6, list: 10, activityMinutesMax: 120 } as const;

// Every key of the lesson model's unions, listed through a Record so a new value is a compile error until added here.
const EXPERIENCE: Record<ExperienceType, true> = { explain: true, demo: true, interactive: true, simulation: true, coding: true, physical: true, assessment: true, reflection: true };
const MODE: Record<TeachingMode, true> = { teacher: true, guided: true, independent: true };
const PHASE: Record<Phase, true> = { intro: true, warmup: true, concept: true, handson: true, wrapup: true };
export const EXPERIENCE_KEYS = Object.keys(EXPERIENCE) as ExperienceType[];
export const MODE_KEYS = Object.keys(MODE) as TeachingMode[];
export const PHASE_KEYS = Object.keys(PHASE) as Phase[];

/** The editors a coding activity may open. A model can't know a real project link, so it may only point at an editor. */
export const EDITOR_HOME = { makecode: "https://makecode.microbit.org/", scratch: "https://scratch.mit.edu/projects/editor/" } as const;

export interface PlanBriefPayload {
  topic: string; grade: string; age: string;
  /** The whole lesson, all sessions together. */
  minutes: number;
  /** How many class sessions the lesson takes (1 when left out). */
  sessions?: number;
  context: string;
  goals: string[]; outcomes: string[]; prerequisites: string[]; materials: string[]; constraints: string;
}

export interface PlanApiRequest {
  lessonId: string;
  brief: PlanBriefPayload;
  /** The lesson's existing goals, so the plan can link activities to them by id. */
  lessonGoals: { id: string; text: string }[];
}

export interface PlanApiMeta {
  provider: string;
  /** The model that answered, as the provider reports it. */
  model: string;
  /** The first answer failed the checks and the model was asked once to correct it. */
  repaired: boolean;
  warnings: string[];
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number; cost?: number };
}

export type PlanErrorCode =
  | "bad_request" | "too_large" | "forbidden" | "not_configured" | "rate_limited" | "busy"
  | "timeout" | "provider_auth" | "provider_credits" | "provider_refused" | "provider_rejected" | "provider_unavailable"
  | "output_limit" | "invalid_output" | "internal";

export interface PlanApiError { code: PlanErrorCode; message: string; retryable: boolean; retryAfterSeconds?: number }

/** `plan` is untrusted: the Studio checks it with checkPlan before anyone sees it. */
export type PlanApiResponse = { ok: true; plan: Record<string, unknown>; meta: PlanApiMeta } | { ok: false; error: PlanApiError };

export interface PlanStatus { available: boolean; provider: string; reason?: string }
export interface StatusApiResponse { plan: PlanStatus }
