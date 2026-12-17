import * as React from "react";
import { useUp } from "./store";
import type { Klass, Lesson, LessonRelease } from "./types";

/* Curriculum versions. Publishing stores a release (a snapshot of what students and teachers receive).
   Editing a lesson changes only its working draft, so a published release never changes under a class.
   A class is fixed to a release when it starts the lesson; moving it to a newer one is an explicit choice. */

export function snapshotOf(l: Lesson): LessonRelease["snapshot"] {
  const { title, focus, plan, flow, student, checkEnabled, reflectEnabled, sessionPlan, slides, resources, strategies, strategyContent, planning, experience, sessions, concepts, hardware, competencies } = l;
  // JSON copy: works on immer drafts as well as plain objects. `sessions` decides how the Student Portal lays the
  // lesson out, so a draft that changes it must not reach classes on an older release.
  return JSON.parse(JSON.stringify({ title, focus, plan, flow, student, checkEnabled, reflectEnabled, sessionPlan, slides, resources, strategies, strategyContent, planning, experience, sessions, concepts, hardware, competencies }));
}

/** Call inside upUpdate when a version is published. */
export function addRelease(x: Lesson, version: string, date: string, by: string) {
  x.releases = [...(x.releases ?? []).filter((r) => r.version !== version), { version, date, by, snapshot: snapshotOf(x) }];
}

export const latestRelease = (l: Pick<Lesson, "releases">) => l.releases?.at(-1);

/** The lesson as a version delivers it. Unknown version or never published = the working copy. */
export function lessonAt(l: Lesson, version?: string): Lesson {
  const r = version ? l.releases?.find((x) => x.version === version) : undefined;
  // A release made before a field existed must not pick it up from the working draft.
  return r ? { ...l, experience: undefined, ...r.snapshot, version: r.version, status: "published" } : l;
}

/** The release a class receives: the one it is fixed to, else the newest. Never the working draft: a lesson
    that was never published has no release, so classes receive nothing. */
export function releaseFor(k: Pick<Klass, "lessonVersions"> | undefined, l: Pick<Lesson, "id" | "releases">): LessonRelease | undefined {
  const pinned = k?.lessonVersions?.[l.id];
  return (pinned ? l.releases?.find((r) => r.version === pinned) : undefined) ?? latestRelease(l);
}

/** The lesson as students and teachers receive it (a release snapshot), or undefined if it was never published. */
export function releasedLesson(l: Lesson, k?: Pick<Klass, "lessonVersions">): Lesson | undefined {
  const r = releaseFor(k, l);
  return r ? lessonAt(l, r.version) : undefined;
}

/** Can students be given this lesson at all: it runs in the Student Portal and has been published. */
export const deliverableToStudents = (l: Pick<Lesson, "portal" | "releases">) => !!l.portal && !!l.releases?.length;

/* ---------------- The release-access rule ----------------
   Everything a class receives (its students' runtime, what its teacher teaches from, the class views, and the
   version answers and progress are recorded against) goes through classDelivery. Only the Lesson Studio and the
   curriculum previews read the working draft. */

export interface ClassDelivery { lesson: Lesson; release: LessonRelease; klass?: Klass }

/** What a class receives of a lesson: the release it is fixed to, else the newest, as a lesson. Undefined when the
    lesson does not exist or was never published. `classId` may be omitted (no class context: the newest release). */
export function classDelivery(d: { lessons: Lesson[]; classes: Klass[] }, classId: string | undefined, lessonId: string): ClassDelivery | undefined {
  const live = d.lessons.find((l) => l.id === lessonId);
  if (!live) return undefined;
  const klass = classId ? d.classes.find((c) => c.id === classId) : undefined;
  const release = releaseFor(klass, live);
  return release ? { lesson: lessonAt(live, release.version), release, klass } : undefined;
}

/** The version answers and progress are recorded against for a class: always a published release. Undefined (record
    nothing) when the class is unknown or the lesson has no release. */
export function recordingVersion(d: { lessons: Lesson[]; classes: Klass[] }, classId: string | undefined, lessonId: string) {
  return classId && d.classes.some((c) => c.id === classId) ? classDelivery(d, classId, lessonId)?.release.version : undefined;
}

/** The lesson a class receives in the student-facing runtime: a published release, never the working draft
    (authors preview drafts in the Lesson Studio instead). Undefined while the lesson has no release. */
export function useClassLesson(lessonId: string, classId?: string) {
  // Same rule as classDelivery; selecting the lesson and class themselves keeps the result stable while
  // unrelated lessons or classes change.
  const l = useUp((s) => s.data.lessons.find((x) => x.id === lessonId));
  const k = useUp((s) => (classId ? s.data.classes.find((c) => c.id === classId) : undefined));
  return React.useMemo(() => (l ? releasedLesson(l, k) : undefined), [l, k]);
}

/** Where each version of a lesson is used. */
export function versionUse(classes: Klass[], l: Lesson) {
  const m: Record<string, Klass[]> = {};
  for (const k of classes) { const v = k.lessonVersions?.[l.id]; if (v) (m[v] ??= []).push(k); }
  return m;
}
