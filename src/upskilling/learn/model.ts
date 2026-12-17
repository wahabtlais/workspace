/* Name Badge reference lesson (design spec revision 3, docs/student-experience/name-badge-reference-lesson.md).
   The lesson is data: 6 stages → scenes → learning moments. One generic player reads it (Player.tsx).
   Prototype only: mock content and local state, no backend. */

export type StageId = "discover" | "explore" | "understand" | "experiment" | "create" | "test";

export const STAGES: { id: StageId; name: string; hint: string }[] = [
  { id: "discover", name: "Discover", hint: "The challenge" },
  { id: "explore", name: "Explore", hint: "Look closely" },
  { id: "understand", name: "Understand", hint: "The big ideas" },
  { id: "experiment", name: "Experiment", hint: "Try and predict" },
  { id: "create", name: "Create", hint: "Build it in MakeCode" },
  { id: "test", name: "Test & Reflect", hint: "Check and think" },
];

/** What later moments reuse (spec §6.2 `outputs`). */
export interface BadgeItem { kind: "text" | "icon"; value: string }
export interface Outputs {
  computerGuess: string[];
  uPrediction?: string;
  prediction: string[];
  program: { order: ("intro" | "name" | "icon")[]; name: string; icon: string };
  option?: "A" | "B";
  plan: BadgeItem[];
  planB: BadgeItem[];
  testResult?: "same" | "different";
}

/** Reveal below: the moment appears under the previous one. Replace: it takes the activity area. */
export type Present = "replace" | "below";
export type Requirement = "required" | "optional" | "teacher";

export interface MomentDef {
  id: string;
  title: string;
  present?: Present;
  type?: Requirement;
  /** Completes as soon as it is shown ("Seen"). */
  seen?: boolean;
  /** Label for the Continue button while this moment is active. */
  next?: string;
  /** Why Continue is not available yet. */
  need?: string;
  /** Branch: only part of the flow when this is true. */
  when?: (o: Outputs) => boolean;
}

export interface SceneDef {
  id: string;
  code: string;
  stage: StageId;
  title: string;
  purpose: string;
  /** Specific completion line, shown when the scene's required moments are done. */
  done: string;
  /** What the guide says at the start of the scene. */
  guide: string;
  /** Shared object that stays on screen for the whole scene. */
  frame?: "ipo" | "code" | "companion";
  moments: MomentDef[];
}

const ANSWER = "Try an answer first";

export const SCENES: SceneDef[] = [
  /* ---------------- Discover ---------------- */
  {
    id: "d1", code: "D1", stage: "discover", title: "The story", purpose: "Set up the problem",
    done: "", guide: "Let's start with a story.",
    moments: [
      { id: "d1.1", title: "New faces", seen: true },
      { id: "d1.2", title: "Who is who?", seen: true },
      { id: "d1.3", title: "A tiny computer", seen: true },
    ],
  },
  {
    id: "d2", code: "D2", stage: "discover", title: "Computers all around us", purpose: "Connect to devices you already know",
    done: "You found computers in everyday things.", guide: "A computer this small? Let's look at computers you already know.",
    moments: [
      { id: "d2.1", title: "Computers come in many shapes", seen: true, next: "Show me some" },
      { id: "d2.2", title: "Four everyday devices", need: "Open each device first" },
      { id: "d2.3", title: "Which is a computer?", present: "below", need: "Choose an answer first" },
      { id: "d2.4", title: "Is it a computer?", need: "Sort each card first" },
      { id: "d2.5", title: "Computers are everywhere", present: "below", seen: true, next: "Back to coding club" },
    ],
  },
  {
    id: "d3", code: "D3", stage: "discover", title: "Your mission", purpose: "See the working badge and accept the mission",
    done: "Mission accepted!", guide: "The tiny computer can do something useful. Let's see.",
    moments: [
      { id: "d3.1", title: "May's badge", next: "See your mission", need: "Press button A first" },
      { id: "d3.2", title: "Your mission", present: "below", next: "I accept the mission", need: "" },
    ],
  },
  /* ---------------- Explore ---------------- */
  {
    id: "e1", code: "E1", stage: "explore", title: "Meet the micro:bit", purpose: "Investigate the parts with a partner",
    done: "You found all five parts of the micro:bit.", guide: "Time to look closely. Work with your partner.",
    moments: [
      { id: "e1.1", title: "Get your micro:bit", need: "Choose one to start" },
      { id: "e1.2", title: "Five parts to find", need: "Find all five parts first" },
      { id: "e1.3", title: "You found all five parts!", present: "below", seen: true },
    ],
  },
  /* ---------------- Understand ---------------- */
  {
    id: "u1", code: "U1", stage: "understand", title: "Input, processor, output", purpose: "Name the three ideas", frame: "ipo",
    done: "You know the three things every computer does.", guide: "Every computer does three things. Let's see them with a keyboard and a printer.",
    moments: [
      { id: "u1.1", title: "Keyboard, brain, printer", need: "Place all three cards first" },
      { id: "u1.3", title: "Your badge works the same way", present: "below", seen: true },
      { id: "u1.4", title: "The micro:bit does it too", need: "Press A or B first" },
      { id: "u1.5", title: "Tap the input", present: "below", need: ANSWER },
    ],
  },
  {
    id: "u2", code: "U2", stage: "understand", title: "Watch your teacher", purpose: "Predict, watch, explain",
    done: "You watched the demo and explained it.", guide: "Your teacher will show a finished Name Badge on a real micro:bit.",
    moments: [
      { id: "u2.1", title: "Your prediction", need: ANSWER },
      { id: "u2.2", title: "Eyes on your teacher", type: "teacher", next: "I watched it", need: "" },
      { id: "u2.3", title: "What made it start?", need: ANSWER },
      { id: "u2.4", title: "First, next, last", need: "Put them in order first" },
      { id: "u2.5", title: "Back to your prediction", present: "below", seen: true },
    ],
  },
  {
    id: "u3", code: "U3", stage: "understand", title: "Order matters", purpose: "Sequencing",
    done: "You know what sequencing means.", guide: "Some things only make sense in the right order.",
    moments: [
      { id: "u3.1", title: "Socks, shoes, laces", need: ANSWER },
      { id: "u3.2", title: "Sequencing", present: "below", seen: true },
      { id: "u3.3", title: "Top to bottom", need: "Press Play first" },
    ],
  },
  /* ---------------- Experiment ---------------- */
  {
    id: "x1", code: "X1", stage: "experiment", title: "Predict, run, investigate, modify", purpose: "PRIMM on the badge code", frame: "code",
    done: "You changed a program and saw what happened.", guide: "Read the code first. Don't run it yet!",
    moments: [
      { id: "x1.1", title: "Predict", need: "Lock your prediction first" },
      { id: "x1.2", title: "Run", need: "Run the code first" },
      { id: "x1.3", title: "Which block runs first?", need: ANSWER },
      { id: "x1.4", title: "Outside the pink block", present: "below", need: ANSWER },
      { id: "x1.5", title: "Explain to your partner", present: "below", next: "We talked about it", need: "" },
      { id: "x1.6", title: "Move the smiley to the top", need: "Make the change and run it" },
      { id: "x1.7", title: "Change the name", need: "Make the change and run it" },
      { id: "x1.8", title: "Pick your feeling icon", need: "Make the change and run it" },
      { id: "x1.9", title: "That's what programmers do!", present: "below", seen: true },
    ],
  },
  {
    id: "x2", code: "X2", stage: "experiment", title: "Plan your badge", purpose: "Design your own badge",
    done: "Your badge plan is ready.", guide: "Now it's your badge. Plan it with your partner.",
    moments: [
      { id: "x2.1", title: "Option A or B", need: "Choose an option first" },
      { id: "x2.2", title: "Plan your badge", need: "Your plan needs all three mission parts" },
      { id: "x2.3", title: "Great plan!", present: "below", seen: true },
    ],
  },
  /* ---------------- Create ---------------- */
  {
    id: "c1", code: "C1", stage: "create", title: "Your badge, your blocks", purpose: "See what to build and which blocks",
    done: "You know which blocks you need.", guide: "In MakeCode, you'll put these blocks together.",
    moments: [
      { id: "c1.1", title: "This is what you'll build", next: "Show me the blocks I need", need: "Play the preview first" },
      { id: "c1.2", title: "Block by block", present: "below", need: "Open each block first" },
    ],
  },
  {
    id: "c2", code: "C2", stage: "create", title: "Get ready for MakeCode", purpose: "Learn the MakeCode screen and pair roles",
    done: "You're ready to build.", guide: "MakeCode is where you build with blocks. Let's look around.",
    moments: [
      { id: "c2.1", title: "MakeCode tour", need: "Look at each part first" },
      { id: "c2.2", title: "Where do you drag blocks?", present: "below", need: ANSWER },
      { id: "c2.3", title: "Pair roles", present: "below", next: "We're ready", need: "" },
    ],
  },
  {
    id: "c3", code: "C3", stage: "create", title: "Build", purpose: "Build in MakeCode", frame: "companion",
    done: "You built your badge in MakeCode.", guide: "One step at a time. I'll keep your place.",
    moments: [{ id: "c3.1", title: "Build step by step", next: "Let's test it!", need: "Finish the build steps first" }],
  },
  /* ---------------- Test & Reflect ---------------- */
  {
    id: "t1", code: "T1", stage: "test", title: "Test and fix", purpose: "Compare what should happen with what happened",
    done: "You tested your badge.", guide: "Testing is how programmers find out if it works.",
    moments: [
      { id: "t1.1", title: "Same or different?", need: "Choose an answer first" },
      { id: "t1.2", title: "Fix it", when: (o) => o.testResult === "different", need: "Pick a problem and try the fix" },
      { id: "t1.3", title: "Did it work this time?", present: "below", when: (o) => o.testResult === "different", need: ANSWER },
    ],
  },
  {
    id: "t2", code: "T2", stage: "test", title: "On the real micro:bit", purpose: "Send it, then show your teacher",
    done: "Your badge is on the micro:bit.", guide: "Now the real thing!",
    moments: [
      { id: "t2.1", title: "Send it to the micro:bit", need: "Do each step first" },
      { id: "t2.5", title: "Does it work?", present: "below", need: ANSWER },
      { id: "t2.6", title: "Show your teacher", present: "below", next: "Continue", need: "" },
    ],
  },
  {
    id: "t3", code: "T3", stage: "test", title: "Quick check", purpose: "Check the big ideas",
    done: "You answered the quick check.", guide: "A few quick questions. It's OK to make mistakes.",
    moments: [
      { id: "t3.1", title: "Which part is the input?", need: ANSWER },
      { id: "t3.2", title: "What is sequencing?", need: ANSWER },
      { id: "t3.3", title: "Which part showed the output?", need: ANSWER },
    ],
  },
  {
    id: "t4", code: "T4", stage: "test", title: "Reflect", purpose: "Think about your learning",
    done: "Thanks for thinking about your learning!", guide: "There are no wrong answers here.",
    moments: [
      { id: "t4.1", title: "What can you do now?", need: "Rate each one first" },
      { id: "t4.2", title: "What did you learn?", need: "Write or choose an answer first" },
      { id: "t4.3", title: "Like other computers?", type: "optional" },
      { id: "t4.4", title: "Input and output", type: "optional" },
      { id: "t4.5", title: "Extra challenge", type: "optional", present: "below", next: "Finish the lesson" },
    ],
  },
];

export const SCENE_BY_ID = Object.fromEntries(SCENES.map((s) => [s.id, s])) as Record<string, SceneDef>;
export const MOMENT_DEF: Record<string, MomentDef & { scene: string }> = Object.fromEntries(
  SCENES.flatMap((s) => s.moments.map((m) => [m.id, { ...m, scene: s.id }])),
);

/** The lesson as the student moves through it: every moment in order, branches applied. */
export function flowOf(o: Outputs) {
  return SCENES.flatMap((s) => s.moments.filter((m) => !m.when || m.when(o)).map((m) => ({ scene: s, m })));
}

/* ---------------- mock curriculum and student ---------------- */

export const NAME_BADGE = {
  id: "name-badge",
  number: 1,
  title: "Name Badge",
  mission: "Make a tiny computer introduce you.",
  teaser: "It's the first day of coding club. Nobody knows anyone's name yet.",
  missionLong: "Your mission: turn a micro:bit into a Name Badge. When someone presses button A, it says who you are and shows how you feel.",
  learn: ["What makes something a computer", "Input, processor and output", "The parts of the micro:bit", "Sequencing: putting instructions in order", "How to use MakeCode blocks"],
  make: "A Name Badge on a real micro:bit",
  need: ["A laptop or tablet", "A micro:bit", "A USB cable", "A partner"],
};


export const PARTNER = "Nour";

export const DEFAULT_OUTPUTS: Outputs = {
  computerGuess: [],
  prediction: [],
  program: { order: ["intro", "name", "icon"], name: "May", icon: "happy" },
  plan: [],
  planB: [],
};
