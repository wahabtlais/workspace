import { ph } from "./translate";
import { masteryOf, resultsOf, submissionsOf } from "./assessments";
import { classAdvice, ideaOf, pairAdvice } from "./recommend";
import { nextSession } from "./strengths";
import type { Klass, Lesson, PlanItem, UpData } from "./types";
import type { AIResult } from "./ui";
import { attendanceRate, classAttendance, conceptMastery, FOLLOWUP_LABEL, stage1Lessons } from "./logic";
import { CHECK_CONCEPTS } from "./seed";
import { STRATEGY_INFO } from "./content/strategies";

/* Prototype AI assistants. Every answer is built from the platform's own records and says which ones,
   so a person can check it. Nothing here changes data: pages show the draft, a person edits and decides. */

const flat = (items: PlanItem[]): string[] => items.flatMap((i) => (typeof i === "string" ? [i] : [i.text, ...flat(i.sub ?? [])]));
const fmt = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/* ================================================================== */
/* Teacher: lesson preparation (knows the school, grade, class, curriculum, lesson and session) */

export interface PrepContext { d: UpData; lesson: Lesson; klass: Klass; sessionNo: number; teacherId: string }

export const PREP_ACTIONS: { key: string; label: string }[] = [
  { key: "checklist", label: ph("Preparation checklist") },
  { key: "simplify", label: ph("Simplify a concept") },
  { key: "examples", label: ph("Classroom examples") },
  { key: "primm", label: ph("PRIMM activity") },
  { key: "pair", label: ph("Pair-programming exercise") },
  { key: "live", label: ph("Live-coding demo") },
  { key: "questions", label: ph("Discussion & prediction questions") },
  { key: "slides", label: ph("Slide outline") },
  { key: "timing", label: ph("Time allocation") },
  { key: "differentiate", label: ph("Differentiation") },
  { key: "troubleshoot", label: ph("Troubleshooting") },
  { key: "reflect", label: ph("Summarise reflections & feedback") },
];

export function prepContextChips({ d, lesson, klass, sessionNo }: PrepContext) {
  const school = d.schools.find((s) => s.id === klass.schoolId)!;
  return [school.name, `Grade ${klass.grade}${klass.section} · ${klass.studentIds.length} students`, d.stage.title.split(":")[0], `L${lesson.number} ${lesson.title}`, `Session ${sessionNo}/${lesson.sessions}`];
}

export function prepAssist(key: string, ctx: PrepContext): AIResult {
  const { d, lesson: l, klass: c, sessionNo, teacherId } = ctx;
  const school = d.schools.find((s) => s.id === c.schoolId)!;
  const sp = l.sessionPlan.find((s) => s.n === sessionNo);
  const st = l.student.en!;
  const n = c.studentIds.length;
  const pairs = Math.ceil(n / 2);
  const minutes = d.settings.sessionMinutes;
  const label = `L${l.number} ${l.title}${l.sessions > 1 ? ` (session ${sessionNo}/${l.sessions})` : ""}`;
  const feedback = d.lessonFeedback.filter((f) => f.lessonId === l.id);
  const issues = school.issues.filter((i) => i.status === "open");
  const myObs = d.observations.filter((o) => o.teacherId === teacherId && o.status === "shared").sort((a, b) => b.date.localeCompare(a.date));
  const sc = l.strategyContent;

  switch (key) {
    case "checklist": return {
      title: `Checklist · ${label} · Grade ${c.grade}${c.section}`,
      items: [
        ...l.plan.materials.map((m) => `Ready: ${typeof m === "string" ? m : m.label}`),
        `${pairs} working pairs for ${n} students: ${l.hardware.join(", ")} for each pair`,
        `Open the slides (${l.slides.length}) and test the projector in ${c.room}`,
        ...(sp ? [`This session covers: ${sp.covers.join("; ")}`] : []),
        ...l.strategies.filter((k) => k !== "explore").map((k) => `Prepare ${STRATEGY_INFO[k].label}: see the Strategies tab`),
        "Open the lesson for students on their devices when you start",
        ...issues.map((i) => `Plan around: ${i.text}`),
      ],
      reasoning: "Built from the lesson’s materials list, the session plan, the class size and the open issues recorded for your school.",
      evidence: [`Lesson plan: materials (${l.plan.materials.length} items)`, `Class: ${n} students in ${c.room}`, ...(sp ? [`Session plan ${sessionNo}${sp.title ? `: ${sp.title}` : ""}`] : []), ...issues.map((i) => `School issue (${fmt(i.date)}): ${i.text}`)],
    };
    case "simplify": return {
      title: `Simpler explanations · ${l.concepts.slice(0, 3).join(", ")}`,
      items: st.understand.concepts.map((k) => `${k.name}: ${k.idea} For example: ${k.example}`),
      note: "Wording from the student lesson, which students also see in Arabic and French.",
      reasoning: "Uses the student-facing explanations for this lesson, so what you say matches what students read.",
      evidence: [`Student lesson “${st.title}”: Understand stage (${st.understand.concepts.length} concepts)`],
    };
    case "examples": return {
      title: `Classroom examples · ${label}`,
      items: [
        ...st.discover.story.map((s) => `${s.emoji} ${s.text}`),
        `Ask: ${st.discover.question}`,
        ...st.understand.concepts.map((k) => `${k.name} around the school: ${k.example}`),
      ],
      reasoning: "Starts from the lesson’s Discover story and the concept examples. Adapt them to your students’ everyday life.",
      evidence: [`Student lesson: Discover story (${st.discover.story.length} steps)`, "Student lesson: concept examples"],
    };
    case "primm": return sc.primm ? {
      title: `PRIMM · ${STRATEGY_INFO.primm.short}`,
      items: [
        `Predict (${Math.round(minutes * 0.1)} min): show the code. Each pair writes a prediction: “${sc.primm.predict.q.en}”`,
        `Run (${Math.round(minutes * 0.07)} min): run it on the simulator or micro:bit. Compare with predictions; do not explain yet.`,
        ...sc.primm.investigate.map((q) => `Investigate: ${q.en}`),
        ...sc.primm.modify.map((q) => `Modify: ${q.en}`),
        `Make: ${sc.primm.make.en}`,
      ],
      note: l.strategies.includes("primm") ? undefined : "PRIMM is not selected for this lesson by the Curriculum Manager; use it only if it fits your class.",
      reasoning: "From the lesson’s PRIMM activity. Observations this term show prediction is the step most often skipped, so the timing protects it.",
      evidence: ["Lesson strategies: PRIMM activity", ...myObs.filter((o) => o.strategyUse?.primm && o.strategyUse.primm !== "strong").slice(0, 2).map((o) => `Your observation ${fmt(o.date)}: PRIMM ${o.strategyUse!.primm}`)],
    } : { title: "PRIMM", items: ["No PRIMM activity is prepared for this lesson. Ask your trainer or the Curriculum Manager."], evidence: [] };
    case "pair": {
      const p = sc.pair;
      return {
        title: `Pair programming · ${pairs} pairs`,
        items: [
          p ? `Task: ${p.task.en}` : `Task: build “${st.build.project}” together on one computer.`,
          `Driver: ${(p?.driver ?? [{ en: "Uses the mouse and keyboard" }]).map((x) => x.en).join("; ")}`,
          `Navigator: ${(p?.navigator ?? [{ en: "Reads the steps and checks each block" }]).map((x) => x.en).join("; ")}`,
          `Switch roles every ${p?.switchMinutes ?? 5} minutes with a visible timer`,
          ...(n % 2 ? ["One group of three: add a “tester” role that tries the program on the micro:bit"] : []),
          ...(p?.talk ?? []).map((x) => `Talk prompt: ${x.en}`),
        ],
        reasoning: `Uses the lesson’s pair activity and your class size (${n} students).`,
        evidence: [p ? "Lesson strategies: pair-programming activity" : "No pair activity in the lesson: generic routine", `Class register: ${n} students`, ...d.practices.filter((x) => x.strategy === "pair" && x.sharedWith.includes("teachers")).map((x) => `Shared practice: ${x.title}`)],
      };
    }
    case "live": return sc.live ? {
      title: `Live-coding script · ${sc.live.title.en}`,
      items: sc.live.steps.map((s, i) => `${i + 1}. Say: “${s.say.en}”${s.ask ? ` Ask: “${s.ask.en}”` : ""}${s.mistake ? ` Planned mistake: ${s.mistake.en}` : ""}`),
      note: "Present it from the Strategies tab (full screen).",
      reasoning: "From the lesson’s live-coding demo, including the planned mistake students should spot.",
      evidence: ["Lesson strategies: live-coding demo"],
    } : {
      title: "Live-coding outline",
      items: [`Build the first part of “${st.build.project}” in front of the class.`, ...st.build.steps.slice(0, 3).map((s, i) => `${i + 1}. ${s} Ask: “What will happen if we run it now?”`), "Make one deliberate mistake and let students find it."],
      reasoning: "No live-coding demo is prepared for this lesson, so the outline follows the first build steps.",
      evidence: ["Student lesson: Build steps"],
    };
    case "questions": return {
      title: "Discussion & prediction questions",
      items: [st.discover.question, ...(st.understand.predict ? [`Predict: ${st.understand.predict.q}`] : []), ...(sc.primm ? [`Predict: ${sc.primm.predict.q.en}`] : []), ...(st.check ?? []).map((q) => q.q), ...(st.reflect ?? [])],
      reasoning: "Collected from the lesson’s Discover question, prediction tasks, knowledge check and reflection prompts.",
      evidence: ["Student lesson: Discover, Understand, Check, Reflect"],
    };
    case "slides": return {
      title: `Slide outline · ${label}`,
      items: l.slides.map((s, i) => `${i + 1}. ${s.title}${s.bullets.length ? `: ${s.bullets.slice(0, 2).join("; ")}` : ""}`),
      note: "The official deck is in the Slides tab. Use this outline to plan what to say.",
      evidence: [`Class deck: ${l.slides.length} slides`],
    };
    case "timing": {
      const covers = sp?.covers ?? [l.plan.warmUp.title, ...l.plan.activities.map((a) => a.title), l.plan.wrapUp.title];
      const warm = 8, wrap = 5;
      const mid = Math.max(5, Math.floor((minutes - warm - wrap) / Math.max(1, covers.length - 1)));
      const timingFb = feedback.filter((f) => f.category === "Timing");
      return {
        title: `Time plan · ${minutes} minutes`,
        items: covers.map((cv, i) => `${i === 0 ? warm : i === covers.length - 1 ? wrap : mid} min · ${cv}`),
        reasoning: `Splits the ${minutes}-minute period across this session’s parts and keeps 5 minutes for the wrap-up.`,
        evidence: [`Platform setting: ${minutes}-minute sessions`, ...(sp ? [`Session plan ${sessionNo}`] : []), ...timingFb.map((f) => `Teacher feedback (${f.from}, ${fmt(f.date)}): ${f.text}`)],
      };
    }
    case "differentiate": {
      const acc = c.studentIds.map((id) => d.students.find((s) => s.id === id)!).filter((s) => s.accommodation);
      const support = d.notes.filter((x) => x.classId === c.id && x.kind === "support");
      return {
        title: "Differentiation",
        items: [
          "Support: pair students who need help with a confident navigator; give printed steps",
          ...support.map((s) => `${d.students.find((x) => x.id === s.studentId)?.name}: ${s.text}`),
          ...(acc.length ? [`${acc.length} student${acc.length > 1 ? "s have" : " has"} a documented accommodation: follow the recommendations on their profile`] : []),
          ...(l.plan.extension ? flat(l.plan.extension.items).slice(0, 3).map((x) => `Extension: ${x}`) : []),
          ...(st.build.challenge ? [`Challenge card: ${st.build.challenge}`] : []),
        ],
        note: "Accommodations are used to adapt access, never to lower expectations.",
        reasoning: "Uses your own support notes, documented accommodations (count only) and the lesson’s extension task.",
        evidence: [`${support.length} support note(s) for this class`, `${acc.length} documented accommodation(s) in the class`, ...(l.plan.extension ? ["Lesson plan: extension task"] : [])],
      };
    }
    case "troubleshoot": return {
      title: `Troubleshooting · ${l.hardware.join(", ")}`,
      items: [
        ...l.plan.activities.flatMap((a) => a.notes ?? []),
        ...(l.hardware.length > 1 ? ["Check the wiring diagram before class; test one kit end to end", "If extensions will not load (no Wi-Fi), use the shared project with extensions already added"] : ["If the download fails, try drag-and-drop of the .hex file to the MICROBIT drive"]),
        ...feedback.map((f) => `Reported by ${f.from}: ${f.text}`),
        ...issues.map((i) => `At ${school.name}: ${i.text}`),
      ],
      reasoning: "Combines notes from the lesson plan, feedback other teachers and trainers sent about this lesson, and open issues at your school.",
      evidence: [...feedback.map((f) => `Lesson feedback ${fmt(f.date)} (${f.role})`), ...issues.map((i) => `School issue ${fmt(i.date)}`)],
    };
    case "reflect": {
      const refl = d.progress.filter((p) => p.lessonId === l.id && p.reflection && c.studentIds.includes(p.studentId));
      const scores = d.progress.filter((p) => p.lessonId === l.id && c.studentIds.includes(p.studentId) && p.checkScore !== undefined);
      const max = CHECK_CONCEPTS[l.id]?.length ?? 0;
      const avg = scores.length ? (scores.reduce((a, p) => a + (p.checkScore ?? 0), 0) / scores.length).toFixed(1) : null;
      return {
        title: "Reflections & feedback summary",
        items: [
          ...(refl.length ? refl.slice(0, 4).map((p) => `Student reflection: “${p.reflection}”`) : ["No student reflections saved yet for this lesson in this class."]),
          ...(avg ? [`Knowledge check: average ${avg}/${max} across ${scores.length} students (informal)`] : []),
          ...myObs.slice(0, 1).map((o) => `Latest observation (${fmt(o.date)}): ${o.recommendations.join("; ")}`),
          ...feedback.slice(0, 2).map((f) => `Curriculum feedback: ${f.text}`),
        ],
        reasoning: "Summarises what your students wrote, their informal check results and the latest feedback you received.",
        evidence: [`${refl.length} reflection(s)`, `${scores.length} knowledge check(s)`, ...myObs.slice(0, 1).map((o) => `Observation ${fmt(o.date)}`)],
      };
    }
  }
  return { title: "Assistant", items: ["Choose an action."] };
}

/** Free question to the prep assistant: matched to the closest action, with the match explained. */
export function prepAsk(q: string, ctx: PrepContext): AIResult {
  const s = q.toLowerCase();
  const map: [RegExp, string][] = [[/time|minute|long|timing/, "timing"], [/pair|partner|driver/, "pair"], [/predict|primm/, "primm"], [/demo|live/, "live"], [/explain|simpl|understand/, "simplify"], [/example/, "examples"], [/question|discuss/, "questions"], [/slide/, "slides"], [/struggl|support|extension|differen|fast|slow/, "differentiate"], [/wifi|wi-fi|download|wire|wiring|problem|fix|issue|troubl/, "troubleshoot"], [/reflect|feedback|summar/, "reflect"], [/prepare|checklist|need|bring/, "checklist"]];
  const hit = map.find(([re]) => re.test(s))?.[1] ?? "checklist";
  const r = prepAssist(hit, ctx);
  return { ...r, reasoning: `Your question matched “${PREP_ACTIONS.find((a) => a.key === hit)?.label}”. ${r.reasoning ?? ""}` };
}

/* ================================================================== */
/* Teacher: general chat (not tied to one lesson) */

export interface ChatAnswer extends AIResult { links?: { label: string; to: string }[] }
export const CHAT_STARTERS = [ph("How are my classes doing?"), ph("Who needs help?"), ph("Help me prepare my next lesson"), ph("Explain loops in easy words"), ph("How do I keep pairs on task?"), ph("How can I help a deaf student follow?")];

const ADVICE: { re: RegExp; title: string; items: string[] }[] = [
  { re: /deaf|hearing|sign lang|accessib/, title: "Helping a deaf or hard-of-hearing student", items: ["Show it, then say it: put the step on the board before you talk.", "Face the class when you speak, and stop talking while students look at their screens.", "Seat the pair where they can see you and the board.", "Use the pictures and steps in the Student Portal: students read every step on the screen.", "Write classmates' questions on the board."] },
  { re: /noise|noisy|loud|behav|on task|focus|distract|manage/, title: "Keeping pairs on task", items: ["Give each pair one clear goal and show a timer.", "Swap driver and navigator when it rings. The navigator's hands stay off the laptop.", "Use one signal for “eyes on me”: screens half closed.", "Walk the room in the same order each time, so every pair knows you are coming."] },
  { re: /fast|finish|early|bored|challenge|extension/, title: "Pairs who finish early", items: ["Ask them to change one thing and predict the result first.", "Offer the extra challenge at the end of the lesson.", "Ask them to help another pair with questions only, without touching the laptop."] },
  { re: /download|usb|hex|connect|not working|wi-?fi|internet/, title: "When the micro:bit won't download", items: ["Check the cable first: some cables only charge.", "Drag the .hex file to the MICROBIT drive if pairing in the browser fails.", "Test in the simulator so nobody waits for a cable.", "No internet? Open the shared project with the extensions already inside."] },
  { re: /primm|predict/, title: "Teaching with PRIMM", items: ["Predict: every pair writes a guess before anyone presses Run.", "Run: compare with the guess. Don't explain yet.", "Investigate: ask two questions about one line of code.", "Modify: change one thing.", "Make: use the idea in their own project."] },
  { re: /live cod|demo/, title: "Live coding", items: ["Build from an empty screen and say your thinking aloud.", "Before each block, ask: what comes next?", "Make one planned mistake and let students find it.", "Stop after five or six steps and let pairs continue."] },
  { re: /pair prog|driver|navigator/, title: "Pair programming", items: ["Driver: mouse and keyboard. Navigator: reads the step and checks each block.", "Swap every 5 to 7 minutes with a visible timer.", "A group of three gets a tester who tries it on the micro:bit."] },
  { re: /timing|on time|late|minutes|too long/, title: "Staying on time", items: ["Time-box the warm-up game to 10 minutes.", "Keep 5 minutes for the quick check at the end: it tells you what to repeat.", "If you run late, skip the extra challenge, not the prediction."] },
];
const CONCEPT_WORDS: Record<string, RegExp> = { Loops: /loop|repeat/, Events: /\bevent/, Variables: /variable/, Conditionals: /condition|if.{0,5}else/, Sensors: /sensor|acceleromet/, Sequencing: /sequenc/, "Input / output": /\binput|\boutput/, Actuators: /actuator|servo/ };

/** Answers a teacher's question from their own classes, lessons and CodeBrave's teaching guides. Fixed rules, no AI
    model: a question it can't match gets an honest answer and what it can help with. */
export function teacherChat(q: string, d: UpData, teacherId: string): ChatAnswer {
  const s = q.toLowerCase();
  const classes = d.classes.filter((c) => c.teacherId === teacherId);
  const name = (c: Klass) => `${c.grade}${c.section}`;
  const named = classes.filter((c) => s.includes(name(c).toLowerCase()));
  const about = named.length ? named : classes;
  const link = (c: Klass, view = "") => ({ label: `Open ${name(c)}`, to: `/teach/classes/${c.id}${view}` });

  if (/assessment|submi/.test(s)) return {
    title: "Pre-assessment",
    items: about.map((c) => {
      const x = submissionsOf(d, c, "pre");
      const who = x.waiting.slice(0, 4).map((id) => d.students.find((y) => y.id === id)?.name).join(", ");
      return `${name(c)}: ${x.done} of ${x.total} submitted${x.average !== null ? `, ${x.average}% right on average` : ""}${x.waiting.length ? `. Waiting: ${who}${x.waiting.length > 4 ? "…" : ""}` : "."}`;
    }),
    evidence: ["Assessment submissions"], links: about.map((c) => link(c, "?view=assessments")),
  };
  if (/attendance|absent|absence/.test(s)) return {
    title: "Attendance",
    items: about.map((c) => {
      const a = classAttendance(d, c.id);
      const open = d.attendanceFollowUps.filter((f) => f.classId === c.id && f.status !== "resolved").length;
      return a.rate === null ? `${name(c)}: nothing recorded yet.` : `${name(c)}: ${a.rate}% over ${a.sessions} sessions${open ? `, ${open} follow-up${open > 1 ? "s" : ""} open` : ""}.`;
    }),
    evidence: ["Attendance records"], links: [{ label: "Open attendance", to: "/teach/attendance" }],
  };
  const advice = ADVICE.find((a) => a.re.test(s));
  if (advice) return { title: advice.title, items: advice.items, evidence: ["CodeBrave teaching guides", ...d.practices.filter((p) => p.sharedWith.includes("teachers") && advice.re.test(`${p.title} ${p.text}`.toLowerCase())).slice(0, 1).map((p) => `Shared practice: ${p.title}`)] };
  const idea = Object.keys(CONCEPT_WORDS).find((k) => CONCEPT_WORDS[k].test(s));
  if (idea && ideaOf(idea)) {
    const used = stage1Lessons(d).filter((l) => l.concepts.some((c) => CONCEPT_WORDS[idea].test(c.toLowerCase())));
    return { title: `${idea} in easy words`, items: [ideaOf(idea)!.remember, `Try in class: ${ideaOf(idea)!.again}`], evidence: used.map((l) => `Used in L${l.number} ${l.title}`), links: used.slice(0, 2).map((l) => ({ label: `Open ${l.title}`, to: `/teach/lessons/${l.id}` })) };
  }
  if (/\bwho\b|which pair|needs? help|struggl|stuck|behind/.test(s)) {
    const rows = about.flatMap((c) => pairAdvice(d, c).filter((p) => p.need === "check").map((p) => ({ c, p })));
    return {
      title: rows.length ? "Pairs to check on" : "Nobody is waiting for you",
      items: rows.length ? rows.slice(0, 6).map(({ c, p }) => `${name(c)} · ${p.name}: ${p.todo}`) : ["No pair asked for help or got stuck in the lesson your classes are on."],
      note: rows.length > 6 ? `${rows.length - 6} more in the class pages.` : undefined, evidence: rows.slice(0, 3).map(({ p }) => `${p.name}: ${p.because.join("; ")}`), links: about.map((c) => link(c, "?view=pairs")),
    };
  }
  if (/prepar|next lesson|plan|tomorrow|today/.test(s)) {
    const next = about.flatMap((c) => { const n = nextSession(d, c); return n ? [{ c, n }] : []; }).sort((a, b) => (a.n.session.date + a.n.session.time).localeCompare(b.n.session.date + b.n.session.time))[0];
    if (next) return { ...prepAssist("checklist", { d, lesson: next.n.lesson, klass: next.c, sessionNo: next.n.session.sessionNo, teacherId }), links: [{ label: "Open the lesson with the assistant", to: `/teach/prep?session=${next.n.session.id}` }] };
  }
  if (named.length || /class|doing|progress|strong|weak/.test(s)) return {
    title: named.length ? `Grade ${named.map(name).join(", ")}` : "Your classes",
    items: about.flatMap((c) => classAdvice(d, c).slice(0, named.length ? 5 : 3).map((a) => `${name(c)} · ${a.title}. ${a.todo}`)),
    evidence: ["Pairs' answers and progress", "Assessment submissions", "Class schedule"], links: about.map((c) => link(c)),
  };
  return { title: "I can't answer that one yet", items: ["Ask me about your classes, a pair that is stuck, attendance, the pre-assessment, your next lesson, a coding idea (loops, events, variables), PRIMM, live coding, pair programming, timing, or helping a deaf student."], evidence: [] };
}

/* ================================================================== */
/* School Upskilling Manager: supervision, quality, onboarding */

export function strategyTrends(d: UpData) {
  const rows: { strategy: "primm" | "pair" | "live"; strong: number; developing: number; not_observed: number; trainers: Set<string>; obs: string[] }[] =
    (["primm", "pair", "live"] as const).map((k) => ({ strategy: k, strong: 0, developing: 0, not_observed: 0, trainers: new Set<string>(), obs: [] }));
  for (const o of d.observations) {
    if (o.status !== "shared" && o.status !== "draft") continue;
    for (const [k, v] of Object.entries(o.strategyUse ?? {})) {
      const r = rows.find((x) => x.strategy === k)!;
      r[v as "strong" | "developing" | "not_observed"]++;
      if (v !== "strong") { r.trainers.add(o.trainerId); r.obs.push(o.id); }
    }
  }
  return rows;
}

/** Concerns mentioned in check-ins, grouped by theme (the theme is the text before the colon). */
export function recurringConcerns(d: UpData) {
  const by: Record<string, { n: number; teachers: Set<string>; trainers: Set<string>; examples: string[] }> = {};
  for (const c of d.checkIns) for (const x of c.concerns ?? []) {
    const theme = x.includes(":") ? x.split(":")[0].trim() : x;
    by[theme] ??= { n: 0, teachers: new Set(), trainers: new Set(), examples: [] };
    by[theme].n++; by[theme].teachers.add(c.teacherId); by[theme].trainers.add(c.trainerId); by[theme].examples.push(`${fmt(c.date)}: ${x}`);
  }
  for (const o of d.observations) for (const imp of o.improvements) {
    if (/predict|investigate|run(s)? (the )?code before|primm/i.test(imp)) {
      by.PRIMM ??= { n: 0, teachers: new Set(), trainers: new Set(), examples: [] };
      by.PRIMM.n++; by.PRIMM.teachers.add(o.teacherId); by.PRIMM.trainers.add(o.trainerId); by.PRIMM.examples.push(`Observation ${fmt(o.date)}: ${imp}`);
    }
  }
  return Object.entries(by).map(([theme, x]) => ({ theme, ...x })).sort((a, b) => b.n - a.n);
}

export const SUM_ACTIONS: { key: string; label: string }[] = [
  { key: "patterns", label: "Recurring challenges" },
  { key: "obsTrends", label: "Observation trends" },
  { key: "training", label: "Suggest trainer development" },
  { key: "progress", label: "Trainer progress summary" },
  { key: "schools", label: "Compare schools" },
  { key: "supervision", label: "Supervision meeting prep" },
  { key: "onboardingPlan", label: "Onboarding plan" },
  { key: "cmFeedback", label: "Feedback summary for the Curriculum Manager" },
  { key: "quality", label: "Teaching-quality report" },
];

export function sumAssist(key: string, d: UpData, trainerId?: string): AIResult {
  const name = (id: string) => d.staff[id]?.name ?? d.teachers.find((t) => t.id === id)?.name ?? id;
  const trends = strategyTrends(d);
  const concerns = recurringConcerns(d);
  const primm = trends.find((t) => t.strategy === "primm")!;
  switch (key) {
    case "patterns": return {
      title: "Recurring challenges across trainers",
      items: concerns.slice(0, 5).map((c) => `${c.theme}: ${c.n} mention${c.n > 1 ? "s" : ""}, ${c.teachers.size} teacher${c.teachers.size > 1 ? "s" : ""}, reported by ${[...c.trainers].map(name).join(" and ")}`),
      reasoning: "Counts concerns written in check-ins and improvement points in observations, grouped by theme. A theme raised by more than one trainer is likely a pattern, not an individual case.",
      evidence: concerns.slice(0, 3).flatMap((c) => c.examples.slice(0, 2)),
    };
    case "obsTrends": return {
      title: "How teaching strategies are observed",
      items: trends.map((t) => `${STRATEGY_INFO[t.strategy].label}: ${t.strong} strong · ${t.developing} developing · ${t.not_observed} not observed`),
      reasoning: "Uses the optional “teaching strategies” part of shared and draft observations.",
      evidence: trends.flatMap((t) => t.obs.slice(0, 2).map((id) => { const o = d.observations.find((x) => x.id === id)!; return `${name(o.trainerId)} observing ${name(o.teacherId)}, ${fmt(o.date)}: ${STRATEGY_INFO[t.strategy].label} ${o.strategyUse?.[t.strategy]}`; })),
    };
    case "training": return {
      title: "Suggested trainer development",
      items: [
        ...(primm.developing + primm.not_observed >= 3 ? [`Workshop: facilitating the Predict and Investigate steps of PRIMM (for ${[...primm.trainers].map(name).join(", ")})`, "Practice: model a 10-minute PRIMM cycle, then coach a teacher through one", `Share practice: “${d.practices.find((p) => p.strategy === "primm")?.title ?? "predictions on mini whiteboards"}”`] : []),
        ...d.onboarding.filter((o) => o.readiness !== "ready").map((o) => `${name(o.trainerId)}: complete ${o.items.filter((i) => i.status !== "done").length} onboarding areas before ${fmt(o.targetDate)}`),
      ],
      reasoning: `PRIMM is developing or not observed in ${primm.developing + primm.not_observed} observations by ${primm.trainers.size} trainers, so the need is shared: a group workshop is more efficient than one-to-one coaching.`,
      evidence: primm.obs.slice(0, 4).map((id) => { const o = d.observations.find((x) => x.id === id)!; return `Observation ${fmt(o.date)} (${name(o.trainerId)} → ${name(o.teacherId)})`; }),
    };
    case "progress": {
      const t = trainerId ?? d.trainers[0].id;
      const ob = d.onboarding.find((o) => o.trainerId === t);
      const groups = d.groups.filter((g) => g.trainerId === t);
      const ci = d.checkIns.filter((c) => c.trainerId === t);
      const obs = d.observations.filter((o) => o.trainerId === t);
      return {
        title: `Progress summary · ${name(t)}`,
        items: [
          ob ? `Onboarding: ${ob.items.filter((i) => i.status === "done").length}/${ob.items.length} areas done · ${ob.readiness.replace("_", " ")}` : "Onboarding: no record",
          ...groups.map((g) => `${g.name}: ${g.plan.filter((s) => s.status === "delivered").reduce((a, s) => a + s.hours, 0)}/${g.requiredHours} h delivered · plan ${g.planStatus}`),
          `Check-ins: ${ci.filter((c) => c.status === "done").length} done · ${ci.filter((c) => c.status === "missed").length} missed · ${ci.filter((c) => c.status === "scheduled").length} scheduled`,
          `Observations: ${obs.filter((o) => o.status === "shared").length} shared · ${obs.filter((o) => o.status === "draft").length} draft · ${obs.filter((o) => o.status === "scheduled").length} scheduled`,
        ],
        reasoning: "Summary of records only. Confidential check-in notes are not included.",
        evidence: ["Onboarding record", `${groups.length} training group(s)`, `${ci.length} check-ins`, `${obs.length} observations`],
      };
    }
    case "schools": return {
      title: "Schools compared",
      items: d.schools.map((s) => {
        const cls = d.classes.filter((c) => c.schoolId === s.id);
        const ses = d.sessions.filter((x) => cls.some((c) => c.id === x.classId));
        const del = ses.filter((x) => x.status === "delivered").length;
        const obs = d.observations.filter((o) => cls.some((c) => c.id === o.classId) && o.status === "shared").length;
        return `${s.name}: ${del}/${cls.length * d.stage.sessions} sessions delivered · attendance ${attendanceRate(ses) ?? "—"}% · ${obs} shared observation(s) · trainer ${name(s.trainerId)}`;
      }),
      reasoning: "Delivered sessions, attendance and observations per school. Differences can come from different start dates: Mountain View has not started yet.",
      evidence: ["Official schedule", "Attendance records", "Observations"],
    };
    case "supervision": {
      const t = trainerId ?? d.trainers[0].id;
      const last = d.supervision.filter((m) => m.trainerId === t && m.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
      const obs = d.observations.filter((o) => o.trainerId === t);
      return {
        title: `Supervision agenda · ${name(t)}`,
        items: [
          ...(last?.actions ?? []).map((a) => `Follow up: ${a}`),
          ...obs.filter((o) => o.status === "draft").map((o) => `Draft observation of ${name(o.teacherId)} (${fmt(o.date)}) not yet shared`),
          ...d.checkIns.filter((c) => c.trainerId === t && c.status === "missed").map((c) => `Missed check-in with ${name(c.teacherId)} (${fmt(c.date)})`),
          ...(primm.trainers.has(t) ? ["PRIMM facilitation: what helps teachers keep the prediction step?"] : []),
          "Trainer wellbeing and workload",
        ],
        reasoning: "Starts from the actions agreed last time, then adds open items from this trainer’s records.",
        evidence: [...(last ? [`Supervision ${fmt(last.date)}`] : []), `${obs.length} observations`],
      };
    }
    case "onboardingPlan": {
      const t = trainerId ?? d.onboarding.find((o) => o.readiness !== "ready")?.trainerId ?? d.trainers[0].id;
      const ob = d.onboarding.find((o) => o.trainerId === t);
      const todo = d.onboardingAreas.filter((a) => ob?.items.find((i) => i.areaId === a.id)?.status !== "done");
      return {
        title: `Onboarding plan · ${name(t)}`,
        items: todo.map((a, i) => `Week ${Math.floor(i / 2) + 1}: ${a.title}. Resources: ${a.resources.join(", ")}`),
        note: ob ? `Target date ${fmt(ob.targetDate)}.` : undefined,
        reasoning: "Orders the remaining areas from the configurable onboarding checklist, two per week.",
        evidence: [`${todo.length} areas not yet done`],
      };
    }
    case "cmFeedback": return {
      title: "Educational feedback for the Curriculum Manager",
      items: [
        ...(primm.developing + primm.not_observed >= 3 ? ["PRIMM: teachers often skip the Predict and Investigate steps when time is short. Suggest a short “predict card” in the student lesson and two printed Investigate questions per lesson."] : []),
        ...concerns.filter((c) => c.theme === "Timing").map(() => "Step Counter session 1: the X-O game takes longer than planned. Suggest a 10-minute version in the plan."),
        ...d.lessonFeedback.filter((f) => f.role !== "sum" && f.status === "new").map((f) => `${f.from} on L${d.lessons.find((l) => l.id === f.lessonId)?.number}: ${f.text}`),
      ],
      reasoning: "Only patterns supported by several records are proposed as curriculum changes; individual comments are passed on as they are.",
      evidence: [...primm.obs.slice(0, 3).map((id) => `Observation ${id}`), ...concerns.filter((c) => c.theme === "Timing").flatMap((c) => c.examples.slice(0, 1))],
    };
    case "quality": {
      const shared = d.observations.filter((o) => o.status === "shared");
      const avg = (k: string) => { const v = shared.map((o) => o.ratings?.[k]).filter((x): x is number => !!x); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : "—"; };
      const keys = [...new Set(shared.flatMap((o) => Object.keys(o.ratings ?? {})))];
      return {
        title: "Teaching-quality report (draft)",
        items: [
          `${shared.length} shared observations by ${new Set(shared.map((o) => o.trainerId)).size} trainers`,
          ...keys.map((k) => `${k}: average ${avg(k)}/4`),
          ...trends.map((t) => `${STRATEGY_INFO[t.strategy].label}: ${t.strong} strong, ${t.developing} developing, ${t.not_observed} not observed`),
          `Follow-ups: ${shared.flatMap((o) => o.followUps).filter((f) => f.done).length}/${shared.flatMap((o) => o.followUps).length} completed`,
        ],
        reasoning: "Averages are descriptive only: observations differ by lesson and class, so use them to start a conversation, not to rank teachers.",
        evidence: shared.slice(0, 5).map((o) => `Observation ${fmt(o.date)}: ${name(o.teacherId)}`),
      };
    }
  }
  return { title: "Assistant", items: ["Choose an action."] };
}

/* ================================================================== */
/* Project Manager: summaries, risks with evidence, drafts. Never sends or changes records. */

export const PM_ACTIONS: { key: string; label: string }[] = [
  { key: "summary", label: "Project summary" },
  { key: "plannedActual", label: "Planned vs actual" },
  { key: "risks", label: "Risks with evidence" },
  { key: "attendance", label: "Attendance trends" },
  { key: "followups", label: "Follow-up status" },
  { key: "obs", label: "Observation & check-in summary" },
  { key: "donor", label: "Draft donor update" },
  { key: "school", label: "Draft message to a school" },
  { key: "monthly", label: "Monthly report draft" },
  { key: "next", label: "Recommended next steps" },
];

export function pmAssist(key: string, d: UpData, projectId: string): AIResult {
  const p = d.projects.find((x) => x.id === projectId)!;
  const donor = d.donors.find((x) => x.id === p.donorId)!;
  const schools = d.schools.filter((s) => p.schoolIds.includes(s.id));
  const classes = d.classes.filter((c) => p.schoolIds.includes(c.schoolId));
  const ses = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
  const due = ses.filter((s) => s.date < "2026-11-17");
  const delivered = ses.filter((s) => s.status === "delivered").length;
  const missed = ses.filter((s) => s.status === "missed").length;
  const students = classes.reduce((a, c) => a + c.studentIds.length, 0);
  const teachers = new Set(classes.map((c) => c.teacherId));
  const fus = d.attendanceFollowUps.filter((f) => classes.some((c) => c.id === f.classId));
  const pre = resultsOf(d, "pre", classes.flatMap((c) => c.studentIds));
  const weak = masteryOf(d, pre).slice(0, 3);
  const name = (id: string) => d.staff[id]?.name ?? d.teachers.find((t) => t.id === id)?.name ?? id;
  const openIssues = schools.flatMap((s) => s.issues.filter((i) => i.status === "open").map((i) => ({ s, i })));
  const noAtt = ses.filter((s) => s.status === "delivered" && !s.attendance);
  const obsDue = [...teachers].filter((t) => d.observations.filter((o) => o.teacherId === t && o.status === "shared").length < 1);
  const rate = attendanceRate(ses);

  switch (key) {
    case "summary": return {
      title: `${p.name} · summary`,
      items: [`Donor: ${donor.name} (${donor.reporting.toLowerCase()} reporting)`, `${schools.length} school(s), ${classes.length} classes, ${teachers.size} teachers, ${students} students (target ${p.targets.students})`, `${delivered} sessions delivered, ${missed} missed, attendance ${rate ?? "—"}%`, `${fus.filter((f) => f.status !== "resolved").length} attendance follow-ups open`],
      evidence: ["Project record", "Classes and registers", "Official schedule", "Attendance follow-ups"],
    };
    case "plannedActual": return {
      title: "Planned vs actual (to 17 Nov)",
      items: schools.map((s) => { const cls = classes.filter((c) => c.schoolId === s.id); const due2 = due.filter((x) => cls.some((c) => c.id === x.classId)); const del = due2.filter((x) => x.status === "delivered").length; return `${s.name}: ${del}/${due2.length} planned sessions delivered${due2.length - del ? ` (${due2.length - del} missed, rescheduled at the end of the stage)` : ""}${s.scheduleApproved ? "" : " · schedule awaiting school approval"}`; }),
      reasoning: "Compares sessions on the official schedule up to today with sessions recorded as delivered.",
      evidence: [`${due.length} sessions due`, `${delivered} delivered`],
    };
    case "risks": return {
      title: "Risks (each with its evidence)",
      items: [
        ...schools.filter((s) => !s.scheduleApproved).map((s) => `${s.name}: classes due to start soon but the schedule is not approved.`),
        ...openIssues.map(({ s, i }) => `${s.name}: ${i.text}`),
        ...(noAtt.length ? [`${noAtt.length} delivered session(s) without attendance recorded.`] : []),
        ...d.groups.filter((g) => g.schoolIds.some((x) => p.schoolIds.includes(x)) && g.planStatus !== "approved").map((g) => `${g.name}: training plan not yet approved; ${g.teacherIds.map((t) => name(t)).join(", ")} may not complete 12 h before classes start.`),
        ...(obsDue.length ? [`${obsDue.length} teacher(s) have no shared observation yet.`] : []),
      ],
      note: "These are prompts for follow-up, not judgements about schools or people.",
      reasoning: "A risk is listed only when a record supports it.",
      evidence: ["School issues log", "Official schedule", "Training plans", "Observations"],
    };
    case "attendance": {
      const byClass = classes.map((c) => ({ c, a: classAttendance(d, c.id) })).filter((x) => x.a.rate !== null);
      return {
        title: "Attendance",
        items: [`Overall ${rate ?? "—"}% across ${ses.filter((s) => s.attendance).length} recorded sessions`, ...byClass.map(({ c, a }) => `${d.schools.find((s) => s.id === c.schoolId)!.name.split(" ")[0]} Grade ${c.grade}${c.section}: ${a.rate}% (${a.byMonth.map((m) => `${m.month.slice(5)}: ${m.rate}%`).join(", ")})`)],
        note: "Absence counts alone do not mean a student is disengaged or at risk: follow-ups ask the teacher for context first.",
        evidence: ["Attendance registers (present / absent)"],
      };
    }
    case "followups": return {
      title: "Attendance follow-ups",
      items: Object.entries(FOLLOWUP_LABEL).map(([k, v]) => `${v}: ${fus.filter((f) => f.status === k).length}`),
      evidence: fus.slice(0, 4).map((f) => `${d.students.find((s) => s.id === f.studentId)?.code}: ${f.absences} absences, ${FOLLOWUP_LABEL[f.status]}`),
    };
    case "obs": {
      const obs = d.observations.filter((o) => classes.some((c) => c.id === o.classId));
      const ci = d.checkIns.filter((c) => teachers.has(c.teacherId));
      return {
        title: "Observations & check-ins",
        items: [`${obs.filter((o) => o.status === "shared").length} observations shared, ${obs.filter((o) => o.status === "scheduled").length} scheduled`, `${ci.filter((c) => c.status === "done").length} check-ins done, ${ci.filter((c) => c.status === "missed").length} missed`, ...obs.filter((o) => o.status === "shared").slice(0, 3).map((o) => `${name(o.teacherId)}: ${o.recommendations[0] ?? o.feedback.slice(0, 80)}`)],
        note: "Check-in notes stay with the trainer; only counts and agreed actions are summarised.",
        evidence: ["Observations", "Check-ins"],
      };
    }
    case "donor": return {
      title: `Draft update for ${donor.name}`,
      items: [
        `Dear ${donor.contact.split(" (")[0]},`,
        `${p.name} is running in ${schools.length} school${schools.length > 1 ? "s" : ""} with ${students} students in Grades ${[...new Set(classes.map((c) => c.grade))].join(" and ")}.`,
        `${delivered} Stage 1 sessions have been delivered so far, with ${rate ?? "—"}% attendance. All ${teachers.size} teachers completed or are completing their 12 hours of training.`,
        weak.length ? `The pre-assessment shows students start with little knowledge of ${weak.map((w) => w.concept.toLowerCase()).join(", ")}; these are the focus of the coming lessons.` : "",
        openIssues.length ? `Challenges: ${openIssues.map(({ i }) => i.text.split(":")[0].toLowerCase()).join("; ")}. We are working with the schools on each.` : "",
        "Photos and quotes are shared only for students whose families gave consent.",
      ].filter(Boolean),
      note: "Draft only. Review, edit and send it yourself: the assistant does not send messages.",
      reasoning: "Uses this project’s delivery, attendance, pre-assessment and issues. No student names are included.",
      evidence: ["Project and donor record", "Sessions and attendance", "Pre-assessment results", "School issues"],
    };
    case "school": {
      const s = schools.find((x) => !x.scheduleApproved) ?? schools.find((x) => x.issues.some((i) => i.status === "open")) ?? schools[0];
      const issue = s.issues.find((i) => i.status === "open");
      return {
        title: `Draft message to ${s.principal}`,
        items: [`Dear ${s.principal},`, `Thank you for hosting the CodeBrave Stage 1 classes at ${s.name}.`, !s.scheduleApproved ? "Could you please confirm the proposed class schedule so the first sessions can start as planned?" : issue ? `We would like to agree a solution for this: ${issue.text}` : "Classes are progressing well.", `Your trainer, ${name(s.trainerId)}, will visit soon. Please let us know if anything is needed.`],
        note: "Draft only: nothing is sent automatically.",
        evidence: [`${s.name}: schedule ${s.scheduleApproved ? "approved" : "not approved"}`, ...(issue ? [`Issue ${fmt(issue.date)}`] : [])],
      };
    }
    case "monthly": return {
      title: "Monthly report (November, draft)",
      items: [`Delivery: ${delivered} sessions delivered, ${missed} missed (rescheduled).`, `Attendance: ${rate ?? "—"}%. ${fus.length} follow-ups raised, ${fus.filter((f) => f.status === "resolved").length} resolved.`, `Training: ${d.groups.filter((g) => g.schoolIds.some((x) => p.schoolIds.includes(x))).map((g) => `${g.name} ${g.planStatus}`).join("; ")}.`, `Assessment: pre-assessment completed by ${pre.length} students. Lowest concepts: ${weak.map((w) => `${w.concept} ${w.pct}%`).join(", ")}.`, `Issues: ${openIssues.length} open.`],
      evidence: ["Schedule", "Attendance", "Training plans", "Pre-assessment", "Issues log"],
    };
    case "next": return {
      title: "Recommended next steps",
      items: [
        ...schools.filter((s) => !s.scheduleApproved).map((s) => `Confirm the schedule with ${s.name} this week`),
        ...(noAtt.length ? [`Remind teachers to record attendance for ${noAtt.length} session(s)`] : []),
        ...(fus.some((f) => f.status === "teacher_responded") ? ["Review teacher responses to attendance follow-ups"] : []),
        ...openIssues.slice(0, 2).map(({ s, i }) => `${s.name}: agree an owner and date for “${i.text.split(":")[0]}”`),
      ],
      evidence: ["Schedule", "Attendance", "Follow-ups", "Issues"],
    };
  }
  return { title: "Assistant", items: [] };
}

/* ================================================================== */
/* Curriculum Manager: assessment analysis */

export function assessmentInsight(d: UpData): AIResult {
  const preRes = resultsOf(d, "pre", d.students.map((s) => s.id));
  const weak = masteryOf(d, preRes);
  const checks = stage1Lessons(d).flatMap((l) => {
    const res = d.results.filter((r) => r.assessmentId === `check:${l.id}`);
    return conceptMastery((CHECK_CONCEPTS[l.id] ?? []).map((concept) => ({ concept })), res).map((m) => ({ ...m, lesson: l }));
  }).sort((a, b) => a.pct - b.pct);
  return {
    title: "What students find hardest",
    items: [
      ...weak.slice(0, 3).map((w) => `Pre-assessment: ${w.concept} ${w.pct}% correct (${w.n} answers): expected before teaching; check it improves in the post-assessment.`),
      ...checks.slice(0, 2).map((c) => `After L${c.lesson.number} ${c.lesson.title}: ${c.concept} ${c.pct}% correct in the knowledge check. Consider a clearer example or a PRIMM investigate question on ${c.concept.toLowerCase()}.`),
    ],
    reasoning: "Uses approved assessment results only, grouped by the concept each question tests. Knowledge checks are informal, so they suggest where to look, not final conclusions.",
    evidence: [`${preRes.length} pre-assessment results (approved)`, ...checks.slice(0, 2).map((c) => `${c.n} answers on ${c.concept} after L${c.lesson.number}`)],
  };
}
