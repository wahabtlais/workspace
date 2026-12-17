import { useUp } from "../store";
import type { Lesson } from "../types";
import { MOMENT_DEF, NAME_BADGE, SCENES } from "./model";

/* Curriculum-editable text of the Name Badge lesson. (Dancing Ballerina's content is on the lesson itself,
   Lesson.experience, and is versioned with it: see live/content.ts.)
   KNOWN GAP: these overrides are applied from the working copy, so they are not tied to a published release.
   Their interactions stay in code; the words around them (lesson title and mission, scene titles, goals,
   guide lines, completion lines, moment titles) can be overridden by the Curriculum Manager through
   Lesson.portalText, keyed as below. Empty override = the text built into the portal. */

export interface PortalField { key: string; group: string; label: string; long?: boolean }
interface Field extends PortalField { get: () => string; set: (v: string) => void }

const NB = "l-name-badge";

const nbFields = (): Field[] => [
  { key: "lesson.title", group: "Lesson", label: "Lesson title", get: () => NAME_BADGE.title, set: (v) => { NAME_BADGE.title = v; } },
  { key: "lesson.mission", group: "Lesson", label: "Mission (one line)", get: () => NAME_BADGE.mission, set: (v) => { NAME_BADGE.mission = v; } },
  { key: "lesson.teaser", group: "Lesson", label: "Introduction", long: true, get: () => NAME_BADGE.teaser, set: (v) => { NAME_BADGE.teaser = v; } },
  { key: "lesson.missionLong", group: "Lesson", label: "Mission (full)", long: true, get: () => NAME_BADGE.missionLong, set: (v) => { NAME_BADGE.missionLong = v; } },
  { key: "lesson.make", group: "Lesson", label: "What you'll make", get: () => NAME_BADGE.make, set: (v) => { NAME_BADGE.make = v; } },
  ...SCENES.flatMap((s): Field[] => [
    { key: `scene.${s.id}.title`, group: s.id, label: "Scene title", get: () => s.title, set: (v) => { s.title = v; } },
    { key: `scene.${s.id}.purpose`, group: s.id, label: "Purpose", get: () => s.purpose, set: (v) => { s.purpose = v; } },
    { key: `scene.${s.id}.guide`, group: s.id, label: "Guide line at the start", long: true, get: () => s.guide, set: (v) => { s.guide = v; } },
    { key: `scene.${s.id}.done`, group: s.id, label: "Completion line", get: () => s.done, set: (v) => { s.done = v; } },
    ...s.moments.flatMap((m): Field[] => [
      { key: `moment.${m.id}.title`, group: s.id, label: `Moment: ${m.id}`, get: () => m.title, set: (v) => { m.title = v; if (MOMENT_DEF[m.id]) MOMENT_DEF[m.id].title = v; } },
      ...(m.need ? [{ key: `moment.${m.id}.need`, group: s.id, label: `Moment ${m.id}: why Continue waits`, get: () => m.need ?? "", set: (v: string) => { m.need = v; if (MOMENT_DEF[m.id]) MOMENT_DEF[m.id].need = v; } }] : []),
    ]),
  ]),
];

const FIELDS: Record<string, Field[]> = { [NB]: nbFields() };
const DEFAULTS: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries(FIELDS).map(([lid, fs]) => [lid, Object.fromEntries(fs.map((f) => [f.key, f.get()]))]),
);
const GROUP_TITLE: Record<string, Record<string, string>> = {
  [NB]: Object.fromEntries(SCENES.map((s) => [s.id, `${s.code} · ${DEFAULTS[NB][`scene.${s.id}.title`]}`])),
};

export const hasPortalText = (lessonId: string) => !!FIELDS[lessonId];

/** The editable fields of a built-in lesson, with the text built into the portal. */
export function portalFields(lessonId: string): (PortalField & { builtIn: string; groupTitle: string })[] {
  return (FIELDS[lessonId] ?? []).map(({ key, group, label, long }) => ({ key, group, label, long, builtIn: DEFAULTS[lessonId][key], groupTitle: group === "Lesson" ? "Lesson" : GROUP_TITLE[lessonId][group] ?? group }));
}

/** Text for one key: the curriculum override, else the built-in text. */
export function portalTextOf(l: Pick<Lesson, "id" | "portalText">, key: string): string | undefined {
  return l.portalText?.[key]?.trim() || DEFAULTS[l.id]?.[key];
}

function apply(lessonId: string, over?: Record<string, string>) {
  for (const f of FIELDS[lessonId] ?? []) {
    const v = over?.[f.key]?.trim() || DEFAULTS[lessonId][f.key];
    if (f.get() !== v) f.set(v);
  }
}

/** Applies the curriculum's overrides to the built-in lessons before the Student Portal renders them.
    Called in the Student Portal layout, so every page under it reads the current curriculum text. */
export function usePortalTextSync() {
  const nb = useUp((s) => s.data.lessons.find((l) => l.id === NB)?.portalText);
  apply(NB, nb);
}
