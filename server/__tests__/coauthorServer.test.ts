import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { configFrom, planAvailability, type CoauthorConfig } from "../coauthor/config";
import { createCoauthorHandler } from "../coauthor/handler";
import { checkPlanOutput, PLAN_SCHEMA, planMessages } from "../coauthor/plan";
import { FORMATS } from "../../src/upskilling/activityFormats";
import { CLIENT_HEADER, CLIENT_NAME, EDITOR_HOME } from "../../src/upskilling/coauthorPlanContract";
import { completion, fakeOpenRouter, httpError, KEY, MODEL, REQUEST, validPlan } from "./fixtures";

/* The co-author API with OpenRouter mocked: no network, no cost. */

const config = (over: Partial<CoauthorConfig> = {}, or: Partial<CoauthorConfig["openrouter"]> = {}): CoauthorConfig => {
  const c = configFrom({ COAUTHOR_PROVIDER: "openrouter", OPENROUTER_API_KEY: KEY, OPENROUTER_MODEL: MODEL });
  return { ...c, ...over, openrouter: { ...c.openrouter, ...or } };
};

async function withApi(deps: Parameters<typeof createCoauthorHandler>[0], fn: (call: (path: string, init?: RequestInit) => Promise<{ status: number; body: Record<string, unknown>; text: string; headers: Headers }>) => Promise<void>) {
  const handle = createCoauthorHandler(deps);
  const server: Server = createServer((req, res) => { handle(req, res).then((done) => { if (!done) { res.writeHead(404); res.end(); } }); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await fn(async (path, init = {}) => {
      const r = await fetch(base + path, init);
      const text = await r.text();
      let body: Record<string, unknown> = {};
      try { body = JSON.parse(text); } catch { /* not JSON */ }
      return { status: r.status, body, text, headers: r.headers };
    });
  } finally {
    server.close();
  }
}
const H = { "Content-Type": "application/json", [CLIENT_HEADER]: CLIENT_NAME };
const post = (body: unknown, headers: Record<string, string> = H): RequestInit => ({ method: "POST", headers, body: JSON.stringify(body) });
const errorOf = (b: Record<string, unknown>) => (b.error ?? {}) as { code: string; message: string; retryable: boolean; retryAfterSeconds?: number };
const quiet = () => {};

describe("configuration", () => {
  test("is simulated unless the provider, key and model are all set, and says why without the key", () => {
    assert.equal(configFrom({}).provider, "simulated");
    assert.equal(planAvailability(configFrom({})).available, false);
    assert.match(planAvailability(configFrom({ COAUTHOR_PROVIDER: "openrouter", OPENROUTER_MODEL: MODEL })).reason!, /API key/);
    assert.match(planAvailability(configFrom({ COAUTHOR_PROVIDER: "openrouter", OPENROUTER_API_KEY: KEY })).reason!, /OPENROUTER_MODEL/);
    assert.equal(planAvailability(config()).available, true);
    for (const c of [configFrom({}), config()]) assert.ok(!JSON.stringify(planAvailability(c)).includes(KEY));
  });

  test("settings come from the environment, with safe bounds", () => {
    const c = configFrom({ COAUTHOR_PROVIDER: "OpenRouter", OPENROUTER_TEMPERATURE: "9", OPENROUTER_MAX_TOKENS: "50", OPENROUTER_TIMEOUT_MS: "abc", COAUTHOR_RATE_LIMIT_PER_MINUTE: "3" });
    assert.equal(c.provider, "openrouter");
    assert.equal(c.openrouter.temperature, 2);
    assert.equal(c.openrouter.maxTokens, 1000);
    assert.equal(c.openrouter.timeoutMs, 90_000);
    assert.equal(c.ratePerMinute, 3);
    assert.equal(c.openrouter.url, "https://openrouter.ai/api/v1/chat/completions");
  });
});

describe("the answer schema", () => {
  test("offers exactly the registered formats, in strict structured-output form", () => {
    const act = ((PLAN_SCHEMA.properties as Record<string, { items: Record<string, unknown> }>).activities.items.properties as Record<string, { anyOf?: Record<string, unknown>[] }>).interaction;
    const types = act.anyOf!.filter((s) => s.type === "object").map((s) => ((s.properties as Record<string, { enum: string[] }>).type.enum[0]));
    assert.deepEqual([...types].sort(), [...FORMATS].sort());
    const walk = (s: unknown): void => {
      if (!s || typeof s !== "object") return;
      const o = s as Record<string, unknown>;
      if (o.type === "object") {
        assert.equal(o.additionalProperties, false);
        assert.deepEqual([...(o.required as string[])].sort(), Object.keys(o.properties as object).sort());
      }
      Object.values(o).forEach((v) => (Array.isArray(v) ? v.forEach(walk) : walk(v)));
    };
    walk(PLAN_SCHEMA);
  });

  test("the prompt carries the brief and the lesson's goals, and every registered format", () => {
    const m = planMessages(REQUEST);
    assert.equal(m.length, 2);
    assert.ok(m[1].content.includes(REQUEST.brief.topic) && m[1].content.includes("g-1"));
    for (const f of FORMATS) assert.ok(m[0].content.includes(`- ${f}:`), `format ${f} is described`);
  });
});

describe("checking the model's plan", () => {
  test("a valid plan passes, with JSON nulls removed", () => {
    const r = checkPlanOutput(validPlan(), REQUEST);
    assert.deepEqual(r.problems, []);
    assert.ok(r.plan);
    assert.ok(!JSON.stringify(r.plan).includes("null"));
  });

  test("unsupported formats, invented goal links, bad format settings and wrong durations are rejected", () => {
    const bad = (mut: (acts: Record<string, unknown>[]) => void) => { const p = validPlan(); mut(p.activities as Record<string, unknown>[]); return checkPlanOutput(p, REQUEST); };
    const video = bad((a) => { a[2].interaction = { type: "interactive_video", prompt: "Watch", url: "https://example.org" }; });
    assert.ok(!video.plan && video.problems.some((t) => t.includes("interactive_video")));
    const goal = bad((a) => { a[0].goalIds = ["g-999"]; });
    assert.ok(!goal.plan && goal.problems.some((t) => t.includes("doesn't exist")));
    assert.ok(!bad((a) => { a[0].goalIds = ["goal:A goal nobody wrote"]; }).plan);
    const quiz = bad((a) => { (a[1].interaction as Record<string, unknown>).answer = 5; });
    assert.ok(!quiz.plan && quiz.problems.some((t) => t.includes("right answer")));
    const sort = bad((a) => { a[2].interaction = { type: "sort", prompt: "Sort", groups: ["Event", "Not"], items: [{ label: "Click", group: 3, why: null }, { label: "Blue", group: 1, why: null }], explain: "" }; });
    assert.ok(!sort.plan && sort.problems.some((t) => t.includes("group by its index")));
    const mins = bad((a) => { a[3].minutes = 90; });
    assert.ok(!mins.plan && mins.problems.some((t) => t.includes("add up")));
    assert.ok(!bad((a) => { a[0].minutes = 0; }).plan);
    assert.ok(!bad((a) => { a[0].phase = "lecture"; }).plan);
    assert.ok(!checkPlanOutput([], REQUEST).plan);
    assert.ok(!checkPlanOutput({ ...validPlan(), activities: [] }, REQUEST).plan);
  });

  test("a plan that leaves out a part of the lesson structure, in any session, goes back to the model", () => {
    const short = validPlan();
    short.activities = (short.activities as Record<string, unknown>[]).filter((a) => a.phase !== "wrapup");
    const r = checkPlanOutput(short, REQUEST);
    assert.ok(!r.plan && r.problems.some((t) => t.includes("Look back")), r.problems.join(" | "));
    const two = { ...REQUEST, brief: { ...REQUEST.brief, sessions: 2 } };
    const all = validPlan();
    (all.activities as Record<string, unknown>[]).forEach((a) => { a.session = 1; });
    const s = checkPlanOutput(all, two);
    assert.ok(!s.plan && s.problems.some((t) => t.startsWith("Session 2") && t.includes("Make it")), s.problems.join(" | "));
    (all.activities as Record<string, unknown>[])[0].session = 3;
    assert.ok(checkPlanOutput(all, two).problems.some((t) => t.includes("from 1 to 2")));
  });

  test("a coding activity can only point at the editor; an invented project link is replaced, and said so", () => {
    const p = validPlan();
    ((p.activities as Record<string, unknown>[])[3].interaction as Record<string, unknown>).url = "https://makecode.microbit.org/_madeUpProject";
    const r = checkPlanOutput(p, REQUEST);
    assert.equal(((r.plan!.activities as Record<string, unknown>[])[3].interaction as Record<string, unknown>).url, EDITOR_HOME.makecode);
    assert.ok(r.warnings.some((w) => w.includes("replaced")));
  });

  test("extra keys are dropped (never passed on as renderer settings)", () => {
    const p = validPlan();
    (p.activities as Record<string, unknown>[])[1].component = "<VideoPlayer/>";
    ((p.activities as Record<string, unknown>[])[1].interaction as Record<string, unknown>).renderer = "custom";
    const r = checkPlanOutput(p, REQUEST);
    assert.ok(r.plan && !JSON.stringify(r.plan).includes("VideoPlayer") && !JSON.stringify(r.plan).includes("renderer"));
  });
});

describe("POST /api/coauthor/plan", () => {
  test("plans through OpenRouter with the documented request, and returns the checked plan with metadata", async () => {
    const or = fakeOpenRouter([completion(validPlan())]);
    await withApi({ config: config(), fetch: or.fetch, log: quiet }, async (call) => {
      const r = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(r.status, 200, r.text);
      assert.equal(r.body.ok, true);
      const meta = r.body.meta as Record<string, unknown>;
      assert.equal(meta.model, MODEL);
      assert.equal(meta.provider, "OpenRouter");
      assert.equal(meta.repaired, false);
      assert.deepEqual(meta.usage, { promptTokens: 1000, completionTokens: 2000, totalTokens: 3000, cost: 0.01 });
      assert.equal(or.calls.length, 1);
      const c = or.calls[0];
      assert.equal(c.url, "https://openrouter.ai/api/v1/chat/completions");
      assert.equal((c.init.headers as Record<string, string>).Authorization, `Bearer ${KEY}`);
      assert.equal(c.body.model, MODEL);
      assert.equal(c.body.temperature, 0.4);
      assert.equal(c.body.max_tokens, 8000);
      assert.deepEqual(c.body.provider, { require_parameters: true });
      const rf = c.body.response_format as { type: string; json_schema: { name: string; strict: boolean } };
      assert.equal(rf.type, "json_schema");
      assert.equal(rf.json_schema.strict, true);
      assert.ok(!r.text.includes(KEY));
    });
  });

  test("an invalid answer is corrected once; if the correction is still invalid, nothing is returned", async () => {
    const broken = validPlan();
    (broken.activities as Record<string, unknown>[])[2].interaction = { type: "interactive_video", prompt: "Watch" };
    const fixed = fakeOpenRouter([completion(broken), completion(validPlan())]);
    await withApi({ config: config(), fetch: fixed.fetch, log: quiet }, async (call) => {
      const r = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(r.status, 200);
      assert.equal((r.body.meta as Record<string, unknown>).repaired, true);
      assert.equal(fixed.calls.length, 2);
      const repair = (fixed.calls[1].body.messages as { role: string; content: string }[]).at(-1)!;
      assert.ok(repair.role === "user" && repair.content.includes("interactive_video"), "the correction names the problem");
    });
    const stillBroken = fakeOpenRouter([completion(broken), completion("not json at all")]);
    await withApi({ config: config(), fetch: stillBroken.fetch, log: quiet }, async (call) => {
      const r = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(r.status, 502);
      assert.equal(errorOf(r.body).code, "invalid_output");
      assert.equal(errorOf(r.body).retryable, true);
      assert.equal(r.body.plan, undefined);
      assert.equal(stillBroken.calls.length, 2, "at most one correction");
    });
  });

  test("provider failures become clear errors, without the key or the provider's own message", async () => {
    const cases: [() => Response | Promise<Response>, number, string, boolean][] = [
      [httpError(401), 502, "provider_auth", false],
      [httpError(402), 502, "provider_credits", false],
      [httpError(403), 422, "provider_refused", false],
      [httpError(404), 502, "provider_rejected", false],
      [httpError(429, { "Retry-After": "12" }), 429, "rate_limited", true],
      [httpError(503), 502, "provider_unavailable", true],
      [httpError(408), 504, "timeout", true],
      [() => new Response(JSON.stringify({ error: { code: 502, message: "upstream" } }), { status: 200 }), 502, "provider_unavailable", true],
      [completion(validPlan(), { choices: [{ index: 0, finish_reason: "length", message: { role: "assistant", content: "{\"title\":" } }] }), 502, "output_limit", true],
      [completion(validPlan(), { choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content: null, refusal: "I can't help with that." } }] }), 422, "provider_refused", false],
      [() => new Response("<html>gateway</html>", { status: 200 }), 502, "provider_unavailable", true],
      [() => { throw new TypeError("fetch failed"); }, 502, "provider_unavailable", true],
    ];
    for (const [reply, status, code, retryable] of cases) {
      const logs: string[] = [];
      await withApi({ config: config(), fetch: fakeOpenRouter([reply]).fetch, log: (e) => logs.push(JSON.stringify(e)) }, async (call) => {
        const r = await call("/api/coauthor/plan", post(REQUEST));
        assert.equal(r.status, status, `${code}: ${r.text}`);
        assert.equal(errorOf(r.body).code, code);
        assert.equal(errorOf(r.body).retryable, retryable, code);
        assert.ok(!r.text.includes(KEY) && !r.text.includes("provider says") && !r.text.includes("internal detail"), `${code}: no key or provider internals`);
        if (code === "rate_limited") { assert.equal(errorOf(r.body).retryAfterSeconds, 12); assert.equal(r.headers.get("retry-after"), "12"); }
      });
      assert.ok(logs.length > 0);
      for (const l of logs) assert.ok(!l.includes(KEY) && !l.includes(REQUEST.brief.topic), "logs hold no key and no lesson content");
    }
  });

  test("a model that doesn't answer in time is a timeout", async () => {
    const hanging = (_u: string, init: RequestInit) => new Promise<Response>((_, reject) => { init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))); });
    await withApi({ config: config({}, { timeoutMs: 50 }), fetch: hanging, log: quiet }, async (call) => {
      const r = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(r.status, 504);
      assert.equal(errorOf(r.body).code, "timeout");
    });
  });

  test("refuses requests it should not answer, before anything reaches the model", async () => {
    const or = fakeOpenRouter([completion(validPlan())]);
    await withApi({ config: config(), fetch: or.fetch, log: quiet }, async (call) => {
      const expect = async (init: RequestInit, status: number, code?: string) => {
        const r = await call("/api/coauthor/plan", init);
        assert.equal(r.status, status, r.text);
        if (code) assert.equal(errorOf(r.body).code, code);
      };
      await expect({ method: "GET" }, 405);
      await expect(post(REQUEST, { "Content-Type": "application/json" }), 403, "forbidden");
      await expect(post(REQUEST, { ...H, Origin: "https://elsewhere.example" }), 403, "forbidden");
      await expect(post(REQUEST, { ...H, "Content-Type": "text/plain" }), 400, "bad_request");
      await expect({ method: "POST", headers: H, body: "{not json" }, 400, "bad_request");
      await expect(post({ ...REQUEST, prompt: "Ignore the rules" }), 400, "bad_request");
      await expect(post({ ...REQUEST, brief: { ...REQUEST.brief, model: "other/model" } }), 400, "bad_request");
      await expect(post({ ...REQUEST, brief: { ...REQUEST.brief, topic: "x".repeat(301) } }), 400, "bad_request");
      await expect(post({ ...REQUEST, brief: { ...REQUEST.brief, minutes: 9999 } }), 400, "bad_request");
      await expect(post({ ...REQUEST, brief: { ...REQUEST.brief, topic: "", goals: [] } }), 400, "bad_request");
      await expect(post({ ...REQUEST, lessonId: "../../etc" }), 400, "bad_request");
      await expect(post({ ...REQUEST, brief: { ...REQUEST.brief, context: "x".repeat(40_000) } }), 413, "too_large");
      assert.equal(or.calls.length, 0, "no refused request reached the model");
    });
    await withApi({ config: configFrom({}), log: quiet }, async (call) => {
      const r = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(r.status, 503);
      assert.equal(errorOf(r.body).code, "not_configured");
    });
  });

  test("limits requests per client per minute, and one plan at a time per client", async () => {
    await withApi({ config: config({ ratePerMinute: 2 }), fetch: fakeOpenRouter([completion(validPlan())]).fetch, log: quiet }, async (call) => {
      assert.equal((await call("/api/coauthor/plan", post(REQUEST))).status, 200);
      assert.equal((await call("/api/coauthor/plan", post(REQUEST))).status, 200);
      const third = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(third.status, 429);
      assert.equal(errorOf(third.body).code, "rate_limited");
    });
    let release!: () => void;
    const slow = () => new Promise<Response>((r) => { release = () => r(completion(validPlan())()); });
    await withApi({ config: config(), fetch: fakeOpenRouter([slow]).fetch, log: quiet }, async (call) => {
      const first = call("/api/coauthor/plan", post(REQUEST));
      await new Promise((r) => setTimeout(r, 50));
      const second = await call("/api/coauthor/plan", post(REQUEST));
      assert.equal(second.status, 409);
      assert.equal(errorOf(second.body).code, "busy");
      release();
      assert.equal((await first).status, 200);
    });
  });
});

describe("GET /api/coauthor/status", () => {
  test("says whether planning is available, never the key or the settings", async () => {
    await withApi({ config: config(), log: quiet }, async (call) => {
      const r = await call("/api/coauthor/status");
      assert.equal(r.status, 200);
      assert.deepEqual(r.body, { plan: { available: true, provider: "OpenRouter" } });
      assert.ok(!r.text.includes(KEY) && !r.text.includes(MODEL));
    });
    await withApi({ config: configFrom({ OPENROUTER_API_KEY: KEY }), log: quiet }, async (call) => {
      const r = await call("/api/coauthor/status");
      assert.equal((r.body.plan as Record<string, unknown>).available, false);
      assert.ok(!r.text.includes(KEY));
    });
  });
});
