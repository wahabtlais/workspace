import { DEMO_TODAY } from "@/lib/utils";
import { submissionsOf } from "./assessments";
import { trainingHours } from "./logic";
import type { CurriculumAssignment, EquipmentItem, EquipmentStatus, Klass, TrainingGroup, UpData } from "./types";
import { ph, tt } from "./translate";

/* What the Project Manager runs: which teacher (and trainer) has which curriculum, what equipment each school has, and
   whether trainers and teachers did what was planned. Every figure is counted from the records of the other roles. */

const PM = "Maya Saleh";
const TODAY = DEMO_TODAY;

/* ---------------- equipment ---------------- */

export const EQUIPMENT_KINDS = [ph("Laptops"), "micro:bits", ph("Agritech kits"), ph("Projector"), ph("Wi-Fi router"), ph("USB cables")] as const;
export const EQUIPMENT_STEPS: { key: EquipmentStatus; label: string }[] = [
  { key: "needed", get label() { return tt("Needed"); } }, { key: "ordered", get label() { return tt("On the way"); } }, { key: "delivered", get label() { return tt("Delivered"); } }, { key: "checked", get label() { return tt("Checked"); } },
];

export function seedEquipment(): EquipmentItem[] {
  const e = (school: string, n: number, item: string, needed: number, delivered: number, status: EquipmentStatus, updated: string, x: Partial<EquipmentItem> = {}): EquipmentItem =>
    ({ id: `eq-${school}-${n}`, schoolId: `sch-${school}`, item, needed, delivered, status, updated, by: PM, ...x });
  return [
    e("ch", 1, "Laptops", 24, 24, "delivered", "2026-10-21", { working: 12, note: "12 have broken USB ports. Pairs share the working ones to download." }),
    e("ch", 2, "micro:bits", 24, 24, "checked", "2026-10-15", { working: 24 }),
    e("ch", 3, "Agritech kits", 12, 12, "checked", "2026-11-12", { working: 12 }),
    e("aa", 1, "Laptops", 26, 26, "checked", "2026-10-14", { working: 26 }),
    e("aa", 2, "micro:bits", 26, 26, "checked", "2026-10-14", { working: 26 }),
    e("aa", 3, "Agritech kits", 13, 8, "ordered", "2026-11-13", { due: "2026-11-20", note: "5 kits still to come." }),
    e("aa", 4, "Wi-Fi router", 1, 0, "ordered", "2026-11-12", { due: "2026-11-24", note: "MakeCode extensions for Lesson 4 need internet." }),
    e("rs", 1, "Laptops", 23, 23, "checked", "2026-10-23", { working: 23 }),
    e("rs", 2, "micro:bits", 23, 20, "delivered", "2026-10-26", { working: 20, note: "3 missing from the box." }),
    e("rs", 3, "Agritech kits", 12, 0, "ordered", "2026-11-10", { due: "2026-11-25" }),
    e("rs", 4, "Projector", 1, 0, "needed", "2026-11-04", { note: "For the library on Wednesdays." }),
    e("mv", 1, "Laptops", 21, 0, "ordered", "2026-11-12", { due: "2026-11-20", note: "Classes start on 24 Nov." }),
    e("mv", 2, "micro:bits", 21, 21, "delivered", "2026-11-13"),
    e("mv", 3, "Agritech kits", 11, 0, "needed", "2026-11-12"),
  ];
}

export const equipmentReady = (e: EquipmentItem) => e.status === "checked" && (e.working ?? e.delivered) >= e.needed;
/** Late, or arrived with fewer (working) than the school needs. */
export const equipmentProblem = (e: EquipmentItem): string | undefined =>
  e.status === "ordered" && e.due && e.due < TODAY ? tt("Late")
    : e.working !== undefined && e.working < e.delivered ? tt("{n} not working", { n: e.delivered - e.working })
      : (e.status === "delivered" || e.status === "checked") && e.delivered < e.needed ? tt("{n} missing", { n: e.needed - e.delivered }) : undefined;

/* ---------------- curriculum → teacher and trainer ---------------- */

/** The trainer who supports a teacher: the one who leads their training group, else their school's trainer. */
export function trainerOf(d: Pick<UpData, "groups" | "schools" | "teachers">, teacherId: string): string | undefined {
  const t = d.teachers.find((x) => x.id === teacherId);
  return d.groups.find((g) => g.teacherIds.includes(teacherId))?.trainerId ?? d.schools.find((s) => s.id === t?.schoolId)?.trainerId;
}

/** Every teacher has Stage 1 for their classes, except the class that starts last: it waits for the Project Manager. */
export function seedAssignments(classes: Klass[], groups: TrainingGroup[], waiting = "cls-mv-5A"): CurriculumAssignment[] {
  const teachers = [...new Set(classes.filter((c) => c.id !== waiting).map((c) => c.teacherId))];
  return teachers.map((t) => {
    const mine = classes.filter((c) => c.teacherId === t && c.id !== waiting);
    return { id: `ca-${t}`, stageId: "stage-1", schoolId: mine[0].schoolId, teacherId: t, trainerId: groups.find((g) => g.teacherIds.includes(t))!.trainerId, classIds: mine.map((c) => c.id), at: "2026-09-15", by: PM };
  });
}

export const assignmentOfClass = (d: Pick<UpData, "curriculumAssignments">, classId: string) => d.curriculumAssignments.find((a) => a.classIds.includes(classId));

/** Gives a curriculum to a teacher for some classes, and to the trainer who supports them. A class follows one curriculum,
    so it leaves the assignment it was in. The classes become the teacher's. Work already done stays with the class. */
export function assignCurriculum(d: UpData, x: { id: string; stageId: string; teacherId: string; classIds: string[]; by: string; at: string }): CurriculumAssignment | undefined {
  const teacher = d.teachers.find((t) => t.id === x.teacherId);
  const trainerId = trainerOf(d, x.teacherId);
  const classes = d.classes.filter((c) => x.classIds.includes(c.id) && c.schoolId === teacher?.schoolId);
  if (!teacher || !trainerId || !classes.length) return undefined;
  const ids = classes.map((c) => c.id);
  for (const a of d.curriculumAssignments) a.classIds = a.classIds.filter((id) => !ids.includes(id));
  let a = d.curriculumAssignments.find((y) => y.teacherId === x.teacherId && y.stageId === x.stageId);
  if (a) { a.classIds.push(...ids); a.trainerId = trainerId; a.at = x.at; a.by = x.by; }
  else { a = { id: x.id, stageId: x.stageId, schoolId: teacher.schoolId, teacherId: x.teacherId, trainerId, classIds: ids, at: x.at, by: x.by }; d.curriculumAssignments.push(a); }
  d.curriculumAssignments = d.curriculumAssignments.filter((y) => y.classIds.length);
  for (const c of classes) { c.teacherId = x.teacherId; c.stageId = x.stageId; }
  return a;
}

/* ---------------- are the tasks done? ---------------- */

export type TaskState = "done" | "going" | "late";
export interface Task { key: string; label: string; value: string; state: TaskState; part: number }
const task = (key: string, label: string, done: number, total: number, opt: { late?: boolean; value?: string } = {}): Task =>
  ({ key, label, value: opt.value ?? `${done}/${total}`, part: total ? Math.min(1, done / total) : 0, state: opt.late ? "late" : total > 0 && done >= total ? "done" : "going" });

/** Teaching time given to these classes, in hours, out of what the curriculum plans for them. */
export function teachingHours(d: Pick<UpData, "sessions" | "settings" | "stage">, classes: Klass[]) {
  const given = d.sessions.filter((s) => s.status === "delivered" && classes.some((c) => c.id === s.classId)).length;
  const h = (n: number) => Math.round((n * d.settings.sessionMinutes) / 6) / 10;
  return { done: h(given), total: h(classes.length * d.stage.sessions), sessions: given, planned: classes.length * d.stage.sessions };
}

export function teacherTasks(d: UpData, teacherId: string): Task[] {
  const classes = d.classes.filter((c) => c.teacherId === teacherId);
  const started = classes.filter((c) => d.sessions.some((s) => s.classId === c.id && s.status === "delivered"));
  const h = trainingHours(d, teacherId);
  const pre = started.map((c) => submissionsOf(d, c, "pre"));
  const past = d.sessions.filter((s) => s.date < TODAY && s.status !== "rescheduled" && classes.some((c) => c.id === s.classId));
  const given = past.filter((s) => s.status === "delivered");
  const th = teachingHours(d, classes);
  return [
    task("training", tt("Training"), h.done, h.required, { late: h.missed > 0, value: `${h.done}/${h.required} ${tt("h")}` }),
    task("pre", tt("Pre-assessment"), pre.reduce((a, x) => a + x.done, 0), pre.reduce((a, x) => a + x.total, 0), started.length ? {} : { value: tt("Not started") }),
    task("teaching", tt("Teaching hours"), th.done, th.total, { late: past.some((s) => s.status === "planned" || s.status === "missed"), value: `${th.done}/${th.total} ${tt("h")}` }),
    task("attendance", tt("Attendance recorded"), given.filter((s) => s.attendance).length, given.length, given.length ? { late: given.some((s) => !s.attendance) } : { value: tt("Not started") }),
  ];
}

/** Observations a trainer owes each teacher during the stage. */
export const OBS_TARGET = 2;

export function trainerTasks(d: UpData, trainerId: string, schoolId?: string): Task[] {
  const groups = d.groups.filter((g) => g.trainerId === trainerId && (!schoolId || g.schoolIds.includes(schoolId)));
  const teachers = d.teachers.filter((t) => groups.some((g) => g.teacherIds.includes(t.id)) && (!schoolId || t.schoolId === schoolId)).map((t) => t.id);
  const plan = groups.flatMap((g) => g.plan);
  const checks = d.checkIns.filter((c) => teachers.includes(c.teacherId) && c.date <= TODAY);
  const obs = d.observations.filter((o) => teachers.includes(o.teacherId) && o.status === "shared").length;
  return [
    task("sessions", tt("Training sessions"), plan.filter((s) => s.status === "delivered").length, plan.length, { late: plan.some((s) => s.status === "planned" && s.date < TODAY) }),
    task("checkins", tt("Weekly check-ins"), checks.filter((c) => c.status === "done").length, checks.length, { late: checks.some((c) => c.status === "missed"), ...(checks.length ? {} : { value: tt("Not started") }) }),
    task("observations", tt("Observations shared"), obs, teachers.length * OBS_TARGET),
  ];
}

/** One school at a glance: equipment, teaching time, assessments and its teachers. */
export function schoolProgress(d: UpData, schoolId: string) {
  const classes = d.classes.filter((c) => c.schoolId === schoolId);
  const items = d.equipment.filter((e) => e.schoolId === schoolId);
  const sub = classes.map((c) => submissionsOf(d, c, "pre"));
  return {
    classes, items, ready: items.filter(equipmentReady).length,
    hours: teachingHours(d, classes),
    pre: { done: sub.reduce((a, x) => a + x.done, 0), total: sub.reduce((a, x) => a + x.total, 0) },
    teachers: d.teachers.filter((t) => t.schoolId === schoolId),
  };
}
