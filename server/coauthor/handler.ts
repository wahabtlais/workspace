import type { IncomingMessage, ServerResponse } from "node:http";
import { BRIEF_LIMITS, CLIENT_HEADER, CLIENT_NAME, PLAN_API, type PlanApiResponse, type PlanErrorCode, type StatusApiResponse } from "../../src/upskilling/coauthorPlanContract";
import { planAvailability, type CoauthorConfig } from "./config";
import { openRouterClient, ProviderError, type Fetch, type ModelClient } from "./openrouter";
import { generatePlan, parsePlanRequest } from "./plan";

/* The co-author's HTTP endpoints, for Node's http server and Vite's dev server alike.

   GET  /api/coauthor/status  whether real lesson planning is available (never the key, never the model settings)
   POST /api/coauthor/plan    plan a lesson from a brief

   What this boundary can and can't enforce: the prototype has no user accounts and keeps lessons in the browser,
   so the server can't check who is asking or that the lesson exists. It limits what can be asked (a checked brief,
   a prompt built here), who can ask from a browser (same origin, a client header that forces a CORS preflight that
   is never granted), and how much (body size, per-client rate, one plan at a time per client, a global cap).
   Put the endpoint behind your web server's authentication (see docs/DEPLOYMENT.md). */

export interface HandlerDeps {
  config: CoauthorConfig;
  /** Tests inject a fake fetch; nothing else changes. */
  fetch?: Fetch;
  /** Or a whole model client. */
  client?: ModelClient;
  /** One line per request, without lesson content. */
  log?: (entry: Record<string, unknown>) => void;
  now?: () => number;
}

const STATUS: Record<PlanErrorCode, number> = {
  bad_request: 400, forbidden: 403, too_large: 413, busy: 409, rate_limited: 429, not_configured: 503,
  timeout: 504, provider_auth: 502, provider_credits: 502, provider_refused: 422, provider_rejected: 502, provider_unavailable: 502,
  output_limit: 502, invalid_output: 502, internal: 500,
};

const clientOf = (req: IncomingMessage, trustProxy: boolean) => {
  const fwd = trustProxy ? String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() : "";
  return fwd || req.socket.remoteAddress || "unknown";
};

function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) { reject(new ProviderError("too_large", "The request is too large.", false)); req.resume(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", () => reject(new ProviderError("bad_request", "The request could not be read.", false)));
  });
}

/** Returns a handler that answers /api/coauthor/* and returns false for anything else. */
export function createCoauthorHandler(deps: HandlerDeps) {
  const { config } = deps;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? ((e) => console.info(JSON.stringify(e)));
  const recent = new Map<string, number[]>();
  const running = new Set<string>();
  const client = () => deps.client ?? openRouterClient(config.openrouter, deps.fetch);

  const send = (res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) => {
    let s = JSON.stringify(body);
    // Belt and braces: the key is never put in a response, and is removed if anything ever echoed it.
    const key = config.openrouter.apiKey;
    if (key && s.includes(key)) s = s.split(key).join("[removed]");
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra });
    res.end(s);
  };
  const error = (res: ServerResponse, e: ProviderError) => {
    const body: PlanApiResponse = { ok: false, error: { code: e.code, message: e.message, retryable: e.retryable, ...(e.retryAfterSeconds ? { retryAfterSeconds: e.retryAfterSeconds } : {}) } };
    send(res, STATUS[e.code], body, e.retryAfterSeconds ? { "Retry-After": String(e.retryAfterSeconds) } : {});
  };

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const path = (req.url ?? "").split("?")[0];
    if (!path.startsWith("/api/coauthor/")) return false;
    const started = now();
    const avail = planAvailability(config);

    if (path === PLAN_API.status) {
      if (req.method !== "GET") { send(res, 405, { error: "Method not allowed" }, { Allow: "GET" }); return true; }
      const body: StatusApiResponse = { plan: { available: avail.available, provider: avail.available ? "OpenRouter" : "simulated", ...(avail.reason ? { reason: avail.reason } : {}) } };
      send(res, 200, body);
      return true;
    }
    if (path !== PLAN_API.plan) { send(res, 404, { error: "Not found" }); return true; }
    if (req.method !== "POST") { send(res, 405, { error: "Method not allowed" }, { Allow: "POST" }); return true; }

    const who = clientOf(req, config.trustProxy);
    const entry: Record<string, unknown> = { at: new Date(started).toISOString(), route: "plan" };
    const finish = (status: number, more: Record<string, unknown> = {}) => log({ ...entry, status, ms: now() - started, ...more });
    try {
      // Browsers only: the same site, with the Studio's header (a cross-site page would need a preflight we never grant).
      const origin = req.headers.origin;
      let sameOrigin = true;
      if (origin) { try { sameOrigin = new URL(origin).host === req.headers.host; } catch { sameOrigin = false; } }
      if (!sameOrigin || req.headers[CLIENT_HEADER.toLowerCase()] !== CLIENT_NAME) throw new ProviderError("forbidden", "This endpoint only answers the Lesson Studio on this site.", false);
      if (!String(req.headers["content-type"] ?? "").includes("application/json")) throw new ProviderError("bad_request", "Send the brief as JSON.", false);
      if (!avail.available) throw new ProviderError("not_configured", `AI planning isn't set up on this server. ${avail.reason ?? ""}`.trim(), false);

      // Rate and concurrency limits.
      const t = now();
      for (const [k, v] of recent) { const keep = v.filter((x) => t - x < 60_000); if (keep.length) recent.set(k, keep); else recent.delete(k); }
      const mine = recent.get(who) ?? [];
      if (mine.length >= config.ratePerMinute) throw new ProviderError("rate_limited", "Too many plans requested in the last minute. Wait a moment, then try again.", true, Math.max(1, Math.ceil((60_000 - (t - mine[0])) / 1000)));
      if (running.has(who)) throw new ProviderError("busy", "A plan is already being written for you. Wait for it to finish.", true);
      if (running.size >= config.maxConcurrent) throw new ProviderError("rate_limited", "The server is writing other plans right now. Try again in a moment.", true, 10);

      const raw = await readBody(req, BRIEF_LIMITS.bodyBytes);
      let body: unknown;
      try { body = JSON.parse(raw); } catch { throw new ProviderError("bad_request", "The request is not valid JSON.", false); }
      const request = parsePlanRequest(body);
      recent.set(who, [...mine, t]);
      running.add(who);
      const abort = new AbortController();
      res.on("close", () => { if (!res.writableEnded) abort.abort(); });
      try {
        const { plan, meta } = await generatePlan(request, client(), abort.signal);
        send(res, 200, { ok: true, plan, meta } satisfies PlanApiResponse);
        finish(200, { model: meta.model, repaired: meta.repaired, tokens: meta.usage?.totalTokens, warnings: meta.warnings.length });
      } finally {
        running.delete(who);
      }
    } catch (e) {
      const pe = e instanceof ProviderError ? e : new ProviderError("internal", "Something went wrong on the server. Try again.", true);
      if (!(e instanceof ProviderError)) log({ ...entry, failure: e instanceof Error ? e.name : "unknown" });
      if (!res.writableEnded && !res.destroyed) error(res, pe);
      finish(STATUS[pe.code], { code: pe.code, ...(pe.status ? { providerStatus: pe.status } : {}), ...((pe as { problems?: string[] }).problems ? { problems: (pe as { problems?: string[] }).problems!.length } : {}) });
    }
    return true;
  };
}
