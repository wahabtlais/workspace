import "./setup";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { isReleased, useUp } from "../store";
import { addRelease, classDelivery, deliverableToStudents, recordingVersion, releasedLesson, releaseFor } from "../versions";
import { acceptField } from "../coauthorApply";
import { ProjectOverview, ProjectPlayer } from "../learn/project/ProjectLesson";
import { TeacherLessonDetail, TeacherLessons, TeacherPrep, TeacherToday } from "../pages/Teacher";
import { ClassLearning, PairProfile } from "../pages/ClassHub";
import { SessionRow } from "../pages/Shared";
import { lessonAccess } from "../pages/Student";
import { classInsights, isPairId, recordResponse, type ItemDef } from "../pairs";
import { recordActivity, toggleStep } from "../progress";
import { useLessonFlow } from "../flowui";
import { TODAY } from "../seed";
import type { UpData } from "../types";

/* Draft and release isolation. Curriculum authors edit a working draft (and preview it in the Studio);
   classes receive only a published release. These tests go through the same functions and pages the
   Student Portal uses. */

const data = () => useUp.getState().data;
const lesson = (id: string) => data().lessons.find((l) => l.id === id)!;
const klass = (id = "cls-ch-6A") => data().classes.find((k) => k.id === id)!;
const update = (fn: (d: UpData) => void) => useUp.getState().update(fn);

/** The Student Portal's lesson overview and player (default student: Lea, class 6A), as HTML. */
function studentPages(lessonId: string) {
  // Server rendering reads a zustand store's initial state, not its current one: point it at the data this test set up.
  Object.assign(useUp.getInitialState(), { data: useUp.getState().data });
  assert.equal(useUp.getInitialState().data, useUp.getState().data);
  const at = (path: string) => renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/learn-next/lesson/:lessonId" element={<ProjectOverview />} />
        <Route path="/learn-next/lesson/:lessonId/play" element={<ProjectPlayer />} />
      </Routes>
    </MemoryRouter>,
  );
  const flow = lesson(lessonId).flow ?? [];
  return [at(`/learn-next/lesson/${lessonId}`), ...flow.map((a) => at(`/learn-next/lesson/${lessonId}/play?at=${a.id}`))].join("\n");
}

/** The Teacher Portal's lesson page (default teacher: Rima, who teaches 6A), as HTML. */
function teacherPage(lessonId: string) {
  Object.assign(useUp.getInitialState(), { data: useUp.getState().data });
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/teach/lessons/${lessonId}`]}>
      <Routes><Route path="/teach/lessons/:lessonId" element={<TeacherLessonDetail />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => useUp.getState().reset());

describe("seeded lessons and releases", () => {
  test("every lesson students can reach has a release, and every class version pin resolves to one", () => {
    for (const l of data().lessons.filter((x) => x.status === "published")) {
      assert.ok(l.releases?.length, `${l.id} has a release`);
      assert.ok(isReleased(l));
    }
    for (const k of data().classes) for (const [lid, v] of Object.entries(k.lessonVersions ?? {})) {
      assert.equal(releaseFor(k, lesson(lid))?.version, v, `${k.id} → ${lid} v${v}`);
    }
  });
});

describe("a lesson that was never published", () => {
  test("is not released, not deliverable, and gives classes nothing", () => {
    const l = lesson("l-events");
    assert.equal(l.releases?.length ?? 0, 0);
    assert.equal(isReleased(l), false);
    assert.equal(deliverableToStudents(l), false);
    assert.equal(releasedLesson(l, klass()), undefined);
  });

  test("teachers see a clear “not published yet” notice, not the working draft", () => {
    const html = teacherPage("l-events");
    assert.match(html, /not published yet/);
    for (const a of lesson("l-events").flow!) assert.ok(!html.includes(`>${a.title}<`), `“${a.title}” is not shown`);
    assert.ok(!html.includes("Open for students"), "it can't be opened for students");
  });

  test("does not reach students even when a teacher opens it for the class", () => {
    update((d) => { d.classes.find((k) => k.id === "cls-ch-6A")!.openLessonId = "l-events"; });
    const html = studentPages("l-events");
    assert.match(html, /isn(’|'|&#x27;)t here yet/);
    for (const a of lesson("l-events").flow!) {
      assert.ok(!html.includes(a.title), `“${a.title}” is not shown`);
      if (a.studentText) assert.ok(!html.includes(a.studentText.slice(0, 40)), "no draft instructions");
    }
  });
});

describe("a published lesson", () => {
  test("students get the release; later draft edits (including accepted co-author suggestions) stay in the draft", () => {
    update((d) => { const x = d.lessons.find((l) => l.id === "l-events")!; x.status = "published"; addRelease(x, "1.0", TODAY, "Yasmin Awad"); d.classes.find((k) => k.id === "cls-ch-6A")!.openLessonId = "l-events"; });
    const released = lesson("l-events").flow!.find((a) => a.id === "ev-4")!.studentText!;
    acceptField("l-events", "ev-4", "studentText", "DRAFT-ONLY wording from the co-author.", "draft edit");
    assert.equal(lesson("l-events").flow!.find((a) => a.id === "ev-4")!.studentText, "DRAFT-ONLY wording from the co-author.");
    assert.equal(releasedLesson(lesson("l-events"), klass())!.flow!.find((a) => a.id === "ev-4")!.studentText, released);
    const html = studentPages("l-events");
    assert.ok(!html.includes("DRAFT-ONLY"), "students never see the draft");
    assert.ok(html.includes(lesson("l-events").flow![0].title), "they see the released lesson");
  });

  test("teacher preparation notes are never shown in the Student Portal", () => {
    const secret = "PREP-NOTE-TEACHERS-ONLY-7731";
    // In the working draft and in the release itself, so the Student Portal certainly has them in its data.
    update((d) => {
      const x = d.lessons.find((l) => l.id === "l-emoji-story")!;
      x.planning = { goals: [], prerequisites: [], ...x.planning, prep: [secret] };
      x.releases!.at(-1)!.snapshot.planning = { ...x.planning };
      d.classes.find((k) => k.id === "cls-ch-6A")!.openLessonId = "l-emoji-story";
    });
    assert.deepEqual(releasedLesson(lesson("l-emoji-story"), klass())!.planning!.prep, [secret], "the release carries the notes");
    const html = studentPages("l-emoji-story");
    assert.ok(html.includes(lesson("l-emoji-story").flow![0].title), "the student pages rendered the lesson");
    assert.ok(!html.includes(secret));
    const teacher = teacherPage("l-emoji-story");
    assert.ok(teacher.includes(secret), "teachers see them, in their lesson preparation");
    assert.match(teacher, /for teachers only/);
  });
});

/* ---------------- One release-access rule for every class-facing path ---------------- */

/** Any page, server-rendered against the current test data. */
function page(path: string, route: string, element: React.ReactElement) {
  Object.assign(useUp.getInitialState(), { data: useUp.getState().data });
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>);
}
const K = "cls-ch-6A";
const item = (lessonId: string): ItemDef => ({ key: "test-item", activityId: lesson(lessonId).flow![0].id, kind: "choice", question: "Which one?", options: ["a", "b"] });
/** A learner in 6A with seeded work on the lesson (a pair, else a student). */
const learnerWithWork = (lessonId: string) => data().activityProgress.find((p) => p.lessonId === lessonId && (isPairId(p.studentId) ? data().pairs.find((x) => x.id === p.studentId)?.classId : data().students.find((x) => x.id === p.studentId)?.classId) === K)!.studentId;
/** A session of 6A today on the lesson (added; the seed's own sessions are left as they are). */
function sessionToday(lessonId: string) {
  const id = `ses-test-${lessonId}`;
  update((d) => { const s = d.sessions.find((x) => x.classId === K)!; d.sessions.push({ ...s, id, lessonId, date: TODAY, status: "planned", attendance: undefined }); });
  return id;
}
/** Draft-only edits to a published lesson's working copy: title, first activity, first session plan. */
const DRAFT = "DRAFT-ONLY-5520";
function editDraft(lessonId: string) {
  update((d) => {
    const x = d.lessons.find((l) => l.id === lessonId)!;
    x.title = `${DRAFT} title`; x.focus = `${DRAFT} focus`;
    x.flow![0].title = `${DRAFT} activity`;
    if (x.sessionPlan[0]) x.sessionPlan[0].covers = [`${DRAFT} covers`];
  });
}

describe("the shared rule (classDelivery)", () => {
  test("gives a class its pinned release, the newest release without a pin, and nothing for an unpublished or unknown lesson", () => {
    const pinned = klass().lessonVersions?.["l-emoji-story"];
    assert.ok(pinned, "6A is pinned to Emoji Story in the seed");
    assert.equal(classDelivery(data(), K, "l-emoji-story")!.release.version, pinned);
    assert.equal(classDelivery(data(), undefined, "l-emoji-story")!.release.version, lesson("l-emoji-story").releases!.at(-1)!.version);
    assert.equal(classDelivery(data(), K, "l-events"), undefined);
    assert.equal(classDelivery(data(), K, "no-such-lesson"), undefined);
    assert.equal(recordingVersion(data(), "no-such-class", "l-emoji-story"), undefined, "no class, nothing recorded");
    assert.equal(recordingVersion(data(), undefined, "l-emoji-story"), undefined);
  });

  test("a draft edit never changes what a class receives", () => {
    const before = JSON.stringify(classDelivery(data(), K, "l-emoji-story")!.lesson.flow);
    editDraft("l-emoji-story");
    assert.equal(JSON.stringify(classDelivery(data(), K, "l-emoji-story")!.lesson.flow), before);
    assert.ok(!classDelivery(data(), K, "l-emoji-story")!.lesson.title.includes(DRAFT));
  });
});

describe("student access", () => {
  test("an unpublished lesson stays closed whatever the class settings (opened, taught, pilot stage)", () => {
    update((d) => {
      const k = d.classes.find((c) => c.id === K)!;
      k.openLessonId = "l-events";
      k.extraStageIds = [...(k.extraStageIds ?? []), d.lessons.find((l) => l.id === "l-events")!.stageId];
      d.sessions.push({ ...d.sessions.find((x) => x.classId === K)!, id: "ses-test-taught", lessonId: "l-events", status: "delivered" });
    });
    assert.equal(lessonAccess(data(), K, "l-events"), false);
    assert.equal(lessonAccess(data(), K, "no-such-lesson"), false);
  });

  test("published lessons keep their access exactly as before", () => {
    // The rule before releases were enforced: taught, opened by the teacher, or a pilot the class takes part in.
    const old = (classId: string, lessonId: string) => {
      const k = data().classes.find((c) => c.id === classId);
      const stageId = lesson(lessonId).stageId;
      return data().sessions.some((s) => s.classId === classId && s.lessonId === lessonId && s.status === "delivered") || k?.openLessonId === lessonId || !!k?.extraStageIds?.includes(stageId);
    };
    let open = 0;
    for (const k of data().classes) for (const l of data().lessons.filter(deliverableToStudents)) {
      assert.equal(lessonAccess(data(), k.id, l.id), old(k.id, l.id), `${k.id} → ${l.id}`);
      if (old(k.id, l.id)) open++;
    }
    assert.ok(open > 0, "the seed has open published lessons");
  });

  test("the Name Badge runtime maps its screens to the released flow, not the draft", () => {
    editDraft("l-name-badge");
    let flow: ReturnType<typeof useLessonFlow>;
    function Probe() { flow = useLessonFlow("l-name-badge", K); return null; }
    page("/", "/", <Probe />);
    assert.ok(flow!?.length, "the class receives a flow");
    assert.ok(!JSON.stringify(flow!).includes(DRAFT));
    assert.equal(JSON.stringify(flow!), JSON.stringify(classDelivery(data(), K, "l-name-badge")!.lesson.flow));
  });
});

describe("recording answers and progress", () => {
  test("answers to a published lesson are recorded against the class's release, never the draft version", () => {
    const learner = learnerWithWork("l-emoji-story");
    const release = classDelivery(data(), K, "l-emoji-story")!.release.version;
    update((d) => { d.lessons.find((l) => l.id === "l-emoji-story")!.version = "9.9-draft"; });
    recordResponse(learner, [learner], K, "l-emoji-story", { item: item("l-emoji-story"), answer: "a" });
    const r = data().responses.find((x) => x.learnerId === learner && x.itemKey === "test-item")!;
    assert.ok(r, "recorded");
    assert.equal(r.version, release);
    assert.ok(lesson("l-emoji-story").releases!.some((x) => x.version === r.version), "a published version");
  });

  test("a class with no pin is pinned to the release it answered in", () => {
    const k = data().classes.find((c) => c.id !== K && !c.lessonVersions?.["l-emoji-story"] && data().students.some((s) => s.classId === c.id))!;
    const student = data().students.find((s) => s.classId === k.id)!.id;
    recordResponse(student, [student], k.id, "l-emoji-story", { item: item("l-emoji-story"), answer: "b" });
    const latest = lesson("l-emoji-story").releases!.at(-1)!.version;
    assert.equal(data().classes.find((c) => c.id === k.id)!.lessonVersions?.["l-emoji-story"], latest);
    assert.equal(data().responses.find((x) => x.learnerId === student && x.itemKey === "test-item")!.version, latest);
  });

  test("nothing is recorded for an unpublished lesson, or for an unknown class", () => {
    const learner = learnerWithWork("l-emoji-story");
    const before = JSON.stringify(data());
    recordResponse(learner, [learner], K, "l-events", { item: item("l-events"), answer: "a" });
    recordResponse(learner, [learner], "no-such-class", "l-emoji-story", { item: item("l-emoji-story"), answer: "a" });
    recordActivity(learner, "l-events", lesson("l-events").flow![0].id, "started");
    recordActivity(learner, "l-events", lesson("l-events").flow![0].id, "completed", undefined, true);
    toggleStep(learner, "l-events", lesson("l-events").flow![0].id, "step-1");
    assert.equal(JSON.stringify(data()), before, "no response, no progress, no version pin");
  });

  test("progress on a published lesson is still recorded", () => {
    const learner = learnerWithWork("l-emoji-story");
    const a = lesson("l-emoji-story").flow!.at(-1)!.id;
    recordActivity(learner, "l-emoji-story", a, "needs_help", true, true);
    assert.equal(data().activityProgress.find((p) => p.studentId === learner && p.lessonId === "l-emoji-story" && p.activityId === a)!.status, "needs_help");
    toggleStep(learner, "l-emoji-story", a, "step-x");
    assert.ok(data().activityProgress.find((p) => p.studentId === learner && p.lessonId === "l-emoji-story" && p.activityId === a)!.checked!.includes("step-x"));
  });
});

describe("teacher class views", () => {
  test("class insights read the release and give nothing for an unpublished lesson", () => {
    editDraft("l-emoji-story");
    const ins = classInsights(data(), K, "l-emoji-story")!;
    assert.equal(ins.version, classDelivery(data(), K, "l-emoji-story")!.release.version);
    assert.ok(!JSON.stringify(ins.flow).includes(DRAFT) && !ins.lesson.title.includes(DRAFT));
    assert.equal(classInsights(data(), K, "l-events"), undefined);
  });

  test("the class Learning tab never shows an unpublished lesson, even when it is the class's latest work", () => {
    const learner = learnerWithWork("l-emoji-story");
    update((d) => {
      const k = d.classes.find((c) => c.id === K)!;
      k.openLessonId = "l-events";
      // A record on the unpublished lesson (as old data might hold) makes it the default lesson to show.
      d.responses.push({ ...d.responses.find((r) => r.classId === K)!, id: "resp-test", learnerId: learner, lessonId: "l-events", version: "1.0", at: "2099-01-01T00:00:00Z", sync: "synced" });
    });
    const html = page("/", "/", <ClassLearning k={klass()} base="/teach" />);
    assert.ok(html.includes("aria-pressed"), "the lesson picker rendered");
    assert.ok(!html.includes(lesson("l-events").title));
    for (const a of lesson("l-events").flow!) assert.ok(!html.includes(`>${a.title}<`));
  });

  test("teacher pages for a published lesson show the release, never draft edits", () => {
    const learner = learnerWithWork("l-emoji-story");
    const ses = sessionToday("l-emoji-story");
    update((d) => { d.classes.find((c) => c.id === K)!.openLessonId = "l-emoji-story"; });
    editDraft("l-emoji-story");
    const views = {
      today: page("/teach", "/teach", <TeacherToday />),
      prep: page(`/teach/prep?session=${ses}`, "/teach/prep", <TeacherPrep />),
      learning: page("/", "/", <ClassLearning k={klass()} base="/teach" />),
      pair: page(`/teach/pairs/${learner}`, "/teach/pairs/:pairId", <PairProfile base="/teach" />),
      lessons: page("/teach/lessons", "/teach/lessons", <TeacherLessons />),
      detail: teacherPage("l-emoji-story"),
    };
    const title = classDelivery(data(), K, "l-emoji-story")!.lesson.title;
    for (const [name, html] of Object.entries(views)) {
      assert.ok(!html.includes(DRAFT), `${name}: no draft content`);
      assert.ok(html.includes(title), `${name}: shows the released lesson`);
    }
  });

  test("schedule rows name a session by its class's release", () => {
    const ses = sessionToday("l-emoji-story");
    editDraft("l-emoji-story");
    const html = page("/", "/", <SessionRow s={data().sessions.find((x) => x.id === ses)!} />);
    assert.ok(!html.includes(DRAFT));
    assert.ok(html.includes(classDelivery(data(), K, "l-emoji-story")!.lesson.title));
  });

  test("teacher pages for an unpublished lesson show a status, not its content, and can't open it", () => {
    const ses = sessionToday("l-events");
    // A distinctive session plan and focus in the unpublished lesson, to look for.
    update((d) => { const x = d.lessons.find((l) => l.id === "l-events")!; x.sessionPlan[0].covers = ["EVENTS-PLAN-8812"]; x.focus = "EVENTS-FOCUS-8812"; });
    const today = page("/teach", "/teach", <TeacherToday />);
    const prep = page(`/teach/prep?session=${ses}`, "/teach/prep", <TeacherPrep />);
    const lessons = page("/teach/lessons", "/teach/lessons", <TeacherLessons />);
    assert.match(today, /not published yet/);
    assert.match(prep, /not published yet/);
    assert.ok(!lessons.includes(lesson("l-events").title), "not in the teacher's lesson list");
    const l = lesson("l-events");
    for (const html of [today, prep]) {
      assert.ok(!html.includes("8812"), "no session plan or focus from the draft");
      for (const a of l.flow!) assert.ok(!html.includes(`>${a.title}<`));
      assert.ok(!html.includes("Preparation assistant"), "no prep workspace");
    }
    // Today's card for the unpublished session has no "Open for students" (other classes' cards may).
    const card = today.slice(today.indexOf(`not published yet`) - 600, today.indexOf(`not published yet`) + 400);
    assert.ok(!card.includes("Open for students"));
  });
});

describe("seeded data stays intact", () => {
  test("seed counts, and every seeded answer and progress record belongs to a published release", () => {
    // Emoji Story in 6A is written out in seed.ts; the rest comes from content/answers.ts.
    assert.equal(data().responses.filter((r) => r.classId === K && r.lessonId === "l-emoji-story" && !r.itemKey.startsWith("exit.")).length, 44);
    assert.equal(data().responses.length, 282);
    assert.equal(data().activityProgress.length, 827);
    assert.equal(data().lessons.length, 7);
    for (const r of data().responses) assert.ok(lesson(r.lessonId).releases?.some((x) => x.version === r.version), `${r.id}: v${r.version} of ${r.lessonId} is a release`);
    for (const p of data().activityProgress) assert.ok(lesson(p.lessonId).releases?.length, `${p.lessonId} is published`);
  });
});
