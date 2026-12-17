import { seededRandom } from "@/lib/utils";
import type { ClassSession, Klass, Lesson, MCQ, Pair, PairResponse } from "../types";
import { badgeItems, EXIT_OPTIONS, exitItem } from "../wrapup";

/* Fictional demo answers for Rima Khalil's two classes, from lessons they have already had. Each class has its own
   pattern, so the two can be compared: 6A finds variables hard, 6B finds loops and input / output hard.
   (6A's Emoji Story answers are written out in seed.ts.) */

/** The share of pairs that answer right first time, by idea. */
export const EXPECTED_RIGHT: Record<string, Record<string, number>> = {
  "cls-ch-6A": { "Input / output": 0.86, Sequencing: 0.9, Sensors: 0.84, Variables: 0.42 },
  "cls-ch-6B": { "Input / output": 0.5, Sequencing: 0.85, Events: 0.88, Loops: 0.42 },
};
/** How pairs felt at the end of a session: the share of "Got it", then of "Nearly"; the rest is "Not yet". */
const FELT: Record<string, Record<string, [number, number]>> = {
  "cls-ch-6A": { "l-name-badge.1": [0.8, 0.2], "l-emoji-story.1": [0.6, 0.25], "l-step-counter.1": [0.65, 0.25], "l-step-counter.2": [0.35, 0.35] },
  "cls-ch-6B": { "l-name-badge.1": [0.55, 0.3], "l-emoji-story.1": [0.35, 0.3], "l-step-counter.1": [0.6, 0.3] },
};
const REFLECT: Record<string, [string, "understood" | "partly" | undefined][]> = {
  "cls-ch-6A.l-step-counter": [
    ["The micro:bit counts when we shake it. The sensor feels the movement.", "understood"],
    ["We didn't understand why steps starts at 0.", "partly"],
    ["It was fun to walk and see the number go up.", "understood"],
    ["The number is a variable. It changes every time.", "understood"],
  ],
  "cls-ch-6B.l-emoji-story": [
    ["We pressed A and the story started.", "understood"],
    ["We copied the blocks many times. Our code was very long.", "partly"],
    ["We told a story about football.", "understood"],
    ["The heart repeats because of the loop.", "understood"],
  ],
};
/** Lea's pair does Name Badge live in the demonstration, so it starts empty. */
const EMPTY = { pair: "pair-cls-ch-6A-1", lesson: "l-name-badge" };

export function demoAnswers(d: { lessons: Lesson[]; classes: Klass[]; pairs: Pair[]; sessions: ClassSession[] }): PairResponse[] {
  const out: PairResponse[] = [];
  const rand = seededRandom(90210); // own sequence, so the rest of the seed is unchanged
  for (const k of d.classes.filter((c) => EXPECTED_RIGHT[c.id])) {
    const delivered = d.sessions.filter((s) => s.classId === k.id && s.status === "delivered");
    for (const s of delivered) {
      const l = d.lessons.find((x) => x.id === s.lessonId);
      if (!l) continue;
      const c = l.student.en;
      const pairs = d.pairs.filter((p) => p.classId === k.id && p.from <= s.date && (!p.endedAt || p.endedAt > s.date));
      const stamp = (min: number) => { const [h, m] = k.time.split(":").map(Number); const t = h * 60 + m + min; return `${s.date}T${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}:00`; };
      const part = (kind: string) => (l.flow ?? []).find((a) => (a.session ?? 1) === s.sessionNo && a.screens?.some((x) => x.kind === kind));
      pairs.forEach((p, i) => {
        if (p.id === EMPTY.pair && l.id === EMPTY.lesson) return;
        const base = { learnerId: p.id, pairId: p.id, present: p.studentIds, classId: k.id, lessonId: l.id, version: l.version, sync: "synced" as const };
        const answer = (key: string, activityId: string, q: { question: string; options: string[]; correctAnswer: string; explain?: string; concept?: string }, min: number) => {
          const ok = rand() < (EXPECTED_RIGHT[k.id][q.concept ?? ""] ?? 0.75);
          const others = q.options.filter((o) => o !== q.correctAnswer);
          const wrong = others[rand() < 0.75 ? 0 : others.length - 1];
          const fixed = !ok && rand() < 0.5;
          out.push({
            ...base, id: `resp-${p.id}-${l.id}-${key}`, activityId, itemKey: key, kind: "choice", question: q.question, options: q.options,
            answer: ok || fixed ? q.correctAnswer : wrong, correct: ok, ...(fixed ? { fixedLater: true, history: [{ answer: wrong, at: stamp(min) }] } : {}),
            correctAnswer: q.correctAnswer, ...(q.explain ? { explain: q.explain } : {}), ...(q.concept ? { concept: q.concept } : {}), tries: fixed ? 2 : 1, at: stamp(min),
          });
        };
        const mcq = (key: string, activityId: string, q: MCQ, min: number) => answer(key, activityId, { question: q.q, options: q.options, correctAnswer: q.options[q.answer], explain: q.explain, concept: q.concept }, min);

        // 6A's Emoji Story questions are in seed.ts; only its quick tap is added here.
        if (!(k.id === "cls-ch-6A" && l.id === "l-emoji-story")) {
          if (l.id === "l-name-badge") badgeItems(l.flow).forEach((q) => answer(q.key, q.activityId, { ...q, options: q.options!, correctAnswer: q.correctAnswer! }, 36));
          const predict = part("predict"), check = part("check"), reflect = part("reflect");
          if (predict && c?.understand.predict) mcq("predict", predict.id, c.understand.predict, 12);
          if (check && l.checkEnabled) c?.check?.forEach((q, n) => mcq(`check.${n}`, check.id, q, 36));
          const words = REFLECT[`${k.id}.${l.id}`];
          if (reflect && words && l.reflectEnabled) {
            const [text, review] = words[i % words.length];
            out.push({
              ...base, id: `resp-${p.id}-${l.id}-reflect`, activityId: reflect.id, itemKey: "reflect", kind: "text", question: (c?.reflect ?? []).join(" · "), answer: text, tries: 1, at: stamp(38),
              // The last two pairs' answers are still waiting to be read.
              ...(review && i < pairs.length - 2 ? { review: { state: review, by: "Rima Khalil", at: `${s.date}T15:00:00` } } : {}),
            });
          }
        }
        const tap = exitItem(l, s.sessionNo);
        const felt = FELT[k.id][`${l.id}.${s.sessionNo}`];
        if (tap && felt) {
          const r = rand();
          out.push({ ...base, id: `resp-${p.id}-${l.id}-${tap.key}`, activityId: tap.activityId, itemKey: tap.key, kind: "choice", question: tap.question, options: tap.options, answer: EXIT_OPTIONS[r < felt[0] ? 0 : r < felt[0] + felt[1] ? 1 : 2], tries: 1, at: stamp(40) });
        }
      });
    }
  }
  return out;
}

/** Adds demo answers to data saved in a browser before they existed: only where a pair has no answer of its own, and
    only for pairs that are still there. */
export function addMissingAnswers(d: { responses: PairResponse[]; pairs: Pair[]; classes: Klass[] }, demo: PairResponse[]) {
  const key = (r: PairResponse) => `${r.learnerId}|${r.lessonId}|${r.itemKey}`;
  const answered = new Set(d.responses.map(key));
  const pairs = new Set(d.pairs.map((p) => p.id));
  const version = (r: PairResponse) => d.classes.find((k) => k.id === r.classId)?.lessonVersions?.[r.lessonId];
  for (const r of demo) if (!answered.has(key(r)) && pairs.has(r.learnerId) && version(r) === r.version) d.responses.push({ ...r });
}
