import * as React from "react";
import { usePersona } from "@/store/hooks";
import { upUpdate, useUp } from "./store";
import { useDevice } from "./offline";
import { isPairId, seatValid } from "./pairs";
import { recordingVersion, useClassLesson } from "./versions";
import type { ActivityProgress, ActivityStatus, FlowActivity, Klass, Lesson, UpData } from "./types";

/* Shared mock progress: the Student Portal writes one record per student per curriculum activity;
   the Teacher Portal reads the same records. Also the class pace: the activity the teacher has taken the
   class to. Students see it but are never moved or locked. Mock data in this browser tab only. */

export type ShownStatus = ActivityStatus | "not_started";

export const STATUS_INFO: Record<ShownStatus, { label: string; chip: string; cell: string }> = {
  completed: { label: "Completed", chip: "bg-emerald-100 text-emerald-900", cell: "bg-cb-green" },
  started: { label: "Started", chip: "bg-sky-100 text-sky-900", cell: "bg-sky-300" },
  needs_help: { label: "Needs help", chip: "bg-amber-100 text-amber-900", cell: "bg-amber-400" },
  skipped: { label: "Skipped", chip: "bg-indigo-100 text-indigo-900", cell: "bg-indigo-200" },
  not_started: { label: "Not started", chip: "bg-slate-100 text-slate-500", cell: "bg-black/[0.07]" },
};

const DEMO_STUDENT = "cls-ch-6A-s01";
const now = () => new Date().toISOString();
const same = (p: ActivityProgress, studentId: string, lessonId: string, activityId: string) => p.studentId === studentId && p.lessonId === lessonId && p.activityId === activityId;

/** The learner at this device and their class. `studentId` is the learner the records belong to: the pair
    chosen on this device (see the pair gate), or the student when no pair is chosen. `personId` is the
    signed-in student. */
export function useMyStudent() {
  const persona = usePersona();
  const personId = persona.scope.studentId ?? DEMO_STUDENT;
  const classId = useUp((s) => s.data.students.find((x) => x.id === personId)?.classId ?? "cls-ch-6A");
  const seat = useDevice((s) => s.seats[persona.id]);
  const valid = useUp((s) => seatValid(s.data, seat, classId));
  return { studentId: valid ? seat!.learnerId : personId, personId, classId, seat: valid ? seat : undefined, present: valid ? seat!.present : [personId] };
}

/** The class a learner (a pair or a student) belongs to. */
const classOf = (d: UpData, learnerId: string) => isPairId(learnerId) ? d.pairs.find((p) => p.id === learnerId)?.classId : d.students.find((s) => s.id === learnerId)?.classId;

/** Progress is recorded only for a lesson the learner's class receives as a published release (see classDelivery). */
const recordable = (d: UpData, learnerId: string, lessonId: string) => !!recordingVersion(d, classOf(d, learnerId), lessonId);

/** Upsert one record. A revisit never turns a finished activity back into “started”; assistance is sticky.
    `force` sets the status as given (used to lower a raised hand). Nothing is recorded for an unpublished lesson. */
export function recordActivity(studentId: string, lessonId: string, activityId: string, status: ActivityStatus, assisted?: boolean, force?: boolean) {
  if (!recordable(useUp.getState().data, studentId, lessonId)) return;
  const cur = useUp.getState().data.activityProgress.find((p) => same(p, studentId, lessonId, activityId));
  const next: ActivityStatus = !force && cur && status === "started" && cur.status !== "started" ? cur.status : status;
  const nextAssisted = !!(cur?.assisted || assisted);
  if (cur && cur.status === next && !!cur.assisted === nextAssisted) return;
  upUpdate((d) => {
    const r = d.activityProgress.find((p) => same(p, studentId, lessonId, activityId));
    if (r) { r.status = next; if (nextAssisted) r.assisted = true; r.at = now(); }
    else {
      d.activityProgress.push({ studentId, lessonId, activityId, status: next, ...(isPairId(studentId) ? { pairId: studentId } : {}), ...(nextAssisted ? { assisted: true } : {}), at: now() });
      pinVersion(d, studentId, lessonId);
    }
  });
}

/** The class starts a lesson on the release it is given, and stays on it (see versions.ts). */
function pinVersion(d: UpData, learnerId: string, lessonId: string) {
  const classId = classOf(d, learnerId);
  const k = d.classes.find((c) => c.id === classId);
  const version = recordingVersion(d, classId, lessonId);
  if (k && version && !k.lessonVersions?.[lessonId]) (k.lessonVersions ??= {})[lessonId] = version;
}

/** Ticks a build step (by its stable id) on or off. Ticking a step starts the activity if it wasn't started. */
export function toggleStep(studentId: string, lessonId: string, activityId: string, stepId: string) {
  upUpdate((d) => {
    if (!recordable(d, studentId, lessonId)) return;
    let r = d.activityProgress.find((p) => same(p, studentId, lessonId, activityId));
    if (!r) { r = { studentId, lessonId, activityId, status: "started", ...(isPairId(studentId) ? { pairId: studentId } : {}), at: now() }; d.activityProgress.push(r); pinVersion(d, studentId, lessonId); }
    const set = new Set(r.checked ?? []);
    if (set.has(stepId)) set.delete(stepId); else set.add(stepId);
    r.checked = [...set];
    r.at = now();
  });
}

/** A student's lesson progress from the shared activity records (extra challenges not counted).
    `tracked`: the class has activity records for this lesson, so these records are the source of truth;
    otherwise callers fall back to the older per-lesson record (classes not yet using the new portal). */
export function lessonSummary(all: ActivityProgress[], klass: Pick<Klass, "studentIds">, studentId: string, l: Pick<Lesson, "id" | "flow">) {
  const flow = (l.flow ?? []).filter((a) => a.kind !== "challenge");
  const mine = all.filter((p) => p.studentId === studentId && p.lessonId === l.id);
  const done = flow.filter((a) => mine.some((p) => p.activityId === a.id && (p.status === "completed" || p.status === "skipped"))).length;
  const tracked = flow.length > 0 && all.some((p) => p.lessonId === l.id && klass.studentIds.includes(p.studentId));
  return { tracked, done, total: flow.length, started: mine.length > 0, help: mine.some((p) => p.status === "needs_help") };
}

/** One student's records for a lesson, by activity id. */
export function useStudentProgress(studentId: string, lessonId: string) {
  const all = useUp((s) => s.data.activityProgress);
  return React.useMemo(() => {
    const m: Record<string, ActivityProgress> = {};
    for (const p of all) if (p.studentId === studentId && p.lessonId === lessonId) m[p.activityId] = p;
    return m;
  }, [all, studentId, lessonId]);
}

export function useClassPace(classId: string | undefined, lessonId: string) {
  return useUp((s) => (classId ? s.data.classPace.find((p) => p.classId === classId && p.lessonId === lessonId) : undefined));
}

export function setClassPace(classId: string, lessonId: string, activityId: string | null) {
  upUpdate((d) => {
    d.classPace = d.classPace.filter((p) => !(p.classId === classId && p.lessonId === lessonId));
    if (activityId) d.classPace.push({ classId, lessonId, activityId, at: now() });
  });
}

/** Prototype reset: forget one student's records for a lesson. */
export function clearStudentProgress(studentId: string, lessonId: string) {
  upUpdate((d) => {
    d.activityProgress = d.activityProgress.filter((p) => !(p.studentId === studentId && p.lessonId === lessonId));
    d.responses = d.responses.filter((r) => !(r.learnerId === studentId && r.lessonId === lessonId));
    d.lessonRuns = (d.lessonRuns ?? []).filter((r) => !(r.learnerId === studentId && r.lessonId === lessonId));
  });
}

/* ---------------- moment-based lessons (Name Badge, Dancing Ballerina) ---------------- */

type MomentRec = { status?: string; hint?: boolean; showMe?: boolean; askedTeacher?: boolean };

/** Activity status from the moments it covers. */
export function statusFromMoments(a: FlowActivity, rec: Record<string, MomentRec | undefined>, pos?: string, hand?: string | null): { status: ActivityStatus; assisted: boolean } | null {
  const ms = a.moments ?? [];
  if (!ms.length) return null;
  const rs = ms.map((m) => rec[m]);
  const assisted = rs.some((r) => !!r && (r.status === "help" || !!r.hint || !!r.showMe || !!r.askedTeacher));
  if (hand && ms.includes(hand)) return { status: "needs_help", assisted: true };
  const finished = rs.filter((r) => r?.status === "done" || r?.status === "help" || r?.status === "skipped");
  if (finished.length === ms.length) return { status: rs.every((r) => r?.status === "skipped") ? "skipped" : "completed", assisted };
  if (rs.some((r) => r?.status) || (pos && ms.includes(pos))) return { status: "started", assisted };
  return null;
}

/** Writes a moment-based lesson's moment records into the shared activity progress, using the lesson flow of
    the version the class is taught. `enabled` false (a curriculum preview) writes nothing. */
export function useSyncMomentProgress(lessonId: string, rec: Record<string, MomentRec | undefined>, pos?: string, hand?: string | null, enabled = true) {
  const { studentId, classId } = useMyStudent();
  const flow = useClassLesson(lessonId, classId)?.flow;
  React.useEffect(() => {
    if (!enabled) return;
    flow?.forEach((a) => {
      const s = statusFromMoments(a, rec, pos, hand);
      if (!s) return;
      const cur = useUp.getState().data.activityProgress.find((p) => same(p, studentId, lessonId, a.id));
      // A lowered hand turns “needs help” back into the activity's real status.
      recordActivity(studentId, lessonId, a.id, s.status, s.assisted, cur?.status === "needs_help" && s.status !== "needs_help");
    });
  }, [flow, rec, pos, hand, studentId, lessonId, enabled]);
}
