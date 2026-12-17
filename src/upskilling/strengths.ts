import { classInsights, learnerName, type ItemInsight } from "./pairs";
import { TODAY } from "./seed";
import { stage1Lessons } from "./logic";
import { classDelivery, deliverableToStudents } from "./versions";
import type { ClassSession, Klass, Lesson, UpData } from "./types";

/* What a class is strong in and what it needs more work on, across the lessons it has had. Counted from pairs'
   first answers to questions with a right answer, grouped by the idea each question checks. It is about the class:
   nothing here scores a pair or a student. */

export type Level = "strong" | "nearly" | "weak" | "few";
/** Right first time: from 75% is strong, under 60% needs more work. */
const STRONG = 0.75, WEAK = 0.6;
/** Fewer pairs than this say too little about a class. */
export const ENOUGH_PAIRS = 3;

export interface StrengthRow { concept: string; right: number; total: number; pairs: number; level: Level; questions: { lesson: Lesson; it: ItemInsight }[] }
export interface Feeling { lesson: Lesson; session: number; title: string; got: string[]; nearly: string[]; notYet: string[] }
export interface Repeat {
  concept: string; lesson: Lesson; question: string; answer: string; explain?: string;
  /** The wrong answer pairs gave most. */
  mixUp?: string;
  /** Pairs to check on. */
  learners: string[];
}

/** "Events" and "event", "Input / output" and "Input and output" are one idea. */
export const sameIdea = (s: string) => s.toLowerCase().replace(/\s*(\/|&|\band\b)\s*/g, " ").replace(/s\b/g, "").trim();

/** Lessons the class has had, has today, or that are open to its students, then its pilot lessons. Published only. */
export function classLessons(d: UpData, k: Klass) {
  const taught = stage1Lessons(d).map((l) => l.id).filter((lid) => k.openLessonId === lid || d.sessions.some((s) => s.classId === k.id && s.lessonId === lid && (s.status === "delivered" || s.date === TODAY)));
  const pilots = d.otherStages.filter((st) => k.extraStageIds?.includes(st.id)).flatMap((st) => st.lessonIds).filter((lid) => { const l = d.lessons.find((x) => x.id === lid); return !!l && deliverableToStudents(l); });
  return { taught, pilots, all: [...taught, ...pilots] };
}

export function classStrengths(d: UpData, k: Klass) {
  const rows = new Map<string, StrengthRow & { who: Set<string> }>();
  const feelings: (Feeling & { at: string })[] = [];
  for (const lid of classLessons(d, k).all) {
    const ins = classInsights(d, k.id, lid);
    if (!ins) continue;
    for (const it of ins.items) {
      const n = it.correct.length + it.incorrect.length;
      if (!it.item.concept || !it.item.correctAnswer || !n) continue;
      const key = sameIdea(it.item.concept);
      const row = rows.get(key) ?? { concept: it.item.concept, right: 0, total: 0, pairs: 0, level: "few" as Level, questions: [], who: new Set<string>() };
      row.right += it.correct.length; row.total += n; row.questions.push({ lesson: ins.lesson, it });
      [...it.correct, ...it.incorrect].forEach((id) => row.who.add(id));
      rows.set(key, row);
    }
    for (const f of ins.feelings) feelings.push({ lesson: ins.lesson, ...f });
  }
  const all: StrengthRow[] = [...rows.values()].map(({ who, ...r }) => {
    const share = r.right / r.total;
    return { ...r, pairs: who.size, level: who.size < ENOUGH_PAIRS ? "few" : share >= STRONG ? "strong" : share < WEAK ? "weak" : "nearly" };
  });
  const by = (level: Level, worstFirst = false) => all.filter((r) => r.level === level).sort((a, b) => (worstFirst ? 1 : -1) * (a.right / a.total - b.right / b.total));
  const strong = by("strong"), nearly = by("nearly", true), weak = by("weak", true), few = by("few");
  return { strong, nearly, weak, few, repeat: toRepeat(weak[0] ?? nearly[0]), feeling: feelings.sort((a, b) => b.at.localeCompare(a.at))[0] as Feeling | undefined };
}
export type ClassStrengthsData = ReturnType<typeof classStrengths>;

/** The question to ask the class again: the one most pairs got wrong, for the idea that needs it most. */
function toRepeat(row?: StrengthRow): Repeat | undefined {
  const q = row?.questions.filter((x) => x.it.incorrect.length).sort((a, b) => share(b.it) - share(a.it))[0];
  if (!row || !q) return undefined;
  return { concept: row.concept, lesson: q.lesson, question: q.it.item.question, answer: q.it.item.correctAnswer!, explain: q.it.item.explain, mixUp: q.it.wrong.find((w) => !w.answer.startsWith("("))?.answer, learners: q.it.incorrect };
}
const share = (it: ItemInsight) => it.incorrect.length / (it.correct.length + it.incorrect.length);

/** The class's next session (today's counts until it is taught), its lesson, and whether that lesson uses an idea. */
export function nextSession(d: UpData, k: Klass, concept?: string): { session: ClassSession; lesson: Lesson; usesIdea: boolean } | undefined {
  const session = d.sessions.filter((s) => s.classId === k.id && s.date >= TODAY && s.status === "planned").sort((a, b) => a.date.localeCompare(b.date))[0];
  const lesson = session && classDelivery(d, k.id, session.lessonId)?.lesson;
  return lesson ? { session, lesson, usesIdea: !!concept && lesson.concepts.some((c) => sameIdea(c) === sameIdea(concept)) } : undefined;
}

/** What "Add to my lesson prep" writes. */
export function repeatNote(d: UpData, k: Klass, r: Repeat) {
  return {
    title: `Start with ${r.concept} (Grade ${k.grade}${k.section})`,
    items: [
      `Ask the class again: ${r.question}`,
      `Right answer: ${r.answer}.${r.explain ? ` ${r.explain}` : ""}`,
      ...(r.mixUp ? [`Most common mix-up: “${r.mixUp}”.`] : []),
      `Pairs to check on: ${r.learners.map((id) => learnerName(d, id)).join(", ")}.`,
    ],
  };
}
