import type { FlowActivity, Lang, Lesson, LessonRelease, PairResponse, StudentLesson } from "./types";

/* What "Look back" records, so the teacher can see what a class is strong in and what it needs more work on:
   - the idea each question checks (Loops, Events…): never shown to students;
   - a quick tap at the end of every session: Got it / Nearly / Not yet. It is how the pair feels, never a mark.
   This file imports no store or seed, so both can use it. */

/* ---------------- the idea each seeded question checks ---------------- */

/** Same order as the check questions in the student content. */
export const CHECK_CONCEPTS: Record<string, string[]> = {
  "l-name-badge": ["Input / output", "Sequencing"],
  "l-emoji-story": ["Events", "Loops"],
  "l-step-counter": ["Sensors", "Variables"],
  "l-classroom-buddy": ["Input / output", "Conditionals", "Actuators"],
};
const PREDICT_CONCEPT: Record<string, string> = { "l-name-badge": "Sequencing", "l-emoji-story": "Loops", "l-step-counter": "Variables", "l-classroom-buddy": "Conditionals" };

type Student = Lesson["student"];
const LANGS: Lang[] = ["en", "ar", "fr"];

/** Labels a lesson's questions with the idea they check. A label that is already there stays, and a question the
    author has rewritten (it no longer matches `original`) is left alone: its idea may have changed too. */
export function labelQuestions(lessonId: string, student: Student | undefined, original?: Student) {
  if (!student) return;
  for (const lang of LANGS) {
    const s: StudentLesson | undefined = student[lang];
    const o = original?.[lang];
    if (!s) continue;
    s.check?.forEach((q, i) => {
      const concept = CHECK_CONCEPTS[lessonId]?.[i];
      if (concept && !q.concept && (!original || o?.check?.[i]?.q === q.q)) q.concept = concept;
    });
    const p = s.understand.predict;
    if (p && PREDICT_CONCEPT[lessonId] && !p.concept && (!original || o?.understand.predict?.q === p.q)) p.concept = PREDICT_CONCEPT[lessonId];
  }
}

/** The same labels on a lesson already saved in a browser: its draft and the versions classes are taught. Only the
    label is added; nothing students or teachers read in a published version changes. */
export function labelSavedLesson(l: Pick<Lesson, "id" | "student"> & { releases?: LessonRelease[] }, original: Student) {
  labelQuestions(l.id, l.student, original);
  l.releases?.forEach((r) => labelQuestions(l.id, r.snapshot.student, original));
}

/* ---------------- the quick tap at the end of a session ---------------- */

export const EXIT_OPTIONS = ["Got it", "Nearly", "Not yet"] as const;
export type ExitAnswer = (typeof EXIT_OPTIONS)[number];
export const EXIT_QUESTION = "How well do you understand today's work?";
export const exitKey = (session: number) => `exit.s${session}`;

/** An answerable item; the same shape as ItemDef in pairs.ts. */
interface Item { key: string; activityId: string; kind: PairResponse["kind"]; question: string; options?: string[]; correctAnswer?: string; explain?: string; concept?: string }

/** The tap for a session, recorded with the session's last activity. Undefined if the lesson has no such session. */
export function exitItem(l: Pick<Lesson, "flow">, session: number): Item | undefined {
  const last = (l.flow ?? []).filter((a) => (a.session ?? 1) === session).at(-1);
  return last && { key: exitKey(session), activityId: last.id, kind: "choice", question: EXIT_QUESTION, options: [...EXIT_OPTIONS] };
}

/** True when an activity is the last one of its session (or of the lesson). */
export const endsSession = (flow: FlowActivity[], i: number) => !flow[i + 1] || (flow[i + 1].session ?? 1) !== (flow[i].session ?? 1);

/* ---------------- Name Badge's quick check ---------------- */

/* Name Badge has its own screens (learn/moments-make.tsx), where these questions are worded. The answers are
   saved like every other lesson's, so the teacher sees them too. */
const BADGE: Record<string, Omit<Item, "key" | "activityId" | "kind">> = {
  "t3.1": { question: "In the Name Badge, which part is the input?", options: ["Pressing button A", "The LED lights", "The smiley"], correctAnswer: "Pressing button A", explain: "Pressing button A goes in. It starts the badge.", concept: "Input / output" },
  "t3.2": { question: "What is sequencing?", options: ["Making the micro:bit go faster", "Putting instructions in a specific order", "Drawing a picture on the lights"], correctAnswer: "Putting instructions in a specific order", explain: "Sequencing means putting instructions in a specific order. The micro:bit runs them top to bottom.", concept: "Sequencing" },
  "t3.3": { question: "Which part of the micro:bit showed the output?", options: ["The LED lights", "Button A", "The USB port"], correctAnswer: "The LED lights", explain: "The LED lights showed your name and your icon.", concept: "Input / output" },
};
export function badgeItems(flow?: FlowActivity[]): Item[] {
  return Object.entries(BADGE).flatMap(([moment, q]) => {
    const a = flow?.find((x) => x.moments?.includes(moment));
    return a ? [{ key: `badge.${moment}`, activityId: a.id, kind: "choice" as const, ...q }] : [];
  });
}
