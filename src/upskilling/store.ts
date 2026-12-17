import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { useDemo } from "@/store/demoStore";
import { toast } from "@/store/uiStore";
import { uid } from "@/lib/utils";
import { buildUpSeed, PILOT_CLASSES, TODAY } from "./seed";
import { raiseFollowUps } from "./logic";
import type { Lang, Lesson, UpData } from "./types";
import { deviceStorage, isOnlineNow, useDevice } from "./offline";
import { BALLERINA_CONTENT, withLegacyText } from "./learn/live/content";
import { snapshotOf } from "./versions";
import { eventsLesson, SCENARIO_PART } from "./content/scenario";
import { addMissingAnswers } from "./content/answers";
import { labelSavedLesson } from "./wrapup";
import { tt, useLangFrom } from "./translate";

export * from "./logic";

/* Store for the School Upskilling platform. Follows the existing demoStore pattern:
   immer drafts, session persistence, and it is restored by the prototype’s “Reset demo”. */

interface UpState {
  data: UpData;
  lang: Lang;
  setLang: (l: Lang) => void;
  update: (recipe: (d: UpData) => void) => void;
  reset: () => void;
}

export const useUp = create<UpState>()(
  persist(
    immer((set) => ({
      data: buildUpSeed(),
      lang: "en",
      setLang: (l) => set((s) => { s.lang = l; }),
      update: (recipe) => set((s) => { recipe(s.data as UpData); }),
      reset: () => set((s) => { s.data = buildUpSeed(); s.lang = "en"; }),
    })),
    // IndexedDB (see offline.ts): work survives refreshes and browser restarts. "Reset demo" restores the seed.
    {
      name: "codebrave-upskilling-v8", storage: createJSONStorage(() => deviceStorage), partialize: (s) => ({ data: s.data, lang: s.lang }) as UpState,
      // v1: pilot participation on classes, and a Student Portal entry for lessons created in the studio.
      // v2: Dancing Ballerina's content on the lesson, released as v0.1 to the pilot classes; per-learner lesson runs.
      // v3: the Grade 6 events lesson of the demonstration scenario, waiting for review.
      // v4: the idea each question checks, and demo answers for the class strengths view.
      // v5: assessments per grade, the 12-session training outline, curriculum given to teachers, school equipment.
      version: 5,
      migrate: (persisted, from) => {
        const s = persisted as UpState;
        if (from < 1 && s?.data) {
          s.data.classes.forEach((k) => { if (PILOT_CLASSES.includes(k.id) && !k.extraStageIds) k.extraStageIds = ["stage-pilot"]; });
          s.data.lessons.forEach((l) => { if (!l.portal && l.source === "Created in studio") l.portal = studioPortal(l.id); });
        }
        if (from < 2 && s?.data) migrateBallerina(s.data);
        if (from < 3 && s?.data && !s.data.lessons.some((l) => l.id === "l-events")) {
          s.data.lessons.push(eventsLesson());
          if (!s.data.stage.lessonIds.includes("l-events")) s.data.stage.lessonIds.push("l-events");
          if (!s.data.stage.parts.some((p) => p.id === SCENARIO_PART.id)) s.data.stage.parts.push({ ...SCENARIO_PART });
        }
        if (from < 4 && s?.data) addStrengthData(s.data);
        if (from < 5 && s?.data) addProgrammeData(s.data);
        return s;
      },
    },
  ),
);

/** What the class strengths view needs, on data saved before it existed. Nothing saved is changed or replaced. */
export function addStrengthData(d: UpData) {
  const seed = buildUpSeed();
  for (const l of d.lessons) { const o = seed.lessons.find((x) => x.id === l.id); if (o) labelSavedLesson(l, o.student); }
  addMissingAnswers(d, seed.responses);
}

/** Brings data saved before v5 up to date. Added: assessments for each grade, equipment and curriculum assignments.
    A training plan is replaced by the 12-session outline only while it is still the one the platform started with. */
export function addProgrammeData(d: UpData) {
  const seed = buildUpSeed();
  d.equipment ??= seed.equipment;
  d.curriculumAssignments ??= seed.curriculumAssignments;
  const grade5 = new Set(d.classes.filter((k) => k.grade === 5).flatMap((k) => k.studentIds));
  if (!d.assessments.some((a) => a.id === "as-pre-5")) {
    for (const a of d.assessments) if (a.id === "as-pre" || a.id === "as-post") { a.grade = 6; a.title = seed.assessments.find((x) => x.id === a.id)!.title; }
    d.assessments.push(...seed.assessments.filter((a) => !d.assessments.some((x) => x.id === a.id)));
    for (const r of d.results) if (r.assessmentId === "as-pre" && grade5.has(r.studentId)) r.assessmentId = "as-pre-5";
    const late = seed.classes.find((k) => k.openAssessmentId);
    const mine = d.classes.find((k) => k.id === late?.id);
    if (late && mine) {
      mine.openAssessmentId ??= late.openAssessmentId;
      const done = new Set(seed.results.filter((r) => r.assessmentId === late.openAssessmentId).map((r) => r.studentId));
      d.results = d.results.filter((r) => r.assessmentId !== late.openAssessmentId || !late.studentIds.includes(r.studentId) || done.has(r.studentId));
    }
  }
  const FIRST_PLANS: Record<string, string> = { "grp-a": "ts-a1,ts-a2,ts-a3,ts-a4,ts-a5", "grp-r": "ts-r1,ts-r2,ts-r3", "grp-b": "ts-b1,ts-b2,ts-b3,ts-b4" };
  for (const g of d.groups) {
    const now = seed.groups.find((x) => x.id === g.id);
    if (now && g.plan.map((s) => s.id).join() === FIRST_PLANS[g.id]) { g.plan = now.plan; g.availableHours = now.availableHours; g.constraints = now.constraints; g.profile = now.profile; }
  }
  for (const n of seed.notes) if (n.shared && !d.notes.some((x) => x.id === n.id)) d.notes.push(n);
}

/** Moves the Ballerina lesson's text into its curriculum content (keeping earlier text edits), releases the
    pilot version and assigns it to the pilot classes. The old per-tab Ballerina store is retired. */
function migrateBallerina(d: UpData) {
  d.lessonRuns ??= [];
  d.otherStages.forEach((st) => { if (st.id === "stage-pilot") st.pilot = true; });
  const l = d.lessons.find((x) => x.id === "l-ballerina");
  if (l && !l.experience) {
    l.experience = { runtime: "scratch-live", content: withLegacyText(BALLERINA_CONTENT, l.portalText) };
    delete l.portalText;
    if (!l.releases?.length) {
      const pilot = l.history.find((h) => h.version === "0.1");
      if (pilot) { pilot.status = "published"; pilot.summary = `Pilot release for the pilot classes. ${pilot.summary}`; }
      l.status = "published"; l.version = "0.1";
      l.releases = [{ version: "0.1", date: l.updatedAt, by: "Yasmin Awad", snapshot: snapshotOf(l) }];
    }
    d.classes.filter((k) => k.extraStageIds?.includes("stage-pilot")).forEach((k) => { (k.lessonVersions ??= {})[l.id] ??= "0.1"; });
  }
  try { sessionStorage.removeItem("codebrave-live-ballerina-v1"); } catch { /* not available */ }
}

/* Sync queue (mocked server). Answers are saved on the device as "pending"; while online they are sent and
   marked "synced" by id, so a resend never duplicates. "Fail the next sync" in the student prototype menu
   shows the failed state; failed answers stay on the device until retried. */
export function syncNow() {
  if (!isOnlineNow()) return;
  const pending = useUp.getState().data.responses.filter((r) => r.sync === "pending");
  if (!pending.length) return;
  const fail = useDevice.getState().failNextSync;
  if (fail) useDevice.getState().setFailNext(false);
  const ids = new Set(pending.map((r) => r.id));
  useUp.getState().update((d) => { d.responses.forEach((r) => { if (ids.has(r.id)) r.sync = fail ? "failed" : "synced"; }); });
}
export function retryFailed() {
  useUp.getState().update((d) => { d.responses.forEach((r) => { if (r.sync === "failed") r.sync = "pending"; }); });
  syncNow();
}
if (typeof window !== "undefined") {
  window.setInterval(syncNow, 2500);
  window.addEventListener("online", () => syncNow());
}

// “Reset demo” in the prototype bar also restores this dataset.
useDemo.subscribe((s, prev) => { if (s.resetCount !== prev.resetCount) useUp.getState().reset(); });

// Interface text (tt) follows the language chosen here.
useLangFrom(() => useUp.getState().lang);

export const useUpData = () => useUp((s) => s.data);
/** Where a lesson made in the studio runs for students: the Student Portal's lesson player, from its activities. */
export function studioPortal(id: string): NonNullable<Lesson["portal"]> { return { path: `/learn-next/lesson/${id}`, environment: "CodeBrave activities", format: "Lesson" }; }
export const upUpdate = (recipe: (d: UpData) => void) => useUp.getState().update(recipe);
export const newId = uid;

/** Lookups bound to the current dataset. */
export function useUpLookup() {
  const d = useUpData();
  return useMemo(() => {
    const lesson = (id: string) => d.lessons.find((l) => l.id === id) as Lesson;
    const teacher = (id: string) => d.teachers.find((t) => t.id === id);
    const school = (id: string) => d.schools.find((s) => s.id === id);
    const klass = (id: string) => d.classes.find((c) => c.id === id);
    const student = (id: string) => d.students.find((s) => s.id === id);
    const trainer = (id: string) => d.trainers.find((t) => t.id === id);
    const donor = (id: string) => d.donors.find((x) => x.id === id);
    const project = (id: string) => d.projects.find((x) => x.id === id);
    const className = (id: string) => { const c = klass(id); return c ? tt("Grade {k}", { k: `${c.grade}${c.section}` }) : id; };
    const classLabel = (id: string) => { const c = klass(id); return c ? `${school(c.schoolId)?.name} · ${tt("Grade {k}", { k: `${c.grade}${c.section}` })}` : id; };
    const staffName = (id: string) => d.staff[id]?.name ?? teacher(id)?.name ?? id;
    return { lesson, teacher, school, klass, student, trainer, donor, project, className, classLabel, staffName };
  }, [d]);
}

/** What a trainer works with: their schools, teachers, groups and classes. */
export function trainerScope(d: UpData, trainerId: string) {
  const schoolIds = d.schools.filter((s) => s.trainerId === trainerId).map((s) => s.id);
  const groups = d.groups.filter((g) => g.trainerId === trainerId);
  const teacherIds = new Set([...d.teachers.filter((t) => schoolIds.includes(t.schoolId)).map((t) => t.id), ...groups.flatMap((g) => g.teacherIds)]);
  return {
    schoolIds, groups,
    teachers: d.teachers.filter((t) => teacherIds.has(t.id)),
    classes: d.classes.filter((c) => teacherIds.has(c.teacherId)),
    checkIns: d.checkIns.filter((c) => c.trainerId === trainerId),
    observations: d.observations.filter((o) => o.trainerId === trainerId),
  };
}

/** Saves attendance for a session, then applies the follow-up rule. Returns how many follow-ups it raised. */
export function saveAttendance(sessionId: string, marks: Record<string, "P" | "A">) {
  let raised = 0;
  upUpdate((d) => {
    const s = d.sessions.find((x) => x.id === sessionId);
    if (!s) return;
    s.attendance = marks;
    if (s.status === "planned") s.status = "delivered";
    raised = raiseFollowUps(d, TODAY).length;
  });
  return raised;
}

/* ------------------------------------------------------------------ */
/* Derived figures (kept deliberately small: what was planned, what happened, what needs attention) */

export function lessonLabel(l: Lesson, sessionNo?: number) {
  return `L${l.number} · ${l.title}${sessionNo && l.sessions > 1 ? ` (${tt("session {n}/{total}", { n: sessionNo, total: l.sessions })})` : ""}`;
}

export function notify(title: string, body?: string, tone: "success" | "info" | "ai" | "warning" = "success") {
  toast({ tone, title, body });
}
