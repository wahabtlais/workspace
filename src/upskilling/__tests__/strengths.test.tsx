import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { addStrengthData, useUp } from "../store";
import { classInsights, lessonItems, recordResponse } from "../pairs";
import { classStrengths, ENOUGH_PAIRS, nextSession, repeatNote, sameIdea } from "../strengths";
import { endsSession, exitItem, exitKey } from "../wrapup";
import { ClassStrengths, ClassStrengthsList } from "../pages/ClassStrengths";
import { ProjectPlayer } from "../learn/project/ProjectLesson";
import type { UpData } from "../types";

/* What a class is strong in and needs more work on, from pairs' answers, and the quick tap that ends a session. */

const A = "cls-ch-6A", B = "cls-ch-6B";
const data = () => useUp.getState().data;
const klass = (id: string) => data().classes.find((k) => k.id === id)!;
const lesson = (id: string) => data().lessons.find((l) => l.id === id)!;
const update = (fn: (d: UpData) => void) => useUp.getState().update(fn);
const names = (rows: { concept: string }[]) => rows.map((r) => r.concept);
const html = (el: React.ReactElement) => { Object.assign(useUp.getInitialState(), { data: data() }); return renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>); };

beforeEach(() => useUp.getState().reset());

describe("what a class is strong in", () => {
  test("every question with a right answer in the seeded lessons says which idea it checks", () => {
    for (const id of ["l-name-badge", "l-emoji-story", "l-step-counter", "l-classroom-buddy"]) {
      const items = lessonItems(lesson(id)).filter((i) => i.correctAnswer);
      assert.ok(items.length, id);
      for (const i of items) assert.ok(i.concept, `${id} ${i.key}`);
    }
  });

  test("each class has its own strengths and weaknesses, backed by the answers counted", () => {
    const a = classStrengths(data(), klass(A)), b = classStrengths(data(), klass(B));
    assert.ok(names(a.weak).includes("Variables"), `6A weak: ${names(a.weak)}`);
    assert.ok(names(b.weak).includes("Loops"), `6B weak: ${names(b.weak)}`);
    assert.ok(a.strong.length && b.strong.length);
    assert.notDeepEqual(names(a.weak), names(b.weak));
    for (const r of [...a.strong, ...a.weak, ...a.nearly]) {
      const marked = r.questions.reduce((n, q) => n + q.it.correct.length + q.it.incorrect.length, 0);
      assert.equal(r.total, marked, r.concept);
      assert.ok(r.pairs >= ENOUGH_PAIRS);
    }
  });

  test("one or two pairs are too few to call an idea a strength or a weakness", () => {
    update((d) => { const two = [...new Set(d.responses.filter((r) => r.classId === A).map((r) => r.learnerId))].slice(0, 2); d.responses = d.responses.filter((r) => r.classId !== A || two.includes(r.learnerId)); });
    const s = classStrengths(data(), klass(A));
    assert.deepEqual([s.strong.length, s.weak.length, s.nearly.length], [0, 0, 0]);
    assert.ok(s.few.length);
    assert.equal(s.repeat, undefined);
  });

  test("a class with no answers says so and claims nothing", () => {
    const k = data().classes.find((c) => !data().responses.some((r) => r.classId === c.id))!;
    const out = html(<ClassStrengths k={k} base="/teach" />);
    assert.match(out, /This fills in when pairs answer/);
    assert.ok(!out.includes("Start next lesson with"));
  });

  test("different spellings of an idea are counted together", () => {
    assert.equal(sameIdea("Events"), sameIdea("event"));
    assert.equal(sameIdea("Input / output"), sameIdea("Input and output"));
    assert.notEqual(sameIdea("Sensors"), sameIdea("Variables"));
  });

  test("what to repeat is the weakest idea's own question, with its right answer, for the next lesson", () => {
    const s = classStrengths(data(), klass(A));
    const r = s.repeat!;
    assert.equal(r.concept, s.weak[0].concept);
    const item = lessonItems(r.lesson).find((i) => i.question === r.question)!;
    assert.equal(r.answer, item.correctAnswer);
    assert.notEqual(r.mixUp, r.answer);
    const next = nextSession(data(), klass(A), r.concept)!;
    assert.equal(next.lesson.id, "l-classroom-buddy");
    assert.ok(repeatNote(data(), klass(A), r).items.some((x) => x.includes(r.question)));
  });

  test("the teacher's home shows both classes with their ideas", () => {
    const out = html(<ClassStrengthsList classes={[klass(A), klass(B)]} />);
    for (const t of ["Grade 6A", "Grade 6B", "Strong in", "Needs more work", "Variables", "Loops"]) assert.ok(out.includes(t), t);
  });
});

describe("the quick tap at the end of a session", () => {
  test("every session of every seeded lesson ends with one, on its last activity", () => {
    for (const l of data().lessons.filter((x) => x.flow?.length)) {
      for (let n = 1; n <= l.sessions; n++) {
        const item = exitItem(l, n);
        assert.ok(item, `${l.id} session ${n}`);
        const i = l.flow!.findIndex((a) => a.id === item.activityId);
        assert.ok(endsSession(l.flow!, i), `${l.id} session ${n}`);
      }
    }
  });

  test("it reaches the teacher as how pairs felt, and is never marked or counted as a strength", () => {
    const learner = data().pairs.find((p) => p.classId === A && !p.endedAt)!.id;
    const before = classStrengths(data(), klass(A));
    recordResponse(learner, [learner], A, "l-classroom-buddy", { item: exitItem(lesson("l-classroom-buddy"), 1)!, answer: "Not yet" });
    const saved = data().responses.find((r) => r.learnerId === learner && r.lessonId === "l-classroom-buddy" && r.itemKey === exitKey(1))!;
    assert.equal(saved.correct, undefined);
    assert.equal(saved.sync, "pending");
    update((d) => { d.responses.forEach((r) => { r.sync = "synced"; }); });
    const after = classStrengths(data(), klass(A));
    assert.deepEqual(after.feeling!.notYet, [learner]);
    assert.equal(after.feeling!.session, 1);
    assert.deepEqual(names(after.weak), names(before.weak));
    const ins = classInsights(data(), A, "l-classroom-buddy")!;
    assert.ok(!ins.items.some((i) => i.item.key.startsWith("exit.")), "not listed with the lesson's questions");
  });

  test("the player shows it after the last part, even in a session with no wrap-up part", () => {
    const l = lesson("l-step-counter");
    const last = exitItem(l, 1)!.activityId;
    Object.assign(useUp.getInitialState(), { data: data() });
    const at = (q: string) => renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/learn-next/lesson/l-step-counter/play?${q}`]}><Routes><Route path="/learn-next/lesson/:lessonId/play" element={<ProjectPlayer />} /></Routes></MemoryRouter>,
    );
    const part = at(`at=${last}`), tap = at(`at=${last}&tap=1`);
    assert.ok(part.includes("Next: Look back") && !part.includes("Got it"));
    for (const t of ["Got it", "Nearly", "Not yet", "Finish Session 1", "Look back"]) assert.ok(tap.includes(t), t);
    // Asked for in the middle of a session, it is ignored.
    assert.ok(!at(`at=${l.flow![0].id}&tap=1`).includes("Not yet"));
  });
});

describe("data saved in a browser before this existed", () => {
  const old = () => update((d) => {
    d.responses = d.responses.filter((r) => r.classId === A && r.lessonId === "l-emoji-story" && !r.itemKey.startsWith("exit."));
    for (const l of d.lessons) for (const s of [l.student, ...(l.releases ?? []).map((r) => r.snapshot.student)]) for (const lang of ["en", "ar", "fr"] as const) {
      s[lang]?.check?.forEach((q) => { delete q.concept; });
      if (s[lang]?.understand.predict) delete s[lang]!.understand.predict!.concept;
    }
  });
  const upgraded = () => { const d: UpData = JSON.parse(JSON.stringify(data())); addStrengthData(d); return d; };

  test("it gets the idea labels and the demo answers, and keeps every answer it had", () => {
    old();
    const had = JSON.parse(JSON.stringify(data().responses));
    const d = upgraded();
    for (const r of had) assert.deepEqual(d.responses.find((x) => x.id === r.id), r);
    assert.ok(names(classStrengths(d, d.classes.find((k) => k.id === A)!).weak).includes("Variables"));
    assert.ok(names(classStrengths(d, d.classes.find((k) => k.id === B)!).weak).includes("Loops"));
    assert.equal(new Set(d.responses.map((r) => r.id)).size, d.responses.length, "no duplicates");
  });

  test("a question the author rewrote keeps no label, and one they labelled keeps theirs", () => {
    old();
    update((d) => { const c = d.lessons.find((l) => l.id === "l-step-counter")!.student.en!.check!; c[0].q = "A new question"; c[1].concept = "My idea"; });
    const c = upgraded().lessons.find((l) => l.id === "l-step-counter")!.student.en!.check!;
    assert.equal(c[0].concept, undefined);
    assert.equal(c[1].concept, "My idea");
  });

  test("apart from the labels, a published version is unchanged", () => {
    old();
    const strip = (x: unknown) => JSON.stringify(x, (key, v) => (key === "concept" ? undefined : v));
    const before = strip(lesson("l-step-counter").releases);
    assert.equal(strip(upgraded().lessons.find((l) => l.id === "l-step-counter")!.releases), before);
  });
});
