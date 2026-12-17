import type { StudentLesson } from "../types";

/* Stable ids for the parts of a lesson's student content that activities point at: concepts, build steps
   and links. Ids are given once (seed, or when the Curriculum Manager adds an item) and travel with the item,
   so reordering or editing content never moves a screen, a ticked step or progress to the wrong item.
   Translations line up with English by position, as in the rest of the student content. */

export const ID_PREFIX: Record<string, string> = {
  "l-name-badge": "nb", "l-emoji-story": "es", "l-step-counter": "sc", "l-classroom-buddy": "cb", "l-ballerina": "bl", "l-s2-weather": "ws",
};

/** English content with ids filled in where missing (positions at the time ids are first given). */
export function withIds(c: StudentLesson | undefined, prefix: string): StudentLesson | undefined {
  if (!c) return c;
  return {
    ...c,
    understand: { ...c.understand, concepts: c.understand.concepts.map((k, i) => ({ ...k, id: k.id ?? `${prefix}.k${i + 1}` })) },
    build: {
      ...c.build,
      stepIds: c.build.steps.map((_, i) => c.build.stepIds?.[i] ?? `${prefix}.s${i + 1}`),
      links: c.build.links.map((x, i) => ({ ...x, id: x.id ?? `${prefix}.l${i + 1}` })),
    },
  };
}

export type ItemKind = "concepts" | "steps" | "links";

/** Ids of one kind of item, in content order. */
export function idsOf(en: StudentLesson, kind: ItemKind): string[] {
  if (kind === "concepts") return en.understand.concepts.map((k, i) => k.id ?? `#${i}`);
  if (kind === "steps") return en.build.steps.map((_, i) => en.build.stepIds?.[i] ?? `#${i}`);
  return en.build.links.map((x, i) => x.id ?? `#${i}`);
}

/** Resolves ids to positions in the English content (the source of ids); unknown ids are dropped.
    No ids = every item. Returns position + id, so callers can read the item in any language. */
export function resolve(en: StudentLesson, kind: ItemKind, ids?: string[]): { i: number; id: string }[] {
  const all = idsOf(en, kind);
  if (!ids) return all.map((id, i) => ({ i, id }));
  return ids.map((id) => ({ id, i: all.indexOf(id) })).filter((x) => x.i >= 0);
}

/** A new id for an item the Curriculum Manager adds. */
export const newItemId = (prefix: string, kind: ItemKind) => `${prefix}.${kind[0]}${Date.now().toString(36)}`;
