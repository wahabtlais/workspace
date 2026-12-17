import type { AiActivityField, AiChange, AiChangeOp, AiLessonField, AiProvenance, FlowActivity, Interaction, Lesson } from "./types";
import { newId, upUpdate } from "./store";
import { TODAY } from "./seed";
import { placeInPhase, phaseOf } from "./phases";
import { CM_NAME, markEdited } from "./pages/Studio";
import { newActivityId } from "./coauthor";

/* Applying co-author suggestions to the working draft.

   Only these functions write co-author content. Each one:
   - changes the working draft only (markEdited opens or reopens the next version; releases never change),
   - marks what it wrote (`aiFields` on the activity or lesson) so the Studio can show it,
   - logs an AiChange with what is needed to undo it, and where the suggestion came from (simulated or a model).
   A rejected suggestion never reaches this file, so it can't change the lesson, its ids or anything else.
   Nothing here touches responses, progress or releases. */

const lessonOf = (d: { lessons: Lesson[] }, id: string) => d.lessons.find((x) => x.id === id)!;
const SIMULATED_SOURCE: AiProvenance = { source: "simulated" };
const log = (x: Lesson, summary: string, change: AiChangeOp, from: AiProvenance = SIMULATED_SOURCE) => {
  const c: AiChange = { id: newId("ai"), at: TODAY, by: CM_NAME, summary, change, ...from };
  (x.aiChanges ??= []).push(c);
  markEdited(x, `Co-author: ${summary}`);
  return c.id;
};
const mark = <T extends string>(list: T[] | undefined, f: T) => [...new Set([...(list ?? []), f])];
const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
/** JSON with sorted keys: the same content compares equal whatever order an editor saved its keys in. */
const stable = (v: unknown) => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x)) ?? "undefined";

/** Inserts suggested activities at the end of their phases. Goal links that don't exist (any more) are dropped
    and counted, never invented. Returns the new ids and how many links were dropped. */
export function acceptActivities(lessonId: string, acts: FlowActivity[], summary: string, from?: AiProvenance): { ids: string[]; dropped: number; changeId: string } {
  const ids: string[] = [];
  let dropped = 0, changeId = "";
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    const goals = new Set((x.planning?.goals ?? []).map((g) => g.id));
    let flow: FlowActivity[] = JSON.parse(JSON.stringify(x.flow ?? []));
    for (const a0 of acts) {
      const a = clone(a0);
      if (!a.id || flow.some((y) => y.id === a.id)) a.id = newActivityId();
      const keep = (a.goalIds ?? []).filter((g) => goals.has(g));
      dropped += (a.goalIds ?? []).length - keep.length;
      a.goalIds = keep;
      a.aiDraft = true;
      a.aiFields = ["activity"];
      a.modeStatus = "proposed"; a.studentStatus = "proposed";
      flow = placeInPhase([...flow, a], a.id, a.phase ?? phaseOf(a));
      ids.push(a.id);
    }
    x.flow = flow;
    changeId = log(x, summary, { op: "addActivities", ids }, from);
  });
  return { ids, dropped, changeId };
}

type QuizField = { prompt: string; quiz: Interaction["quiz"] };
export function getField(a: FlowActivity, f: AiActivityField): unknown {
  if (f === "prompt") return a.interaction?.prompt;
  if (f === "quiz") return a.interaction ? { prompt: a.interaction.prompt, quiz: a.interaction.quiz } : undefined;
  return a[f];
}
function setField(a: FlowActivity, f: AiActivityField, v: unknown) {
  if (f === "prompt") { if (a.interaction) a.interaction.prompt = String(v ?? ""); return; }
  if (f === "quiz") { if (a.interaction && v) { const q = v as QuizField; a.interaction.prompt = q.prompt; a.interaction.quiz = clone(q.quiz); } return; }
  if (f === "title") { a.title = String(v ?? ""); return; }
  (a as unknown as Record<string, unknown>)[f] = v === "" ? undefined : v;
}

/** Replaces one field of an activity with an accepted improvement. */
export function acceptField(lessonId: string, activityId: string, field: AiActivityField, after: unknown, summary: string): string {
  let changeId = "";
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    const a = x.flow?.find((y) => y.id === activityId);
    if (!a) return;
    const before = clone(getField(a, field));
    setField(a, field, clone(after));
    // Changed student wording needs a person's confirmation again. The earlier status is kept so undo can restore it.
    let statusBefore: FlowActivity["studentStatus"];
    if ((field === "studentText" || field === "studentDone") && a.studentStatus === "confirmed") { statusBefore = a.studentStatus; a.studentStatus = "proposed"; }
    a.aiFields = mark(a.aiFields, field);
    changeId = log(x, summary, { op: "setActivityField", activityId, field, before, after: clone(after), ...(statusBefore ? { statusBefore } : {}) });
  });
  return changeId;
}

export function acceptLessonText(lessonId: string, field: "title" | "focus", after: string, summary: string, from?: AiProvenance): string {
  let changeId = "";
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    const before = x[field];
    x[field] = after;
    x.aiFields = mark(x.aiFields, field);
    changeId = log(x, summary, { op: "setLessonText", field, before, after }, from);
  });
  return changeId;
}

type ListField = "goals" | "outcomes" | "prerequisites" | "materials" | "prep";
const listOf = (x: Lesson, f: Exclude<ListField, "goals">): string[] =>
  f === "outcomes" ? x.plan.outcomes : f === "prerequisites" ? x.planning!.prerequisites : f === "prep" ? (x.planning!.prep ??= []) : (x.plan.materials as string[]);

/** Adds items to a list in the plan (goals keep the ids given in the proposal). Never removes or replaces what
    is there; items already present are skipped. Returns how many were added. */
export function acceptList(lessonId: string, field: ListField, items: { id?: string; text: string }[], summary: string, from?: AiProvenance): { added: number; changeId: string } {
  let added = 0, changeId = "";
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    x.planning ??= { goals: [], prerequisites: [] };
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const keys: string[] = [];
    if (field === "goals") {
      for (const it of items) if (!x.planning.goals.some((g) => g.id === it.id || same(g.text, it.text))) { const id = it.id ?? newId("g"); x.planning.goals.push({ id, text: it.text }); keys.push(id); }
    } else {
      const list = listOf(x, field);
      for (const it of items) if (!list.some((m) => typeof m === "string" && same(m, it.text))) { list.push(it.text); keys.push(it.text); }
    }
    added = keys.length;
    if (!added) return;
    x.aiFields = mark(x.aiFields, field as AiLessonField);
    changeId = log(x, summary, { op: "addToList", field, items: keys }, from);
  });
  return { added, changeId };
}

export type UndoResult = { ok: true } | { ok: false; reason: string; canForce: boolean };

/** A change accepted after `c`, still in place, that touches the same content. */
function laterOnSameContent(x: Lesson, c: AiChange): AiChange | undefined {
  const all = x.aiChanges ?? [];
  const ch = c.change;
  return all.slice(all.indexOf(c) + 1).find((o) => {
    if (o.undone) return false;
    const n = o.change;
    if (ch.op === "setActivityField") return n.op === "setActivityField" && n.activityId === ch.activityId && n.field === ch.field;
    if (ch.op === "addActivities") return n.op === "setActivityField" && ch.ids.includes(n.activityId);
    if (ch.op === "setLessonText") return n.op === "setLessonText" && n.field === ch.field;
    return false; // list additions are independent: a later addition never repeats an item
  });
}

/** Is another accepted change (not this one, not undone) still behind this mark? */
const liveFor = (x: Lesson, except: string, test: (o: AiChangeOp) => boolean) => (x.aiChanges ?? []).some((o) => o.id !== except && !o.undone && test(o.change));

/** Undoes an accepted suggestion. If a person changed the content since, it asks first (canForce). */
export function undoChange(lessonId: string, changeId: string, force = false): UndoResult {
  let res: UndoResult = { ok: true };
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    const c = x.aiChanges?.find((y) => y.id === changeId);
    if (!c || c.undone) { res = { ok: false, reason: "This change was already undone.", canForce: false }; return; }
    const ch = c.change;
    // Undo works newest-first for the same content: undoing an older change under a newer one would overwrite the
    // newer one while the history still shows it in place.
    const later = laterOnSameContent(x, c);
    if (later) { res = { ok: false, reason: `A later change to the same content is still in place. Undo it first (${later.summary}).`, canForce: false }; return; }
    switch (ch.op) {
      case "addActivities": {
        const here = (x.flow ?? []).filter((a) => ch.ids.includes(a.id));
        const edited = here.filter((a) => !a.aiFields?.includes("activity"));
        if (edited.length && !force) { res = { ok: false, reason: `${edited.length === 1 ? `“${edited[0].title}” was` : `${edited.length} of these activities were`} reviewed since. Remove anyway?`, canForce: true }; return; }
        x.flow = (x.flow ?? []).filter((a) => !ch.ids.includes(a.id));
        break;
      }
      case "setActivityField": {
        const a = x.flow?.find((y) => y.id === ch.activityId);
        if (!a) { res = { ok: false, reason: "The activity no longer exists.", canForce: false }; return; }
        if (stable(getField(a, ch.field)) !== stable(ch.after) && !force) { res = { ok: false, reason: "This was changed since. Undoing puts back the text from before the suggestion and loses those later changes.", canForce: true }; return; }
        setField(a, ch.field, clone(ch.before));
        // The text is back to what it was, so its confirmation is too.
        if (ch.statusBefore) a.studentStatus = ch.statusBefore;
        if (!liveFor(x, c.id, (o) => o.op === "setActivityField" && o.activityId === a.id && o.field === ch.field)) a.aiFields = (a.aiFields ?? []).filter((f) => f !== ch.field);
        if (!a.aiFields?.length) delete a.aiFields;
        break;
      }
      case "setLessonText": {
        if (x[ch.field] !== ch.after && !force) { res = { ok: false, reason: "This was changed since. Undoing puts back the original.", canForce: true }; return; }
        x[ch.field] = ch.before;
        if (!liveFor(x, c.id, (o) => o.op === "setLessonText" && o.field === ch.field)) x.aiFields = (x.aiFields ?? []).filter((f) => f !== ch.field);
        break;
      }
      case "addToList": {
        x.planning ??= { goals: [], prerequisites: [] };
        if (ch.field === "goals") {
          const linked = (x.flow ?? []).filter((a) => a.goalIds?.some((g) => ch.items.includes(g)));
          if (linked.length && !force) { res = { ok: false, reason: `${linked.length} activit${linked.length === 1 ? "y is" : "ies are"} linked to these goals. Undoing removes the goals and those links.`, canForce: true }; return; }
          x.planning.goals = x.planning.goals.filter((g) => !ch.items.includes(g.id));
          for (const a of x.flow ?? []) if (a.goalIds) a.goalIds = a.goalIds.filter((g) => !ch.items.includes(g));
        } else {
          const list = listOf(x, ch.field);
          for (const it of ch.items) { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); }
          if (ch.field === "prep" && !list.length) delete x.planning.prep;
        }
        if (!liveFor(x, c.id, (o) => o.op === "addToList" && o.field === ch.field)) x.aiFields = (x.aiFields ?? []).filter((f) => f !== ch.field);
        break;
      }
    }
    if (x.aiFields && !x.aiFields.length) delete x.aiFields;
    c.undone = { at: TODAY, by: CM_NAME };
    markEdited(x, `Co-author change undone: ${c.summary}`);
  });
  return res;
}

/** A person has checked the co-author's content: the marks go, the history stays. */
export function markReviewed(lessonId: string, activityId?: string) {
  upUpdate((d) => {
    const x = lessonOf(d, lessonId);
    if (activityId) { const a = x.flow?.find((y) => y.id === activityId); if (a) { delete a.aiFields; a.aiDraft = false; } }
    else delete x.aiFields;
  });
}

/** Plain names for the parts the co-author marks. */
export const AI_FIELD_NAME: Record<string, string> = {
  activity: "the whole activity", title: "title", studentText: "student instructions", studentDone: "“you're done when”", teacher: "teacher guidance",
  students: "what students do", prompt: "question", quiz: "question and answers", focus: "topic", goals: "goals", outcomes: "outcomes",
  prerequisites: "prerequisites", materials: "materials", prep: "preparation notes",
  access: "accessibility", goalIds: "goal links", interaction: "interactive format", minutes: "minutes",
};
