import { submissionsOf } from "./assessments";
import { methodsOf } from "./methods";
import { classInsights, firstName, type ClassInsights } from "./pairs";
import { TODAY } from "./seed";
import { classLessons, classStrengths, nextSession, sameIdea } from "./strengths";
import type { Klass, PairResponse, StrategyKey, UpData } from "./types";
import { EXIT_OPTIONS } from "./wrapup";
import { andList, ph, tt } from "./translate";

/* Recommendations for teachers (per class and per pair) and kind words for students. They are worked out from the
   platform's own records with fixed rules; no AI model is called, and every one says which records it comes from.
   They say what to do next. They never label a student, rank pairs or say who in a pair did what. */

/* ---------------- an idea in other words ---------------- */

interface Idea { remember: string; again: string }
const IDEAS: Record<string, Idea> = {
  "Input / output": { get remember() { return tt("Input goes in, output comes out. Button A goes in, the lights come out."); }, get again() { return tt("Point at a real micro:bit and ask: does this go in, or come out?"); } },
  Sequencing: { get remember() { return tt("The computer follows your steps in order. Change the order and the result changes."); }, get again() { return tt("Give three steps of a morning routine in the wrong order and ask what goes wrong."); } },
  Events: { get remember() { return tt("An event is the thing that starts your code, like pressing a button."); }, get again() { return tt("Ask: what has to happen before this code runs?"); } },
  Loops: { get remember() { return tt("A loop repeats the same steps, so you don't write them again and again."); }, get again() { return tt("Ask pairs to predict how many times the picture flashes before anyone presses Run."); } },
  Variables: { get remember() { return tt("A variable is a box with a name. The name stays, the number inside changes."); }, get again() { return tt("Keep a score on the board during a quick game and change it together."); } },
  Sensors: { get remember() { return tt("A sensor tells the micro:bit about the world: moving, warm, dark."); }, get again() { return tt("Shake and tilt a micro:bit and ask what the number on the screen will do."); } },
  Conditionals: { get remember() { return tt("If this is true, do one thing. Else, do the other."); }, get again() { return tt("Give three temperatures and ask which way the rule goes each time."); } },
  Actuators: { get remember() { return tt("An actuator makes something happen: a light, a sound, a movement."); }, get again() { return tt("Ask: what would this project do if we unplugged the servo?"); } },
};
export const ideaOf = (concept: string): Idea | undefined => Object.entries(IDEAS).find(([k]) => sameIdea(k) === sameIdea(concept))?.[1];

/* ---------------- each pair ---------------- */

export type PairNeed = "check" | "fine" | "stretch";
export interface PairAdvice {
  learnerId: string; name: string; members: string[];
  need: PairNeed;
  /** What to do, in one sentence. */
  todo: string;
  /** The records behind it. */
  because: string[];
  done: number; total: number;
}
const ORDER: Record<PairNeed, number> = { check: 0, stretch: 1, fine: 2 };

const wrongIdeas = (rs: PairResponse[]) => [...new Set(rs.filter((r) => r.concept && r.correct === false && !r.fixedLater).map((r) => r.concept!))];

/** The lesson a class is on: the one open to students, else the last one it was taught. */
export const currentLesson = (d: UpData, k: Klass): string | undefined => k.openLessonId ?? classLessons(d, k).taught.at(-1);

/** What to do for each pair of a class, from its work in one lesson (default: the lesson the class is on). */
export function pairAdvice(d: UpData, k: Klass, lessonId = currentLesson(d, k)): PairAdvice[] {
  const ins = lessonId ? classInsights(d, k.id, lessonId) : undefined;
  if (!ins) return [];
  const now = ins.perLearner.filter((x) => x.learner.current);
  const steps = now.filter((x) => x.started).map((x) => x.done).sort((a, b) => a - b);
  const usual = steps.length ? steps[Math.floor(steps.length / 2)] : 0;
  const last = d.sessions.filter((s) => s.classId === k.id && s.attendance && s.date <= TODAY).sort((a, b) => b.date.localeCompare(a.date))[0];
  return now.map((x) => onePair(d, ins, x, usual, last?.attendance ?? {})).sort((a, b) => ORDER[a.need] - ORDER[b.need]);
}

function onePair(d: UpData, ins: ClassInsights, x: ClassInsights["perLearner"][number], usual: number, marks: Record<string, "P" | "A">): PairAdvice {
  const id = x.learner.id;
  const rs = d.responses.filter((r) => r.learnerId === id && r.lessonId === ins.lesson.id && r.sync === "synced");
  const wrong = wrongIdeas(rs);
  const tap = rs.filter((r) => r.itemKey.startsWith("exit.")).sort((a, b) => b.at.localeCompare(a.at))[0]?.answer;
  const away = x.learner.members.filter((m) => marks[m] === "A").map((m) => firstName(d.students.find((s) => s.id === m)?.name ?? m));
  const out = (need: PairNeed, todo: string, ...because: (string | false)[]): PairAdvice =>
    ({ learnerId: id, name: x.learner.name, members: x.learner.members, need, todo, because: because.filter((b): b is string => !!b), done: x.done, total: x.total });
  const also: (string | false)[] = [
    x.help && tt("Asked for help"),
    wrong.length > 0 && tt("First answer wrong: {ideas}", { ideas: wrong.map((w) => tt(w)).join(", ") }),
    tap === EXIT_OPTIONS[2] && tt("Tapped “Not yet” at the end of the session"),
    away.length > 0 && tt("{names} absent last session", { names: andList(away) }),
    x.started && x.total > 0 && tt("{n} of {total} parts done", { n: x.done, total: x.total }),
  ];
  if (x.help) return out("check", tt("Go to them first: they asked for help."), ...also);
  if (wrong.length) return out("check", `${tt("Go over {idea}.", { idea: tt(wrong[0]) })} ${ideaOf(wrong[0])?.again ?? tt("Ask them to explain their answer.")}`, ...also);
  if (tap === EXIT_OPTIONS[2]) return out("check", tt("Ask them to show you the part that isn't clear yet."), ...also);
  if (away.length) return out("check", x.learner.members.length > away.length ? tt("Give them two minutes: the partner shows {names} what they did.", { names: andList(away) }) : tt("Show them what the class did last session."), ...also);
  if (!x.started) return out("check", tt("Check that they can open the lesson on their laptop."), tt("No work recorded in this lesson yet"));
  if (x.done + 2 <= usual) return out("check", tt("Help them finish one part before the class moves on."), ...also, tt("Most pairs have done {n}", { n: usual }));
  if (x.total > 0 && x.done >= x.total) return out("stretch", tt("They finished. Offer the extra challenge, or ask them to help another pair."), ...also);
  if (x.done >= usual + 2) return out("stretch", tt("Ready for more: ask them to change one thing in their project and explain it."), ...also, tt("Most pairs have done {n}", { n: usual }));
  return out("fine", tt("Going well. Ask one “why” question when you pass by."), ...also);
}

/* ---------------- the class ---------------- */

export interface ClassAdvice { key: string; tone: "now" | "repeat" | "plan" | "good"; title: string; todo: string; because: string; to?: string; link?: string }

const METHOD_TIP: Record<StrategyKey, string> = {
  primm: ph("Collect every pair's guess before anyone presses Run."),
  live: ph("Make one planned mistake and let students find it."),
  pair: ph("Put a timer on the board and swap drivers when it rings."),
  explore: ph("Give them two minutes with the simulation before you explain."),
};

export function classAdvice(d: UpData, k: Klass, base: "/teach" | "/trainer" = "/teach"): ClassAdvice[] {
  const out: ClassAdvice[] = [];
  const page = `${base}/classes/${k.id}`;
  const hands = pairAdvice(d, k).filter((p) => p.because.includes(tt("Asked for help")));
  if (hands.length) out.push({ key: "help", tone: "now", title: hands.length > 1 ? tt("{n} pairs asked for help", { n: hands.length }) : tt("1 pair asked for help"), todo: tt("Start with {name}.", { name: hands[0].name }), because: tt("From the help button in the lesson"), to: `${page}?view=pairs`, link: tt("See pairs") });
  const sub = submissionsOf(d, k, "pre");
  const started = d.sessions.some((x) => x.classId === k.id && x.status === "delivered");
  if (sub.assessment?.status === "approved" && started && sub.waiting.length) out.push({ key: "pre", tone: "now", title: sub.waiting.length > 1 ? tt("{n} students still to do the pre-assessment", { n: sub.waiting.length }) : tt("1 student still to do the pre-assessment"), todo: sub.open ? tt("It is open on the laptops. Give them ten quiet minutes.") : tt("Open it for the class, then give them ten quiet minutes."), because: tt("{n} of {total} submitted", { n: sub.done, total: sub.total }), to: `${page}?view=assessments`, link: tt("See submissions") });
  const s = classStrengths(d, k);
  if (s.repeat) {
    const row = [...s.weak, ...s.nearly].find((r) => r.concept === s.repeat!.concept);
    out.push({ key: "repeat", tone: "repeat", title: tt("Go over {idea} again", { idea: tt(s.repeat.concept) }), todo: ideaOf(s.repeat.concept)?.again ?? tt("Ask again: “{question}”", { question: s.repeat.question }), because: row ? tt("{n} of {total} answers right first time", { n: row.right, total: row.total }) : tt("Question missed in {lesson}", { lesson: s.repeat.lesson.title }), to: page, link: tt("See the answers") });
  }
  const notYet = s.feeling?.notYet.length ?? 0;
  if (notYet >= 2) out.push({ key: "feeling", tone: "repeat", title: tt("{n} pairs tapped “Not yet”", { n: notYet }), todo: tt("Open the next lesson with a five-minute recap of this one."), because: tt("End of {lesson}, session {n}", { lesson: s.feeling!.lesson.title, n: s.feeling!.session }), to: page, link: tt("See how pairs felt") });
  const next = nextSession(d, k, s.repeat?.concept);
  if (next) {
    const main = methodsOf(next.lesson).map((m) => m.key).find((m) => m !== "explore") ?? "explore";
    out.push({ key: "next", tone: "plan", title: `${next.session.date === TODAY ? tt("Today") : tt("Next")}: ${next.lesson.title}`, todo: tt(METHOD_TIP[main]), because: next.lesson.hardware.length > 1 ? tt("Check first: {things}", { things: next.lesson.hardware.join(", ") }) : tt("Session {n} of {total}", { n: next.session.sessionNo, total: next.lesson.sessions }), to: `${base}/lessons/${next.lesson.id}`, link: tt("Open the lesson") });
  }
  if (s.strong[0]) out.push({ key: "good", tone: "good", title: tt("Strong in {ideas}", { ideas: andList(s.strong.slice(0, 2).map((r) => tt(r.concept))) }), todo: tt("Tell them! Use it as the warm-up for something new."), because: tt("{n} of {total} right first time", { n: s.strong[0].right, total: s.strong[0].total }), to: page, link: tt("See strengths") });
  return out;
}

/* ---------------- kind words for students ---------------- */

export interface StudentMessage { key: string; from: "progress" | "teacher" | "idea"; who: string; text: string }

/** What a pair reads when they open the platform: how far they have come, what their teacher wrote to them (only notes
    the teacher chose to share), and one idea to remember. No comparison with others, and wrong answers are never listed. */
export function studentMessages(d: UpData, learnerId: string, people: string[], done: { title: string }[], total: number, next?: string): StudentMessage[] {
  const out: StudentMessage[] = [];
  const n = done.length;
  out.push({
    key: `progress-${n}`, from: "progress", who: tt("Your progress"),
    text: n === 0 ? `${tt("Every inventor starts with one project.")}${next ? ` ${tt("Yours is {project}.", { project: next })}` : ""}`
      : n >= total ? tt("You finished every lesson. Show somebody at home what you made!")
        : `${tt("You already made {projects}.", { projects: andList(done.map((x) => x.title)) })} ${total - n === 1 ? tt("One more to go!") : tt("Keep going!")}`,
  });
  const notes = d.notes.filter((x) => x.shared && people.includes(x.studentId)).sort((a, b) => b.date.localeCompare(a.date));
  for (const note of notes.slice(0, 2)) {
    const to = people.length > 1 ? `${firstName(d.students.find((s) => s.id === note.studentId)?.name ?? "")}, ` : "";
    const text = to ? `${to}${note.text[0].toLowerCase()}${note.text.slice(1)}` : note.text;
    out.push({ key: note.id, from: "teacher", who: d.teachers.find((t) => t.id === note.teacherId)?.name ?? tt("Your teacher"), text });
  }
  const mine = d.responses.filter((r) => r.learnerId === learnerId && r.concept).sort((a, b) => b.at.localeCompare(a.at));
  const concept = wrongIdeas(mine)[0] ?? mine.find((r) => r.correct)?.concept;
  const idea = concept && ideaOf(concept);
  out.push({ key: `idea-${concept ?? "first"}`, from: "idea", who: tt("Idea to remember"), text: idea ? idea.remember : tt("Not sure? Guess first, then press Run. A wrong guess teaches you something.") });
  return out;
}
