import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { useUp } from "../store";
import { blockers, briefFrom, proposePlan, scriptedProvider, type CoAuthorProvider, type LessonBrief } from "../coauthor";
import { acceptActivities, acceptLessonText, acceptList, undoChange } from "../coauthorApply";
import { CoAuthorError, fetchPlanStatus, modelPlanningProvider, planProviderFor, planRequest, remotePlanner, type Fetcher } from "../coauthorRemote";
import { createCoauthorHandler } from "../../../server/coauthor/handler";
import { configFrom } from "../../../server/coauthor/config";
import { completion, fakeOpenRouter, KEY, MODEL, validPlan } from "../../../server/__tests__/fixtures";

/* Lesson planning with a model, from the Studio's side: which planner is used, what is sent, how the answer is
   checked and accepted, and that the model's plan goes through the same apply, provenance and undo path as the
   simulated one. The model is always mocked: these tests never call OpenRouter. */

const data = () => useUp.getState().data;
const lesson = (id = "l-events") => data().lessons.find((l) => l.id === id)!;
const json = (v: unknown) => JSON.stringify(v);
const goalId = () => lesson().planning!.goals[0].id;
const brief = (): LessonBrief => ({ ...briefFrom(lesson()), minutes: 45 });
/** What planning must never change: releases and versions, classes, learners' answers and progress, other lessons. */
const protectedState = (): Record<string, string> => ({
  releases: json(data().lessons.map((l) => l.releases)), versions: json(data().lessons.map((l) => l.version)),
  classes: json(data().classes), responses: json(data().responses), progress: json(data().activityProgress),
  others: json(data().lessons.filter((l) => l.id !== "l-events")),
});
const sameProtected = (a: Record<string, string>, b: Record<string, string>, why: string) => { for (const k of Object.keys(a)) assert.ok(a[k] === b[k], `${why}: ${k} changed`); };
/** The parts of a lesson a plan can change. */
const content = () => { const l = lesson(); return json({ title: l.title, focus: l.focus, flow: l.flow, planning: l.planning }); };

beforeEach(() => useUp.getState().reset());

/** The real co-author API in-process, with OpenRouter mocked; gives a planner that talks to it. */
async function withModelPlanner(replies: Parameters<typeof fakeOpenRouter>[0], fn: (p: CoAuthorProvider, calls: ReturnType<typeof fakeOpenRouter>["calls"]) => Promise<void>) {
  const or = fakeOpenRouter(replies);
  const handle = createCoauthorHandler({ config: configFrom({ COAUTHOR_PROVIDER: "openrouter", OPENROUTER_API_KEY: KEY, OPENROUTER_MODEL: MODEL }), fetch: or.fetch, log: () => {} });
  const server = createServer((req, res) => { void handle(req, res); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const f: Fetcher = (path, init) => fetch(base + path, init);
  try { await fn({ ...scriptedProvider, label: "AI model", planLesson: remotePlanner(f) }, or.calls); }
  finally { server.close(); }
}
const reply = (status: number, body: unknown, type = "application/json"): Fetcher => async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "Content-Type": type } });

describe("choosing the planner", () => {
  test("the model plans only when the server says it is available and the person hasn't chosen the simulated planner", () => {
    assert.equal(planProviderFor(undefined, false), scriptedProvider);
    assert.equal(planProviderFor({ available: false, provider: "simulated" }, false), scriptedProvider);
    assert.equal(planProviderFor({ available: true, provider: "OpenRouter" }, false), modelPlanningProvider);
    assert.equal(planProviderFor({ available: true, provider: "OpenRouter" }, true), scriptedProvider);
    // Only planning changes: the other four tasks stay simulated.
    for (const k of ["draftActivity", "improveText", "improveQuestion", "draftGuidance", "reviewLesson"] as const) assert.equal(modelPlanningProvider[k], scriptedProvider[k], k);
  });

  test("a site without the API (a static host answers with its own page) means simulated", async () => {
    assert.deepEqual(await fetchPlanStatus(reply(200, { plan: { available: true, provider: "OpenRouter" } })), { available: true, provider: "OpenRouter" });
    assert.equal((await fetchPlanStatus(reply(200, "<!doctype html><html></html>", "text/html"))).available, false);
    assert.equal((await fetchPlanStatus(reply(404, { error: "Not found" }))).available, false);
    assert.equal((await fetchPlanStatus(reply(200, { nope: true }))).available, false);
    assert.equal((await fetchPlanStatus(async () => { throw new TypeError("offline"); })).available, false);
  });

  test("the simulated planner still works and says it is simulated", async () => {
    const p = await proposePlan(scriptedProvider, lesson(), briefFrom(lesson()));
    assert.deepEqual(p.from, { source: "simulated" });
    assert.ok(p.activities.length >= 5);
  });
});

describe("what is sent", () => {
  test("only the brief and the lesson's goals: no learner data, no prompt, no model settings", () => {
    const r = planRequest(lesson(), briefFrom(lesson()));
    assert.deepEqual(Object.keys(r).sort(), ["brief", "lessonGoals", "lessonId"]);
    const sent = json(r);
    for (const s of data().students) assert.ok(!sent.includes(s.name) && !sent.includes(s.code), "no student names or codes");
    for (const x of data().responses) assert.ok(!sent.includes(x.id) && !sent.includes(x.learnerId), "no answers or learner ids");
    assert.ok(!/model|temperature|max_tokens|messages|prompt/i.test(Object.keys(r.brief).join(" ")));
  });
});

describe("a model's plan, end to end (mocked at OpenRouter)", () => {
  test("is checked, shown, and changes nothing until a section is accepted", async () => {
    const before = json(data());
    await withModelPlanner([completion(validPlan(goalId()))], async (planner, calls) => {
      const p = await proposePlan(planner, lesson(), brief());
      assert.equal(calls.length, 1);
      assert.deepEqual(p.from, { source: "model", provider: "OpenRouter", model: MODEL });
      assert.equal(p.activities.length, 5);
      const newGoal = p.goals.find((g) => g.isNew && g.text === "Use an event block to make a program react");
      assert.ok(newGoal, "the plan's new goal is proposed, not added");
      for (const c of p.activities) {
        // An activity linked to a proposed goal waits for that goal to be accepted; nothing else may block it.
        const waits: number = c.activity.goalIds?.includes(newGoal!.id) ? 1 : 0;
        assert.equal(blockers(lesson(), c).length, waits, `${c.activity.title}: passes the Studio's checks`);
      }
      // Rejecting (discarding) a proposal is exactly this: nothing was written.
      assert.equal(json(data()), before, "generating a plan changes nothing");
    });
  });

  test("accepted sections go through the existing apply path, with provenance, and can be undone", async () => {
    const c0 = content();
    const guard = protectedState();
    const status0 = lesson().status;
    await withModelPlanner([completion(validPlan(goalId()))], async (planner) => {
      const p = await proposePlan(planner, lesson(), brief());
      const title = acceptLessonText("l-events", "title", p.title, "Lesson title", p.from);
      const goals = acceptList("l-events", "goals", p.goals.filter((g) => g.isNew).map((g) => ({ id: g.id, text: g.text })), "Added goals", p.from);
      const outcomes = acceptList("l-events", "outcomes", p.outcomes.map((text) => ({ text })), "Added outcomes", p.from);
      const acts = acceptActivities("l-events", p.activities.map((c) => c.activity), "Added activities", p.from);
      assert.equal(lesson().title, p.title);
      assert.equal(acts.dropped, 0, "the new goal was added first, so its link is kept");
      for (const id of [title, goals.changeId, outcomes.changeId, acts.changeId]) {
        const c = lesson().aiChanges!.find((x) => x.id === id)!;
        assert.deepEqual([c.source, c.provider, c.model], ["model", "OpenRouter", MODEL]);
      }
      for (const id of acts.ids) { const a = lesson().flow!.find((x) => x.id === id)!; assert.ok(a.aiDraft && a.studentStatus === "proposed", "student wording waits for a person"); }
      sameProtected(protectedState(), guard, "accepting publishes and approves nothing");
      // Editing sends a version under review back to draft (as any Studio edit does); it never publishes or approves.
      assert.ok(lesson().status === status0 || lesson().status === "draft", `status went from ${status0} to ${lesson().status}`);
      for (const id of [acts.changeId, outcomes.changeId, goals.changeId, title]) assert.deepEqual(undoChange("l-events", id), { ok: true });
      assert.equal(content(), c0, "after undo the lesson is as it was");
      sameProtected(protectedState(), guard, "after undo");
    });
  });

  test("the Studio stays the final authority even if a bad plan got past the server", async () => {
    const bad: CoAuthorProvider = {
      ...scriptedProvider,
      async planLesson() {
        const p = validPlan(goalId());
        const acts = p.activities as Record<string, unknown>[];
        acts[2].interaction = { type: "interactive_video", prompt: "Watch this" };
        acts[1].goalIds = ["g-invented"];
        return { raw: p, from: { source: "model", provider: "OpenRouter", model: MODEL }, warnings: [] };
      },
    };
    const before = json(data());
    const p = await proposePlan(bad, lesson(), brief());
    assert.equal(p.activities[2].unsupported, "interactive_video");
    assert.ok(blockers(lesson(), p.activities[2]).some((t) => t.includes("format the Studio doesn't have")), "it can't be accepted as it is");
    assert.deepEqual(p.activities[1].activity.goalIds, [], "an invented goal link is not kept");
    assert.ok(p.activities[1].issues.some((i) => i.text.includes("doesn't have")), "and the person is told");
    assert.equal(json(data()), before);
  });

  test("an invalid answer from the model never reaches the Studio", async () => {
    const before = json(data());
    await withModelPlanner([completion("not json"), completion({ title: "x" })], async (planner, calls) => {
      await assert.rejects(proposePlan(planner, lesson(), brief()), (e: unknown) => e instanceof CoAuthorError && e.code === "invalid_output" && e.retryable);
      assert.equal(calls.length, 2, "one correction, then it stops");
    });
    assert.equal(json(data()), before);
  });
});

describe("failures", () => {
  test("server and network errors become understandable errors that say whether to retry", async () => {
    const plan = (f: Fetcher, t?: number) => remotePlanner(f, t)(lesson(), brief());
    const rejects = (f: Fetcher, code: string, retryable: boolean, t?: number) =>
      assert.rejects(plan(f, t), (e: unknown) => e instanceof CoAuthorError && e.code === code && e.retryable === retryable && e.message.length > 10);
    await rejects(reply(502, { ok: false, error: { code: "provider_unavailable", message: "The AI service is unavailable right now. Try again in a moment.", retryable: true } }), "provider_unavailable", true);
    await rejects(reply(503, { ok: false, error: { code: "not_configured", message: "AI planning isn't set up on this server.", retryable: false } }), "not_configured", false);
    await rejects(reply(502, "<html>Bad gateway</html>", "text/html"), "unreadable", true);
    await rejects(async () => { throw new TypeError("network down"); }, "network", true);
    await rejects((_p, init) => new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))), "timeout", true, 30);
  });
});

describe("the key stays on the server", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? (f === "__tests__" ? [] : files(p)) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

  test("browser code never reads server variables, calls OpenRouter, or imports server code", () => {
    const all = files("src");
    assert.ok(all.length > 50);
    for (const f of all) {
      const s = readFileSync(f, "utf8");
      assert.ok(!/OPENROUTER_|COAUTHOR_PROVIDER|process\.env/.test(s), `${f} reads no server variable`);
      assert.ok(!/openrouter\.ai/i.test(s), `${f} doesn't call OpenRouter`);
      assert.ok(!/from\s+["'](\.\.\/)+server\//.test(s), `${f} doesn't import server code`);
    }
  });

  test("Vite exposes only VITE_ variables, and the example settings are not VITE_ variables", () => {
    assert.ok(!/envPrefix/.test(readFileSync("vite.config.ts", "utf8")), "the default prefix (VITE_) is kept");
    const example = readFileSync(".env.example", "utf8");
    assert.ok(!/^\s*VITE_/m.test(example));
    assert.match(example, /^OPENROUTER_API_KEY=$/m, "the example holds no key");
  });
});
