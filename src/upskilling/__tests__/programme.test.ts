import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { useUp } from "../store";
import { assignCurriculum, assignmentOfClass, equipmentProblem, equipmentReady, teacherTasks, trainerOf, trainerTasks } from "../programme";
import { trainingHours } from "../logic";
import { assessmentFor, submissionsOf } from "../assessments";
import { teacherChat } from "../assist";
import { addAssessment, assessmentOf, coverage } from "../pages/StudioDash";
import { TRAINING_OUTLINE } from "../content/training";
import type { EquipmentItem, UpData } from "../types";

/* The Project Manager's curriculum assignments and equipment, the trainer's 12-hour training, the tasks each role
   is counted on, pre- and post-assessments per grade, and the teacher's simulated assistant. */

const data = () => useUp.getState().data;
const update = (fn: (d: UpData) => void) => useUp.getState().update(fn);
const T = "2026-11-17";

beforeEach(() => useUp.getState().reset());

describe("giving a curriculum to a teacher", () => {
  test("the class waiting for a curriculum gets one, and the teacher's trainer gets it too", () => {
    const k = data().classes.find((c) => c.id === "cls-mv-5A")!;
    assert.equal(assignmentOfClass(data(), k.id), undefined);
    const teacher = data().teachers.find((t) => t.schoolId === k.schoolId && t.id !== k.teacherId) ?? data().teachers.find((t) => t.id === k.teacherId)!;
    update((d) => { assignCurriculum(d, { id: "ca-test", stageId: "stage-1", teacherId: teacher.id, classIds: [k.id], by: "Maya Saleh", at: T }); });
    const a = assignmentOfClass(data(), k.id)!;
    assert.ok(a);
    assert.equal(a.teacherId, teacher.id);
    assert.equal(a.trainerId, trainerOf(data(), teacher.id));
    assert.equal(data().classes.find((c) => c.id === k.id)!.teacherId, teacher.id);
  });

  test("a class follows one curriculum: it leaves the assignment it was in", () => {
    const from = data().curriculumAssignments.find((a) => a.classIds.length > 1)!;
    const moved = from.classIds[0];
    const other = data().teachers.find((t) => t.schoolId === from.schoolId && t.id !== from.teacherId);
    if (!other) return; // no second teacher in that school in the seed
    update((d) => { assignCurriculum(d, { id: "ca-move", stageId: "stage-1", teacherId: other.id, classIds: [moved], by: "Maya Saleh", at: T }); });
    const holding = data().curriculumAssignments.filter((a) => a.classIds.includes(moved));
    assert.equal(holding.length, 1);
    assert.equal(holding[0].teacherId, other.id);
  });

  test("a class from another school is refused, and nothing changes", () => {
    const before = JSON.stringify(data().curriculumAssignments);
    const t = data().teachers[0];
    const far = data().classes.find((c) => c.schoolId !== t.schoolId)!;
    let r: unknown = "unset";
    update((d) => { r = assignCurriculum(d, { id: "ca-no", stageId: "stage-1", teacherId: t.id, classIds: [far.id], by: "Maya Saleh", at: T }); });
    assert.equal(r, undefined);
    assert.equal(JSON.stringify(data().curriculumAssignments), before);
  });
});

describe("equipment", () => {
  const item = (p: Partial<EquipmentItem>): EquipmentItem => ({ id: "e", schoolId: "s", item: "Laptops", needed: 10, delivered: 10, status: "checked", updated: T, by: "x", ...p });
  test("ready only when checked and enough of it works", () => {
    assert.equal(equipmentReady(item({})), true);
    assert.equal(equipmentReady(item({ working: 8 })), false);
    assert.equal(equipmentReady(item({ status: "delivered" })), false);
  });
  test("problems: late, not working, missing", () => {
    assert.equal(equipmentProblem(item({ status: "ordered", delivered: 0, due: "2026-11-01" })), "Late");
    assert.equal(equipmentProblem(item({ working: 7 })), "3 not working");
    assert.equal(equipmentProblem(item({ status: "delivered", delivered: 6 })), "4 missing");
    assert.equal(equipmentProblem(item({})), undefined);
  });
});

describe("training hours", () => {
  test("a missed session counts as missed until the teacher catches up", () => {
    const g = data().groups[0];
    const s = g.plan.find((x) => x.status === "delivered")!;
    const t = g.teacherIds[0];
    update((d) => { const x = d.groups[0].plan.find((y) => y.id === s.id)!; x.attendance = { ...x.attendance, [t]: false }; x.caughtUp = (x.caughtUp ?? []).filter((id) => id !== t); });
    const missed = trainingHours(data(), t);
    assert.ok(missed.missed >= s.hours);
    update((d) => { const x = d.groups[0].plan.find((y) => y.id === s.id)!; x.caughtUp = [...(x.caughtUp ?? []), t]; });
    const after = trainingHours(data(), t);
    assert.equal(after.missed, missed.missed - s.hours);
    assert.equal(after.done, missed.done + s.hours);
  });

  test("the training is twelve sessions of one hour; a catch-up comes on top", () => {
    assert.equal(TRAINING_OUTLINE.length, 12);
    for (const g of data().groups) assert.deepEqual(g.plan.slice(0, 12).map((s) => s.hours), Array(12).fill(1));
  });
});

describe("tasks each role is counted on", () => {
  test("a teacher: training, pre-assessment, teaching hours, attendance", () => {
    const t = data().classes.find((c) => c.id === "cls-ch-6A")!.teacherId;
    assert.deepEqual(teacherTasks(data(), t).map((x) => x.key), ["training", "pre", "teaching", "attendance"]);
    for (const x of teacherTasks(data(), t)) assert.ok(x.part >= 0 && x.part <= 1);
  });
  test("a trainer: sessions, check-ins, observations", () => {
    const tr = data().groups[0].trainerId;
    assert.deepEqual(trainerTasks(data(), tr).map((x) => x.key), ["sessions", "checkins", "observations"]);
  });
});

describe("pre- and post-assessments per grade", () => {
  test("a Grade 5 class answers the Grade 5 questions, a Grade 6 class the Grade 6 ones", () => {
    const g5 = data().classes.find((c) => c.grade === 5 && c.stageId === "stage-1")!;
    const g6 = data().classes.find((c) => c.grade === 6 && c.stageId === "stage-1")!;
    assert.equal(assessmentFor(data(), g5, "pre")!.grade, 5);
    assert.equal(assessmentFor(data(), g6, "pre")!.grade, 6);
    assert.ok(submissionsOf(data(), g6, "pre").results.every((r) => r.assessmentId === assessmentFor(data(), g6, "pre")!.id));
  });

  test("a new post-assessment starts from the same grade's pre-assessment, as a draft", () => {
    const st = data().otherStages.find((s) => s.grades.length)!;
    const g = st.grades[0];
    assert.equal(assessmentOf(data(), st, g, "pre"), undefined);
    update((d) => { addAssessment(d, st, g, "pre", "as-t-pre"); });
    const pre = assessmentOf(data(), st, g, "pre")!;
    assert.equal(pre.status, "draft");
    assert.equal(pre.questions.length, 0);
    update((d) => { d.assessments.find((a) => a.id === pre.id)!.questions.push({ id: "q1", q: "What is a sensor?", options: ["A part that measures", "A screen"], answer: 0, concept: "Sensors" }); });
    update((d) => { addAssessment(d, st, g, "post", "as-t-post"); });
    const post = assessmentOf(data(), st, g, "post")!;
    assert.equal(post.kind, "post");
    assert.deepEqual(post.questions.map((q) => q.q), ["What is a sensor?"]);
    assert.notEqual(post.questions[0].id, "q1");
  });

  test("coverage lists the lesson ideas an assessment doesn't ask about", () => {
    const st = data().stage;
    const pre = assessmentOf(data(), st, 6, "pre")!;
    const c = coverage(data(), pre, st);
    assert.ok(c.tested.length > 0);
    for (const m of c.missing) assert.ok(c.ideas.includes(m));
  });
});

describe("the teacher's assistant (simulated)", () => {
  const teacher = () => data().classes.find((c) => c.id === "cls-ch-6A")!.teacherId;
  test("answers about the teacher's own classes, with evidence", () => {
    const r = teacherChat("Who needs help?", data(), teacher());
    assert.ok(r.items.length > 0);
    assert.doesNotMatch(r.title, /can't answer/);
  });
  test("says when it can't answer, and invents nothing", () => {
    const r = teacherChat("What is the capital of Peru?", data(), teacher());
    assert.match(r.title, /can't answer/);
  });
});
