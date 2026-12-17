import { conceptMastery } from "./logic";
import type { Assessment, AssessmentQuestion, AssessmentResult, Klass, UpData } from "./types";

/* Pre- and post-assessments. Each curriculum (stage) has one of each for every grade it is taught in, because Grade 5
   and Grade 6 read different questions about the same ideas. Every student answers alone, even when they share a laptop:
   this is the one place where work belongs to a student and not to a pair. Results improve the lessons and the next
   class; they are not grades, and the system never labels a student from them. */

type Q = Omit<AssessmentQuestion, "id">;
const q = (concept: string, text: string, answer: string, ...others: string[]): Q => ({ q: text, options: [answer, ...others], answer: 0, concept });

const PRE_6: Q[] = [
  q("Input / output", "Which of these is an input on a micro:bit?", "Pressing button A", "The LED screen", "The speaker"),
  q("Input / output", "A washing machine takes in water and settings, and cleans clothes. Is it a computer?", "Yes: input, process, output", "No: computers have screens", "Only if it has Wi-Fi"),
  q("Sequencing", "Instructions run in this order: wake up → brush teeth → eat breakfast. What is this called?", "A sequence", "A loop", "A variable"),
  q("Events", "“When the bell rings, go to class.” The bell ringing is…", "An event", "An output", "A loop"),
  q("Loops", "You want a light to flash 10 times. What is the shortest way to write it?", "Use a repeat loop", "Write the instruction 10 times", "It cannot be done"),
  q("Variables", "A game keeps your score. The score is stored in a…", "Variable", "Sensor", "Button"),
  q("Sensors", "Which part can measure temperature?", "A sensor", "A servo motor", "An LED"),
  q("Conditionals", "“If it is raining, take an umbrella, otherwise wear a cap.” This is a…", "Conditional", "Loop", "Sequence"),
];
/* Grade 5: the same eight ideas in the same order, in everyday words and without the technical names. */
const PRE_5: Q[] = [
  q("Input / output", "You press a button on a toy and it lights up. What do you give the toy?", "The button press", "The light", "The battery"),
  q("Input / output", "Which of these has a computer inside?", "A washing machine", "A wooden chair", "A paper book"),
  q("Sequencing", "You are making a sandwich. Why does the order of the steps matter?", "A different order gives a different result", "It doesn't matter at all", "Because it is faster"),
  q("Events", "“When the bell rings, go to class.” What starts the action?", "The bell rings", "The class", "The teacher's desk"),
  q("Loops", "A robot must clap 10 times. What is the shortest way to tell it?", "Repeat 10 times: clap", "Write “clap” ten times", "You can't tell it that"),
  q("Variables", "A game shows your score. When you win a point, the score…", "Changes, and the game remembers it", "Always stays the same", "Disappears"),
  q("Sensors", "How can a machine know that the room is hot?", "It has a part that measures heat", "It guesses", "It looks at the clock"),
  q("Conditionals", "“If it rains, take an umbrella. If not, wear a cap.” It is sunny. What do you do?", "Wear a cap", "Take an umbrella", "Both"),
];
const EXTRA_6: Q[] = [
  q("Variables", "steps starts at 0. You shake the micro:bit 4 times (change steps by 1). What is steps now?", "4", "0", "1"),
  q("Conditionals", "Temperature is 18, the rule is “if temperature > 20 then fan on, else fan off”. What happens?", "Fan off", "Fan on", "Nothing can be known"),
];
const EXTRA_5: Q[] = [
  q("Variables", "steps starts at 0. Each shake adds 1. You shake 3 times. What is steps now?", "3", "0", "1"),
  q("Loops", "“repeat 4 times: show heart, clear screen”. How many times do you see the heart?", "4 times", "1 time", "It never stops"),
];
const ids = (qs: Q[], suffix = ""): AssessmentQuestion[] => qs.map((x, i) => ({ id: `q${i + 1}${suffix}`, ...x, options: rotate(x.options, i), answer: (x.options.length - (i % x.options.length)) % x.options.length }));
/** The right answer isn't always first: options are turned by the question's place, the same way every time. */
const rotate = (o: string[], i: number) => { const k = i % o.length; return [...o.slice(k), ...o.slice(0, k)]; };

export function seedAssessments(): Assessment[] {
  const base = { stageId: "stage-1" } as const;
  return [
    { ...base, id: "as-pre", title: "Grade 6 pre-assessment", kind: "pre", grade: 6, status: "approved", approvedBy: "Yasmin Awad", questions: ids(PRE_6) },
    { ...base, id: "as-pre-5", title: "Grade 5 pre-assessment", kind: "pre", grade: 5, status: "approved", approvedBy: "Yasmin Awad", questions: ids(PRE_5) },
    { ...base, id: "as-post", title: "Grade 6 post-assessment", kind: "post", grade: 6, status: "draft", questions: ids([...PRE_6, ...EXTRA_6], "p") },
    { ...base, id: "as-post-5", title: "Grade 5 post-assessment", kind: "post", grade: 5, status: "draft", questions: ids([...PRE_5, ...EXTRA_5], "p") },
  ];
}

type Data = Pick<UpData, "assessments" | "results" | "students" | "classes">;

/** The assessment a class takes: for its curriculum and its grade, else the curriculum's assessment for all grades. */
export function assessmentFor(d: Pick<UpData, "assessments">, k: Pick<Klass, "stageId" | "grade">, kind: Assessment["kind"]): Assessment | undefined {
  const mine = d.assessments.filter((a) => a.stageId === k.stageId && a.kind === kind);
  return mine.find((a) => a.grade === k.grade) ?? mine.find((a) => a.grade === undefined);
}

/** Every pre-assessment result of these students, whatever grade it was written for. */
export function resultsOf(d: Data, kind: Assessment["kind"], studentIds: string[]): AssessmentResult[] {
  const of = new Set(d.assessments.filter((a) => a.kind === kind).map((a) => a.id));
  const who = new Set(studentIds);
  return d.results.filter((r) => of.has(r.assessmentId) && who.has(r.studentId));
}

export const scoreOf = (r: Pick<AssessmentResult, "byQuestion">) => Math.round((r.byQuestion.filter(Boolean).length / r.byQuestion.length) * 100);
export const averageOf = (rs: AssessmentResult[]) => (rs.length ? Math.round(rs.reduce((t, r) => t + scoreOf(r), 0) / rs.length) : null);

/** What these results say about each idea, across grades: each result is read with its own questions. */
export function masteryOf(d: Pick<UpData, "assessments">, rs: AssessmentResult[]) {
  const by: Record<string, { right: number; n: number }> = {};
  for (const a of d.assessments) for (const c of conceptMastery(a.questions, rs.filter((r) => r.assessmentId === a.id))) {
    const x = (by[c.concept] ??= { right: 0, n: 0 });
    x.n += c.n; x.right += (c.pct / 100) * c.n;
  }
  return Object.entries(by).map(([concept, x]) => ({ concept, pct: Math.round((x.right / x.n) * 100), n: x.n })).sort((p, r) => p.pct - r.pct);
}

export interface Submissions { assessment?: Assessment; results: AssessmentResult[]; done: number; total: number; waiting: string[]; average: number | null; open: boolean }
/** Who in a class has submitted an assessment, and who hasn't yet. */
export function submissionsOf(d: Data, k: Klass, kind: Assessment["kind"]): Submissions {
  const assessment = assessmentFor(d, k, kind);
  const results = assessment ? d.results.filter((r) => r.assessmentId === assessment.id && k.studentIds.includes(r.studentId)) : [];
  const has = new Set(results.map((r) => r.studentId));
  return { assessment, results, done: has.size, total: k.studentIds.length, waiting: k.studentIds.filter((s) => !has.has(s)), average: averageOf(results), open: !!assessment && k.openAssessmentId === assessment.id };
}

/** The assessment waiting for a student: approved, opened by the teacher, and not submitted yet. */
export function assessmentToDo(d: Data, studentId: string): Assessment | undefined {
  const k = d.classes.find((c) => c.studentIds.includes(studentId));
  const a = d.assessments.find((x) => x.id === k?.openAssessmentId);
  return a?.status === "approved" && !d.results.some((r) => r.assessmentId === a.id && r.studentId === studentId) ? a : undefined;
}

/** Records one student's answers (an option index per question). A second submission is refused: the first one counts. */
export function submitAssessment(d: Data, studentId: string, assessmentId: string, answers: number[], at: string): boolean {
  const a = d.assessments.find((x) => x.id === assessmentId);
  if (!a || a.status !== "approved" || answers.length !== a.questions.length || d.results.some((r) => r.assessmentId === a.id && r.studentId === studentId)) return false;
  d.results.push({ assessmentId: a.id, studentId, date: at, byQuestion: a.questions.map((x, i) => x.answer === answers[i]), answers: [...answers] });
  return true;
}
