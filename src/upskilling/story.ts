import { seededRandom } from "@/lib/utils";
import { EXPECTED_RIGHT } from "./content/answers";
import { SCENARIO } from "./content/scenario";
import { activePairs, isPairId, lessonItems } from "./pairs";
import type { UpRole } from "./roles";
import { publishBlock } from "./signature";
import { upUpdate } from "./store";
import type { FlowActivity, Lesson, PairResponse, UpData } from "./types";
import { classDelivery } from "./versions";
import { EXIT_OPTIONS, exitItem } from "./wrapup";

/* The demonstration story: one lesson made from scratch, followed through every role and back to the Curriculum
   Manager. Nothing is scripted: every step ticks itself from the shared data, and follows the newest lesson made in
   the Lesson Studio, whatever it is called. Prototype convenience, not part of the product. */

/** The class the story is taught in: Rima Khalil's, where Lea & Lara share a laptop. */
export const STORY = { classId: "cls-ch-6A", teacherId: "t-rima", title: "Rock Paper Scissors" };

const K = STORY.classId;

/** The newest lesson made in the Lesson Studio for the stage schools are teaching. The sample lesson that is already in
    review when the demonstration starts doesn't count. */
export const storyLesson = (d: Pick<UpData, "lessons" | "stage">): Lesson | undefined =>
  d.lessons.filter((l) => l.source === "Created in studio" && l.id !== SCENARIO.lessonId && l.stageId === d.stage.id).at(-1);

export interface StoryStep {
  role: UpRole; who: string; title: string;
  /** What to click, in a few words. */
  detail: string;
  to: (id: string) => string;
  done: (d: UpData, l: Lesson) => boolean;
}

export const STORY_STEPS: StoryStep[] = [
  { role: "curriculum", who: "Curriculum Manager", title: "Create a lesson with AI", detail: `Type “${STORY.title}”, choose 2 sessions → Fill it in with AI → Use this.`,
    to: () => "/studio/new", done: (_d, l) => !publishBlock(l) },
  { role: "curriculum", who: "Curriculum Manager", title: "Approve and publish it", detail: "Submit for review → Approve → Publish.",
    to: (id) => `/studio/lessons/${id}?step=publish`, done: (_d, l) => !!l.releases?.length },
  { role: "curriculum", who: "Curriculum Manager", title: "Assign it to Grade 6A", detail: "Show other grades → Cedar Hill 6A → Assign.",
    to: () => "/studio/assign", done: (d, l) => d.sessions.some((s) => s.classId === K && s.lessonId === l.id) },
  { role: "trainer", who: "Teacher Trainer", title: "Help Rima prepare", detail: "Prepare Rima → Send to Rima.",
    to: () => "/trainer", done: (d, l) => d.prepNotes.some((p) => p.lessonId === l.id && p.teacherId === STORY.teacherId && p.title.startsWith("From your trainer")) },
  { role: "teacher", who: "Teacher", title: "Open the lesson in class", detail: "Next to Gr 6A: Open for students.",
    to: (id) => `/teach/lessons/${id}`, done: (d, l) => d.classes.find((k) => k.id === K)?.openLessonId === l.id },
  { role: "student", who: "Students", title: "Lea & Lara do the lesson", detail: "Tap Lea & Lara → Start → follow the big button on each screen.",
    to: (id) => `/learn-next/lesson/${id}`, done: (d, l) => d.responses.some((r) => r.lessonId === l.id && r.classId === K) },
  { role: "teacher", who: "Teacher", title: "See what 6A is good at", detail: "Strong in, needs more work → Add to my lesson prep.",
    to: () => `/teach/classes/${K}`, done: (d) => d.prepNotes.some((p) => p.classId === K && p.title.startsWith("Start with ")) },
  { role: "teacher", who: "Teacher", title: "Suggest an improvement", detail: "One sentence to the curriculum team → Send.",
    to: (id) => `/teach/lessons/${id}`, done: (d, l) => d.lessonFeedback.some((f) => f.lessonId === l.id) },
  { role: "curriculum", who: "Curriculum Manager", title: "Improve the lesson", detail: "From classrooms → Plan it in the next version.",
    to: (id) => `/studio/lessons/${id}?step=review`, done: (d, l) => d.lessonFeedback.some((f) => f.lessonId === l.id && f.status !== "new") },
];

/** `next` is the first step still to do; -1 when the story is finished. */
export function storyState(d: UpData): { lesson?: Lesson; done: boolean[]; next: number } {
  const lesson = storyLesson(d);
  const done = STORY_STEPS.map((s) => !!lesson && s.done(d, lesson));
  return { lesson, done, next: done.findIndex((x) => !x) };
}

/** Where a step opens. Before the lesson exists, every step starts at the beginning. */
export const storyPath = (s: StoryStep, lesson?: Lesson) => (lesson ? s.to(lesson.id) : "/studio/new");

/* ---------------- the rest of the class ---------------- */

/** Pairs of the class that have answered nothing in the lesson yet. */
export function pairsToAnswer(d: UpData, lessonId: string) {
  const answered = new Set(d.responses.filter((r) => r.lessonId === lessonId).map((r) => r.learnerId));
  return activePairs(d, K).filter((p) => !answered.has(p.pair.id));
}

/** A believable wrong answer to an ordering or sorting question: two parts swapped. */
export function mixedUp(right: string) {
  const order = right.split(" → ");
  if (order.length > 1) return [order[1], order[0], ...order.slice(2)].join(" → ");
  const cards = right.split(" · ").map((x) => x.split(": "));
  // Swap with the first card from another group, or the "wrong" answer could still be right.
  const j = cards.findIndex((c) => c.length === 2 && c[1] !== cards[0][1]);
  if (j < 0) return "(a different answer)";
  const groups = cards.map((c) => c[1]);
  [groups[0], groups[j]] = [groups[j], groups[0]];
  return cards.map((c, i) => `${c[0]}: ${groups[i]}`).join(" · ");
}

/** One laptop is on stage, but a class view needs a class: adds made-up answers for the pairs who have not answered,
    in the sessions the pair on stage has reached. It never touches an answer somebody gave. Returns how many pairs. */
export function answerForTheClass(lessonId: string): number {
  let n = 0;
  upUpdate((d) => {
    const given = classDelivery(d, K, lessonId);
    const pairs = given ? pairsToAnswer(d, lessonId) : [];
    if (!given || !pairs.length) return;
    const l = given.lesson;
    const sessionOf = (a: FlowActivity) => a.session ?? 1;
    const flow = l.flow ?? [];
    const worked = new Set([...d.responses.filter((r) => r.classId === K), ...d.activityProgress].filter((x) => x.lessonId === lessonId).map((x) => x.activityId));
    const reached = Math.max(1, ...flow.filter((a) => worked.has(a.id)).map(sessionOf));
    const acts = flow.filter((a) => sessionOf(a) <= reached && a.kind !== "challenge");
    const items = lessonItems(l).filter((q) => q.correctAnswer && acts.some((a) => a.id === q.activityId));
    const taps = Array.from({ length: reached }, (_, i) => exitItem(l, i + 1)).filter((x) => !!x);
    const rand = seededRandom(1811); // the same answers every rehearsal
    const at = new Date().toISOString();
    for (const { pair, members } of pairs) {
      const who = isPairId(pair.id) ? { pairId: pair.id } : {};
      const push = (key: string, r: Pick<PairResponse, "activityId" | "kind" | "question" | "answer"> & Partial<PairResponse>) =>
        d.responses.push({ id: `resp-${pair.id}-${lessonId}-${key}`, itemKey: key, learnerId: pair.id, ...who, present: [...members], classId: K, lessonId, version: given.release.version, tries: 1, at, sync: "synced", ...r });
      for (const q of items) {
        const ok = rand() < (EXPECTED_RIGHT[K][q.concept ?? ""] ?? 0.8);
        const wrong = q.options?.filter((o) => o !== q.correctAnswer) ?? [];
        push(q.key, {
          activityId: q.activityId, kind: q.kind, question: q.question, ...(q.options ? { options: [...q.options] } : {}), correctAnswer: q.correctAnswer, correct: ok,
          answer: ok ? q.correctAnswer! : wrong[Math.floor(rand() * wrong.length)] ?? mixedUp(q.correctAnswer!), ...(q.explain ? { explain: q.explain } : {}), ...(q.concept ? { concept: q.concept } : {}),
        });
      }
      for (const t of taps) { const r = rand(); push(t.key, { activityId: t.activityId, kind: "choice", question: t.question, options: [...EXIT_OPTIONS], answer: EXIT_OPTIONS[r < 0.6 ? 0 : r < 0.85 ? 1 : 2] }); }
      for (const a of acts) if (!d.activityProgress.some((p) => p.studentId === pair.id && p.activityId === a.id && p.lessonId === lessonId)) d.activityProgress.push({ studentId: pair.id, ...who, lessonId, activityId: a.id, status: "completed", at });
      n++;
    }
  });
  return n;
}
