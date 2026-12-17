import { TODAY } from "./seed";
import { newId, upUpdate, useUp } from "./store";
import type { Seat } from "./offline";
import type { ActivityProgress, Klass, Lesson, Pair, PairResponse, ReviewState, UpData } from "./types";
import { classDelivery, recordingVersion } from "./versions";
import { liveItems } from "./learn/live/content";
import { interactionItem } from "./activityFormats";
import { badgeItems, EXIT_OPTIONS, exitKey } from "./wrapup";

/* Pairs: students who share one device. Records (progress and answers) belong to the learner at the device:
   a pair, or one student working alone. Nothing here can say which member of a pair did the work.

   Changing a pair never rewrites history: the old pair is ended (or removed, if it never did any work) and a
   new pair starts. A one-day arrangement (`onlyOn`) covers absences or a missing laptop without touching the
   regular pairs, which come back the next day. */

export const isPairId = (id: string) => id.startsWith("pair-");
const now = () => new Date().toISOString();

type D = Pick<UpData, "pairs" | "students" | "activityProgress" | "responses" | "classes">;

export interface ActivePair { pair: Pair; members: string[]; temp: boolean }

/** The pairs working in a class on a date: one-day arrangements first claim their members, then the regular
    pairs with whoever is left. */
export function activePairs(d: Pick<UpData, "pairs" | "classes">, classId: string, date = TODAY): ActivePair[] {
  const temps = d.pairs.filter((p) => p.classId === classId && !p.endedAt && p.onlyOn === date);
  const covered = new Set(temps.flatMap((p) => p.studentIds));
  const regular = d.pairs.filter((p) => p.classId === classId && !p.endedAt && !p.onlyOn)
    .map((p) => ({ pair: p, members: p.studentIds.filter((s) => !covered.has(s)), temp: false }))
    .filter((x) => x.members.length > 0);
  const roster = d.classes.find((c) => c.id === classId)?.studentIds ?? [];
  const pos = (x: ActivePair) => Math.min(...x.members.map((m) => roster.indexOf(m)).filter((i) => i >= 0), 9999);
  return [...regular, ...temps.map((p) => ({ pair: p, members: p.studentIds, temp: true }))].sort((a, b) => pos(a) - pos(b));
}

/** Students of the class who are in no working pair on the date. */
export function unpairedStudents(d: Pick<UpData, "pairs" | "classes">, k: Klass, date = TODAY) {
  const inPair = new Set(activePairs(d, k.id, date).flatMap((p) => p.members));
  return k.studentIds.filter((s) => !inPair.has(s));
}

export const firstName = (name: string) => name.split(" ")[0];
export function namesOf(d: Pick<UpData, "students">, ids: string[], full = false) {
  return ids.map((id) => { const n = d.students.find((s) => s.id === id)?.name ?? id; return full ? n : firstName(n); });
}
export const joinNames = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`);

/** A learner's display name: "Lea & Omar" for a pair, the student's name otherwise. */
export function learnerName(d: Pick<UpData, "pairs" | "students">, learnerId: string, full = false) {
  if (isPairId(learnerId)) { const p = d.pairs.find((x) => x.id === learnerId); return p ? joinNames(namesOf(d, p.studentIds, full)) : "Earlier pair"; }
  return d.students.find((s) => s.id === learnerId)?.name ?? learnerId;
}

export const pairHasRecords = (d: Pick<UpData, "activityProgress" | "responses">, id: string) =>
  d.activityProgress.some((p) => p.studentId === id) || d.responses.some((r) => r.learnerId === id);

export interface Learner { id: string; name: string; members: string[]; pair: boolean; current: boolean; temp: boolean }

/** Who to show for a class (and lesson): the pairs working now, plus earlier pairs and solo students that
    have records for the lesson, so nothing done before a pair change disappears. */
export function learnersOf(d: D, classId: string, lessonId?: string): Learner[] {
  const k = d.classes.find((c) => c.id === classId);
  if (!k) return [];
  const act = activePairs(d, classId);
  const list: Learner[] = act.map((a) => ({ id: a.pair.id, name: joinNames(namesOf(d, a.members)), members: a.members, pair: true, current: true, temp: a.temp }));
  const seen = new Set(list.map((l) => l.id));
  const hasWork = (id: string) => d.activityProgress.some((p) => p.studentId === id && (!lessonId || p.lessonId === lessonId)) || d.responses.some((r) => r.learnerId === id && (!lessonId || r.lessonId === lessonId));
  for (const p of d.pairs.filter((x) => x.classId === classId && !seen.has(x.id))) {
    if (!hasWork(p.id)) continue;
    list.push({ id: p.id, name: joinNames(namesOf(d, p.studentIds)), members: p.studentIds, pair: true, current: false, temp: !!p.onlyOn });
    seen.add(p.id);
  }
  for (const sid of k.studentIds) {
    if (seen.has(sid)) continue;
    const solo = hasWork(sid);
    const inPair = list.some((l) => l.current && l.members.includes(sid));
    if (solo || !inPair) list.push({ id: sid, name: d.students.find((s) => s.id === sid)?.name ?? sid, members: [sid], pair: false, current: !inPair, temp: false });
  }
  return list;
}

/* ---------------- Pair changes (teachers and trainers) ---------------- */

function endOrDrop(d: UpData, p: Pair) {
  if (pairHasRecords(d, p.id)) p.endedAt = TODAY;
  else d.pairs = d.pairs.filter((x) => x.id !== p.id);
}
const add = (d: UpData, classId: string, studentIds: string[], by: string, onlyOn?: string) => {
  const id = newId("pair");
  d.pairs.push({ id, classId, studentIds, from: TODAY, by, ...(onlyOn ? { onlyOn } : {}) });
  return id;
};

/** Pairs the whole roster in order (a group of three if the class is odd). Earlier pairs keep their work. */
export function pairWholeClass(classId: string, by: string, order?: string[]) {
  upUpdate((d) => {
    const k = d.classes.find((c) => c.id === classId)!;
    d.pairs.filter((p) => p.classId === classId && !p.endedAt).forEach((p) => endOrDrop(d, p));
    const ids = order ?? k.studentIds;
    for (let i = 0; i < ids.length; i += 2) {
      if (ids.length - i === 3) { add(d, classId, ids.slice(i, i + 3), by); break; }
      add(d, classId, ids.slice(i, i + 2), by);
    }
  });
}

/** Moves a student to another pair, or to work alone. `todayOnly` leaves the regular pairs untouched. */
export function moveStudent(classId: string, studentId: string, target: string | "alone", todayOnly: boolean, by: string) {
  upUpdate((d) => {
    // Leave any one-day arrangement the student is in today.
    const myTemp = d.pairs.find((p) => p.classId === classId && !p.endedAt && p.onlyOn === TODAY && p.studentIds.includes(studentId));
    if (myTemp && myTemp.id !== target) {
      const rest = myTemp.studentIds.filter((s) => s !== studentId);
      endOrDrop(d, myTemp);
      if (rest.length > 1 || (rest.length === 1 && todayOnly)) add(d, classId, rest, by, TODAY);
    }
    if (todayOnly) {
      if (target === "alone") { add(d, classId, [studentId], by, TODAY); return; }
      const t = d.pairs.find((p) => p.id === target);
      if (!t) return;
      if (t.onlyOn === TODAY) { if (!t.studentIds.includes(studentId)) t.studentIds.push(studentId); return; }
      const covered = new Set(d.pairs.filter((p) => p.classId === classId && !p.endedAt && p.onlyOn === TODAY).flatMap((p) => p.studentIds));
      add(d, classId, [...t.studentIds.filter((s) => !covered.has(s)), studentId], by, TODAY);
      return;
    }
    const src = d.pairs.find((p) => p.classId === classId && !p.endedAt && !p.onlyOn && p.studentIds.includes(studentId));
    if (src && src.id === target) return;
    if (src) {
      const rest = src.studentIds.filter((s) => s !== studentId);
      endOrDrop(d, src);
      if (rest.length) add(d, classId, rest, by);
    }
    if (target === "alone") { add(d, classId, [studentId], by); return; }
    const t = d.pairs.find((p) => p.id === target);
    if (!t) { add(d, classId, [studentId], by); return; }
    const members = [...t.studentIds, studentId];
    endOrDrop(d, t);
    add(d, classId, members, by);
  });
}

/** Splits a pair: each member works alone (regular), or a one-day arrangement simply ends. */
export function splitPair(pairId: string, by: string) {
  upUpdate((d) => {
    const p = d.pairs.find((x) => x.id === pairId);
    if (!p) return;
    endOrDrop(d, p);
    if (!p.onlyOn) p.studentIds.forEach((s) => add(d, p.classId, [s], by));
  });
}

/* ---------------- The device seat (Student Portal) ---------------- */

/** A seat is valid while its pair still works today (not ended, and a one-day pair only on its day). */
export function seatValid(d: Pick<UpData, "pairs" | "students">, seat: Seat | undefined, classId: string) {
  if (!seat || seat.classId !== classId) return false;
  if (!seat.pairId) return d.students.some((s) => s.id === seat.learnerId);
  const p = d.pairs.find((x) => x.id === seat.pairId);
  return !!p && !p.endedAt && (!p.onlyOn || p.onlyOn === TODAY);
}

/** "We picked the wrong pair": moves the work done on this device since the seat was chosen to the right
    learner. Where the right learner already has a record for the same item, the newer one is kept. */
export function moveWorkSince(fromLearner: string, to: Seat, since: string) {
  let moved = 0;
  upUpdate((d) => {
    const keyP = (p: ActivityProgress) => `${p.lessonId}|${p.activityId}`;
    const mineP = d.activityProgress.filter((p) => p.studentId === fromLearner && p.at >= since);
    for (const p of mineP) {
      const other = d.activityProgress.find((x) => x.studentId === to.learnerId && keyP(x) === keyP(p));
      if (other) { if (p.at > other.at) Object.assign(other, { ...p, studentId: to.learnerId, pairId: to.pairId }); d.activityProgress = d.activityProgress.filter((x) => x !== p); }
      else { p.studentId = to.learnerId; if (to.pairId) p.pairId = to.pairId; else delete p.pairId; }
      moved++;
    }
    const keyR = (r: PairResponse) => `${r.lessonId}|${r.version}|${r.itemKey}`;
    for (const r of d.responses.filter((x) => x.learnerId === fromLearner && x.at >= since)) {
      const other = d.responses.find((x) => x.learnerId === to.learnerId && keyR(x) === keyR(r));
      if (other && other.at >= r.at) { d.responses = d.responses.filter((x) => x !== r); }
      else {
        if (other) d.responses = d.responses.filter((x) => x !== other);
        r.learnerId = to.learnerId; r.pairId = to.pairId; r.present = to.present; r.sync = "pending";
      }
      moved++;
    }
    // Where the learner is in a moment-based lesson: moves with the work, unless the right learner has one.
    for (const r of (d.lessonRuns ?? []).filter((x) => x.learnerId === fromLearner && x.at >= since)) {
      if (d.lessonRuns.some((x) => x.learnerId === to.learnerId && x.lessonId === r.lessonId && x.version === r.version)) continue;
      r.learnerId = to.learnerId; if (to.pairId) r.pairId = to.pairId; else delete r.pairId;
    }
  });
  return moved;
}

/* ---------------- Answers ---------------- */

export interface ItemDef {
  key: string; activityId: string; kind: PairResponse["kind"];
  question: string; options?: string[];
  /** Objective items only. */
  correctAnswer?: string; explain?: string; concept?: string;
}

/** The answerable items of a lesson, from the curriculum: the predict question, knowledge-check questions,
    reflection prompts, and Lesson Studio interactions. Only items placed on a student screen are listed. */
export function lessonItems(l: Pick<Lesson, "flow" | "student" | "checkEnabled" | "reflectEnabled" | "experience"> & { id?: string }): ItemDef[] {
  const c = l.student.en;
  const out: ItemDef[] = [];
  for (const a of l.flow ?? []) {
    for (const s of a.screens ?? []) {
      if (s.kind === "predict" && c?.understand.predict) {
        const q = c.understand.predict;
        out.push({ key: "predict", activityId: a.id, kind: "choice", question: q.q, options: q.options, correctAnswer: q.options[q.answer], explain: q.explain, concept: q.concept });
      }
      if (s.kind === "check" && l.checkEnabled) (c?.check ?? []).forEach((q, k) => out.push({ key: `check.${k}`, activityId: a.id, kind: "choice", question: q.q, options: q.options, correctAnswer: q.options[q.answer], explain: q.explain, concept: q.concept }));
      if (s.kind === "reflect" && l.reflectEnabled && c?.reflect?.length) out.push({ key: "reflect", activityId: a.id, kind: "text", question: c.reflect.join(" · ") });
    }
    // The activity's native format records its own answer (see FORMAT_DEFS in activityFormats.tsx).
    const item = a.interaction && interactionItem(a.interaction, a.id);
    if (item) out.push(item);
  }
  // A specialised runtime's own questions (Dancing Ballerina), from its curriculum content.
  if (l.experience?.runtime === "scratch-live") out.push(...liveItems(l.experience.content, l.flow));
  if (l.id === "l-name-badge") out.push(...badgeItems(l.flow));
  // One entry per key (a screen may appear twice).
  return out.filter((x, i) => out.findIndex((y) => y.key === x.key) === i);
}

export interface Answer { item: ItemDef; answer: string; correct?: boolean; partial?: boolean }

/** Saves an answer for the learner at this device, for the published release the class is taught (see
    classDelivery in versions.ts). A lesson that was never published, or an unknown class, records nothing. The first
    answer decides `correct`; trying again after a wrong answer is kept as `fixedLater`, and earlier answers are
    kept in `history`. Another version of the lesson gets its own record, so answers keep the version they were
    given in. Saved as pending until the device syncs. */
export function recordResponse(learnerId: string, present: string[], classId: string, lessonId: string, a: Answer) {
  const at = now();
  upUpdate((d) => {
    const version = recordingVersion(d, classId, lessonId);
    if (!version) return;
    const k = d.classes.find((c) => c.id === classId)!;
    if (!k.lessonVersions?.[lessonId]) (k.lessonVersions ??= {})[lessonId] = version;
    const r = d.responses.find((x) => x.learnerId === learnerId && x.lessonId === lessonId && x.itemKey === a.item.key && x.version === version);
    if (r) {
      if (r.answer === a.answer && !!r.partial === !!a.partial) return;
      if (r.correct === false && a.correct) r.fixedLater = true;
      r.history = [...(r.history ?? []), { answer: r.answer, at: r.at }].slice(-20);
      r.answer = a.answer; r.tries += 1; r.at = at; r.sync = "pending";
      if (a.partial) r.partial = true; else delete r.partial;
      if (r.kind === "text") delete r.review;
      return;
    }
    d.responses.push({
      id: newId("resp"), learnerId, ...(isPairId(learnerId) ? { pairId: learnerId } : {}), present, classId, lessonId, version, activityId: a.item.activityId,
      itemKey: a.item.key, kind: a.item.kind, question: a.item.question, ...(a.item.options ? { options: a.item.options } : {}),
      answer: a.answer, ...(a.correct !== undefined ? { correct: a.correct } : {}),
      ...(a.item.correctAnswer ? { correctAnswer: a.item.correctAnswer } : {}), ...(a.item.explain ? { explain: a.item.explain } : {}), ...(a.item.concept ? { concept: a.item.concept } : {}),
      tries: 1, at, sync: "pending", ...(a.partial ? { partial: true } : {}),
    });
  });
}

export function reviewResponse(id: string, state: ReviewState, by: string, note?: string) {
  upUpdate((d) => { const r = d.responses.find((x) => x.id === id); if (r) r.review = { state, by, at: now(), ...(note ? { note } : {}) }; });
}

/** This device's answers for a lesson, by item key. */
export function useMyResponses(learnerId: string, lessonId: string) {
  return useUp((s) => s.data.responses).filter((r) => r.learnerId === learnerId && r.lessonId === lessonId);
}

/* ---------------- Class learning insights (Teacher Portal) ---------------- */

export interface ItemInsight {
  item: ItemDef;
  correct: string[]; incorrect: string[]; fixedLater: string[]; unanswered: string[];
  /** Started but not finished (e.g. some self-ratings missing). */
  incomplete: string[];
  /** Questions with no right answer: who answered, and how many chose each option. Never marked. */
  answered: string[];
  choices: { answer: string; learners: string[] }[];
  awaitingReview: string[]; partly: string[]; unclear: string[]; understood: string[];
  /** Wrong answers and how many learners chose each. */
  wrong: { answer: string; learners: string[] }[];
  byLearner: Record<string, PairResponse | undefined>;
}

/** How pairs felt at the end of a session (the quick tap in wrapup.ts). Never marked, and a pair that didn't tap is
    not counted as anything. `at`: the latest tap. */
export interface SessionFeeling { session: number; title: string; got: string[]; nearly: string[]; notYet: string[]; at: string }

/** What a class has understood in a lesson. Only synced answers count (unsynced ones are still on devices).
    "Unanswered" = learners who reached the activity (any record) but sent no answer.
    Read from the release the class is taught; undefined for a lesson that was never published (no content to show). */
export function classInsights(d: UpData, classId: string, lessonId: string) {
  const l = classDelivery(d, classId, lessonId)?.lesson;
  if (!l) return undefined;
  const learners = learnersOf(d, classId, lessonId);
  const ids = new Set(learners.map((x) => x.id));
  const prog = d.activityProgress.filter((p) => p.lessonId === lessonId && ids.has(p.studentId));
  const resp = d.responses.filter((r) => r.lessonId === lessonId && r.classId === classId);
  // Answers given in the version the class is taught (answers to an earlier version keep that version).
  const synced = resp.filter((r) => r.sync === "synced" && r.version === l.version);
  const items = lessonItems(l).map((item): ItemInsight => {
    const byLearner: Record<string, PairResponse | undefined> = {};
    for (const r of synced) if (r.itemKey === item.key) byLearner[r.learnerId] = r;
    const reached = learners.filter((x) => prog.some((p) => p.studentId === x.id && p.activityId === item.activityId) || byLearner[x.id]).map((x) => x.id);
    const ins: ItemInsight = { item, correct: [], incorrect: [], fixedLater: [], unanswered: [], incomplete: [], answered: [], choices: [], awaitingReview: [], partly: [], unclear: [], understood: [], wrong: [], byLearner };
    const open = item.kind !== "text" && !item.correctAnswer;
    for (const id of reached) {
      const r = byLearner[id];
      if (!r || !r.answer.trim()) { ins.unanswered.push(id); continue; }
      if (r.partial && !r.review) { ins.incomplete.push(id); continue; }
      if (open) { ins.answered.push(id); continue; }
      if (item.kind === "text") {
        const st = r.review?.state;
        (st === "understood" ? ins.understood : st === "partly" ? ins.partly : st === "unclear" ? ins.unclear : ins.awaitingReview).push(id);
        continue;
      }
      if (r.correct) ins.correct.push(id);
      else { ins.incorrect.push(id); if (r.fixedLater) ins.fixedLater.push(id); }
    }
    const wrongMap = new Map<string, string[]>();
    for (const id of ins.incorrect) {
      const r = byLearner[id]!;
      // The first (wrong) answer matters for understanding; later tries are shown on the response itself.
      const first = r.fixedLater ? "(first answer was wrong, then corrected)" : r.answer;
      wrongMap.set(first, [...(wrongMap.get(first) ?? []), id]);
    }
    const choiceMap = new Map<string, string[]>();
    for (const id of ins.answered) choiceMap.set(byLearner[id]!.answer, [...(choiceMap.get(byLearner[id]!.answer) ?? []), id]);
    ins.choices = [...choiceMap.entries()].map(([answer, ls]) => ({ answer, learners: ls })).sort((a, b) => b.learners.length - a.learners.length);
    ins.wrong = [...wrongMap.entries()].map(([answer, ls]) => ({ answer, learners: ls })).sort((a, b) => b.learners.length - a.learners.length);
    return ins;
  });
  const feelings = [...new Set((l.flow ?? []).map((a) => a.session ?? 1))].sort((a, b) => a - b).flatMap((session): SessionFeeling[] => {
    const taps = synced.filter((r) => r.itemKey === exitKey(session) && ids.has(r.learnerId));
    if (!taps.length) return [];
    const [got, nearly, notYet] = EXIT_OPTIONS.map((o) => taps.filter((r) => r.answer === o).map((r) => r.learnerId));
    return [{ session, title: (l.sessions > 1 && l.sessionPlan.find((s) => s.n === session)?.title) || l.title, got, nearly, notYet, at: taps.map((r) => r.at).sort().at(-1)! }];
  });
  const flow = (l.flow ?? []).filter((a) => a.kind !== "challenge");
  const perLearner = learners.map((x) => {
    const mine = prog.filter((p) => p.studentId === x.id);
    const done = flow.filter((a) => mine.some((p) => p.activityId === a.id && (p.status === "completed" || p.status === "skipped"))).length;
    const help = mine.some((p) => p.status === "needs_help");
    const wrong = items.filter((i) => i.incorrect.includes(x.id)).length;
    const unanswered = items.filter((i) => i.unanswered.includes(x.id) || i.incomplete.includes(x.id)).length;
    const toReview = items.filter((i) => i.awaitingReview.includes(x.id)).length;
    const unclear = items.filter((i) => i.partly.includes(x.id) || i.unclear.includes(x.id)).length;
    return { learner: x, done, total: flow.length, started: mine.length > 0, help, wrong, unanswered, toReview, unclear, attention: help || wrong > 0 || unclear > 0 };
  });
  return { lesson: l, version: l.version, learners, perLearner, items, feelings, flow, prog, pendingOnDevices: resp.filter((r) => r.sync !== "synced").length, pace: d.classPace.find((p) => p.classId === classId && p.lessonId === lessonId) };
}
export type ClassInsights = NonNullable<ReturnType<typeof classInsights>>;
