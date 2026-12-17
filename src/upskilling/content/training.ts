import type { TrainingSessionPlan } from "../types";

/* The CodeBrave teacher training: 12 one-hour sessions, the same outline for every training group. Teachers live each
   lesson as students first, then practise teaching it. A group's plan is a copy of this outline with its own dates,
   log and attendance; the trainer can change any session of the copy. */

type Part = Pick<TrainingSessionPlan, "title" | "goal" | "topics" | "lessonIds" | "slides" | "activities" | "demos" | "resources"> & { agenda: [number, string][] };

export const TRAINING_OUTLINE: Part[] = [
  {
    title: "Welcome to CodeBrave", goal: "Teachers can explain what students will learn this year and how a CodeBrave lesson runs.",
    topics: ["The Stage 1 curriculum", "Learn together, Make it, Look back", "What the platform does for you"], lessonIds: [], slides: "Training deck 1",
    agenda: [[10, "Icebreaker: “Computer or not?” as students play it"], [20, "The curriculum in one picture: four lessons, seven sessions"], [20, "Tour of the Teacher Portal: today, classes, lessons"], [10, "Questions and expectations"]],
    activities: ["Computer or not? card sort"], demos: ["Opening a lesson for a class"], resources: ["Curriculum overview", "Teacher Portal login"],
  },
  {
    title: "Meet the micro:bit", goal: "Teachers can name the parts of the micro:bit and download a first program.",
    topics: ["Input, processor, output", "Parts of the micro:bit", "MakeCode tour", "Downloading a project"], lessonIds: ["l-name-badge"], slides: "Training deck 2",
    agenda: [[15, "Find the five parts with a real micro:bit"], [15, "Input → processor → output with everyday devices"], [20, "First program in MakeCode, in pairs"], [10, "Download it, and fix the usual problems"]],
    activities: ["Find the parts", "First program in pairs"], demos: ["Downloading by USB (drag and drop, WebUSB)"], resources: ["micro:bit parts poster", "Download troubleshooting card"],
  },
  {
    title: "Teach Name Badge with PRIMM", goal: "Teachers can run the five PRIMM steps and keep “predict” before “run”.",
    topics: ["Sequencing", "PRIMM: Predict, Run, Investigate, Modify, Make", "Asking for predictions"], lessonIds: ["l-name-badge"], slides: "Training deck 3",
    agenda: [[15, "Do the Name Badge PRIMM as students"], [10, "Name the five steps and why they are in that order"], [25, "Micro-teaching: each teacher leads Predict and Investigate"], [10, "Feedback: two stars and a wish"]],
    activities: ["PRIMM as a student", "Micro-teaching in threes"], demos: ["Collecting predictions on mini whiteboards"], resources: ["Name Badge lesson", "PRIMM guide"],
  },
  {
    title: "Pair programming routines", goal: "Teachers can set up drivers and navigators and swap them on time.",
    topics: ["Driver and navigator", "Swapping on a timer", "Choosing pairs"], lessonIds: ["l-name-badge"], slides: "Training deck 4",
    agenda: [[10, "Build the badge alone, then in a pair: what changed?"], [20, "Roles, timer and what to listen for"], [20, "Practise the swap routine"], [10, "Make pairs for your own class in the portal"]],
    activities: ["Swap routine practice", "Set up pairs for a class"], demos: ["The pair timer in the Student Portal"], resources: ["Pair programming role cards"],
  },
  {
    title: "Events and loops: Emoji Story", goal: "Teachers can explain an event and a loop in words a Grade 5 student uses.",
    topics: ["Events and inputs", "Loops: why not copy it 100 times?", "Emoji Story"], lessonIds: ["l-emoji-story"], slides: "Training deck 5",
    agenda: [[10, "Guess the emoji stories"], [15, "Events and loops with the simulations"], [25, "Build an Emoji Story in pairs"], [10, "Explain a loop without saying “loop”"]],
    activities: ["Guess the story", "Emoji Story build"], demos: ["The loops simulation"], resources: ["Emoji Story! lesson"],
  },
  {
    title: "Live coding with your class", goal: "Teachers can build a program live, think aloud and make a planned mistake.",
    topics: ["Thinking aloud", "Planned mistakes", "“What comes next?”"], lessonIds: ["l-emoji-story", "l-step-counter"], slides: "Training deck 6",
    agenda: [[15, "Watch the Emoji Story live-coding script"], [10, "What made it clear? Build a checklist"], [25, "Each teacher live-codes two steps"], [10, "Feedback and next steps"]],
    activities: ["Live-code two steps"], demos: ["Live coding with a planned mistake"], resources: ["Live-coding scripts for Lessons 2 and 3"],
  },
  {
    title: "Variables: Step Counter", goal: "Teachers can make a variable visible and time the two-session lesson.",
    topics: ["Name and value", "The accelerometer", "Timing two sessions"], lessonIds: ["l-step-counter"], slides: "Training deck 7",
    agenda: [[15, "X-O score game as students play it"], [15, "PRIMM on the steps variable"], [20, "Build the Step Counter and test it by walking"], [10, "Plan what happens in session 1 and session 2"]],
    activities: ["X-O score game", "Step Counter build"], demos: ["A variable changing in the simulator"], resources: ["Step Counter lesson", "Session timing guide"],
  },
  {
    title: "The Agritech kit", goal: "Teachers can wire the kit safely and check it before class.",
    topics: ["IoT:bit wiring", "DHT11 sensor and OLED screen", "Safety and kit care"], lessonIds: ["l-classroom-buddy"], slides: "Training deck 8",
    agenda: [[10, "What is in the box"], [30, "Wire it in pairs from the diagram"], [10, "Find the fault: three broken kits"], [10, "Packing up and counting kits"]],
    activities: ["Pair wiring", "Find the fault"], demos: ["Checking a kit in two minutes"], resources: ["Wiring diagram", "Kit checklist"],
  },
  {
    title: "Conditionals: Classroom Buddy", goal: "Teachers can explain if, then, else with the temperature rule and teach the three-session project.",
    topics: ["if … then … else", "Rainbow LED and servo", "Extensions with weak Wi-Fi"], lessonIds: ["l-classroom-buddy"], slides: "Training deck 9",
    agenda: [[15, "PRIMM on the temperature rule"], [25, "Code the Classroom Buddy"], [10, "Working without internet: the shared project"], [10, "Plan the three sessions"]],
    activities: ["PRIMM on if/else", "Classroom Buddy build"], demos: ["Opening a shared project with the extensions inside"], resources: ["Classroom Buddy lesson", "Shared project link"],
  },
  {
    title: "Assessments and your class dashboard", goal: "Teachers can run the pre-assessment and use the results to plan.",
    topics: ["Pre- and post-assessment", "Strong in, needs more work", "Attendance"], lessonIds: [], slides: "Training deck 10",
    agenda: [[15, "Take the pre-assessment as a student"], [20, "Read a class dashboard together"], [15, "Choose what to repeat next lesson"], [10, "Recording attendance"]],
    activities: ["Read a class dashboard"], demos: ["Opening an assessment for a class"], resources: ["Assessment guide"],
  },
  {
    title: "Every student can take part", goal: "Teachers can plan for deaf students, mixed levels and early finishers.",
    topics: ["Show it, don't only say it", "Arabic, English and French", "Early finishers"], lessonIds: ["l-classroom-buddy"], slides: "Training deck 11",
    agenda: [[15, "A lesson step with the sound off: what is missing?"], [20, "Visual instructions, peer support and extra challenges"], [15, "Adapt one activity for your own class"], [10, "Share"]],
    activities: ["Adapt one activity"], demos: ["Accessibility notes in a lesson"], resources: ["Inclusive classroom guide"],
  },
  {
    title: "Teach-back and next steps", goal: "Teachers lead ten minutes of a real lesson and leave with a plan.",
    topics: ["Teaching ten minutes", "Peer feedback", "Support during the year"], lessonIds: ["l-name-badge", "l-emoji-story", "l-step-counter", "l-classroom-buddy"], slides: "Training deck 12",
    agenda: [[40, "Teach-back: ten minutes each, with peer feedback"], [10, "What we learned from the first classes"], [10, "Check-ins, observations and how to ask for help"]],
    activities: ["Ten-minute teach-back"], demos: [], resources: ["Feedback form", "Check-in calendar"],
  },
];

/** A group's plan from the outline. `dates`: one per session. The first `delivered` sessions are logged as done, with
    everybody present except the teachers listed in `absent` (by session number). */
export function trainingPlan(id: string, opts: { dates: string[]; delivered: number; teacherIds: string[]; absent?: Record<number, string[]>; caughtUp?: Record<number, string[]>; notes?: Record<number, string>; by: string; online?: number[] }): TrainingSessionPlan[] {
  return TRAINING_OUTLINE.map(({ agenda, ...p }, i) => {
    const n = i + 1;
    const done = n <= opts.delivered;
    return {
      ...structuredClone(p), id: `${id}-${n}`, hours: 1, date: opts.dates[i], mode: opts.online?.includes(n) ? "Online" : "In person",
      outline: agenda.map(([minutes, what]) => ({ minutes, what })), status: done ? "delivered" : "planned",
      ...(done ? { attendance: Object.fromEntries(opts.teacherIds.map((t) => [t, !opts.absent?.[n]?.includes(t)])), logged: { at: opts.dates[i], by: opts.by } } : {}),
      ...(opts.caughtUp?.[n] ? { caughtUp: opts.caughtUp[n] } : {}),
      ...(opts.notes?.[n] ? { notes: opts.notes[n] } : {}),
    };
  });
}
