import type { AttendanceFollowUp, ClassSession, Lesson, UpData } from "./types";

/* Pure rules over the platform data, shared by the seed and the live store.
   Kept small and explainable: each figure can be traced back to the records it comes from. */

/** The Stage 1 lessons schools work with: released ones. A lesson that was never published stays in the studio,
    so teachers, trainers and the Project Manager never see a draft. */
/** Published = has a release snapshot (publishing always stores one). A "published" status alone is not enough:
    without a snapshot, staff and students would be shown the working draft. */
export const isReleased = (l: Lesson) => !!l.releases?.length;
export const stage1Lessons = (d: Pick<UpData, "lessons" | "stage">): Lesson[] =>
  d.lessons.filter((l) => l.stageId === d.stage.id && isReleased(l)).sort((a, b) => a.number - b.number);

/** Share of “present” marks across sessions (two states only: P or A). */
/** The grades a lesson is written for: “Grade 5” is 5, “Grade 5–6” is 5 and 6. Empty when it doesn't say. */
export function gradesOf(l: Pick<UpData["lessons"][number], "planning">): number[] {
  const [from, to = from] = (l.planning?.grade?.match(/\d+/g) ?? []).map(Number);
  return from === undefined || to < from ? [] : Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

export function attendanceRate(sessions: UpData["sessions"]) {
  let p = 0, n = 0;
  for (const s of sessions) for (const v of Object.values(s.attendance ?? {})) { n++; if (v === "P") p++; }
  return n ? Math.round((p / n) * 100) : null;
}

/** Sessions where attendance was recorded for a class. */
export const recordedSessions = (d: Pick<UpData, "sessions">, classId: string): ClassSession[] =>
  d.sessions.filter((s) => s.classId === classId && s.status === "delivered" && s.attendance).sort((a, b) => a.date.localeCompare(b.date));

export interface AttendanceStats { total: number; attended: number; missed: number; rate: number | null; byMonth: { month: string; total: number; attended: number; rate: number | null }[]; history: { session: ClassSession; mark: "P" | "A" }[] }

/** Individual attendance: total, attended, missed, overall %, monthly %, history. */
export function studentAttendance(d: Pick<UpData, "sessions" | "students">, studentId: string): AttendanceStats {
  const st = d.students.find((s) => s.id === studentId);
  if (!st) return { total: 0, attended: 0, missed: 0, rate: null, byMonth: [], history: [] };
  const history = recordedSessions(d, st.classId).filter((s) => s.attendance![studentId]).map((session) => ({ session, mark: session.attendance![studentId] }));
  const attended = history.filter((h) => h.mark === "P").length;
  const months = [...new Set(history.map((h) => h.session.date.slice(0, 7)))];
  return {
    total: history.length, attended, missed: history.length - attended,
    rate: history.length ? Math.round((attended / history.length) * 100) : null,
    byMonth: months.map((m) => { const hs = history.filter((h) => h.session.date.startsWith(m)); const a = hs.filter((h) => h.mark === "P").length; return { month: m, total: hs.length, attended: a, rate: hs.length ? Math.round((a / hs.length) * 100) : null }; }),
    history,
  };
}

/** Class attendance across recorded sessions, overall and per month. */
export function classAttendance(d: Pick<UpData, "sessions">, classId: string) {
  const ss = recordedSessions(d, classId);
  let p = 0, n = 0;
  const months: Record<string, { p: number; n: number }> = {};
  for (const s of ss) for (const v of Object.values(s.attendance!)) {
    n++; if (v === "P") p++;
    const m = s.date.slice(0, 7); months[m] ??= { p: 0, n: 0 }; months[m].n++; if (v === "P") months[m].p++;
  }
  return { sessions: ss.length, rate: n ? Math.round((p / n) * 100) : null, byMonth: Object.entries(months).map(([month, x]) => ({ month, rate: Math.round((x.p / x.n) * 100) })) };
}

/** Raises a follow-up request to the teacher when a student’s absences reach the threshold.
    One open request per student. It does not label the student: it asks the teacher for information. */
export function raiseFollowUps(d: UpData, at: string): AttendanceFollowUp[] {
  const raised: AttendanceFollowUp[] = [];
  for (const c of d.classes) {
    const ss = recordedSessions(d, c.id);
    for (const sid of c.studentIds) {
      const absentIn = ss.filter((s) => s.attendance![sid] === "A");
      if (absentIn.length < d.settings.absenceThreshold) continue;
      const open = d.attendanceFollowUps.find((f) => f.studentId === sid && f.status !== "resolved");
      if (open) { open.absences = absentIn.length; open.sessionIds = absentIn.map((s) => s.id); continue; }
      // A resolved follow-up is raised again only if there are new absences after it was resolved
      const resolved = d.attendanceFollowUps.filter((f) => f.studentId === sid).sort((a, b) => b.raisedAt.localeCompare(a.raisedAt))[0];
      if (resolved && absentIn.length <= resolved.absences) continue;
      const f: AttendanceFollowUp = {
        id: `af-${sid}-${absentIn.length}`, studentId: sid, classId: c.id, absences: absentIn.length, sessionIds: absentIn.map((s) => s.id),
        raisedAt: at, status: "pending_teacher",
        history: [{ at, by: "Platform rule", text: `Raised automatically: ${absentIn.length} absences (threshold ${d.settings.absenceThreshold}). The teacher is asked for any information they have.`, status: "pending_teacher" }],
      };
      d.attendanceFollowUps.push(f);
      raised.push(f);
    }
  }
  return raised;
}

export const FOLLOWUP_LABEL: Record<AttendanceFollowUp["status"], string> = {
  pending_teacher: "Pending teacher response",
  teacher_responded: "Teacher responded",
  under_review: "Under review",
  resolved: "Resolved",
  further_follow_up: "Requires further follow-up",
};

/** Share of correct answers per concept across a set of results. */
export function conceptMastery(questions: { concept: string }[], results: { byQuestion: boolean[] }[]) {
  const by: Record<string, { right: number; n: number }> = {};
  for (const r of results) r.byQuestion.forEach((ok, i) => { const c = questions[i]?.concept; if (!c) return; by[c] ??= { right: 0, n: 0 }; by[c].n++; if (ok) by[c].right++; });
  return Object.entries(by).map(([concept, x]) => ({ concept, pct: Math.round((x.right / x.n) * 100), n: x.n })).sort((a, b) => a.pct - b.pct);
}

/** A teacher's training so far. `missed`: hours of sessions that took place without them and that they haven't caught up. */
export function trainingHours(d: Pick<UpData, "groups">, teacherId: string) {
  const g = d.groups.find((x) => x.teacherIds.includes(teacherId));
  if (!g) return { done: 0, required: 12, planned: 0, missed: 0 };
  const was = (s: UpData["groups"][number]["plan"][number]) => !!s.attendance?.[teacherId] || !!s.caughtUp?.includes(teacherId);
  const sum = (xs: typeof g.plan) => xs.reduce((a, s) => a + s.hours, 0);
  const given = g.plan.filter((s) => s.status === "delivered");
  // Only sessions with the teacher on the register count as missed (a catch-up for somebody else isn't theirs).
  return { done: sum(given.filter(was)), required: g.requiredHours, planned: sum(g.plan), missed: sum(given.filter((s) => !was(s) && s.attendance?.[teacherId] === false)) };
}

export function classProgress(d: Pick<UpData, "sessions" | "lessons" | "stage">, classId: string) {
  const s = d.sessions.filter((x) => x.classId === classId && x.status !== "rescheduled");
  const delivered = s.filter((x) => x.status === "delivered").length;
  const missed = s.filter((x) => x.status === "missed").length;
  // The stage's sessions, and more when the class was given an extra lesson.
  const inStage = new Set(d.lessons.filter((l) => l.stageId === d.stage.id).map((l) => l.id));
  const total = Math.max(d.stage.sessions, new Set(s.filter((x) => inStage.has(x.lessonId)).map((x) => `${x.lessonId}.${x.sessionNo}`)).size);
  return { delivered, total, missed, pct: Math.round((delivered / total) * 100) };
}
