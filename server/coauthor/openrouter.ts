import type { PlanErrorCode } from "../../src/upskilling/coauthorPlanContract";
import type { CoauthorConfig } from "./config";

/* A model client: one structured completion. The planning service (plan.ts) only knows this interface, so another
   gateway or provider can replace OpenRouter without touching planning, validation or the Studio. */

export interface ChatMessage { role: "system" | "user" | "assistant"; content: string }
export interface StructuredRequest { messages: ChatMessage[]; schemaName: string; schema: Record<string, unknown> }
export interface ModelReply {
  content: string;
  /** The model that answered, as reported by the provider. */
  model: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number; cost?: number };
}
export interface ModelClient {
  readonly provider: string;
  complete(req: StructuredRequest, signal?: AbortSignal): Promise<ModelReply>;
}

/** A failure described for people. `message` never contains provider internals, prompts or credentials. */
export class ProviderError extends Error {
  constructor(public code: PlanErrorCode, message: string, public retryable: boolean, public retryAfterSeconds?: number, public status?: number) {
    super(message);
  }
}

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const retryAfterOf = (r: Response) => {
  const s = Number(r.headers.get("retry-after"));
  return Number.isFinite(s) && s > 0 ? Math.min(3600, Math.round(s)) : undefined;
};

/** OpenRouter's documented HTTP errors, in words the Studio can show. */
export function errorForStatus(status: number, retryAfter?: number): ProviderError {
  switch (status) {
    case 401: return new ProviderError("provider_auth", "The AI service did not accept the server's credentials. Ask whoever runs the server to check the OpenRouter API key.", false, undefined, status);
    case 402: return new ProviderError("provider_credits", "The AI service account has run out of credits. Ask whoever runs the server to add credits.", retryAfter !== undefined, retryAfter, status);
    case 403: return new ProviderError("provider_refused", "The AI service declined this request (a content, permission or spending limit). Change the brief or ask whoever runs the server.", false, undefined, status);
    case 408: case 524: return new ProviderError("timeout", "The AI service took too long to answer. Try again.", true, undefined, status);
    case 429: return new ProviderError("rate_limited", "The AI service is busy (rate limited). Wait a moment, then try again.", true, retryAfter, status);
    case 400: case 404: case 413: case 422:
      return new ProviderError("provider_rejected", "The AI service could not handle the request. The configured model may not support structured output; ask whoever runs the server to check OPENROUTER_MODEL.", false, undefined, status);
    default: return new ProviderError("provider_unavailable", "The AI service is unavailable right now. Try again in a moment.", true, retryAfter, status);
  }
}

export function openRouterClient(cfg: CoauthorConfig["openrouter"], fetchImpl: Fetch = fetch): ModelClient {
  return {
    provider: "OpenRouter",
    async complete(req, signal) {
      const ctl = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, cfg.timeoutMs);
      const stop = () => ctl.abort();
      signal?.addEventListener("abort", stop);
      let res: Response;
      try {
        res = await fetchImpl(cfg.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json", "X-OpenRouter-Title": "CodeBrave Lesson Studio" },
          body: JSON.stringify({
            model: cfg.model,
            messages: req.messages,
            temperature: cfg.temperature,
            max_tokens: cfg.maxTokens,
            response_format: { type: "json_schema", json_schema: { name: req.schemaName, strict: true, schema: req.schema } },
            // Only route to endpoints that support every parameter above, structured output included.
            provider: { require_parameters: true },
          }),
          signal: ctl.signal,
        });
      } catch {
        if (timedOut) throw new ProviderError("timeout", "The AI service took too long to answer. Try again.", true);
        if (signal?.aborted) throw new ProviderError("internal", "The request was cancelled.", false);
        throw new ProviderError("provider_unavailable", "The server could not reach the AI service. Try again in a moment.", true);
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", stop);
      }
      if (!res.ok) throw errorForStatus(res.status, retryAfterOf(res));
      let body: Record<string, unknown>;
      try { body = (await res.json()) as Record<string, unknown>; } catch { throw new ProviderError("provider_unavailable", "The AI service sent an answer the server could not read. Try again.", true); }
      // Errors can arrive inside a 200 response: at the top level, or on the choice (mid-generation).
      const choice = (Array.isArray(body.choices) ? body.choices[0] : undefined) as Record<string, unknown> | undefined;
      const err = (body.error ?? choice?.error) as { code?: unknown } | undefined;
      if (err) throw errorForStatus(typeof err.code === "number" && err.code !== 200 ? err.code : 502);
      const finish = choice?.finish_reason;
      if (finish === "length") throw new ProviderError("output_limit", "The plan was longer than the server's output limit. Try a shorter lesson, or ask whoever runs the server to raise OPENROUTER_MAX_TOKENS.", true);
      if (finish === "content_filter") throw new ProviderError("provider_refused", "The AI service declined to answer this brief (content filter). Change the brief and try again.", false);
      if (finish === "error") throw new ProviderError("provider_unavailable", "The AI service stopped while writing the plan. Try again.", true);
      const msg = (choice?.message ?? {}) as Record<string, unknown>;
      if (typeof msg.refusal === "string" && msg.refusal.trim()) throw new ProviderError("provider_refused", "The AI model declined to write this plan. Change the brief and try again.", false);
      if (typeof msg.content !== "string" || !msg.content.trim()) throw new ProviderError("invalid_output", "The AI model sent an empty answer. Try again.", true);
      const u = body.usage as Record<string, unknown> | undefined;
      const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
      return {
        content: msg.content,
        model: typeof body.model === "string" && body.model ? body.model : cfg.model,
        usage: u ? { promptTokens: n(u.prompt_tokens), completionTokens: n(u.completion_tokens), totalTokens: n(u.total_tokens), ...(typeof u.cost === "number" ? { cost: u.cost } : {}) } : undefined,
      };
    },
  };
}
