import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { useUp } from "../store";
import { FORMATS, formatIssues } from "../activityFormats";
import { PHASES } from "../phases";
import { blockers, checkActivity, checkPlan, checkQuestion, coAuthor, briefFrom, SIMULATED, type QuestionText } from "../coauthor";
import { acceptActivities, acceptField, acceptList, undoChange } from "../coauthorApply";
import { CM_NAME } from "../pages/Studio";
import { TODAY } from "../seed";
import type { FlowActivity, Lesson } from "../types";

/* The co-author's guarantees, tested through its public functions and the shared store:
   generated content is validated against the Studio's own registry, nothing changes until it is accepted,
   accepting changes only the working draft and is recorded, and undo puts things back without overwriting
   newer work. */

const data = () => useUp.getState().data;
const lesson = (id = "l-events") => data().lessons.find((l) => l.id === id)!;
const act = (id: string, l = lesson()) => l.flow!.find((a) => a.id === id)!;
const json = (v: unknown) => JSON.stringify(v);

beforeEach(() => useUp.getState().reset());

describe("generated activities are validated against the registered formats", () => {
  for (const format of FORMATS) {
    test(`a generated “${format}” activity passes the Studio's checks`, async () => {
      const raw = await coAuthor.draftActivity(lesson(), { phase: "concept", goalId: "ev-g1", idea: "", format });
      const c = checkActivity(raw, lesson(), "concept");
      assert.equal(c.unsupported, undefined);
      assert.equal(c.activity.interaction?.type, format);
      assert.deepEqual(blockers(lesson(), c), [], "no blocking problems");
      assert.deepEqual(formatIssues(c.activity.interaction!).filter((i) => i.level === "fix"), [], "the format's own schema is satisfied");
    });
  }

  test("every activity in a generated plan uses a registered format or none", async () => {
    const p = checkPlan((await coAuthor.planLesson(lesson(), briefFrom(lesson()))).raw, lesson());
    assert.ok(p.activities.length >= 5);
    for (const c of p.activities) {
      assert.equal(c.unsupported, undefined);
      if (c.activity.interaction) assert.ok(FORMATS.includes(c.activity.interaction.type));
      assert.ok(PHASES.some((ph) => ph.key === c.activity.phase));
    }
  });

  test("a format the Studio doesn't have is rejected", () => {
    const c = checkActivity({ title: "Watch", interaction: { type: "video", url: "https://example.org" } }, lesson(), "concept");
    assert.equal(c.unsupported, "video");
    assert.equal(c.activity.interaction, undefined);
    assert.ok(blockers(lesson(), c).length > 0, "cannot be accepted");
  });

  test("an invalid configuration of a registered format is blocked", () => {
    const c = checkActivity({ title: "Check", studentText: "Choose.", interaction: { type: "quiz", prompt: "Which?", options: ["Only one"], answer: 0, explain: "x" } }, lesson(), "wrapup");
    assert.equal(c.unsupported, undefined);
    assert.ok(blockers(lesson(), c).some((b) => /two answers/.test(b)));
  });

  test("unknown keys are dropped and markup is stripped", () => {
    const c = checkActivity({ title: "<b>Hi</b><script>alert(1)</script>", onClick: "alert(1)", html: "<img onerror=x>", phase: "concept" }, lesson(), "concept");
    assert.ok(!/[<>]/.test(c.activity.title));
    assert.ok(!("onClick" in c.activity) && !("html" in c.activity));
    assert.ok(c.issues.some((i) => /Ignored/.test(i.text)));
  });
});

describe("goal references", () => {
  test("goals the lesson doesn't have are not linked or invented", () => {
    const c = checkActivity({ title: "T", goalIds: ["ev-g1", "g-does-not-exist"] }, lesson(), "concept");
    assert.deepEqual(c.activity.goalIds, ["ev-g1"]);
    assert.ok(c.issues.some((i) => /doesn't have/.test(i.text)));
  });

  test("accepting drops links to goals that no longer exist, and adds no goals", () => {
    const goalsBefore = json(lesson().planning!.goals);
    const a: FlowActivity = { ...checkActivity({ title: "T" }, lesson(), "concept").activity, goalIds: ["ev-g2", "g-gone"] };
    const r = acceptActivities("l-events", [a], "test");
    assert.equal(r.dropped, 1);
    assert.deepEqual(act(r.ids[0]).goalIds, ["ev-g2"]);
    assert.equal(json(lesson().planning!.goals), goalsBefore);
  });
});

describe("nothing changes until a suggestion is accepted", () => {
  test("generating, checking and reviewing suggestions leaves the data untouched", async () => {
    const before = json(data());
    const l = lesson();
    checkActivity(await coAuthor.draftActivity(l, { phase: "warmup", idea: "", format: "auto" }), l, "warmup");
    checkPlan((await coAuthor.planLesson(l, briefFrom(l))).raw, l);
    await coAuthor.improveText({ text: act("ev-4").studentText!, action: "clearer", audience: "student", topic: l.title });
    await coAuthor.reviewLesson(l);
    assert.equal(json(data()), before);
  });
});

describe("accepting", () => {
  test("changes only the working draft of the intended lesson", () => {
    const before = data();
    const em = lesson("l-emoji-story");
    const releases = json(em.releases);
    const c = checkActivity({ title: "Extra check", studentText: "Answer.", phase: "wrapup" }, em, "wrapup");
    const r = acceptActivities("l-emoji-story", [c.activity], "Added a check");
    const after = data();
    const em2 = lesson("l-emoji-story");
    assert.equal(json(em2.releases), releases, "published releases never change");
    assert.equal(em2.status, "published", "the live version stays published");
    assert.ok(em2.history.some((h) => h.status === "draft" && h.version.endsWith("-draft")), "a new draft version holds the change");
    assert.equal(act(r.ids[0], em2).phase, "wrapup");
    for (const k of ["classes", "responses", "activityProgress", "progress"] as const) assert.equal(json(after[k]), json(before[k]), `${k} unchanged`);
    for (const l of after.lessons.filter((x) => x.id !== "l-emoji-story")) assert.equal(json(l), json(before.lessons.find((x) => x.id === l.id)), `${l.id} unchanged`);
  });

  test("records who accepted what, when, as a simulated suggestion", () => {
    const c = checkActivity({ title: "T", phase: "intro" }, lesson(), "intro");
    const r = acceptActivities("l-events", [c.activity], "Added T");
    const log = lesson().aiChanges!.at(-1)!;
    assert.equal(log.id, r.changeId);
    assert.deepEqual({ by: log.by, at: log.at, source: log.source, change: log.change }, { by: CM_NAME, at: TODAY, source: "simulated", change: { op: "addActivities", ids: r.ids } });
    assert.deepEqual(act(r.ids[0]).aiFields, ["activity"]);
    assert.equal(SIMULATED, "Simulated suggestion");
  });

  test("list additions never replace or duplicate what is there", () => {
    const before = lesson().plan.outcomes;
    const r = acceptList("l-events", "outcomes", [{ text: before[0] }, { text: "A new outcome" }], "outcomes");
    assert.equal(r.added, 1);
    assert.deepEqual(lesson().plan.outcomes, [...before, "A new outcome"]);
  });
});

describe("undo", () => {
  test("restores the text, its confirmation and the markers, and keeps the history", () => {
    const orig = act("ev-4");
    assert.equal(orig.studentStatus, "confirmed");
    const id = acceptField("l-events", "ev-4", "studentText", "1. Click.\n2. Watch.", "clearer");
    assert.equal(act("ev-4").studentStatus, "proposed", "changed wording needs confirming");
    assert.deepEqual(act("ev-4").aiFields, ["studentText"]);
    assert.deepEqual(undoChange("l-events", id), { ok: true });
    const a = act("ev-4");
    assert.equal(a.studentText, orig.studentText);
    assert.equal(a.studentStatus, "confirmed", "back to the confirmed original");
    assert.equal(a.aiFields, undefined, "no co-author marker on content that is no longer the co-author's");
    const log = lesson().aiChanges!;
    assert.equal(log.length, 1, "the accepted change stays in the history");
    assert.deepEqual(log[0].undone, { at: TODAY, by: CM_NAME });
  });

  test("accept, undo, accept again gives a consistent history", () => {
    const orig = act("ev-4").studentText;
    const a1 = acceptField("l-events", "ev-4", "studentText", "Version one.", "one");
    undoChange("l-events", a1);
    const a2 = acceptField("l-events", "ev-4", "studentText", "Version two.", "two");
    const log = lesson().aiChanges!;
    assert.deepEqual(log.map((c) => [c.id, !!c.undone]), [[a1, true], [a2, false]]);
    assert.deepEqual(log.map((c) => c.change.op === "setActivityField" && c.change.before), [orig, orig], "both start from the original text");
    assert.equal(act("ev-4").studentText, "Version two.");
    assert.deepEqual(act("ev-4").aiFields, ["studentText"]);
    assert.deepEqual(undoChange("l-events", a1), { ok: false, reason: "This change was already undone.", canForce: false });
    assert.deepEqual(undoChange("l-events", a2), { ok: true });
    assert.equal(act("ev-4").studentStatus, "confirmed");
  });

  test("a later edit by a person is not overwritten without asking", () => {
    const id = acceptField("l-events", "ev-4", "studentText", "Suggested.", "s");
    useUp.getState().update((d) => { d.lessons.find((l) => l.id === "l-events")!.flow!.find((a) => a.id === "ev-4")!.studentText = "Edited by a person."; });
    const r = undoChange("l-events", id);
    assert.equal(r.ok, false);
    assert.equal(r.ok === false && r.canForce, true);
    assert.equal(act("ev-4").studentText, "Edited by a person.", "the newer edit is kept");
    assert.equal(lesson().aiChanges![0].undone, undefined);
    assert.deepEqual(undoChange("l-events", id, true), { ok: true }, "only with explicit confirmation");
  });

  test("an older change can't be undone under a newer one on the same text", () => {
    const orig = act("ev-4").studentText;
    const a = acceptField("l-events", "ev-4", "studentText", "First.", "first");
    const b = acceptField("l-events", "ev-4", "studentText", "Second.", "second");
    const r = undoChange("l-events", a, true);
    assert.equal(r.ok, false, "even when forced");
    assert.equal(act("ev-4").studentText, "Second.");
    assert.deepEqual(undoChange("l-events", b), { ok: true });
    assert.deepEqual(undoChange("l-events", a), { ok: true });
    assert.equal(act("ev-4").studentText, orig);
  });

  test("undoing added activities removes exactly those activities", () => {
    const flow = json(lesson().flow);
    const c = checkActivity({ title: "T", phase: "concept" }, lesson(), "concept");
    const r = acceptActivities("l-events", [c.activity], "T");
    assert.deepEqual(undoChange("l-events", r.changeId), { ok: true });
    assert.equal(json(lesson().flow), flow);
  });

  test("undoing added goals that activities use asks first, then removes the links too", () => {
    const r = acceptList("l-events", "goals", [{ id: "g-new", text: "A new goal" }], "goal");
    useUp.getState().update((d) => { d.lessons.find((l) => l.id === "l-events")!.flow![0].goalIds!.push("g-new"); });
    const first = undoChange("l-events", r.changeId);
    assert.equal(first.ok === false && first.canForce, true);
    assert.deepEqual(undoChange("l-events", r.changeId, true), { ok: true });
    assert.ok(!lesson().planning!.goals.some((g) => g.id === "g-new"));
    assert.ok(!lesson().flow!.some((a) => a.goalIds?.includes("g-new")));
  });
});

describe("knowledge-check answers are protected", () => {
  const q: QuestionText = { prompt: "Which is an event?", options: ["Pressing A", "A loop", "A sprite"], answer: 0, explain: "It happens." };

  test("a suggestion that moves the answer or changes the number of options is rejected", () => {
    assert.ok(checkQuestion(q, { ...q, answer: 1 }).length > 0);
    assert.ok(checkQuestion(q, { ...q, options: ["Pressing A", "A loop"] }).length > 0);
    assert.ok(checkQuestion(q, { ...q, options: ["Pressing A", "", "A sprite"] }).length > 0);
    assert.deepEqual(checkQuestion(q, { ...q, prompt: "Which one is an event?" }), []);
  });

  test("the co-author's rewording keeps the right answer and the options", async () => {
    const ev5 = act("ev-5").interaction!;
    const before: QuestionText = { prompt: ev5.prompt, options: ev5.quiz!.options, answer: ev5.quiz!.answer, explain: ev5.quiz!.explain };
    const { notes: _n, ...after } = await coAuthor.improveQuestion(before);
    assert.deepEqual(checkQuestion(before, after), []);
    assert.equal(after.answer, before.answer);
  });
});

describe("teacher guidance", () => {
  test("an empty field can be drafted from the activity, as a suggestion only", async () => {
    const before = json(data());
    const a: Lesson["flow"] = lesson().flow;
    const r = await coAuthor.draftGuidance(lesson(), { ...a![0], teacher: "" });
    assert.ok(r.text.trim().length > 20);
    assert.equal(json(data()), before, "drafting changes nothing until accepted");
  });
});
