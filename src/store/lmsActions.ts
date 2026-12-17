/* LMS actions: lesson delivery feedback, Kobo-style assessment administration, interactive lesson attempts
   and local curriculum adaptations. All changes stay in the browser session (demo data only). */
import type { AssessmentRecord, LessonAttempt, LessonDelivery } from "@/data/types";
import { getPersona } from "@/config/personas";
import { DEMO_TODAY, addDays, uid } from "@/lib/utils";
import { WEB_LESSON_KEY } from "@/lib/webLesson";
import { nowIso, useDemo } from "./demoStore";
import { toast } from "./uiStore";

const S = () => useDemo.getState();
const me = () => getPersona(S().personaId);
const actor = () => me().name;

/** Staff persona to notify for a staff member, when the demo has one. */
function personaFor(staffId: string): string | undefined {
  return ({ "s-jad": "p-su-trainer", "s-nour": "p-su-trainer-2", "s-maya": "p-su-pm", "s-yasmin": "p-curriculum", "s-dana": "p-fb-teacher" } as Record<string, string>)[staffId];
}

/* ---------------- School Upskilling: class-level delivery and feedback ---------------- */

export function recordDelivery(input: Omit<LessonDelivery, "id" | "teacherId" | "date"> & { date?: string }) {
  const p = me();
  const teacherId = p.scope.teacherId ?? p.scope.tfId ?? p.staffId ?? "";
  const cls = S().data.classes.find((c) => c.id === input.classId);
  const school = S().data.schools.find((s) => s.id === cls?.schoolId);
  const date = input.date ?? DEMO_TODAY;
  S().update((d) => {
    d.deliveries.push({ ...input, id: uid("dl"), teacherId, date });
    if (input.rating) {
      d.trainerFeedback.push({ id: uid("tf-fb"), curriculumId: input.curriculumId, lessonTitle: input.lessonTitle, trainerId: teacherId, source: p.role === "tf" ? "Teaching Fellow" : "Teacher", rating: input.rating, theme: input.difficulty?.match(/device|charg/i) ? "Materials" : input.minutesNeeded || input.difficulty?.match(/time/i) ? "Timing" : input.engagement === "Few pupils" ? "Engagement" : "Difficulty", comment: [input.difficulty, input.worked && `Worked well: ${input.worked}`].filter(Boolean).join(". ") || "No comment", date });
      const ins = d.lessonInsights.find((i) => i.curriculumId === input.curriculumId && i.lessonTitle === input.lessonTitle);
      if (ins && input.difficulty) { ins.evidence.unshift({ kind: "Teacher feedback", text: input.difficulty, by: `${p.name} (${school?.name.split(" ")[0] ?? ""})`, date }); if (ins.status === "Dismissed") ins.status = "Monitoring"; }
    }
  });
  if (school) S().notify({ toPersona: personaFor(school.trainerId), toRole: personaFor(school.trainerId) ? undefined : "su_trainer", text: `${p.name} recorded “${input.lessonTitle}” (${input.status.toLowerCase()}) at ${school.name}`, link: "/learning/analytics", tone: input.rating && input.rating <= 2 ? "warning" : "info" });
  S().logActivity({ actor: p.name, text: `recorded delivery of “${input.lessonTitle}” with class feedback`, area: "Learning Hub" });
  toast({ tone: "success", title: "Lesson recorded", body: "Your class-level feedback goes to your trainer and the curriculum team. No pupil names are included." });
}

/* ---------------- Assessment administration (simulated Kobo workflow) ---------------- */

function markSubmitted(sessionId: string, rec: AssessmentRecord, pupilId: string) {
  S().update((d) => {
    const e = d.assessmentSessions.find((x) => x.id === sessionId)?.entries.find((x) => x.subjectId === pupilId);
    if (e) { e.status = "submitted"; e.score = Math.round((rec.correct / rec.total) * 100); e.submittedAt = rec.receivedAt; e.device = rec.device; e.error = undefined; e.resolution = undefined; }
  });
}

/** The trainer links a record to the right pupil (from the attendance sheet). Answers are not shown or changed. */
export function verifyRecord(recordId: string, pupilId: string) {
  const rec = S().data.assessmentRecords.find((r) => r.id === recordId);
  if (!rec) return;
  const pupil = S().data.pupils.find((p) => p.id === pupilId);
  S().update((d) => { const r = d.assessmentRecords.find((x) => x.id === recordId)!; r.check = "verified"; r.pupilId = pupilId; r.fixedBy = me().staffId; });
  markSubmitted(rec.sessionId, rec, pupilId);
  toast({ tone: "success", title: "Record verified", body: `${rec.enteredId} → ${pupil?.code}. Identity fields corrected; answers untouched.` });
}

export function confirmSchool(recordId: string) {
  const rec = S().data.assessmentRecords.find((r) => r.id === recordId);
  if (!rec?.pupilId) return;
  S().update((d) => { const r = d.assessmentRecords.find((x) => x.id === recordId)!; r.check = "verified"; r.fixedBy = me().staffId; });
  markSubmitted(rec.sessionId, rec, rec.pupilId);
  toast({ tone: "success", title: "School name confirmed", body: "The student ID matches this school’s roster, so the record now counts." });
}

export function discardRecord(recordId: string) {
  S().update((d) => { const r = d.assessmentRecords.find((x) => x.id === recordId); if (r) { r.check = "discarded"; r.fixedBy = me().staffId; } });
  toast({ tone: "info", title: "Duplicate set aside", body: "The first complete record for this student is kept." });
}

/** Simulates pulling the latest form export. No live Kobo connection exists in the prototype. */
export function importLatest(sessionId: string) {
  const s = S().data.assessmentSessions.find((x) => x.id === sessionId);
  if (!s) return;
  const have = new Set(S().data.assessmentRecords.filter((r) => r.sessionId === sessionId && r.pupilId && r.check !== "discarded").map((r) => r.pupilId));
  const waiting = s.entries.filter((e) => (s.expectedIds ?? []).includes(e.subjectId) && !have.has(e.subjectId) && (e.status === "pending_sync" || e.status === "in_progress" || e.status === "failed")).slice(0, 3);
  if (!waiting.length) { toast({ tone: "info", title: "No new records", body: "The latest export has nothing new for this class (simulated)." }); return; }
  const school = S().data.schools.find((x) => x.id === s.schoolId)!;
  const recs: AssessmentRecord[] = waiting.map((e, i) => {
    const p = S().data.pupils.find((x) => x.id === e.subjectId)!;
    return { id: uid("rec"), sessionId, enteredId: p.code, enteredSchool: school.name, receivedAt: nowIso(), device: e.device ?? "Tablet 04", check: "verified", pupilId: p.id, correct: 9 + ((i * 5) % 9), total: 20 };
  });
  S().update((d) => { d.assessmentRecords.push(...recs); });
  recs.forEach((r) => markSubmitted(sessionId, r, r.pupilId!));
  toast({ tone: "success", title: `${recs.length} new record${recs.length > 1 ? "s" : ""} imported`, body: "From the latest form export (simulated: the prototype has no live Kobo connection)." });
}

export function markNotExpected(sessionId: string, pupilId: string, resolution: "Absent" | "Retake scheduled") {
  S().update((d) => {
    const s = d.assessmentSessions.find((x) => x.id === sessionId)!;
    const e = s.entries.find((x) => x.subjectId === pupilId);
    if (e) e.resolution = resolution;
    if (resolution === "Absent") { s.expectedIds = (s.expectedIds ?? []).filter((x) => x !== pupilId); s.absentIds = [...(s.absentIds ?? []), pupilId]; }
  });
  toast({ tone: "info", title: resolution === "Absent" ? "Marked absent on the day" : "Retake scheduled", body: resolution === "Absent" ? "Removed from the expected list (the attendance sheet was corrected)." : "The student stays on the expected list until the retake is submitted." });
}

/** Asks the class teacher to resubmit missing forms. Creates a tracked follow-up for the trainer. */
export function requestResubmission(sessionId: string, pupilIds: string[]) {
  const d = S().data;
  const s = d.assessmentSessions.find((x) => x.id === sessionId)!;
  const cls = d.classes.find((c) => c.id === s.classId)!;
  const school = d.schools.find((x) => x.id === s.schoolId)!;
  const codes = pupilIds.map((id) => d.pupils.find((p) => p.id === id)?.code).filter(Boolean);
  S().update((x) => {
    x.followUps.unshift({ id: uid("fu"), title: `Collect ${pupilIds.length} missing assessment form${pupilIds.length > 1 ? "s" : ""}: Grade ${cls.grade}-${cls.section}, ${school.name}`, program: "SU", schoolId: school.id, ownerId: me().staffId ?? school.trainerId, due: addDays(DEMO_TODAY, 3), status: "Open", source: `Assessment administration · ${s.title}`, createdAt: DEMO_TODAY });
  });
  const teacherPersona = cls.teacherId === "st-01" ? "p-teacher" : cls.teacherId === "tf-01" ? "p-tf-deployed" : undefined;
  if (teacherPersona) S().addInbox({ toPersona: teacherPersona, kind: "form", title: `Resubmit ${pupilIds.length} assessment form${pupilIds.length > 1 ? "s" : ""} (Grade ${cls.grade}-${cls.section})`, detail: `Student IDs: ${codes.join(", ")}. Check the student ID and school name before submitting.`, link: teacherPersona === "p-teacher" ? "/teacher/assessments" : "/tf/classes", source: "Assessment administration", due: addDays(DEMO_TODAY, 3) });
  S().logActivity({ actor: actor(), text: `requested ${pupilIds.length} missing assessment forms at ${school.name}`, area: "Assessment Hub" });
  toast({ tone: "success", title: "Resubmission requested", body: `${teacherPersona ? "The class teacher has a task in their inbox. " : ""}A follow-up is on your list, due in 3 days.` });
}

/** Trainer → Upskilling Manager: completion summary (counts only, no answers). */
export function sendCompletionSummary(lines: string[], totals: { expected: number; verified: number; missing: number; checks: number }) {
  S().addInbox({ toRole: "su_pm", kind: "review", title: `Assessment completion from ${actor()}: ${totals.verified} of ${totals.expected} verified`, detail: `${totals.missing} missing · ${totals.checks} records need an identity check. ${lines.join(" · ")}`, link: "/assessments/administration", source: "Assessment administration" });
  S().logActivity({ actor: actor(), text: "sent an assessment completion summary to the Upskilling Manager", area: "Assessment Hub" });
  toast({ tone: "success", title: "Summary sent to Maya Saleh", body: "Counts only: no answers or scores are included." });
}

/** Upskilling Manager → trainer: coordinated follow-up on a school's missing submissions. */
export function coordinateFollowUp(schoolId: string, note: string) {
  const school = S().data.schools.find((s) => s.id === schoolId)!;
  S().update((d) => {
    d.followUps.unshift({ id: uid("fu"), title: `Close assessment gaps at ${school.name}`, program: "SU", schoolId, ownerId: school.trainerId, due: addDays(DEMO_TODAY, 5), status: "Open", source: `Upskilling Manager: ${note}`, createdAt: DEMO_TODAY });
  });
  const pid = personaFor(school.trainerId);
  S().addInbox({ ...(pid ? { toPersona: pid } : { toRole: "su_trainer" as const }), kind: "task", title: `Follow up assessment submissions at ${school.name}`, detail: note, link: "/assessments/administration", source: "Upskilling Manager", due: addDays(DEMO_TODAY, 5) });
  toast({ tone: "success", title: "Follow-up assigned", body: `${S().data.staff.find((x) => x.id === school.trainerId)?.name} owns it, due in 5 days.` });
}

/* ---------------- Future Builders: interactive lesson ---------------- */

export function saveAttempt(a: LessonAttempt) {
  const before = S().data.lessonAttempts.find((x) => x.learnerId === a.learnerId && x.lessonKey === a.lessonKey);
  const justCompleted = !!a.completedAt && !before?.completedAt;
  S().update((d) => {
    const i = d.lessonAttempts.findIndex((x) => x.learnerId === a.learnerId && x.lessonKey === a.lessonKey);
    if (i >= 0) d.lessonAttempts[i] = a; else d.lessonAttempts.push(a);
    if (a.completedAt && a.lessonKey === WEB_LESSON_KEY) {
      const course = d.courses.find((c) => c.id === "crs-web");
      const v = d.curricula.find((c) => c.id === "cur-web")?.versions.find((x) => x.id === course?.versionId);
      const lesson = v?.modules.flatMap((m) => m.lessons).find((l) => l.title === "How the web works");
      if (course && lesson) {
        let pr = d.progress.find((x) => x.learnerId === a.learnerId && x.courseId === course.id);
        if (!pr) { pr = { learnerId: a.learnerId, courseId: course.id, completedLessonIds: [] }; d.progress.push(pr); }
        if (!pr.completedLessonIds.includes(lesson.id)) pr.completedLessonIds.push(lesson.id);
      }
    }
  });
  if (justCompleted) S().notify({ toPersona: "p-fb-teacher", text: `${S().data.students.find((s) => s.id === a.learnerId)?.name ?? "A student"} completed “How the web works”`, link: "/learning/teach/cur-web/how-the-web-works", tone: "info" });
}

/* ---------------- Curriculum: local adaptations ---------------- */

export function decideAdaptation(adoptionId: string, adaptationId: string, approve: boolean) {
  const ad = S().data.adoptions.find((a) => a.id === adoptionId);
  const x = ad?.adaptations.find((y) => y.id === adaptationId);
  if (!ad || !x) return;
  S().update((d) => { const y = d.adoptions.find((a) => a.id === adoptionId)!.adaptations.find((z) => z.id === adaptationId)!; y.status = approve ? "Approved" : "Declined"; y.decidedBy = me().staffId; });
  const pid = personaFor(x.requestedBy);
  S().notify({ ...(pid ? { toPersona: pid } : { toRole: "su_po" as const }), text: `Local adaptation ${approve ? "approved" : "declined"}: ${x.lessonTitle}`, link: "/curriculum/adoption", tone: approve ? "success" : "info" });
  toast({ tone: approve ? "success" : "info", title: approve ? "Adaptation approved" : "Adaptation declined", body: approve ? "It applies to this school only. The shared curriculum version is unchanged." : "The school keeps the standard lesson." });
}
