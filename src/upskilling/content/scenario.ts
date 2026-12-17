import type { FlowActivity, Lesson, StudentLesson } from "../types";

/* The demonstration scenario: one Grade 6 lesson on programming events that every role works on.
   Curriculum Manager reviews and publishes it → Project Manager assigns it to Grade 6A at Cedar Hill →
   the trainer prepares the teacher → the teacher prepares and opens it → pairs do it in the Student Portal →
   the teacher reviews their answers → classroom feedback reaches the Curriculum Manager.
   The lesson is seeded as a draft waiting for review: nothing downstream exists until it is published. */

export const SCENARIO = {
  lessonId: "l-events",
  classId: "cls-ch-6A",
  schoolId: "sch-ch",
  teacherId: "t-rima",
  /** The date the Project Manager proposes for the first session (the Thursday after the demo's today). */
  proposedDate: "2026-11-19",
} as const;

/** The unit the scenario lesson opens in Stage 1. */
export const SCENARIO_PART = { id: "part-3", title: "Part 3 · Programming events", kit: "BBC micro:bit" };

const A = (a: Omit<FlowActivity, "modeStatus" | "studentStatus" | "screensStatus"> & Partial<FlowActivity>): FlowActivity =>
  ({ modeStatus: "confirmed", studentStatus: "confirmed", screensStatus: "confirmed", ...a });

const FLOW: FlowActivity[] = [
  A({ id: "ev-1", stage: "Introduction", phase: "intro", type: "explain", kind: "explain", mode: "teacher", minutes: 5, goalIds: ["ev-g1"],
    title: "What is an event?",
    teacher: "Show the four pictures one by one. For each, ask: what happened first, and what happened because of it? Write EVENT → RESPONSE on the board.",
    students: "Watch and answer aloud: what is the event, what is the response?",
    ask: ["What made the light come on?", "Does the doorbell ring if nobody presses it?"],
    studentText: "Look at each picture. Something happens, and something responds.",
    interaction: { type: "visual", prompt: "Every picture has an event and a response.", visual: { frames: [
      { emoji: "🔔", caption: "Someone presses the doorbell (event) → it rings (response)." },
      { emoji: "💡", caption: "You flip the switch (event) → the light turns on (response)." },
      { emoji: "📱", caption: "You tap an app (event) → it opens (response)." },
      { emoji: "🟦", caption: "You press button A on the micro:bit (event) → it shows a heart (response)." },
    ] } } }),
  A({ id: "ev-2", stage: "Warm-up", phase: "warmup", type: "physical", kind: "discuss", mode: "teacher", minutes: 5, goalIds: ["ev-g1"],
    title: "Human events game",
    teacher: "Stand at the front. Give three rules: when I clap, stand up; when I raise my hand, sit down; when I say “micro:bit”, wave. Then trigger them in a surprise order. Ask: did you move before the event?",
    students: "Wait for each event and respond only when it happens.",
    studentText: "Listen to your teacher's rules. Only move when your event happens!",
    studentDone: "You have played three rounds." }),
  A({ id: "ev-3", stage: "Concept", phase: "concept", type: "demo", kind: "demo", mode: "teacher", minutes: 7, goalIds: ["ev-g2"],
    title: "Teacher demo: on button A pressed",
    teacher: "In MakeCode on the projector: drag “on button A pressed”, add “show icon ♥”. Run the simulator and press A. Then add “on button B pressed → show icon ☺”. Ask pairs to predict before each press.",
    students: "Watch the demo and predict what happens before each press.",
    ask: ["What will happen if I press B before adding its block?", "Why does nothing happen until I press a button?"],
    studentText: "Watch your teacher build a program that waits for a button press.",
    resources: ["MakeCode editor on the projector"] }),
  A({ id: "ev-4", stage: "Concept", phase: "concept", type: "interactive", kind: "explore", mode: "guided", minutes: 6, goalIds: ["ev-g1", "ev-g2"],
    title: "Trigger the events",
    teacher: "Pairs click each object. Walk around and ask: which event did you trigger? What was the response?",
    students: "Click every object and read the event and response.",
    studentText: "Click each part of the micro:bit. See which event happens and how it responds.",
    studentDone: "You have tried all four.",
    interaction: { type: "events", prompt: "Click each part of the micro:bit.", events: {
      objects: [
        { id: "o-a", emoji: "🅰️", label: "Button A", event: "on button A pressed", response: "Shows a heart ♥" },
        { id: "o-b", emoji: "🅱️", label: "Button B", event: "on button B pressed", response: "Shows a smiley ☺" },
        { id: "o-shake", emoji: "👋", label: "Shake", event: "on shake", response: "Plays a short tune ♪" },
        { id: "o-logo", emoji: "✋", label: "Logo", event: "on logo pressed", response: "Scrolls your name" },
      ],
      takeaway: "Nothing happens until the event happens. Each event has its own response.",
    } } }),
  A({ id: "ev-5", stage: "Concept", phase: "concept", type: "assessment", kind: "check", mode: "guided", minutes: 3, goalIds: ["ev-g2"],
    title: "Predict: which button?",
    teacher: "Pairs answer, then take a show of hands for each option before revealing.",
    students: "Choose an answer together.",
    studentText: "Think before you choose. Talk with your partner.",
    interaction: { type: "quiz", prompt: "The program has only “on button A pressed → show heart”. You press button B. What happens?", quiz: {
      options: ["The heart shows", "Nothing happens", "The micro:bit restarts"], answer: 1,
      explain: "There is no block for button B, so the micro:bit keeps waiting. Only events with a block get a response.", concept: "Events",
    } } }),
  A({ id: "ev-6", stage: "Build", phase: "handson", type: "simulation", kind: "codealong", mode: "guided", minutes: 8, goalIds: ["ev-g2"],
    title: "Try it in the simulator",
    teacher: "Pairs rebuild the demo in MakeCode and test it in the on-screen simulator. Driver builds, navigator reads the steps. Swap after 4 minutes.",
    students: "Build “on button A pressed → show icon” and test it in the simulator.",
    studentText: "Build the program from the demo. Test it in the simulator by clicking button A.",
    studentDone: "Pressing A in the simulator shows your icon.",
    interaction: { type: "code", prompt: "Open MakeCode and build: on button A pressed → show icon.", code: { tool: "makecode", url: "https://makecode.microbit.org/", offline: "Use the MakeCode offline app installed on the lab laptops." } } }),
  A({ id: "ev-7", stage: "Build", phase: "handson", type: "coding", kind: "explore", mode: "independent", minutes: 10, goalIds: ["ev-g3"],
    title: "Build a reaction badge",
    teacher: "Pairs add two more events of their choice (B, shake or logo), each with a different response. Download to the micro:bit if time allows.",
    students: "Add two events with their own responses, then test on the micro:bit.",
    studentText: "Make your badge react to two more events. Each event needs its own response.",
    studentDone: "Your badge reacts to three different events.",
    hints: ["Start from the blocks in Input.", "Test each event before adding the next one."],
    interaction: { type: "code", prompt: "Keep your program from the simulator. Add two more events (button B, shake or logo), each with its own response. Downloading to the micro:bit is optional.", code: { tool: "makecode", url: "https://makecode.microbit.org/", offline: "Use the MakeCode offline app installed on the lab laptops." } } }),
  A({ id: "ev-8", stage: "Wrap-up", phase: "wrapup", type: "assessment", kind: "check", mode: "guided", minutes: 3, goalIds: ["ev-g2"],
    title: "Put the program in order",
    teacher: "Pairs order the steps. Discuss the answer as a class.",
    students: "Drag the steps into the order the micro:bit follows.",
    studentText: "How does the micro:bit run an event? Put the steps in order.",
    interaction: { type: "order", prompt: "Put the steps in the order the micro:bit follows.", order: {
      items: ["Wait for an event", "Button A is pressed", "Run the blocks inside “on button A pressed”", "Wait for the next event"],
      explain: "An event program waits, reacts, then waits again.", concept: "Events",
    } } }),
  A({ id: "ev-9", stage: "Wrap-up", phase: "wrapup", type: "reflection", kind: "reflect", mode: "guided", minutes: 3, goalIds: ["ev-g1", "ev-g3"],
    title: "Events around you",
    teacher: "Read a few answers aloud. Pick one that names both the event and the response clearly.",
    students: "Write one sentence together.",
    studentText: "Write one event from your day and the response, like a program.",
    interaction: { type: "open", prompt: "Write one event from your day and its response. Example: when the bell rings, we go to break." } }),
];

const STUDENT_EN: StudentLesson = {
  title: "Events: Make It React",
  tagline: "Make your micro:bit wait, listen and react.",
  discover: { hook: "How does a doorbell know when to ring?", story: [{ emoji: "🔔", text: "Someone presses the button." }, { emoji: "🎵", text: "The bell rings." }], question: "What other things react when something happens?" },
  understand: { concepts: [{ id: "ev-c1", name: "Event", idea: "An event is something that happens, like a button press or a shake.", example: "on button A pressed" }], interactives: ["events"] },
  build: { project: "Reaction badge", intro: "Make a badge that reacts to three different events.", steps: ["Add on button A pressed → show icon.", "Add a second event with its own response.", "Add a third event and test all three."], stepIds: ["ev-s1", "ev-s2", "ev-s3"], links: [{ id: "ev-l1", label: "MakeCode editor", url: "https://makecode.microbit.org/", kind: "makecode" }] },
};

const STUDENT_AR: StudentLesson = {
  title: "الأحداث: اجعله يتفاعل",
  tagline: "اجعل الميكروبِت ينتظر ويستمع ويتفاعل.",
  discover: { hook: "كيف يعرف جرس الباب متى يرنّ؟", story: [{ emoji: "🔔", text: "أحدهم يضغط على الزر." }, { emoji: "🎵", text: "الجرس يرنّ." }], question: "ما الأشياء الأخرى التي تتفاعل عندما يحدث شيء ما؟" },
  understand: { concepts: [{ id: "ev-c1", name: "الحدث", idea: "الحدث هو شيء يحصل، مثل الضغط على زر أو هزّ الجهاز.", example: "on button A pressed" }], interactives: ["events"] },
  build: { project: "شارة تتفاعل", intro: "اصنع شارة تتفاعل مع ثلاثة أحداث مختلفة.", steps: ["أضف on button A pressed ← show icon.", "أضف حدثًا ثانيًا مع استجابته الخاصة.", "أضف حدثًا ثالثًا وجرّب الثلاثة."], stepIds: ["ev-s1", "ev-s2", "ev-s3"], links: [{ id: "ev-l1", label: "محرّر MakeCode", url: "https://makecode.microbit.org/", kind: "makecode" }] },
};

/** The scenario lesson, waiting for review. Stage 1, Part 3 (micro:bit), lesson 5. */
export function eventsLesson(): Lesson {
  return {
    id: SCENARIO.lessonId, number: 5, title: "Events: Make It React", partId: SCENARIO_PART.id, stageId: "stage-1", sessions: 1,
    focus: "Programming events: making a program wait, listen and respond", concepts: ["Events", "Input / output"], competencies: ["ct-1", "ct-3"], hardware: ["micro:bit"],
    planning: {
      grade: "Grade 6", ageGroup: "11–12 years", minutes: 50, prerequisites: ["Name Badge (L1): show icons and text", "Emoji Story! (L2): first events and loops"],
      goals: [
        { id: "ev-g1", text: "Explain what an event is, with examples from daily life" },
        { id: "ev-g2", text: "Use event blocks to make a program respond to input" },
        { id: "ev-g3", text: "Design a program that responds differently to different events" },
      ],
    },
    plan: {
      overview: "Students discover that programs can wait for something to happen and then respond. They explore events on the micro:bit, predict what a program does, and build a badge that reacts to three events.",
      outcomes: ["Students name the event and the response in everyday examples.", "Students build a MakeCode program with at least two event blocks.", "Students predict correctly what happens when an event has no block."],
      materials: ["micro:bit and USB cable per pair", "Laptops with MakeCode (online or the offline app)", { label: "MakeCode editor", url: "https://makecode.microbit.org/" }],
      warmUp: { title: "Warm up: Human events game", items: ["Three rules: clap → stand up, raise hand → sit down, “micro:bit” → wave.", "Trigger them in a surprise order."] },
      activities: [
        { title: "Activity 1: What is an event?", items: ["Four pictures: event → response.", "Teacher demo in MakeCode: on button A pressed → show icon."] },
        { title: "Activity 2: Build a reaction badge", items: ["Pairs rebuild the demo and test it in the simulator.", "Add two more events, each with its own response."] },
      ],
      wrapUp: { title: "Wrap up", items: ["Put the steps of an event program in order.", "Write one event from daily life and its response."] },
    },
    sessionPlan: [{ n: 1, title: "Events: Make It React", covers: ["Warm up", "Activity 1", "Activity 2", "Wrap up"], minutes: 50 }],
    slides: [
      { title: "Events: Make It React", bullets: ["Grade 6 · micro:bit", "Today: make a program wait, listen and respond"] },
      { title: "Event → Response", bullets: ["🔔 Press the doorbell → it rings", "💡 Flip the switch → light on", "🟦 Press A → show a heart"] },
      { title: "In MakeCode", bullets: ["on button A pressed", "show icon ♥", "Nothing happens until the event happens"], notes: "Run the simulator; ask pairs to predict before each press." },
      { title: "Your reaction badge", bullets: ["Add two more events", "Give each its own response", "Test, then download"] },
    ],
    status: "in_review", version: "1.0", updatedAt: "2026-11-13",
    student: { en: STUDENT_EN, ar: STUDENT_AR },
    translations: { ar: "published", fr: "missing" },
    checkEnabled: false, reflectEnabled: false, strategies: ["pair", "live"], strategyContent: { rationale: { pair: "Driver and navigator while building the badge.", live: "The teacher builds the first event in front of the class." } },
    resources: [
      { id: "ev-r1", label: "MakeCode editor", kind: "makecode", url: "https://makecode.microbit.org/", audience: "student", addedBy: "Yasmin Awad", date: "2026-11-12" },
      { id: "ev-r2", label: "Event cards for the warm-up (print)", kind: "worksheet", audience: "teacher", addedBy: "Yasmin Awad", date: "2026-11-12" },
      { id: "ev-r3", label: "Trainer notes: teaching events", kind: "document", audience: "trainer", addedBy: "Yasmin Awad", date: "2026-11-12" },
    ],
    history: [{ version: "1.0", date: "2026-11-13", by: "Yasmin Awad", summary: "New Grade 6 lesson on events. Drafted with the Studio assistant from the framework competency “Use events to make a program respond to input”, then rewritten by the curriculum team.", status: "in_review" }],
    source: "Created in studio",
    portal: { path: `/learn-next/lesson/${SCENARIO.lessonId}`, environment: "MakeCode + micro:bit", format: "Lesson" },
    flow: FLOW,
    reviewComments: [
      { id: "rc-ev-1", by: "Rania Mattar", role: "sum", at: "2026-11-14", version: "1.0", activityId: "ev-7", text: "10 minutes for the badge is tight if pairs download to the micro:bit. Suggest making the download optional in the student instructions." },
      { id: "rc-ev-2", by: "Hiba Sleiman", role: "trainer", at: "2026-11-14", version: "1.0", activityId: "ev-2", text: "Teachers liked the human-robot warm-up in Name Badge. The events game fits well; please add the printable event cards to the resources." },
    ],
  };
}
