import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { useUp } from "../store";
import { blockers, briefFrom, checkActivity, checkPlan, coAuthor, proposePlan } from "../coauthor";
import { acceptActivities, acceptList } from "../coauthorApply";
import { PLAN_LIMITS } from "../coauthorPlanContract";
import { beatOf, sessionOf } from "../phases";
import { lessonParts, missingParts, moveToPart, publishBlock, setSessions, shiftInPart } from "../signature";
import { createLesson, emptyLesson, publishApproved } from "../pages/Studio";
import { StudioNew } from "../pages/NewLesson";
import { ProjectPlayer } from "../learn/project/ProjectLesson";
import type { FlowActivity, Lesson, UpData } from "../types";

/* The CodeBrave structure: every lesson is Learn together, Make it, Look back, in every session, whoever writes it
   and with or without AI. Nothing with an empty part can be published. */

// Creating a lesson shows a message that closes itself after a while; nothing here waits for it.
Object.defineProperty(globalThis, "window", { value: { setTimeout: () => 0, clearTimeout: () => {} }, configurable: true });

const data = () => useUp.getState().data;
const lesson = (id: string) => data().lessons.find((l) => l.id === id)!;
const update = (fn: (d: UpData) => void) => useUp.getState().update(fn);
const draft = (title: string, sessions: number, minutes = 45 * sessions, over: Partial<Lesson> = {}): Lesson => ({ ...emptyLesson("new", title, sessions), planning: { grade: "Grade 5", minutes, goals: [], prerequisites: [] }, ...over });
const plan = (l: Lesson) => proposePlan(coAuthor, l, { ...briefFrom(l), topic: l.title });
const act = (id: string, phase: FlowActivity["phase"], session?: number, over: Partial<FlowActivity> = {}): FlowActivity => ({ ...checkActivity({ title: id, studentText: "Do it.", phase }, draft("x", 4), phase!).activity, id, session, ...over });
const approve = (id: string) => update((d) => { const l = d.lessons.find((x) => x.id === id)!; l.status = "approved"; l.history.at(-1)!.status = "approved"; });

beforeEach(() => useUp.getState().reset());

describe("the structure every lesson has", () => {
  test("every lesson students can reach today has all its parts", () => {
    const released = data().lessons.filter((l) => l.releases?.length);
    assert.ok(released.length >= 5);
    for (const l of released) for (const r of l.releases!) assert.deepEqual(missingParts({ sessions: l.sessions, experience: l.experience, flow: r.snapshot.flow }), [], `${l.id} v${r.version}`);
  });

  test("a new lesson starts with the three parts in every session, all empty, and the tap covers earlier sessions", () => {
    const l = draft("New", 2);
    assert.deepEqual(lessonParts(l).map((p) => `${p.session} ${p.name}: ${p.state}`), [
      "1 Learn together: empty", "1 Make it: empty", "1 Look back: tap", "2 Learn together: empty", "2 Make it: empty", "2 Look back: empty",
    ]);
    assert.equal(missingParts(l).length, 5);
  });

  test("an activity with only a title, or an extra for early finishers, doesn't fill a part", () => {
    const l = draft("New", 1, 45, { flow: [act("a", "concept", undefined, { studentText: "", teacher: "" }), act("b", "handson", undefined, { kind: "challenge" }), act("c", "wrapup")] });
    assert.deepEqual(lessonParts(l).map((p) => p.state), ["unfinished", "empty", "ready"]);
    assert.ok(publishBlock(l)!.includes("Make it"));
  });
});

describe("moving activities and changing sessions", () => {
  const l = draft("New", 2, 90, { flow: [act("warm", "warmup", 1), act("idea", "concept", 1), act("make1", "handson", 1), act("learn2", "concept", 2), act("make2", "handson", 2), act("end", "wrapup", 2)] });
  const ids = (f: FlowActivity[]) => f.map((a) => a.id).join(" ");

  test("moving to another part or session keeps the teaching order", () => {
    const f = moveToPart(l, "idea", 2, "make");
    assert.equal(ids(f), "warm make1 learn2 make2 idea end");
    const moved = f.find((a) => a.id === "idea")!;
    assert.deepEqual([sessionOf(moved), beatOf(moved)], [2, "make"]);
  });

  test("shifting stays inside the part", () => {
    assert.equal(ids(shiftInPart(l.flow!, "idea", -1)), "idea warm make1 learn2 make2 end");
    assert.equal(shiftInPart(l.flow!, "make1", 1), l.flow);
  });

  test("fewer sessions is refused while a later one still has activities, and nothing is lost", () => {
    const x: Lesson = JSON.parse(JSON.stringify(l));
    assert.match(setSessions(x, 1)!, /3 activities/);
    assert.deepEqual([x.sessions, x.flow!.length, x.sessionPlan.length], [2, 6, 2]);
    assert.equal(setSessions(x, 3), undefined);
    assert.deepEqual([x.sessions, x.sessionPlan.length], [3, 3]);
  });
});

describe("AI fills the parts in, and can't change them", () => {
  test("Rock Paper Scissors: two 45-minute sessions, every part filled, every activity usable", async () => {
    const l = draft("Rock Paper Scissors", 2);
    const p = await plan(l);
    const withGoals = { ...l, planning: { ...l.planning!, goals: p.goals } };
    for (const c of p.activities) assert.deepEqual(blockers(withGoals, c), [], c.activity.title);
    const flow = p.activities.map((c) => c.activity);
    assert.deepEqual(missingParts({ ...l, flow }), []);
    for (const n of [1, 2]) assert.equal(flow.filter((a) => sessionOf(a) === n).reduce((t, a) => t + a.minutes!, 0), 45, `session ${n}`);
    assert.ok(flow.some((a) => a.interaction?.type === "code") && flow.some((a) => a.interaction?.type === "quiz"));
  });

  test("any topic, for one to four sessions, comes back complete", async () => {
    for (const topic of ["Loops that draw patterns", "Traffic lights", "A Scratch cat that dances"]) for (const n of [1, 2, 3, 4]) {
      const l = draft(topic, n);
      const p = await plan(l);
      assert.deepEqual(missingParts({ ...l, flow: p.activities.map((c) => c.activity) }), [], `${topic} × ${n}`);
      assert.ok(p.activities.length <= PLAN_LIMITS.activities, `${topic} × ${n}: ${p.activities.length}`);
    }
  });

  test("a plan that leaves a part out says which one, and that part stays empty", () => {
    const l = draft("New", 1);
    const p = checkPlan({ title: "T", summary: "S", goals: [], activities: [{ title: "Explain", studentText: "Look.", phase: "concept" }, { title: "Build", studentText: "Build.", phase: "handson" }] }, l);
    assert.ok(p.issues.some((i) => i.text.includes("Look back")), p.issues.map((i) => i.text).join(" | "));
    assert.equal(missingParts({ ...l, flow: p.activities.map((c) => c.activity) }).length, 1);
  });

  test("a suggestion can't add a session the lesson doesn't have", () => {
    const c = checkActivity({ title: "T", studentText: "Do it.", phase: "concept", session: 7 }, draft("New", 2), "concept");
    assert.equal(c.activity.session, 1);
    assert.ok(c.issues.some((i) => i.text.includes("session")));
  });
});

describe("publishing", () => {
  test("a lesson with an empty part can't be published, even when it was approved", () => {
    const id = createLesson(data().stage.id, "Half a lesson");
    update((d) => { d.lessons.find((x) => x.id === id)!.flow = [act("a", "concept"), act("b", "handson")]; });
    approve(id);
    assert.match(publishApproved(id)!, /Look back/);
    assert.equal(lesson(id).releases?.length ?? 0, 0);
    assert.notEqual(lesson(id).status, "published");
  });

  test("from a blank page to the student's screen", async () => {
    const id = createLesson(data().stage.id, "Rock Paper Scissors", 2);
    update((d) => { d.lessons.find((x) => x.id === id)!.planning = { minutes: 90, goals: [], prerequisites: [] }; });
    const p = await plan(lesson(id));
    acceptList(id, "goals", p.goals, "Goals", p.from);
    acceptActivities(id, p.activities.map((c) => c.activity), "Filled in", p.from);
    assert.ok(publishApproved(id), "a draft nobody approved is refused");
    approve(id);
    assert.equal(publishApproved(id), undefined);
    assert.equal(lesson(id).releases!.length, 1);
    assert.ok(lesson(id).sessionPlan.every((s) => s.covers.length), "teachers see what each session covers");
    update((d) => { d.classes.find((k) => k.id === "cls-ch-6A")!.openLessonId = id; });
    Object.assign(useUp.getInitialState(), { data: data() });
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={[`/learn-next/lesson/${id}/play`]}><Routes><Route path="/learn-next/lesson/:lessonId/play" element={<ProjectPlayer />} /></Routes></MemoryRouter>);
    for (const t of ["Play it for real", "Learn together", "Make it", "Look back"]) assert.ok(html.includes(t), t);
  });
});

test("the new-lesson page shows the three parts before anything is written", () => {
  const html = renderToStaticMarkup(<MemoryRouter><StudioNew /></MemoryRouter>);
  for (const t of ["Learn together", "Make it", "Look back", "Quick tap", "Fill it in with AI", "Build it myself"]) assert.ok(html.includes(t), t);
});
