import { addDays, DEMO_TODAY, seededRandom } from "@/lib/utils";
import type { ActivityProgress, Pair, PairResponse, AssessmentResult, ClassPace, CheckIn, ClassSession, Consent, Klass, Lesson, LessonResource, LessonVersion, Observation, OnboardingArea, School, Stage, Student, StudentLesson, StudentProgress, Teacher, TrainerOnboarding, TrainingGroup, UpData } from "./types";
import { PLAN_CLASSROOM_BUDDY, PLAN_EMOJI_STORY, PLAN_NAME_BADGE, PLAN_STEP_COUNTER, SESSION_PLANS, SLIDES } from "./content/lessons";
import { STUDENT_CONTENT } from "./content/student";
import { DEFAULT_STRATEGIES, STRATEGIES } from "./content/strategies";
import { FLOW_BALLERINA, FLOWS } from "./content/flows";
import { raiseFollowUps } from "./logic";
import { ID_PREFIX, withIds } from "./content/items";
import { BALLERINA_CONTENT } from "./learn/live/content";
import { eventsLesson, SCENARIO_PART } from "./content/scenario";
import { demoAnswers } from "./content/answers";
import { CHECK_CONCEPTS, labelQuestions } from "./wrapup";
import { seedAssessments } from "./assessments";
import { trainingPlan } from "./content/training";
import { seedAssignments, seedEquipment } from "./programme";

/* Fictional programme data for the School Upskilling prototype. Everything is connected:
   donor → project → school → grade/section → students → sessions → attendance & assessments,
   and curriculum → trainer onboarding → teacher training → check-ins & observations → feedback.
   Demo “today” is DEMO_TODAY (Tue 17 Nov 2026), shared with the rest of the prototype. */

export const TODAY = DEMO_TODAY;
export const STAFF_IDS = { trainer: "u-hiba", rami: "u-rami", karim: "u-karim", curriculum: "u-yasmin", pm: "u-maya", sum: "u-rania", safeguarding: "u-nadine" } as const;

const STAGE_SEQUENCE: { lessonId: string; sessionNo: number }[] = [
  { lessonId: "l-name-badge", sessionNo: 1 },
  { lessonId: "l-emoji-story", sessionNo: 1 },
  { lessonId: "l-step-counter", sessionNo: 1 },
  { lessonId: "l-step-counter", sessionNo: 2 },
  { lessonId: "l-classroom-buddy", sessionNo: 1 },
  { lessonId: "l-classroom-buddy", sessionNo: 2 },
  { lessonId: "l-classroom-buddy", sessionNo: 3 },
];

export { CHECK_CONCEPTS };

const COMPETENCIES: Record<string, string[]> = {
  "l-name-badge": ["ct-1", "ct-2", "ct-8"],
  "l-emoji-story": ["ct-3", "ct-4", "ct-8"],
  "l-step-counter": ["ct-5", "ct-6", "ct-3"],
  "l-classroom-buddy": ["ct-6", "ct-7", "ct-4", "ct-8"],
};

function resourcesFor(id: string, plan: Lesson["plan"]): LessonResource[] {
  const code = plan.activities.flatMap((a) => a.code ?? []);
  return [
    { id: `${id}-r-slides`, label: "Class presentation deck", kind: "slides", audience: "teacher", addedBy: "Yasmin Awad", date: "2026-09-10" },
    { id: `${id}-r-wrap`, label: "Wrap Up Card", kind: "document", audience: "teacher", addedBy: "Yasmin Awad", date: "2026-09-10" },
    ...code.map((c, i): LessonResource => ({ id: `${id}-r-code-${i}`, label: c.label, kind: c.url.includes("youtu") ? "video" : "makecode", url: c.url, audience: "student", addedBy: "Yasmin Awad", date: "2026-09-10" })),
    { id: `${id}-r-train`, label: "Teacher training notes for this lesson", kind: "document", audience: "trainer", addedBy: "Rania Mattar", date: "2026-09-18" },
  ];
}

function lesson(id: string, number: number, title: string, partId: string, sessions: number, focus: string, concepts: string[], hardware: string[], plan: Lesson["plan"], history: LessonVersion[], extra: Partial<Lesson> = {}): Lesson {
  const latest = history[history.length - 1];
  const student: Lesson["student"] = JSON.parse(JSON.stringify({ en: withIds(STUDENT_CONTENT.en[id], ID_PREFIX[id] ?? id), ar: STUDENT_CONTENT.ar[id], fr: STUDENT_CONTENT.fr[id] }));
  labelQuestions(id, student);
  return {
    id, number, title, partId, stageId: "stage-1", sessions, focus, concepts, competencies: COMPETENCIES[id], hardware, plan,
    sessionPlan: SESSION_PLANS[id], slides: SLIDES[id],
    status: "published", version: latest.version, updatedAt: latest.date,
    student,
    translations: { ar: "published", fr: "published" },
    checkEnabled: true, reflectEnabled: true,
    strategies: DEFAULT_STRATEGIES[id], strategyContent: STRATEGIES[id],
    resources: resourcesFor(id, plan), history, source: "Tech Sprouts lesson plan",
    flow: FLOWS[id],
    ...extra,
  };
}

/** Classes taking part in the Dancing Ballerina (Scratch live coding) pilot. */
export const PILOT_CLASSES = ["cls-ch-6A", "cls-ch-6B"];

const FIRST_F = ["Lea", "Maya", "Nour", "Jana", "Sara", "Yara", "Lara", "Rita", "Zeina", "Mira", "Dima", "Rana", "Aya", "Nadine", "Layal", "Hiba", "Celine", "Farah"];
const FIRST_M = ["Karim", "Ali", "Hadi", "Omar", "Rayan", "Adam", "Elie", "Hassan", "Fadi", "Tarek", "Sami", "Jad", "Ziad", "Joe", "Majd", "Rami", "Bilal", "Wael"];
const LAST = ["Haddad", "Khoury", "Saleh", "Fares", "Nasr", "Aoun", "Daher", "Rizk", "Mansour", "Itani", "Saab", "Hamdan", "Chami", "Kassab", "Merhi", "Sleiman", "Zein", "Halabi", "Masri", "Hijazi"];
const GUARDIAN = ["Samir", "Mona", "Ghassan", "Rola", "Nabil", "Hala", "Walid", "Souad", "Ibrahim", "Najwa", "Khaled", "Amal"];
const ACCOMMODATIONS = [
  { documented: "Uses hearing aids (documented by the school).", recommendations: ["Seat near the front", "Face the class when giving instructions", "Write key instructions on the board"] },
  { documented: "Diagnosed dyslexia (assessment on file with the school).", recommendations: ["Read on-screen instructions aloud", "Allow extra time for written tasks", "Offer the Arabic or audio version of instructions"] },
  { documented: "Low vision (documented by the family and school).", recommendations: ["Enlarged printouts", "Use screen zoom in MakeCode", "Pair with a peer for wiring tasks"] },
];

export function buildUpSeed(): UpData {
  const rand = seededRandom(2627);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  /* ---------- Curriculum ---------- */
  const lessons: Lesson[] = [
    lesson("l-name-badge", 1, "Name Badge", "part-1", 1, "Introduction to Micro:bit and basic concepts", ["Input", "Processor", "Output", "Sequencing"], ["micro:bit"], PLAN_NAME_BADGE, [
      { version: "1.0", date: "2026-08-28", by: "Yasmin Awad", summary: "First version from the Tech Sprouts lesson plan", status: "published", reviewer: "Rania Mattar" },
      { version: "1.1", date: "2026-09-20", by: "Yasmin Awad", summary: "Arabic student content reviewed by a native speaker", status: "published", reviewer: "Rania Mattar" },
      { version: "1.2", date: "2026-10-02", by: "Yasmin Awad", summary: "Arabic micro:bit parts diagram added (teacher feedback from Hadi Merhi)", status: "published", reviewer: "Rania Mattar" },
    ], { portal: { path: "/learn-next/name-badge", environment: "MakeCode + micro:bit", format: "Six-stage lesson" } }),
    lesson("l-emoji-story", 2, "Emoji Story!", "part-1", 1, "Events, loops, and interactive storytelling", ["Events", "Loops", "Input / output"], ["micro:bit"], PLAN_EMOJI_STORY, [
      { version: "1.0", date: "2026-09-10", by: "Yasmin Awad", summary: "First version from the Tech Sprouts lesson plan", status: "published", reviewer: "Rania Mattar" },
    ], { portal: { path: "/learn-next/lesson/l-emoji-story", environment: "MakeCode + micro:bit", format: "Story lesson" } }),
    lesson("l-step-counter", 3, "Step Counter", "part-1", 2, "Variables and accelerometer", ["Variables", "Accelerometer", "Events"], ["micro:bit"], PLAN_STEP_COUNTER, [
      { version: "1.0", date: "2026-09-10", by: "Yasmin Awad", summary: "First version from the Tech Sprouts lesson plan, split into 2 sessions", status: "published", reviewer: "Rania Mattar" },
    ], { portal: { path: "/learn-next/lesson/l-step-counter", environment: "MakeCode + micro:bit", format: "Two-session project" } }),
    lesson("l-classroom-buddy", 4, "Classroom Buddy", "part-2", 3, "Agritech Kit, sensors, conditionals, and practical applications", ["Sensors", "Conditionals", "Actuators", "Loops", "Variables"], ["micro:bit", "IoT:bit", "DHT11", "OLED", "Rainbow LED", "Servo"], PLAN_CLASSROOM_BUDDY, [
      { version: "1.0", date: "2026-09-10", by: "Yasmin Awad", summary: "First version from the Tech Sprouts lesson plan", status: "published", reviewer: "Rania Mattar" },
      { version: "1.1-draft", date: "2026-11-12", by: "Yasmin Awad", summary: "Split into 3 sessions following Activities 1–3; PRIMM on conditionals; pair roles for wiring; French drafted with AI", status: "in_review" },
    ], {
      // The published v1.0 stays live for classes; v1.1-draft is waiting for the readiness review.
      version: "1.0",
      // French exists only as an unreviewed AI draft: students see English until the Curriculum Manager approves it.
      translations: { ar: "published", fr: "ai_draft" },
      portal: { path: "/learn-next/lesson/l-classroom-buddy", environment: "MakeCode + Agritech kit", format: "Three-session build" },
    }),
  ];
  // A lesson being created for Stage 2 in the studio: shows the authoring flow from an early draft
  const draftStudent: StudentLesson = {
    title: "Weather Station", tagline: "Draft: log temperature and humidity across a school day.",
    discover: { hook: "Is our classroom the same temperature all day?", story: [{ emoji: "🌡️", text: "Morning: the room is cool." }, { emoji: "☀️", text: "Midday: the sun shines through the window." }], question: "How could a micro:bit help us find out?" },
    understand: { concepts: [{ name: "Data logging", idea: "Recording a measurement again and again over time.", example: "Writing the temperature every 10 minutes." }], interactives: ["accelerometer"] },
    build: { project: "Weather Station (draft)", intro: "Steps to be written.", steps: [], links: [] },
  };
  lessons.push({
    id: "l-s2-weather", number: 1, title: "Weather Station", partId: "part-s2-1", stageId: "stage-2", sessions: 2,
    focus: "Data logging with sensors (draft)", concepts: ["Data logging", "Sensors", "Variables"], competencies: ["ct-5", "ct-6"], hardware: ["micro:bit", "IoT:bit", "DHT11"],
    plan: { overview: "Draft: students log temperature and humidity across a school day and look for patterns. Builds on Classroom Buddy (Stage 1, Lesson 4).", outcomes: ["Explain what data logging is (draft)", "Record sensor readings at regular intervals (draft)"], materials: ["Micro:bit", "IoT:bit", "DHT11 sensor"], warmUp: { title: "Warm up", items: [] }, activities: [], wrapUp: { title: "Wrap up", items: [] } },
    sessionPlan: [], slides: [], status: "draft", version: "0.1", updatedAt: "2026-11-14",
    student: { en: draftStudent }, translations: { ar: "missing", fr: "missing" },
    checkEnabled: false, reflectEnabled: false, strategies: ["explore"], strategyContent: { rationale: {} }, resources: [],
    history: [{ version: "0.1", date: "2026-11-14", by: "Yasmin Awad", summary: "Draft created in the studio", status: "draft" }], source: "Created in studio",
  });

  // Pilot: Dancing Ballerina, the Scratch classroom live-coding prototype. A draft with no approved plan yet:
  // its teaching plan is built from the lesson flow so the plan, the flow and the student lesson say the same thing.
  const blStages = [...new Set(FLOW_BALLERINA.map((f) => f.stage))];
  const blBlock = (st: string) => ({ title: st, items: FLOW_BALLERINA.filter((f) => f.stage === st).map((f) => `${f.title}: ${f.teacher}`) });
  lessons.push({
    id: "l-ballerina", number: 1, title: "Dancing Ballerina", partId: "part-pilot-1", stageId: "stage-pilot", sessions: 1,
    focus: "Classroom live coding in Scratch: events, motion, costumes and a forever loop (draft)", concepts: ["Events", "Motion", "Costumes", "Loops"], competencies: [], hardware: ["Laptops or tablets with Scratch"],
    plan: {
      overview: "Draft: the teacher live-codes a dancing ballerina in Scratch while students follow along on their own devices, then make the dance their own. Built for the classroom live-coding prototype; no approved teaching plan exists yet.",
      outcomes: ["Start a script with the green flag", "Make a sprite move", "Animate with costumes", "Repeat with a forever loop"],
      materials: ["Laptops or tablets", "Scratch editor (scratch.mit.edu)", "Projector and screen"],
      warmUp: blBlock(blStages[0]), activities: blStages.slice(1, -1).map(blBlock), wrapUp: blBlock(blStages[blStages.length - 1]),
    },
    // Released as v0.1 for the pilot classes only (PILOT_CLASSES): students receive published versions, never a
    // working draft. Still a draft plan: the stage is in development and the history says so.
    sessionPlan: [], slides: [], status: "published", version: "0.1", updatedAt: "2026-11-10",
    student: { en: {
      title: "Dancing Ballerina", tagline: "Follow your teacher and bring a ballerina to life with code.",
      discover: { hook: "What makes a drawing look like it's dancing?", story: [{ emoji: "🩰", text: "A ballerina is waiting on the Scratch stage." }, { emoji: "🏁", text: "With your teacher, you'll give her a script so she starts, moves and keeps dancing." }], question: "What makes her look like she's dancing?" },
      understand: { concepts: [{ name: "Event", idea: "The green flag starts the script.", example: "when green flag clicked" }, { name: "Costume", idea: "A costume is one pose. Changing costumes makes an animation.", example: "next costume" }, { name: "Loop", idea: "A forever loop repeats the dance.", example: "forever" }], interactives: [] },
      build: { project: "Dancing Ballerina", intro: "Build the same script as your teacher, then make the dance your own.", steps: ["Add when green flag clicked", "Add move 10 steps", "Add next costume and wait 0.5 seconds", "Put the dance in a forever loop", "Change the speed, colour or backdrop"], links: [{ label: "Scratch editor", url: "https://scratch.mit.edu/projects/editor/", kind: "scratch" }] },
    } },
    translations: { ar: "missing", fr: "missing" },
    checkEnabled: false, reflectEnabled: true, strategies: ["live", "explore"], strategyContent: { rationale: { live: "The whole lesson is classroom live coding: the teacher builds on the projector while students follow along.", explore: "Students finish by making the dance their own." } },
    resources: [{ id: "l-ballerina-r-scratch", label: "Scratch editor", kind: "document", url: "https://scratch.mit.edu/projects/editor/", audience: "student", addedBy: "Yasmin Awad", date: "2026-11-10" }],
    history: [{ version: "0.1", date: "2026-11-10", by: "Yasmin Awad", summary: "Pilot release for Grade 6A and 6B at Cedar Hill. Drafted from the Scratch live-coding prototype; still needs an approved plan, grades and timings.", status: "published" }],
    source: "Prototype draft", flow: FLOWS["l-ballerina"],
    experience: { runtime: "scratch-live", content: JSON.parse(JSON.stringify(BALLERINA_CONTENT)) },
    portal: { path: "/learn-next/ballerina", environment: "Scratch", format: "Classroom live coding" },
  });

  // The demonstration scenario: a new Grade 6 lesson on events, written in the studio and waiting for review.
  lessons.push(eventsLesson());

  const stage: Stage = {
    id: "stage-1", title: "Stage 1: Introduction to Computational Thinking", sessions: 7, grades: [5, 6], status: "implementing", frameworkId: "fw-cb",
    parts: [{ id: "part-1", title: "Part 1 · Intro to Microbit", kit: "BBC micro:bit" }, { id: "part-2", title: "Part 2 · Intro to Agritech Kit", kit: "IoT:bit + sensors" }, SCENARIO_PART],
    lessonIds: lessons.filter((l) => l.stageId === "stage-1").map((l) => l.id),
  };
  const stage2: Stage = { id: "stage-2", title: "Stage 2: Data & the Environment", sessions: 8, grades: [6, 7], status: "in_development", frameworkId: "fw-cb", parts: [{ id: "part-s2-1", title: "Part 1 · Data logging", kit: "micro:bit + Agritech kit" }], lessonIds: ["l-s2-weather"] };
  const stagePilot: Stage = { id: "stage-pilot", title: "Pilot: Scratch live coding", sessions: 1, grades: [], status: "in_development", frameworkId: "fw-cb", parts: [{ id: "part-pilot-1", title: "Pilot · Classroom live coding", kit: "Scratch" }], lessonIds: ["l-ballerina"], pilot: true };

  /* ---------- Donors, projects, schools ---------- */
  const schools: School[] = [
    { id: "sch-ch", name: "Cedar Hill Public School", nameAr: "مدرسة سيدار هيل الرسمية", area: "Beirut", principal: "Mrs. Hala Nassar", phone: "+961 1 000 101", scheduleApproved: true, projectId: "prj-ts", trainerId: STAFF_IDS.trainer, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum,
      issues: [{ id: "is-1", text: "Only 12 of the 24 lab laptops have working USB ports: pairs share devices for downloading.", status: "open", date: "2026-10-21", owner: "Maya Saleh" }] },
    { id: "sch-aa", name: "Al-Amal Intermediate School", nameAr: "متوسطة الأمل", area: "Tripoli", principal: "Mr. Bilal Kabbara", phone: "+961 6 000 202", scheduleApproved: true, projectId: "prj-ts", trainerId: STAFF_IDS.trainer, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum,
      issues: [{ id: "is-2", text: "Unreliable Wi-Fi: MakeCode extensions for Lesson 4 cannot be loaded in class.", status: "open", date: "2026-11-10", owner: "Maya Saleh" }, { id: "is-3", text: "ICT room double-booked on Mondays in October.", status: "resolved", date: "2026-10-12", owner: "Maya Saleh" }] },
    { id: "sch-rs", name: "Riverside Public School", nameAr: "مدرسة ريفرسايد الرسمية", area: "Saida", principal: "Mrs. Samar Bizri", phone: "+961 7 000 303", scheduleApproved: true, projectId: "prj-ts", trainerId: STAFF_IDS.rami, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum,
      issues: [{ id: "is-4", text: "No projector in the library on Wednesdays: teacher uses printed slides.", status: "open", date: "2026-11-04", owner: "Maya Saleh" }] },
    { id: "sch-mv", name: "Mountain View Official School", nameAr: "مدرسة ماونتن فيو الرسمية", area: "Aley", principal: "Mr. Walid Abou Chakra", phone: "+961 5 000 404", scheduleApproved: false, projectId: "prj-bf", trainerId: STAFF_IDS.karim, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum,
      issues: [{ id: "is-5", text: "Schedule not yet approved: principal back from leave on 20 Nov.", status: "open", date: "2026-11-12", owner: "Maya Saleh" }] },
  ];

  const teachers: Teacher[] = [
    { id: "t-rima", name: "Rima Khalil", schoolId: "sch-ch", experience: "beginner", groupId: "grp-a", email: "rima.k@school.example", joined: "2026-09-15" },
    { id: "t-sami", name: "Sami Fares", schoolId: "sch-ch", experience: "beginner", groupId: "grp-a", email: "sami.f@school.example", joined: "2026-09-15" },
    { id: "t-hadi", name: "Hadi Merhi", schoolId: "sch-aa", experience: "beginner", groupId: "grp-a", email: "hadi.m@school.example", joined: "2026-09-15" },
    { id: "t-lina", name: "Lina Chamoun", schoolId: "sch-aa", experience: "beginner", groupId: "grp-a", email: "lina.c@school.example", joined: "2026-09-15" },
    { id: "t-mona", name: "Mona Aoun", schoolId: "sch-rs", experience: "beginner", groupId: "grp-r", email: "mona.a@school.example", joined: "2026-09-22" },
    { id: "t-george", name: "Georges Haddad", schoolId: "sch-rs", experience: "some", groupId: "grp-r", email: "georges.h@school.example", joined: "2026-09-22" },
    { id: "t-nadia", name: "Nadia Saab", schoolId: "sch-mv", experience: "experienced", groupId: "grp-b", email: "nadia.s@school.example", joined: "2026-10-05" },
    { id: "t-omar", name: "Omar Itani", schoolId: "sch-mv", experience: "some", groupId: "grp-b", email: "omar.i@school.example", joined: "2026-10-05" },
  ];

  // [id, school, grade, section, teacher, weekday, time, room, firstSession, missed dates, size]
  const classDefs: [string, string, number, string, string, string, string, string, string, string[], number][] = [
    ["cls-ch-6A", "sch-ch", 6, "A", "t-rima", "Tuesday", "08:00", "Computer lab", "2026-10-20", [], 24],
    ["cls-ch-6B", "sch-ch", 6, "B", "t-rima", "Tuesday", "09:45", "Computer lab", "2026-10-20", ["2026-11-03"], 23],
    ["cls-ch-5A", "sch-ch", 5, "A", "t-sami", "Wednesday", "10:00", "Room 12", "2026-10-21", [], 22],
    ["cls-aa-5A", "sch-aa", 5, "A", "t-hadi", "Monday", "08:30", "ICT room", "2026-10-19", [], 26],
    ["cls-aa-5B", "sch-aa", 5, "B", "t-hadi", "Monday", "10:15", "ICT room", "2026-10-19", [], 25],
    ["cls-aa-6A", "sch-aa", 6, "A", "t-lina", "Thursday", "09:00", "ICT room", "2026-10-22", ["2026-11-05"], 24],
    ["cls-rs-6A", "sch-rs", 6, "A", "t-mona", "Wednesday", "08:00", "Library", "2026-10-28", [], 21],
    ["cls-rs-5A", "sch-rs", 5, "A", "t-george", "Thursday", "10:00", "Lab 2", "2026-10-29", [], 23],
    ["cls-rs-5B", "sch-rs", 5, "B", "t-george", "Friday", "08:30", "Lab 2", "2026-10-30", [], 22],
    ["cls-mv-6A", "sch-mv", 6, "A", "t-nadia", "Tuesday", "11:00", "Science lab", "2026-11-24", [], 20],
    ["cls-mv-5A", "sch-mv", 5, "A", "t-omar", "Wednesday", "11:00", "Science lab", "2026-11-25", [], 21],
  ];
  // Students with more absences (to show the follow-up workflow with realistic numbers)
  const frequentAbsence: Record<string, number> = { "cls-ch-6B-s04": 0.6, "cls-aa-5A-s11": 0.45, "cls-rs-5A-s06": 0.5, "cls-ch-6A-s09": 0.4 };

  const classes: Klass[] = [];
  const students: Student[] = [];
  const sessions: ClassSession[] = [];
  const progress: StudentProgress[] = [];
  const results: AssessmentResult[] = [];
  const langs = ["ar", "ar", "ar", "en", "fr", "ar", "en", "fr"] as const;
  let code = 1;

  const consent = (): Consent => { const r = rand(); return r < 0.8 ? "granted" : r < 0.9 ? "pending" : "not_granted"; };

  for (const [id, schoolId, grade, section, teacherId, day, time, room, first, missed, size] of classDefs) {
    const studentIds: string[] = [];
    const school = schools.find((s) => s.id === schoolId)!;
    for (let i = 0; i < size; i++) {
      const sid = `${id}-s${String(i + 1).padStart(2, "0")}`;
      const isLea = id === "cls-ch-6A" && i === 0;
      const gender: "F" | "M" = isLea ? "F" : rand() < 0.5 ? "F" : "M";
      const last = isLea ? "Haddad" : pick(LAST);
      let name = isLea ? "Lea Haddad" : `${pick(gender === "F" ? FIRST_F : FIRST_M)} ${last}`;
      // Two children with the same full name in one class make pair cards ambiguous; change the surname
      // without drawing from the random sequence, so the rest of the seed stays as it was.
      for (let k = 1; students.some((x) => x.classId === id && x.name === name); k++) name = `${name.split(" ")[0]} ${LAST[(LAST.indexOf(last) + k) % LAST.length]}`;
      const nat = rand();
      const acc = !isLea && rand() < 0.03 ? pick(ACCOMMODATIONS) : undefined;
      students.push({
        id: sid, code: `CB-26-${String(code++).padStart(4, "0")}`, name, classId: id, lang: isLea ? "en" : langs[(i + grade) % langs.length],
        gender, nationality: nat < 0.7 ? "Lebanese" : nat < 0.92 ? "Syrian" : nat < 0.98 ? "Palestinian" : "Iraqi",
        birthYear: 2026 - grade - 6 + (rand() < 0.25 ? -1 : 0),
        guardian: { name: `${pick(GUARDIAN)} ${last}`, phone: `+961 7${Math.floor(rand() * 9)} ${String(Math.floor(rand() * 900) + 100)} ${String(Math.floor(rand() * 900) + 100)}` },
        consent: { photos: consent(), videos: consent(), projectMedia: rand() < 0.9 ? "granted" : "pending", quotes: rand() < 0.7 ? "granted" : rand() < 0.5 ? "pending" : "not_granted", updated: "2026-10-12" },
        ...(acc ? { accommodation: { ...acc, source: "School record, October 2026" } } : {}),
        supportRecords: [],
      });
      studentIds.push(sid);
    }
    let step = 0;
    for (let w = 0; w < 9 && step < STAGE_SEQUENCE.length; w++) {
      const date = addDays(first, w * 7);
      const isMissed = missed.includes(date);
      const seq = STAGE_SEQUENCE[step];
      const past = date < TODAY;
      const s: ClassSession = {
        id: `ses-${id}-${w + 1}`, classId: id, date, time, lessonId: seq.lessonId, sessionNo: seq.sessionNo,
        status: isMissed ? "missed" : past ? "delivered" : "planned",
        enteredBy: school.scheduleApproved ? (w % 2 ? STAFF_IDS.pm : school.trainerId) : STAFF_IDS.pm,
        approvedBySchool: school.scheduleApproved,
      };
      if (isMissed) s.teacherNote = "School assembly; session moved to the end of the stage.";
      // Two recent sessions still need attendance recorded by their teacher
      if (s.status === "delivered" && !(id === "cls-aa-5B" && date === "2026-11-16") && !(id === "cls-rs-5B" && date === "2026-11-13")) {
        s.attendance = Object.fromEntries(studentIds.map((sid): [string, "P" | "A"] => [sid, rand() < (frequentAbsence[sid] ?? 0.05) ? "A" : "P"]));
      }
      sessions.push(s);
      if (!isMissed) step++;
    }
    const delivered = sessions.filter((s) => s.classId === id && s.status === "delivered");
    const lastLesson = delivered.at(-1)?.lessonId;
    const today = sessions.find((s) => s.classId === id && s.date === TODAY);
    classes.push({ id, schoolId, grade, section, teacherId, studentIds, day, time, room, openLessonId: today?.lessonId ?? lastLesson, stageId: "stage-1", ...(PILOT_CLASSES.includes(id) ? { extraStageIds: ["stage-pilot"] } : {}) });

    // Pre-assessment in the first session; lesson progress and knowledge checks for lessons already taught
    const firstSession = delivered[0];
    if (firstSession) for (const sid of studentIds) {
      const p = [0.62, 0.66, 0.48, 0.42, 0.36, 0.22, 0.3, 0.18];
      results.push({ assessmentId: grade === 5 ? "as-pre-5" : "as-pre", studentId: sid, date: firstSession.date, byQuestion: p.map((x) => rand() < x + (grade === 6 ? 0.06 : 0)) });
    }
    const taught = [...new Set(delivered.map((s) => s.lessonId))];
    for (const sid of studentIds) {
      for (const lid of taught) {
        const r = rand();
        const lessonDone = delivered.filter((s) => s.lessonId === lid).length >= lessons.find((l) => l.id === lid)!.sessions;
        if (!lessonDone) { progress.push({ studentId: sid, lessonId: lid, stage: r < 0.5 ? "understand" : "build" }); continue; }
        if (r < 0.1) { progress.push({ studentId: sid, lessonId: lid, stage: "build" }); continue; }
        const n = CHECK_CONCEPTS[lid].length;
        // Variables (L3 Q2) and Loops (L2 Q2) are missed more often than other questions
        const hard = lid === "l-step-counter" || lid === "l-emoji-story" ? 1 : -1;
        const byQuestion = Array.from({ length: n }, (_, q) => rand() > (q === hard ? 0.42 : 0.12));
        progress.push({ studentId: sid, lessonId: lid, stage: "done", checkScore: byQuestion.filter(Boolean).length });
        results.push({ assessmentId: `check:${lid}`, studentId: sid, date: delivered.filter((s) => s.lessonId === lid).at(-1)!.date, byQuestion });
      }
    }
  }
  // Lea (student persona) has finished Lessons 1–3
  for (const p of progress) if (p.studentId === "cls-ch-6A-s01") { p.stage = "done"; p.checkScore = CHECK_CONCEPTS[p.lessonId].length; }
  /* Activity-level progress (shared by the Student and Teacher Portals) for Rima Khalil's two classes.
     Lessons already taught are mostly complete; today's session is under way at the class pace.
     Lea (the student persona) has finished Emoji Story! and Step Counter (as her lesson records above say);
     Name Badge and Classroom Buddy start empty: her progress there is what the demo writes. */
  const activityProgress: ActivityProgress[] = [];
  const classPace: ClassPace[] = [];
  const prand = seededRandom(4711); // own sequence, so the rest of the seed is unchanged
  const PACE: Record<string, string> = { "cls-ch-6A": "cb-read", "cls-ch-6B": "sc-build" };
  for (const k of classes.filter((c) => PACE[c.id])) {
    const today = sessions.find((s) => s.classId === k.id && s.date === TODAY);
    const delivered = sessions.filter((s) => s.classId === k.id && s.status === "delivered");
    const stamp = (date: string) => `${date}T${k.time}:00`;
    for (const lid of [...new Set([...delivered.map((s) => s.lessonId), ...(today ? [today.lessonId] : [])])]) {
      const flow = lessons.find((l) => l.id === lid)?.flow ?? [];
      const doneSessions = delivered.filter((s) => s.lessonId === lid).map((s) => s.sessionNo);
      const paceIdx = today?.lessonId === lid ? flow.findIndex((a) => a.id === PACE[k.id]) : -1;
      if (paceIdx >= 0) classPace.push({ classId: k.id, lessonId: lid, activityId: PACE[k.id], at: stamp(TODAY) });
      for (const sid of k.studentIds) {
        if (sid === "cls-ch-6A-s01") {
          if (lid === "l-emoji-story" || lid === "l-step-counter") flow.forEach((a) => {
            const d = delivered.find((s) => s.lessonId === lid && s.sessionNo === (a.session ?? 1))?.date ?? TODAY;
            activityProgress.push({ studentId: sid, lessonId: lid, activityId: a.id, status: "completed", at: stamp(d) });
          });
          continue;
        }
        const slow = prand() < 0.12;
        flow.forEach((a, i) => {
          const sess = a.session ?? 1;
          const optional = a.kind === "challenge";
          const r = prand();
          let status: ActivityProgress["status"] | null = null;
          let date = TODAY;
          if (doneSessions.includes(sess)) {
            date = delivered.find((s) => s.lessonId === lid && s.sessionNo === sess)!.date;
            status = optional ? (r < 0.45 ? "completed" : r < 0.8 ? "skipped" : null) : slow && a.mode === "independent" ? (r < 0.5 ? "started" : null) : "completed";
          } else if (paceIdx >= 0 && sess === (flow[paceIdx].session ?? 1)) {
            if (i < paceIdx) status = slow && r < 0.5 ? "started" : "completed";
            else if (i === paceIdx) status = r < 0.12 ? "needs_help" : r < 0.55 ? "started" : r < 0.9 ? "completed" : null;
            else if (i === paceIdx + 1 && !slow && r < 0.2) status = "started";
          }
          if (!status) return;
          const assisted = status === "needs_help" || (status !== "skipped" && prand() < (a.mode === "teacher" ? 0.03 : 0.18));
          activityProgress.push({ studentId: sid, lessonId: lid, activityId: a.id, status, ...(assisted ? { assisted: true } : {}), at: stamp(date) });
        });
      }
    }
  }
  const reflections = ["I liked that the micro:bit counted my steps. I was surprised it missed some small steps.", "Variables are like a box with a name. Steps was 0 then it grew.", "Coding with my friend was fun, we swapped every 5 minutes.", "I didn’t understand why we set steps to 0 at the start.", "My emoji story had a loop, the heart flashed 4 times!"];
  progress.filter((p) => p.stage === "done").slice(0, 60).forEach((p, i) => { if (i % 9 === 0) p.reflection = reflections[(i / 9) % reflections.length]; });

  /* ---------- Pairs: in Rima Khalil's classes students share one laptop per pair ----------
     Pairs were formed in roster order on 6 Oct. In 6A two pairs were re-formed on 10 Nov; the earlier pairs are
     kept (ended) so the work they did stays theirs. Progress records become pair records: the Student Portal
     records the pair at the device, never one member. (Mock demo data.) */
  const pairs: Pair[] = [];
  for (const k of classes.filter((c) => c.teacherId === "t-rima")) {
    const ids = k.studentIds;
    for (let i = 0, n = 1; i < ids.length; i += 2, n++) {
      const group = ids.length - i === 3 ? ids.slice(i, i + 3) : ids.slice(i, i + 2);
      pairs.push({ id: `pair-${k.id}-${n}`, classId: k.id, studentIds: group, from: "2026-10-06", by: "Rima Khalil" });
      if (group.length === 3) break;
    }
  }
  const CHANGE = "2026-11-10";
  const p5 = pairs.find((p) => p.id === "pair-cls-ch-6A-5"), p6 = pairs.find((p) => p.id === "pair-cls-ch-6A-6");
  if (p5 && p6) {
    p5.endedAt = CHANGE; p6.endedAt = CHANGE;
    pairs.push({ id: "pair-cls-ch-6A-5b", classId: "cls-ch-6A", studentIds: [p5.studentIds[0], p6.studentIds[0]], from: CHANGE, by: "Rima Khalil" });
    pairs.push({ id: "pair-cls-ch-6A-6b", classId: "cls-ch-6A", studentIds: [p5.studentIds[1], p6.studentIds[1]], from: CHANGE, by: "Rima Khalil" });
  }
  const pairAt = (sid: string, date: string) => pairs.find((p) => p.studentIds.includes(sid) && p.from <= date && (!p.endedAt || p.endedAt > date));
  const paired = new Set(pairs.map((p) => p.classId));
  // One record per pair: the first member's records stand for the pair (Lea's, in Lea's pair).
  const pairRecords: ActivityProgress[] = [];
  for (const r of activityProgress) {
    const k = classes.find((c) => c.studentIds.includes(r.studentId));
    if (!k || !paired.has(k.id)) { pairRecords.push(r); continue; }
    const p = pairAt(r.studentId, r.at.slice(0, 10));
    if (!p) continue;
    const rep = p.studentIds.includes("cls-ch-6A-s01") ? "cls-ch-6A-s01" : p.studentIds[0];
    if (r.studentId === rep) pairRecords.push({ ...r, studentId: p.id, pairId: p.id });
  }
  activityProgress.length = 0;
  activityProgress.push(...pairRecords);

  /* ---------- Answers from the Emoji Story! wrap-up in 6A (programming events and loops) ----------
     Mock demo answers to the lesson's own predict, knowledge-check and reflection questions. Several pairs
     answered that pressing button A is a "Loop" rather than an "Event"; one pair sent no check answers. */
  const responses: PairResponse[] = [];
  const es = lessons.find((l) => l.id === "l-emoji-story")!;
  const esC = es.student.en!;
  const esDate = sessions.find((x) => x.classId === "cls-ch-6A" && x.lessonId === "l-emoji-story" && x.status === "delivered")?.date ?? "2026-10-27";
  const esPairs = pairs.filter((p) => p.classId === "cls-ch-6A" && p.from <= esDate && (!p.endedAt || p.endedAt > esDate));
  const at = (n: number) => `${esDate}T08:${String(20 + n).padStart(2, "0")}:00`;
  type Plan = { predict?: number; c0?: number; c1?: number; fixed?: boolean; reflect?: string; review?: "understood" | "partly" | "unclear" };
  const ANS: Plan[] = [
    { predict: 1, c0: 0, c1: 0, reflect: "My emoji story had a loop, the heart flashed 4 times! Pressing A is the event that starts it.", review: "understood" },
    { predict: 1, c0: 1, c1: 0, reflect: "We learned loops. The hard part was downloading to the micro:bit." },
    { predict: 0, c0: 0, c1: 0, fixed: true, reflect: "Events and loops. A traffic light uses loops." },
    { predict: 1, c0: 1, c1: 1, reflect: "The event is the loop that repeats the story." },
    { predict: 1, c0: 0, c1: 0, reflect: "We made a story about our cat. The pause was too fast, we changed 100 to 500.", review: "understood" },
    { predict: 1, c0: 0, c1: 0 },
    { predict: 0, c0: 0, c1: 0, reflect: "I don't know.", review: "unclear" },
    { predict: 1, c0: 1, c1: 0, reflect: "The button is a loop because you can press it again and again." },
    { predict: 1, c0: 2, c1: 0, reflect: "When you press A the story starts. That is an event. Loops repeat.", review: "partly" },
    { predict: 1 },
    { predict: 1, c0: 1, c1: 0, reflect: "A doorbell is an event." },
    { predict: 1, c0: 0, c1: 0, reflect: "Events start the code. Loops save time because we don't copy the blocks." },
  ];
  const flowOf = (key: string) => (es.flow ?? []).find((a) => a.screens?.some((x) => x.kind === key))?.id ?? "es-wrap";
  esPairs.forEach((p, i) => {
    const plan = ANS[i % ANS.length];
    const base = { learnerId: p.id, pairId: p.id, present: p.studentIds, classId: "cls-ch-6A", lessonId: es.id, version: es.version, sync: "synced" as const };
    const choice = (key: string, q: { q: string; options: string[]; answer: number; explain: string; concept?: string }, pick: number, n: number, fixed?: boolean) => responses.push({
      ...base, id: `resp-${p.id}-${key}`, activityId: flowOf(key.startsWith("check") ? "check" : key), itemKey: key, kind: "choice", question: q.q, options: q.options,
      answer: fixed ? q.options[q.answer] : q.options[pick], correct: pick === q.answer, ...(fixed && pick !== q.answer ? { fixedLater: true } : {}),
      correctAnswer: q.options[q.answer], explain: q.explain, ...(q.concept ? { concept: q.concept } : {}), tries: fixed && pick !== q.answer ? 2 : 1, at: at(n),
    });
    if (plan.predict !== undefined && esC.understand.predict) choice("predict", esC.understand.predict, plan.predict, 0, plan.fixed);
    if (plan.c0 !== undefined && esC.check?.[0]) choice("check.0", esC.check[0], plan.c0, 30);
    if (plan.c1 !== undefined && esC.check?.[1]) choice("check.1", esC.check[1], plan.c1, 31);
    if (plan.reflect) responses.push({
      ...base, id: `resp-${p.id}-reflect`, activityId: flowOf("reflect"), itemKey: "reflect", kind: "text", question: (esC.reflect ?? []).join(" · "), answer: plan.reflect, tries: 1, at: at(35),
      ...(plan.review ? { review: { state: plan.review, by: "Rima Khalil", at: `${esDate}T15:00:00` } } : {}),
    });
    // Every pair reached the wrap-up (the answers above are what they sent).
    if (!activityProgress.some((r) => r.studentId === p.id && r.lessonId === es.id && r.activityId === "es-wrap")) activityProgress.push({ studentId: p.id, pairId: p.id, lessonId: es.id, activityId: "es-wrap", status: "completed", at: at(36) });
  });

  responses.push(...demoAnswers({ lessons, classes, pairs, sessions }));

  /* ---------- Versions: each published lesson has a release; classes teach the version they started ---------- */
  for (const l of lessons.filter((x) => x.status === "published")) {
    const { title, focus, plan, flow, student, checkEnabled, reflectEnabled, sessionPlan, slides, resources, strategies, strategyContent, planning, experience } = l;
    l.releases = [{ version: l.version, date: l.updatedAt, by: "Yasmin Awad", snapshot: JSON.parse(JSON.stringify({ title, focus, plan, flow, student, checkEnabled, reflectEnabled, sessionPlan, slides, resources, strategies, strategyContent, planning, experience })) }];
  }
  // The pilot classes are assigned the pilot release.
  for (const k of classes.filter((c) => c.extraStageIds?.includes("stage-pilot"))) (k.lessonVersions ??= {})["l-ballerina"] = "0.1";
  for (const k of classes) {
    const started = new Set(sessions.filter((x) => x.classId === k.id && (x.status === "delivered" || x.date === TODAY)).map((x) => x.lessonId));
    for (const lid of started) { const l = lessons.find((x) => x.id === lid); if (l?.releases?.length) (k.lessonVersions ??= {})[lid] = l.version; }
  }

  /* ---------- Assessments ---------- */
  const assessments = seedAssessments();
  // Lea and Lara were in another activity that day: their pre-assessment is still to do, and Rima has opened it for 6A.
  const late = ["cls-ch-6A-s01", "cls-ch-6A-s02"];
  results.splice(0, results.length, ...results.filter((r) => !(r.assessmentId === "as-pre" && late.includes(r.studentId))));
  classes.find((k) => k.id === "cls-ch-6A")!.openAssessmentId = "as-pre";

  /* ---------- Trainers, onboarding, supervision ---------- */
  const onboardingAreas: OnboardingArea[] = [
    { id: "oa-1", title: "Understanding the CodeBrave curriculum", description: "Stage 1 structure, the four lessons and how sessions are split.", resources: ["Stage 1 lesson plans", "Curriculum overview deck"] },
    { id: "oa-2", title: "Learning outcomes and concepts", description: "Input/output, sequencing, events, loops, variables, sensors and conditionals at Grade 5–6 level.", resources: ["Concept glossary (EN/AR/FR)"] },
    { id: "oa-3", title: "The teaching strategy: Discover → Understand → Build", description: "How students meet the story, explore the concept, then build.", resources: ["Student lesson previews", "Teaching approach guide"] },
    { id: "oa-4", title: "Facilitating PRIMM activities", description: "Predict, Run, Investigate, Modify, Make: how teachers keep the prediction step before running.", resources: ["PRIMM facilitation guide", "Video: PRIMM in a Grade 6 class"] },
    { id: "oa-5", title: "Facilitating pair programming", description: "Driver/navigator roles, switching and classroom routines.", resources: ["Pair programming role cards"] },
    { id: "oa-6", title: "Live-coding demonstrations", description: "Thinking aloud, planned mistakes, asking students to predict the next step.", resources: ["Live-coding scripts for Lessons 2–3"] },
    { id: "oa-7", title: "Preparing teacher training outlines", description: "Planning a training group around experience, hours and start date.", resources: ["Training plan template", "Example plans (Groups A and R)"] },
    { id: "oa-8", title: "Supporting teachers during implementation", description: "Weekly one-to-one check-ins and follow-up actions.", resources: ["Check-in guide"] },
    { id: "oa-9", title: "Conducting classroom observations", description: "Focus areas, evidence, strategy use and confidentiality.", resources: ["Observation form guide", "Paired observation with an experienced trainer"] },
    { id: "oa-10", title: "Providing constructive teacher feedback", description: "Strengths first, one or two improvements, concrete follow-ups.", resources: ["Feedback examples"] },
    { id: "oa-11", title: "Using the platform and its resources", description: "Training plans, check-ins, observations, lesson materials.", resources: ["Platform walkthrough"] },
  ];
  const allDone = (date: string): TrainerOnboarding["items"] => onboardingAreas.map((a) => ({ areaId: a.id, status: "done" as const, reviewedAt: date }));
  const KARIM_DONE = ["oa-1", "oa-2", "oa-3", "oa-5", "oa-11"];
  const KARIM_DOING = ["oa-4", "oa-6", "oa-7"];
  const KARIM_EVIDENCE: Record<string, string> = {
    "oa-5": "Co-facilitated pair programming in Group B catch-up practice.",
    "oa-4": "Observed Hiba facilitating PRIMM; first own attempt on 13 Nov: students ran the code before predicting.",
    "oa-7": "Draft catch-up plan for Group B submitted for review.",
  };
  const onboarding: TrainerOnboarding[] = [
    { trainerId: STAFF_IDS.trainer, assignedAt: "2024-09-02", targetDate: "2024-10-15", items: allDone("2024-10-10"), readiness: "ready", confirmedAt: "2024-10-15", readinessNote: "Ready. Experienced trainer; now mentors new trainers." },
    { trainerId: STAFF_IDS.rami, assignedAt: "2026-08-24", targetDate: "2026-10-09", items: allDone("2026-10-08").map((x) => x.areaId === "oa-4" ? { ...x, evidence: "Ran a PRIMM sequence in his own training group; Investigate questions were short.", reviewNote: "Good. Keep the Investigate step in micro-teaching." } : x), readiness: "ready", confirmedAt: "2026-10-10", readinessNote: "Ready for independent support. Watch: PRIMM Investigate step." },
    { trainerId: STAFF_IDS.karim, assignedAt: "2026-10-26", targetDate: "2026-11-21",
      items: onboardingAreas.map((a) => ({
        areaId: a.id,
        status: KARIM_DONE.includes(a.id) ? "done" as const : KARIM_DOING.includes(a.id) ? "in_progress" as const : "not_started" as const,
        ...(KARIM_DONE.includes(a.id) ? { reviewedAt: "2026-11-10" } : {}),
        ...(KARIM_EVIDENCE[a.id] ? { evidence: KARIM_EVIDENCE[a.id] } : {}),
      })),
      readiness: "onboarding", readinessNote: "Mountain View classes start 24 Nov. Observation and feedback areas still to do." },
  ];

  /* ---------- Training ---------- */
  const groupA = ["t-rima", "t-sami", "t-hadi", "t-lina"];
  const groupR = ["t-mona", "t-george"];
  const groupB = ["t-nadia", "t-omar"];
  const groups: TrainingGroup[] = [
    {
      id: "grp-a", name: "Group A · New to programming", trainerId: STAFF_IDS.trainer, teacherIds: groupA, schoolIds: ["sch-ch", "sch-aa"],
      profile: "Complete beginners: no prior programming experience; mixed confidence with laptops.",
      requiredHours: 12, availableHours: 12, implementationStart: "2026-10-19", planStatus: "approved",
      constraints: ["Sessions 1–10 before classes start on 19 Oct, the last two during the term", "Teachers available after school only (2–5 pm)", "Cedar Hill lab has 12 working laptops: pair work during training"],
      plan: trainingPlan("ts-a", {
        dates: ["2026-09-17", "2026-09-22", "2026-09-24", "2026-09-29", "2026-10-01", "2026-10-05", "2026-10-06", "2026-10-08", "2026-10-12", "2026-10-14", "2026-11-19", "2026-11-24"],
        delivered: 10, teacherIds: groupA, by: "Hiba Sleiman", absent: { 5: ["t-sami"], 10: ["t-lina"] }, caughtUp: { 5: ["t-sami"] }, online: [11],
        notes: { 2: "Good energy. Two teachers needed extra help downloading .hex files.", 5: "Sami absent (exam duty). Did the session with Hiba on 7 Oct.", 8: "Teachers want a one-page sheet for wiring problems." },
      }),
    },
    {
      id: "grp-r", name: "Group R · Riverside, mixed experience", trainerId: STAFF_IDS.rami, teacherIds: groupR, schoolIds: ["sch-rs"],
      profile: "Mona is new to programming; Georges has Scratch experience. Small group, in-school training.",
      requiredHours: 12, availableHours: 12, implementationStart: "2026-10-28", planStatus: "approved",
      constraints: ["Training at Riverside after school", "Projector only available in Lab 2"],
      plan: trainingPlan("ts-r", {
        dates: ["2026-09-30", "2026-10-02", "2026-10-05", "2026-10-07", "2026-10-09", "2026-10-12", "2026-10-14", "2026-10-16", "2026-10-19", "2026-10-21", "2026-10-23", "2026-10-26"],
        delivered: 12, teacherIds: groupR, by: "Rami Daher",
      }),
    },
    {
      id: "grp-b", name: "Group B · Mountain View, some experience", trainerId: STAFF_IDS.karim, teacherIds: groupB, schoolIds: ["sch-mv"],
      profile: "ICT teachers with some Scratch experience; compressed schedule. Sessions 1–9 were given by Hiba Sleiman before Karim joined.",
      requiredHours: 12, availableHours: 12, implementationStart: "2026-11-24", planStatus: "submitted",
      constraints: ["Only afternoons available", "Mountain View teachers travel 40 minutes to training", "Classes start 24 Nov if the school approves the schedule"],
      plan: [
        ...trainingPlan("ts-b", {
          dates: ["2026-10-07", "2026-10-09", "2026-10-13", "2026-10-15", "2026-10-16", "2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-11-04", "2026-11-06", "2026-11-11"],
          delivered: 12, teacherIds: groupB, by: "Hiba Sleiman", absent: { 8: ["t-omar"], 9: ["t-omar"], 12: ["t-omar"] },
          notes: { 8: "Omar absent (family emergency). Catch-up needed before his classes start." },
        }).map((s, i) => (i > 8 ? { ...s, logged: { at: s.date, by: "Karim Nasr" } } : s)),
        { id: "ts-b-13", title: "Catch-up: Agritech kit and teach-back (Omar)", goal: "Omar can wire the kit and lead ten minutes of a lesson.", hours: 3, date: "2026-11-21", mode: "In person", topics: ["Wiring the Agritech kit", "Conditionals with PRIMM", "Ten-minute teach-back"], lessonIds: ["l-classroom-buddy"], slides: "Training decks 8, 9 and 12", status: "planned", notes: "Proposed by Karim. Submitted to the School Upskilling Manager for review." },
      ],
    },
  ];

  /* ---------- Check-ins (weekly, one teacher at a time) ---------- */
  const checkIns: CheckIn[] = [];
  const notesBank: Record<string, { notes: string; concerns?: string[]; wellbeing: CheckIn["wellbeing"]; actions: string[] }[]> = {
    "t-rima": [
      { notes: "First Name Badge lesson went well. Downloading to the micro:bit took 15 minutes with 24 students.", concerns: ["Download time"], wellbeing: "ok", actions: ["Pre-pair USB cables before class", "Show the drag-and-drop download method"] },
      { notes: "Emoji Story: students loved swapping micro:bits. Rima wants more ideas for early finishers.", wellbeing: "good", actions: ["Share the extension ideas from the lesson plan"] },
      { notes: "Step Counter session 1 ran long because of the X-O game; the coding started late.", concerns: ["Timing", "PRIMM: students ran code before predicting"], wellbeing: "stretched", actions: ["Time-box the X-O game to 10 minutes", "Trainer to share a session timing guide"] },
      { notes: "Feeling more confident. Worried about wiring the Agritech kit with 6B, which is a lively class.", concerns: ["Wiring with a lively class"], wellbeing: "ok", actions: ["Prepare kits pre-wired for the first 10 minutes", "Join the 19 Nov training session"] },
    ],
    "t-mona": [
      { notes: "Nervous before the first lesson; we rehearsed the Name Badge together.", concerns: ["Confidence"], wellbeing: "stretched", actions: ["Rehearse the first 15 minutes together"] },
      { notes: "Lesson went better than expected. Students asked many questions she could not answer.", concerns: ["Answering unexpected questions"], wellbeing: "ok", actions: ["It is fine to say “let’s test it and find out”"] },
      { notes: "Skipped the Investigate questions to save time. We talked about why they matter.", concerns: ["PRIMM: Investigate step skipped"], wellbeing: "ok", actions: ["Use two Investigate questions only, on the board"] },
    ],
    "t-hadi": [
      { notes: "Smooth start. Asked for an Arabic diagram of the micro:bit parts for students.", wellbeing: "good", actions: ["Curriculum feedback sent (diagram)"] },
      { notes: "Students guessed the loop output only after running it.", concerns: ["PRIMM: prediction step rushed"], wellbeing: "ok", actions: ["Use mini whiteboards for predictions"] },
    ],
  };
  const teacherStart: Record<string, string> = { "t-rima": "2026-10-21", "t-sami": "2026-10-22", "t-hadi": "2026-10-20", "t-lina": "2026-10-23", "t-mona": "2026-10-29", "t-george": "2026-10-30", "t-nadia": "2026-11-18", "t-omar": "2026-11-19" };
  const trainerOf = (t: Teacher) => schools.find((s) => s.id === t.schoolId)!.trainerId;
  for (const t of teachers) {
    const start = teacherStart[t.id];
    for (let w = 0; w < 6; w++) {
      const date = addDays(start, w * 7);
      if (date > addDays(TODAY, 8)) break;
      const bank = notesBank[t.id]?.[w];
      const isPast = date < TODAY;
      const missed = t.id === "t-sami" && w === 2;
      checkIns.push({
        id: `ci-${t.id}-${w + 1}`, teacherId: t.id, trainerId: trainerOf(t), date, week: w + 1,
        mode: w % 2 ? "Call" : "In person",
        status: missed ? "missed" : isPast ? "done" : "scheduled",
        ...(isPast && !missed ? { notes: bank?.notes ?? "Reviewed last session and plans for the coming lesson. No blockers raised.", concerns: bank?.concerns ?? [], wellbeing: bank?.wellbeing ?? "good", actions: bank?.actions ?? ["Continue as planned"] } : {}),
      });
    }
  }

  /* ---------- Observations ---------- */
  const empty = { strengths: [], improvements: [], feedback: "", recommendations: [], followUps: [] };
  const observations: Observation[] = [
    {
      id: "obs-8", teacherId: "t-lina", trainerId: STAFF_IDS.trainer, classId: "cls-aa-6A", date: "2026-10-29", lessonId: "l-emoji-story", sessionNo: 1, status: "shared",
      ratings: { "Lesson preparation": 3, "Explaining concepts": 3, "Student engagement": 4, "Classroom management": 3, "Hardware & MakeCode": 3 },
      strategyUse: { live: "strong", primm: "developing" },
      strengths: ["Live-coding demo with a planned mistake: students spotted the missing loop", "Students told their emoji stories to the class"],
      improvements: ["Investigate questions were skipped for time; students went from Run straight to Make"],
      feedback: "A lively lesson with excellent live coding. Keep two Investigate questions even when time is short: they are where students explain the loop.",
      recommendations: ["Write two Investigate questions on the board before the lesson"],
      followUps: [{ id: "fu-8", text: "Keep two Investigate questions in Step Counter", due: "2026-11-05", done: true, owner: "teacher" }],
      acknowledgedAt: "2026-10-30",
    },
    {
      id: "obs-1", teacherId: "t-rima", trainerId: STAFF_IDS.trainer, classId: "cls-ch-6A", date: "2026-11-03", lessonId: "l-step-counter", sessionNo: 1, status: "shared",
      ratings: { "Lesson preparation": 3, "Explaining concepts": 3, "Student engagement": 4, "Classroom management": 2, "Hardware & MakeCode": 3 },
      strategyUse: { primm: "developing", pair: "developing" },
      strengths: ["Clear explanation of a variable as a “container with a name and a value”", "The X-O score game got every student talking about variables", "Warm, encouraging tone; students were not afraid to make mistakes"],
      improvements: ["Transition from the game to coding took 12 minutes", "Some pairs had one student doing all the coding", "Students ran the code before writing a prediction"],
      feedback: "A strong session on a hard concept. Students could explain what a variable is by the end, which is the core outcome. Next time, protect the coding time: the game is the hook, not the main event.",
      recommendations: ["Time-box the warm-up and game to 15 minutes in total", "Use a “driver / navigator” swap every 5 minutes in pairs", "Ask for predictions on mini whiteboards before pressing Run"],
      followUps: [
        { id: "fu-1", text: "Try driver/navigator swaps in Step Counter session 2", due: "2026-11-10", done: true, owner: "teacher" },
        { id: "fu-2", text: "Share timing guide for 2-session lessons", due: "2026-11-07", done: true, owner: "trainer" },
        { id: "fu-3", text: "Pre-wire Agritech kits for Lesson 4 session 1", due: "2026-11-17", done: false, owner: "teacher" },
      ],
      acknowledgedAt: "2026-11-04", teacherResponse: "Thank you! I will try the driver/navigator idea next week.",
    },
    {
      id: "obs-7", teacherId: "t-sami", trainerId: STAFF_IDS.trainer, classId: "cls-ch-5A", date: "2026-11-04", lessonId: "l-step-counter", sessionNo: 1, status: "shared",
      ratings: { "Lesson preparation": 3, "Explaining concepts": 2, "Student engagement": 3, "Classroom management": 3, "Hardware & MakeCode": 3 },
      strategyUse: { primm: "developing", pair: "strong" },
      strengths: ["Pairs switched roles on a timer without reminders", "Good use of the simulator before downloading"],
      improvements: ["Only 2–3 students predicted aloud; the rest waited for the answer"],
      feedback: "Pair routines are well established. To make the prediction step work for everyone, ask every pair to agree on a prediction before you run the code.",
      recommendations: ["Every pair writes its prediction before Run"],
      followUps: [{ id: "fu-7", text: "Try pair predictions in Step Counter session 2", due: "2026-11-11", done: true, owner: "teacher" }],
      acknowledgedAt: "2026-11-05",
    },
    {
      id: "obs-2", teacherId: "t-hadi", trainerId: STAFF_IDS.trainer, classId: "cls-aa-5A", date: "2026-11-09", lessonId: "l-step-counter", sessionNo: 2, status: "shared",
      ratings: { "Lesson preparation": 4, "Explaining concepts": 3, "Student engagement": 3, "Classroom management": 3, "Hardware & MakeCode": 4 },
      strategyUse: { primm: "developing", pair: "strong" },
      strengths: ["All micro:bits charged and labelled before class", "Good use of the simulator before downloading"],
      improvements: ["The advanced task (distance) was explained to the whole class and confused some students", "Students ran the code before predicting"],
      feedback: "Very well organised. The advanced extension is for early finishers; keep it on a card and give it out individually.",
      recommendations: ["Print the advanced task as a challenge card"],
      followUps: [{ id: "fu-4", text: "Create challenge cards for early finishers", due: "2026-11-20", done: false, owner: "teacher" }],
    },
    {
      id: "obs-3", teacherId: "t-george", trainerId: STAFF_IDS.rami, classId: "cls-rs-5A", date: "2026-11-12", lessonId: "l-step-counter", sessionNo: 1, status: "shared",
      ratings: { "Lesson preparation": 3, "Explaining concepts": 4, "Student engagement": 4, "Classroom management": 4, "Hardware & MakeCode": 3 },
      strategyUse: { primm: "strong", pair: "developing" },
      strengths: ["Linked the accelerometer to phones turning the screen", "Excellent questioning: students predicted on mini whiteboards before testing"],
      improvements: ["Wrap-up was skipped because of time"],
      feedback: "Great questioning technique, which helps students understand. Make sure to keep 5 minutes for reflection.",
      recommendations: ["Set a 5-minute timer for the wrap-up"],
      followUps: [{ id: "fu-5", text: "Keep 5 minutes for the wrap-up", due: "2026-11-19", done: false, owner: "teacher" }],
      acknowledgedAt: "2026-11-13",
    },
    {
      id: "obs-4", teacherId: "t-mona", trainerId: STAFF_IDS.rami, classId: "cls-rs-6A", date: "2026-11-11", lessonId: "l-step-counter", sessionNo: 1, status: "draft",
      ratings: { "Lesson preparation": 3, "Explaining concepts": 2 },
      strategyUse: { primm: "not_observed" },
      strengths: ["Students were very motivated by the health discussion"],
      improvements: ["Variables were introduced without the X-O game; students mixed up the name and the value", "PRIMM: went from Run straight to Make"],
      feedback: "", recommendations: [], followUps: [],
    },
    { id: "obs-5", teacherId: "t-lina", trainerId: STAFF_IDS.trainer, classId: "cls-aa-6A", date: "2026-11-19", lessonId: "l-step-counter", sessionNo: 2, status: "scheduled", ...empty },
    { id: "obs-6", teacherId: "t-rima", trainerId: STAFF_IDS.trainer, classId: "cls-ch-6A", date: "2026-11-24", lessonId: "l-classroom-buddy", sessionNo: 2, status: "scheduled", ...empty },
  ];

  const data: UpData = {
    frameworks: [
      { id: "fw-cb", name: "CodeBrave Computational Thinking Framework", owner: "Curriculum team (draft v0.3)", kind: "internal", note: "CodeBrave’s own progression of competencies. Lessons are mapped to it.", competencies: [
        { id: "ct-1", strand: "Computing systems", text: "Identify inputs, processing and outputs in everyday devices" },
        { id: "ct-2", strand: "Algorithms", text: "Sequence instructions to achieve a goal and predict the result" },
        { id: "ct-3", strand: "Programming", text: "Use events to make a program respond to input" },
        { id: "ct-4", strand: "Programming", text: "Use loops to repeat instructions efficiently" },
        { id: "ct-5", strand: "Data", text: "Use variables to store and update values" },
        { id: "ct-6", strand: "Physical computing", text: "Read sensors and control actuators" },
        { id: "ct-7", strand: "Programming", text: "Use conditionals to make decisions" },
        { id: "ct-8", strand: "Design & debugging", text: "Test, debug and improve a working project" },
      ] },
      { id: "fw-lb", name: "Lebanese national curriculum", owner: "External", kind: "external", note: "Official documents are not included in the prototype. Upload them under Alignment to compare.", competencies: [] },
    ],
    stage, otherStages: [stage2, stagePilot], lessons,
    docs: [], alignment: [],
    assessments, results,
    donors: [
      { id: "don-unicef", name: "UNICEF Lebanon", type: "UN agency", contact: "Education programme officer (fictional contact)", reporting: "Quarterly", since: "2025-09-01", notes: "Tech Sprouts digital-tech curriculum partner." },
      { id: "don-nbf", name: "Northbridge Foundation", type: "Foundation", contact: "Grants officer (fictional)", reporting: "Semi-annual", since: "2026-06-15", notes: "Fictional donor for the prototype." },
    ],
    projects: [
      { id: "prj-ts", name: "Tech Sprouts 2026/27", donorId: "don-unicef", start: "2026-09-01", end: "2027-06-30", status: "active", schoolIds: ["sch-ch", "sch-aa", "sch-rs"], targets: { students: 260, teachers: 6, sessionsPerClass: 7 }, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum, summary: "Stage 1 digital tech in public schools, with teacher training and in-class support." },
      { id: "prj-bf", name: "Bright Futures, Aley", donorId: "don-nbf", start: "2026-10-15", end: "2027-07-31", status: "active", schoolIds: ["sch-mv"], targets: { students: 40, teachers: 2, sessionsPerClass: 7 }, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum, summary: "Extends Stage 1 to a new school in Mount Lebanon with a new trainer." },
    ],
    schools, teachers,
    trainers: [
      { id: STAFF_IDS.trainer, name: "Hiba Sleiman", email: "hiba.s@codebrave.example", joined: "2024-09-02", schoolIds: ["sch-ch", "sch-aa"], background: "Former ICT teacher; CodeBrave trainer since 2024. Mentors new trainers." },
      { id: STAFF_IDS.rami, name: "Rami Daher", email: "rami.d@codebrave.example", joined: "2026-08-24", schoolIds: ["sch-rs"], background: "Engineer and maker-space facilitator; first year as a trainer." },
      { id: STAFF_IDS.karim, name: "Karim Nasr", email: "karim.n@codebrave.example", joined: "2026-10-26", schoolIds: ["sch-mv"], background: "Science teacher, new to CodeBrave. Onboarding for Mountain View." },
    ],
    classes, students, sessions,
    scheduleRequests: [
      { id: "sr-1", classId: "cls-aa-6A", from: "t-lina", reason: "Thursday 26 Nov is a public holiday.", proposed: "Friday 27 Nov, 09:00", status: "open", at: "2026-11-14" },
    ],
    attendanceFollowUps: [],
    settings: { absenceThreshold: 2, sessionMinutes: 45 },
    intake: {
      curriculum: "Stage 1: Introduction to Computational Thinking (7 sessions)",
      grades: [5, 6],
      materials: [
        { label: "Lesson plans: Name Badge, Emoji Story!, Step Counter, Classroom Buddy", kind: "curriculum" },
        { label: "Class presentation decks (4)", kind: "slides" },
        { label: "Teacher training decks", kind: "slides" },
        { label: "Teaching strategy guides: PRIMM, pair programming, live coding", kind: "guide" },
        { label: "Wrap Up Card", kind: "guide" },
        { label: "BBC micro:bit classroom kits", kind: "kit" },
        { label: "Agritech kits: IoT:bit, DHT11, OLED, Rainbow LED, servo", kind: "kit" },
      ],
      requirements: [
        { text: "Every teacher completes the 12 training sessions (12 hours)", done: false },
        { text: "Stage 1 delivered as 7 sessions per class, once a week", done: true },
        { text: "School-approved schedule entered before classes start", done: false },
        { text: "Attendance recorded every session", done: true },
        { text: "Weekly individual check-in with each teacher", done: true },
        { text: "At least two classroom observations per teacher during Stage 1", done: false },
      ],
      receivedAt: "2026-09-15",
      from: "Rania Mattar (School Upskilling Manager) · Yasmin Awad (Curriculum Manager)",
    },
    groups, checkIns, observations,
    onboardingAreas, onboarding,
    supervision: [
      { id: "sv-1", trainerId: STAFF_IDS.trainer, date: "2026-11-05", status: "done", agenda: ["Group A implementation so far", "Sami’s missed check-in", "Mentoring Karim"], notes: "Group A is on track. Hiba notices teachers skip the prediction step under time pressure.", actions: ["Hiba to model PRIMM timing in the 19 Nov training session"] },
      { id: "sv-2", trainerId: STAFF_IDS.rami, date: "2026-11-06", status: "done", agenda: ["First observations", "Mona’s confidence"], notes: "Rami is unsure how direct to be in written feedback. Practised the strengths-first structure.", actions: ["Rami to finish Mona’s observation within a week"] },
      { id: "sv-3", trainerId: STAFF_IDS.karim, date: "2026-11-10", status: "done", agenda: ["Onboarding progress", "Group B catch-up plan"], notes: "Good progress on curriculum areas. PRIMM facilitation still developing.", actions: ["Karim to shadow Hiba’s observation of Lina on 19 Nov"] },
      { id: "sv-4", trainerId: STAFF_IDS.karim, date: "2026-11-18", status: "scheduled", agenda: ["Readiness review before Mountain View starts", "Catch-up plan for Omar"] },
      { id: "sv-5", trainerId: STAFF_IDS.trainer, date: "2026-11-19", status: "scheduled", agenda: ["Observation trends", "Lesson 4: first sessions"] },
      { id: "sv-6", trainerId: STAFF_IDS.rami, date: "2026-11-20", status: "scheduled", agenda: ["Mona’s observation feedback", "PRIMM facilitation"] },
    ],
    trainerNotes: [
      { id: "tn-1", trainerId: STAFF_IDS.rami, date: "2026-11-06", kind: "development", text: "Building confidence in giving written feedback. Uses clear, practical examples." },
      { id: "tn-2", trainerId: STAFF_IDS.karim, date: "2026-11-10", kind: "support", text: "Needs practice facilitating the Investigate step; strong subject knowledge." },
      { id: "tn-3", trainerId: STAFF_IDS.trainer, date: "2026-11-05", kind: "strength", text: "Excellent at live coding; teachers copy her think-aloud style." },
    ],
    supportAssignments: [
      { id: "sa-1", title: "Shadow Hiba’s check-ins and one observation", kind: "Shadowing", trainerIds: [STAFF_IDS.karim], date: "2026-11-19", reason: "Onboarding areas 8–10 not started", status: "planned" },
    ],
    practices: [
      { id: "pr-1", title: "Predictions on mini whiteboards", strategy: "primm", from: "Georges Haddad (observed by Rami Daher)", lessonId: "l-step-counter", text: "Every pair writes a prediction on a mini whiteboard and holds it up before the teacher presses Run. Everyone commits to an answer, and wrong predictions become the discussion.", date: "2026-11-12", sharedWith: ["trainers"] },
      { id: "pr-2", title: "Driver/navigator swap on a visible timer", strategy: "pair", from: "Sami Fares (observed by Hiba Sleiman)", lessonId: "l-step-counter", text: "A 5-minute timer on the board; when it rings, pairs swap seats without a reminder.", date: "2026-11-04", sharedWith: ["trainers", "teachers"] },
    ],
    notes: [
      { id: "sn-1", studentId: "cls-ch-6A-s03", classId: "cls-ch-6A", teacherId: "t-rima", date: "2026-11-10", kind: "praise", text: "Helped two other pairs fix their download without being asked.", lessonId: "l-step-counter" },
      { id: "sn-2", studentId: "cls-ch-6A-s07", classId: "cls-ch-6A", teacherId: "t-rima", date: "2026-11-10", kind: "support", text: "Finds reading the block names in English hard. Pair with an Arabic-speaking navigator.", lessonId: "l-step-counter" },
      { id: "sn-3", studentId: "cls-ch-6A-s01", classId: "cls-ch-6A", teacherId: "t-rima", date: "2026-11-10", kind: "progress", text: "Completed the advanced distance task (steps × 65 cm) on her own.", lessonId: "l-step-counter" },
      { id: "sn-4", studentId: "cls-ch-6A-s01", classId: "cls-ch-6A", teacherId: "t-rima", date: "2026-11-16", kind: "praise", text: "You explained variables to Lara so clearly! Tomorrow, let Lara be the driver first.", lessonId: "l-step-counter", shared: true },
    ],
    lessonFeedback: [
      { id: "lf-1", lessonId: "l-step-counter", from: "Rima Khalil", role: "teacher", date: "2026-11-04", text: "The X-O variables game took 20 minutes. Students loved it, but there was no time to start coding in session 1.", status: "new", category: "Timing" },
      { id: "lf-2", lessonId: "l-classroom-buddy", from: "Hiba Sleiman", role: "trainer", date: "2026-11-12", text: "Three schools have unreliable Wi-Fi. Adding MakeCode extensions (Environment-and-Science-IoT, NeoPixel, Servo) needs internet. Suggest shared project templates with the extensions already added.", status: "planned", category: "Activity instructions", response: "Shared templates will be added to v1.1 resources." },
      { id: "lf-3", lessonId: "l-name-badge", from: "Hadi Merhi", role: "teacher", date: "2026-10-22", text: "Students asked for an Arabic diagram of the micro:bit parts.", status: "done", response: "Added in v1.2." },
      { id: "lf-4", lessonId: "l-emoji-story", from: "Lina Chamoun", role: "teacher", date: "2026-10-30", text: "Many students used pause (100 ms) and missed the flashing. Suggest recommending 500 ms in the student steps.", status: "new", category: "Activity instructions" },
      { id: "lf-5", lessonId: "l-classroom-buddy", from: "Rania Mattar", role: "sum", date: "2026-11-09", text: "Trainers need a one-page wiring troubleshooting sheet for the Agritech kit (DHT11 on P1, OLED on I²C, servo on P2).", status: "new", category: "Training materials", evidence: "Raised in supervision with Hiba (5 Nov) and in Group A training notes (8 Oct)." },
    ],
    safeguarding: [{ id: "sg-1", ref: "SG-1029-04", submittedBy: "t-hadi", at: "2026-10-29", status: "with_lead" }],
    progress, activityProgress, classPace, lessonRuns: [], pairs, responses, aiDrafts: [], prepNotes: [],
    curriculumAssignments: seedAssignments(classes, groups), equipment: seedEquipment(),
    staff: {
      [STAFF_IDS.trainer]: { name: "Hiba Sleiman", title: "Teacher Trainer", email: "hiba.s@codebrave.example" },
      [STAFF_IDS.rami]: { name: "Rami Daher", title: "Teacher Trainer", email: "rami.d@codebrave.example" },
      [STAFF_IDS.karim]: { name: "Karim Nasr", title: "Teacher Trainer (onboarding)", email: "karim.n@codebrave.example" },
      [STAFF_IDS.curriculum]: { name: "Yasmin Awad", title: "Curriculum Manager" },
      [STAFF_IDS.pm]: { name: "Maya Saleh", title: "Project Manager, School Upskilling" },
      [STAFF_IDS.sum]: { name: "Rania Mattar", title: "School Upskilling Manager" },
      [STAFF_IDS.safeguarding]: { name: "Nadine Fares", title: "Safeguarding Lead" },
    },
  };

  /* ---------- Attendance follow-ups: raised by the platform rule, at different points of the workflow ---------- */
  raiseFollowUps(data, "2026-11-11");
  const teacherName = (classId: string) => teachers.find((t) => t.id === classes.find((c) => c.id === classId)!.teacherId)!.name;
  data.attendanceFollowUps.forEach((f, i) => {
    const by = teacherName(f.classId);
    if (i % 5 === 1) {
      f.status = "teacher_responded"; f.respondedAt = "2026-11-13"; f.teacherResponse = "The family moved house in early November; the student is back now and catching up with a partner.";
      f.history.push({ at: "2026-11-13", by, text: f.teacherResponse, status: "teacher_responded" });
    } else if (i % 5 === 2) {
      f.status = "resolved"; f.respondedAt = "2026-11-12"; f.teacherResponse = "Absent for medical appointments (school informed by the parent).";
      f.history.push({ at: "2026-11-12", by, text: f.teacherResponse, status: "teacher_responded" }, { at: "2026-11-13", by: "Maya Saleh", text: "Reviewed. Reason known; no further action.", status: "resolved" });
    } else if (i % 5 === 3) {
      f.status = "under_review"; f.respondedAt = "2026-11-12"; f.teacherResponse = "I don’t know the reason. The school social worker may know more.";
      f.history.push({ at: "2026-11-12", by, text: f.teacherResponse, status: "teacher_responded" }, { at: "2026-11-14", by: "Maya Saleh", text: "Asked the school focal point for information.", status: "under_review" });
    } else if (i % 5 === 4) {
      f.status = "further_follow_up"; f.respondedAt = "2026-11-12"; f.teacherResponse = "The student says the session clashes with a remedial Arabic class.";
      f.history.push({ at: "2026-11-12", by, text: f.teacherResponse, status: "teacher_responded" }, { at: "2026-11-13", by: "Maya Saleh", text: "Timetable clash: to discuss with the principal at the next school meeting.", status: "further_follow_up" });
    }
  });
  return data;
}
