import type { FlowActivity, Lesson } from "./types";
import { FORMAT_DEFS, formatIssues, isWebLink } from "./activityFormats";
import { INTERACTIVES } from "./interactives";
import { resolve, type ItemKind } from "./content/items";
import { phaseOf, sessionOf } from "./phases";
import { missingParts } from "./signature";

/* Deterministic lesson checks for the Lesson Studio. Same lesson in, same findings out: no AI, no heuristics
   about wording (those live in studioAI.reviewLesson, which adds them on top). Every finding says what is
   wrong in the Curriculum Manager's terms and, where it concerns one activity, which one, so the Studio can
   open it. "fix" = students or teachers would meet something broken or missing; "check" = probably
   unintended; "info" = worth knowing. Findings never block saving; publishing has its own checks. */

export interface Finding {
  level: "fix" | "check" | "info";
  area: "structure" | "goals" | "flow" | "clarity" | "age" | "access" | "format" | "completion" | "content";
  text: string;
  activityId?: string;
}

const PHASE_ORDER = ["intro", "warmup", "concept", "handson", "wrapup"] as const;

/** Student screens that point at content which no longer exists. */
function screenFindings(l: Lesson, a: FlowActivity): Finding[] {
  const f: Finding[] = [];
  const en = l.student.en;
  const at = (text: string, level: Finding["level"] = "fix"): Finding => ({ level, area: "structure", text: `“${a.title}”: ${text}`, activityId: a.id });
  for (const s of a.screens ?? []) {
    if (s.kind === "interactive" && (!s.ref || !(s.ref in INTERACTIVES))) f.push(at("a student screen shows an interactive that doesn't exist."));
    if ((s.kind === "concepts" || s.kind === "steps" || s.kind === "links") && en) {
      const kind = s.kind as ItemKind;
      const found = resolve(en, kind, s.items).length;
      if (s.items && found < s.items.length) f.push(at(`a student screen points to ${kind} that were removed from the student content.`));
      else if (!found) f.push(at(`a student screen shows ${kind}, but the student content has none.`));
    }
    if (s.kind === "predict" && !en?.understand.predict) f.push(at("a student screen shows the prediction question, but the student content has none."));
    if (s.kind === "check" && (!l.checkEnabled || !en?.check?.length)) f.push(at("a student screen shows the knowledge check, which is turned off or empty.", "check"));
    if (s.kind === "reflect" && (!l.reflectEnabled || !en?.reflect?.length)) f.push(at("a student screen shows the reflection, which is turned off or empty.", "check"));
  }
  return f;
}

export function validateLesson(l: Lesson): Finding[] {
  const f: Finding[] = [];
  const flow = l.flow ?? [];
  const goals = l.planning?.goals ?? [];
  const goalIds = new Set(goals.map((g) => g.id));

  // The lesson as a whole
  if (!l.title.trim() || /^untitled/i.test(l.title.trim())) f.push({ level: "fix", area: "structure", text: "The lesson has no title." });
  if (!l.plan.outcomes.length) f.push({ level: "fix", area: "goals", text: "No expected outcomes: say what you will see students do by the end (Plan)." });
  if (!goals.length) f.push({ level: "fix", area: "goals", text: "No learning goals yet. Goals let you check that every activity has a purpose (Plan)." });
  if (!l.planning?.grade && !l.planning?.ageGroup) f.push({ level: "check", area: "structure", text: "No grade or age group: reviewers can't judge whether it suits the students (Plan)." });
  if (!l.planning?.minutes) f.push({ level: "check", area: "structure", text: "No lesson duration: the Studio can't check that the activities fit the time (Plan)." });
  if (!flow.length) f.push({ level: "fix", area: "flow", text: "The lesson has no activities yet (Design the lesson)." });

  for (const g of goals) if (!flow.some((a) => a.goalIds?.includes(g.id))) f.push({ level: "check", area: "goals", text: `No activity serves the goal “${g.text}”.` });

  // Progression across the phases
  if (flow.length) {
    const phases = new Set(flow.map((a, i) => phaseOf(a, i)));
    if (!phases.has("warmup") && !phases.has("intro")) f.push({ level: "check", area: "flow", text: "No introduction or warm-up: students start without a hook." });
    // The CodeBrave structure: a lesson can't be published while one of these is open.
    for (const m of missingParts(l)) f.push({ level: "fix", area: "flow", text: m.text });
    // Order is only checked where the Curriculum Manager set the phases (older lessons read them from stage names).
    const seq = flow.filter((a) => a.phase).map((a) => sessionOf(a) * 10 + PHASE_ORDER.indexOf(a.phase!));
    if (seq.some((x, i) => i > 0 && x < seq[i - 1])) f.push({ level: "fix", area: "flow", text: "The activities aren't in phase order, so students would meet them out of sequence. Move them in “Design the lesson”." });
    const minutes = flow.reduce((n, a) => n + (a.minutes ?? 0), 0);
    if (l.planning?.minutes && minutes > l.planning.minutes) f.push({ level: "check", area: "flow", text: `Activities add up to ${minutes} minutes; the lesson has ${l.planning.minutes}.` });
    const seen = new Set<string>();
    for (const a of flow) { if (seen.has(a.id)) f.push({ level: "fix", area: "structure", text: `Two activities share the id “${a.id}”.`, activityId: a.id }); seen.add(a.id); }
  }

  for (const a of flow) {
    const at = (level: Finding["level"], area: Finding["area"], text: string): Finding => ({ level, area, text: `“${a.title || "Untitled activity"}”: ${text}`, activityId: a.id });
    const objective = !!a.interaction && FORMAT_DEFS[a.interaction.type]?.objective;
    if (!a.title.trim()) f.push(at("fix", "clarity", "no title."));
    if (!a.studentText?.trim() && a.mode !== "teacher") f.push(at("fix", "clarity", "no student instructions."));
    if (!a.teacher?.trim()) f.push(at("check", "clarity", "no teacher guidance."));
    if (goals.length && !a.goalIds?.length && a.kind !== "setup") f.push(at("check", "goals", "not linked to a learning goal."));
    if (a.goalIds?.some((g) => !goalIds.has(g))) f.push(at("fix", "goals", "linked to a goal that no longer exists. Untick it or add the goal again."));
    if (!a.studentDone?.trim() && a.mode !== "teacher" && !objective) f.push(at("check", "completion", "students aren't told when they're done. Add “Done when”."));
    if (a.askStudents && !a.ask?.length) f.push(at("fix", "content", "set to show discussion questions to students, but there are none."));
    for (const k of a.studentLinks ?? []) {
      if (!k.label.trim()) f.push(at("fix", "content", "a student link has no name."));
      if (!isWebLink(k.url)) f.push(at("fix", "content", `the link “${k.label || k.url || "(empty)"}” isn't a web address (https://…).`));
    }
    if (a.interaction) for (const g of formatIssues(a.interaction)) f.push(at(g.level, g.access ? "access" : "format", `${FORMAT_DEFS[a.interaction.type]?.name ?? "format"}: ${g.text}.`));
    if ((a.kind === "demo" || a.kind === "explain") && a.mode === "teacher" && !a.access?.visualSteps && a.interaction?.type !== "visual") f.push(at("check", "access", "spoken by the teacher. Add a visual explanation so deaf and hard-of-hearing students can follow."));
    if ([...(a.resources ?? []), ...(a.studentLinks ?? []).map((k) => `${k.kind ?? ""} ${k.label}`)].some((r) => /video/i.test(r)) && !a.access?.captions) f.push(at("fix", "access", "uses a video. Confirm it has captions."));
    if (a.access?.signVideo && !isWebLink(a.access.signVideo)) f.push(at("fix", "access", "the sign-language link isn't a web address."));
    f.push(...screenFindings(l, a));
  }
  if (flow.length && !flow.some((a) => a.access?.signVideo)) f.push({ level: "info", area: "access", text: "No sign-language versions linked. Add them where deaf educators have produced one for your community's sign language." });
  const untimed = flow.filter((a) => !a.minutes).length;
  if (untimed) f.push({ level: "info", area: "flow", text: untimed === flow.length ? "No activity has a time set, so the Studio can't check the lesson fits its duration." : `${untimed} of ${flow.length} activities have no time set.` });
  return f;
}
