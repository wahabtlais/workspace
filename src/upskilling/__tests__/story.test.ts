import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { useUp } from "../store";
import { briefFrom, coAuthor, proposePlan } from "../coauthor";
import { acceptActivities } from "../coauthorApply";
import { SCENARIO } from "../content/scenario";
import { gradesOf } from "../logic";
import { lessonItems } from "../pairs";
import { createLesson, emptyLesson, publishApproved } from "../pages/Studio";
import { answerForTheClass, mixedUp, pairsToAnswer, STORY, STORY_STEPS, storyLesson, storyState } from "../story";
import type { Lesson, UpData } from "../types";

/* The demonstration story follows a lesson made live, through the shared data. Nothing in it is scripted, so these
   check that a step ticks only when its work is done, and that filling in the class never changes a real answer. */

// Creating a lesson shows a message that closes itself after a while; nothing here waits for it.
Object.defineProperty(globalThis, "window", { value: { setTimeout: () => 0, clearTimeout: () => {} }, configurable: true });

const data = () => useUp.getState().data;
const update = (fn: (d: UpData) => void) => useUp.getState().update(fn);
const ticks = () => storyState(data()).done.map((x) => (x ? "x" : ".")).join("");

/** Rock Paper Scissors, made with the co-author, published, and given to 6A. */
async function taught(): Promise<Lesson> {
  const id = createLesson(data().stage.id, STORY.title, 2);
  const l = data().lessons.find((x) => x.id === id)!;
  const p = await proposePlan(coAuthor, l, { ...briefFrom(l), topic: l.title });
  acceptActivities(id, p.activities.map((c) => c.activity), "Filled in", p.from);
  update((d) => { const x = d.lessons.find((y) => y.id === id)!; x.status = "approved"; x.history.at(-1)!.status = "approved"; });
  publishApproved(id);
  update((d) => {
    const v = d.lessons.find((x) => x.id === id)!.version;
    const usual = d.sessions.find((s) => s.classId === STORY.classId)!;
    for (const no of [1, 2]) d.sessions.push({ ...usual, id: `s-story-${no}`, lessonId: id, sessionNo: no, date: `2026-11-${18 + no}`, status: "planned", version: v, attendance: undefined } as typeof usual);
    d.classes.find((k) => k.id === STORY.classId)!.openLessonId = id;
  });
  return data().lessons.find((x) => x.id === id)!;
}

beforeEach(() => useUp.getState().reset());

describe("the demonstration story", () => {
  test("starts empty: the sample lesson already in review is not the story's lesson", () => {
    assert.ok(data().lessons.some((l) => l.id === SCENARIO.lessonId));
    assert.equal(storyLesson(data()), undefined);
    assert.equal(ticks(), ".".repeat(STORY_STEPS.length));
    assert.equal(storyState(data()).next, 0);
  });

  test("ticks each step from the shared data, and the next one is the first not done", async () => {
    const l = await taught();
    assert.equal(storyLesson(data())?.id, l.id);
    assert.equal(ticks(), "xxx.x....", "created, published, assigned and opened; the trainer's note was skipped");
    assert.equal(storyState(data()).next, 3);
  });
});

describe("letting the rest of the class answer", () => {
  test("answers only for pairs who haven't, in the session reached, and once", async () => {
    const l = await taught();
    const pairs = pairsToAnswer(data(), l.id);
    assert.ok(pairs.length > 5);
    const before = data().responses;
    const one = lessonItems(l).find((q) => q.correctAnswer)!;
    const mine = { id: "r-real", itemKey: one.key, activityId: one.activityId, learnerId: pairs[0].pair.id, classId: STORY.classId, lessonId: l.id, version: l.version, kind: one.kind, question: one.question, answer: "what they really said", correct: false, tries: 1, at: "2026-11-19T08:10:00", sync: "synced" } as UpData["responses"][number];
    update((d) => { d.responses.push(mine); });

    assert.equal(answerForTheClass(l.id), pairs.length - 1);
    const after = data().responses;
    assert.deepEqual(after.slice(0, before.length), before, "no earlier answer changed");
    assert.deepEqual(after.filter((r) => r.lessonId === l.id && r.learnerId === mine.learnerId), [mine], "the real pair keeps its one answer");

    const session = new Map(l.flow!.map((a) => [a.id, a.session ?? 1]));
    assert.deepEqual([...new Set(after.filter((r) => r.lessonId === l.id).map((r) => session.get(r.activityId)))], [1], "nothing from a session nobody reached");
    assert.ok(after.every((r) => r.lessonId !== l.id || r.correct !== true || r.answer === r.correctAnswer));
    assert.ok(after.every((r) => r.id === mine.id || r.lessonId !== l.id || r.correct !== false || r.answer !== r.correctAnswer), "a wrong answer is never the right one");

    assert.equal(answerForTheClass(l.id), 0);
    assert.equal(data().responses.length, after.length);
  });

  test("a made-up wrong answer is really wrong", () => {
    assert.equal(mixedUp("Plan → Code → Test"), "Code → Plan → Test");
    assert.equal(mixedUp("Rock: A · Paper: A · Scissors: B"), "Rock: B · Paper: A · Scissors: A");
    assert.equal(mixedUp("Rock: A · Paper: A"), "(a different answer)");
  });
});

test("the grades a lesson is for are read from its grade, ranges included", () => {
  const l = (grade: string) => ({ ...emptyLesson("g", "G", 1), planning: { grade, minutes: 45, goals: [], prerequisites: [] } }) as Lesson;
  assert.deepEqual(gradesOf(l("Grade 5")), [5]);
  assert.deepEqual(gradesOf(l("Grade 5–6")), [5, 6]);
});
