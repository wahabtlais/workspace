import type { FlowActivity, Interaction, Lesson } from "./types";
import { FORMAT_INFO } from "./activityFormats";
import { validateLesson, type Finding } from "./lessonValidation";

/* Lesson Studio assistant and lesson review.

   The assistant in this prototype is scripted: it recognises computing concepts in the request and drafts
   from a small library of age-appropriate explanations. It shows the interaction a real model would plug into.
   Every result is a draft the Curriculum Manager edits, accepts or discards. Nothing is applied on its own,
   and accepting only changes the working draft, never a published release. */

// The five learning phases live in phases.ts (shared with the deterministic lesson checks).
export { PHASES, phaseOf } from "./phases";

/* ---------------- Concept library (age-appropriate wording) ---------------- */

export interface ConceptCard { name: string; keys: string[]; explain: string; example: string; warmup: string; reflect: string; frames: { emoji: string; caption: string }[] }
const LIB: ConceptCard[] = [
  { name: "Events", keys: ["event", "trigger", "click", "press", "button", "when"], explain: "An event is a “when”: when something happens, the computer does something.", example: "When you press button A, the micro:bit shows a smile.", warmup: "What happens at home when you press a light switch? What is the “when” and what is the “then”?", reflect: "Where do you see events in real life?",
    frames: [{ emoji: "👆", caption: "Something happens (you press A)" }, { emoji: "👂", caption: "The computer notices: that is the event" }, { emoji: "😊", caption: "The computer responds (it shows a smile)" }] },
  { name: "Loops", keys: ["loop", "repeat", "again", "forever"], explain: "A loop means “do it again” without writing the same blocks again.", example: "Repeat 4 times: show a heart, then pause.", warmup: "Clap, clap, stomp… four times. How could you write that once?", reflect: "Where did a loop save you work today?",
    frames: [{ emoji: "📝", caption: "Write the steps once" }, { emoji: "🔁", caption: "Put them in a loop" }, { emoji: "✨", caption: "The computer repeats them for you" }] },
  { name: "Variables", keys: ["variable", "score", "count", "store", "remember"], explain: "A variable is a labelled box. The label is its name; what is inside is its value.", example: "steps starts at 0. Each shake adds 1.", warmup: "In a game, how does the score change? Where is it kept?", reflect: "What did your variable store, and when did it change?",
    frames: [{ emoji: "📦", caption: "A box with a name: score" }, { emoji: "➕", caption: "Something happens: add 1" }, { emoji: "🔢", caption: "The value inside changes" }] },
  { name: "Conditionals", keys: ["if", "condition", "else", "decide", "decision"], explain: "A conditional is an “if”: if it is true, do this; otherwise, do that.", example: "If it is hotter than 25°C, turn on the fan; else, turn it off.", warmup: "If it rains, what do you take with you? If not?", reflect: "Which condition did you use, and what happened when it was false?",
    frames: [{ emoji: "❓", caption: "Ask a question (is it hot?)" }, { emoji: "✅", caption: "Yes: do this (fan on)" }, { emoji: "❌", caption: "No: do that (fan off)" }] },
  { name: "Sequencing", keys: ["sequence", "order", "step", "instructions", "algorithm"], explain: "Sequencing means order. The computer does step 1, then step 2, then step 3.", example: "Show your name, then show a smile, then clear the screen.", warmup: "Tell a partner how to make a sandwich. What happens if you mix up the order?", reflect: "What changed when you changed the order of your blocks?",
    frames: [{ emoji: "1️⃣", caption: "First block runs" }, { emoji: "2️⃣", caption: "Then the next one" }, { emoji: "3️⃣", caption: "Then the last one" }] },
  { name: "Input and output", keys: ["input", "output", "sensor", "process"], explain: "Input is what you give the computer. Output is what it does back.", example: "Pressing a button is an input; the LED lights are an output.", warmup: "Is a calculator a computer? What goes in and what comes out?", reflect: "Name one input and one output you used today.",
    frames: [{ emoji: "⌨️", caption: "Input: you give information" }, { emoji: "🧠", caption: "Process: the computer follows the code" }, { emoji: "💡", caption: "Output: the computer does something back" }] },
];

/** The concept a text is about, else the first one in the library. */
export const conceptFor = (text: string): ConceptCard => conceptsIn(text)[0] ?? LIB[0];

export function conceptsIn(text: string): ConceptCard[] {
  const t = text.toLowerCase();
  const hits = LIB.filter((c) => c.keys.some((k) => new RegExp(`\\b${k}`).test(t)));
  return hits.length ? hits : [];
}

let seq = 0;
export const newGoalId = () => `g-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/* ---------------- Drafts ---------------- */

/** An activity format from a description, e.g. "students click objects to trigger actions". */
export function draftInteraction(request: string): Interaction {
  const t = request.toLowerCase();
  const c = conceptsIn(request)[0] ?? LIB[0];
  if (/\bclick|trigger|tap|event/.test(t)) return {
    type: "events", prompt: "Click each object. What event happens, and how does the program respond?",
    events: { objects: [
      { id: "o1", emoji: "🐱", label: "Cat", event: "when cat clicked", response: "The cat says “Meow!”" },
      { id: "o2", emoji: "💡", label: "Lamp", event: "when lamp clicked", response: "The lamp turns on" },
      { id: "o3", emoji: "🔔", label: "Bell", event: "when bell clicked", response: "The bell rings" },
      { id: "o4", emoji: "🚗", label: "Car", event: "when car clicked", response: "The car drives forward" },
    ], takeaway: "Each click is an event. The program waits for it, then runs the response joined to it." },
  };
  if (/\border|sequence|arrange|steps/.test(t)) return { type: "order", prompt: "Put the steps in the right order.", order: { items: ["Press button A", "The micro:bit notices the event", "It shows a smile"], explain: "The event happens first; the response comes after.", concept: c.name } };
  if (/\bscratch|makecode|code|program/.test(t)) return { type: "code", prompt: "Open the editor and build it with your partner.", code: { tool: /scratch/.test(t) ? "scratch" : "makecode", url: /scratch/.test(t) ? "https://scratch.mit.edu/projects/editor/" : "https://makecode.microbit.org/", offline: /scratch/.test(t) ? "Use the Scratch app installed on the laptop." : "Use the MakeCode offline app installed on the laptop." } };
  if (/\bexplain|diagram|visual|picture|show/.test(t)) return { type: "visual", prompt: `How ${c.name.toLowerCase()} works`, visual: { frames: c.frames } };
  if (/\breflect|write|describe|why/.test(t)) return { type: "open", prompt: c.reflect };
  return { type: "quiz", prompt: `Which sentence describes ${c.name.toLowerCase()}?`, quiz: { options: [c.explain, "A cable that connects the micro:bit", "A picture on the screen"], answer: 0, explain: c.example, concept: c.name } };
}

export const HARD: [RegExp, string][] = [[/\butili[sz]e\b/gi, "use"], [/\bdemonstrate\b/gi, "show"], [/\bapproximately\b/gi, "about"], [/\binvestigate\b/gi, "find out"], [/\bobserve\b/gi, "watch"], [/\bconstruct\b/gi, "build"], [/\bsubsequently\b/gi, "then"], [/\bcommence\b/gi, "start"], [/\bensure\b/gi, "make sure"], [/\bmodify\b/gi, "change"], [/\bidentify\b/gi, "find"], [/\bin order to\b/gi, "to"]];

/** Clearer student instructions: short sentences, everyday words. */
export function improveInstruction(text: string): { text: string; notes: string[] } {
  const notes: string[] = [];
  let out = text.trim();
  for (const [re, w] of HARD) if (re.test(out)) { out = out.replace(re, w); notes.push(`Simpler word: “${w}”`); }
  const sentences = out.split(/(?<=[.!?])\s+/).flatMap((s) => {
    if (s.split(/\s+/).length <= 15) return [s];
    notes.push("Split a long sentence");
    return s.split(/,\s+(?:and |then )?|;\s+/).map((x, i, arr) => { const y = x.trim().replace(/[.!?]$/, ""); return `${y.charAt(0).toUpperCase()}${y.slice(1)}${i === arr.length - 1 ? (s.match(/[.!?]$/)?.[0] ?? ".") : "."}`; });
  });
  out = sentences.join(" ");
  if (!notes.length) notes.push("Already short and clear: no change needed");
  return { text: out, notes };
}

export function teacherGuidance(a: Pick<FlowActivity, "kind" | "mode" | "title" | "studentText">, l: Pick<Lesson, "title" | "concepts">): string {
  const c = conceptsIn(`${a.title} ${a.studentText ?? ""} ${l.concepts.join(" ")}`)[0];
  const ex = c ? ` Use the example: ${c.example}` : "";
  switch (a.kind) {
    case "explain": case "demo": return `Show it on the board first, then say it in one sentence.${ex} Ask one pair to repeat the idea in their own words.`;
    case "question": case "discuss": return `Ask the question, give pairs 1 minute to talk, then take two or three answers. Accept everyday examples.${c ? ` Listen for: ${c.explain}` : ""}`;
    case "steps": case "codealong": return "Go through the first step together. Then circulate: ask each pair what the next block does before they add it.";
    case "explore": case "challenge": return "Let pairs try first. When a pair is stuck, ask what they expected to happen and what happened instead.";
    case "fix": return "Ask pairs to predict before they test. When something fails, ask them to change one thing at a time.";
    case "check": case "reflect": return `Give pairs time to answer together. Read a few answers aloud (with permission) and connect them to the lesson goal.${c ? ` ${c.reflect}` : ""}`;
    default: return "Explain what pairs will do and how they will know they are finished.";
  }
}

export function warmupIdeas(l: Pick<Lesson, "title" | "concepts" | "focus">): string[] {
  const cs = conceptsIn(`${l.title} ${l.focus} ${l.concepts.join(" ")}`);
  return (cs.length ? cs : LIB.slice(0, 2)).map((c) => c.warmup);
}
export function reflectionIdeas(l: Pick<Lesson, "title" | "concepts" | "focus">): string[] {
  const cs = conceptsIn(`${l.title} ${l.focus} ${l.concepts.join(" ")}`);
  return [...(cs.length ? cs : LIB.slice(0, 2)).map((c) => c.reflect), "What was hard today, and how did you and your partner solve it?"];
}
export function goalIdeas(l: Pick<Lesson, "title" | "concepts" | "focus">): string[] {
  const cs = conceptsIn(`${l.title} ${l.focus} ${l.concepts.join(" ")}`);
  return (cs.length ? cs : LIB.slice(0, 1)).map((c) => `Explain ${c.name.toLowerCase()} with an everyday example and use ${/s$|and/.test(c.name) ? "them" : "it"} in a program`);
}
export function visualFor(text: string) { return (conceptsIn(text)[0] ?? LIB[0]).frames; }

/** Changes an activity from a natural-language request. Returns the changed copy and what was done. */
export function modifyActivity(a: FlowActivity, request: string, l: Pick<Lesson, "title" | "concepts">): { a: FlowActivity; done: string[] } {
  const t = request.toLowerCase();
  const out: FlowActivity = { ...a };
  const done: string[] = [];
  if (/short|simple|clear|easier|younger/.test(t) && a.studentText) { const r = improveInstruction(a.studentText); out.studentText = r.text; done.push("Simplified the student instructions"); }
  if (/question|ask/.test(t)) { const c = conceptsIn(`${a.title} ${l.concepts.join(" ")}`)[0] ?? LIB[0]; out.ask = [...(a.ask ?? []), c.warmup]; done.push("Added a question for the teacher to ask"); }
  if (/visual|picture|diagram|deaf|sign/.test(t)) { out.interaction = out.interaction ?? { type: "visual", prompt: a.title, visual: { frames: visualFor(`${a.title} ${l.concepts.join(" ")}`) } }; out.access = { ...a.access, visualSteps: true }; done.push("Added a visual explanation and marked the steps as visual"); }
  if (/interactive|click|trigger|drag|order|quiz/.test(t)) { out.interaction = draftInteraction(request); done.push(`Added a “${FORMAT_INFO[out.interaction.type].name}” activity`); }
  if (/teacher|guidance/.test(t)) { out.teacher = teacherGuidance(a, l); done.push("Rewrote the teacher guidance"); }
  if (/minute|time|longer|shorter time/.test(t)) { const n = Number(t.match(/(\d+)\s*min/)?.[1]); if (n) { out.minutes = n; done.push(`Set the time to ${n} minutes`); } }
  return { a: { ...out, aiDraft: true }, done };
}

/* ---------------- Review ---------------- */

export type { Finding };

const longest = (s: string) => Math.max(0, ...s.split(/(?<=[.!?])\s+/).map((x) => x.split(/\s+/).filter(Boolean).length));

/** The lesson checks (deterministic, lessonValidation.ts) plus wording hints for young readers. Suggestions only. */
export function reviewLesson(l: Lesson, gradeHint?: number): Finding[] {
  const f = validateLesson(l);
  const young = (gradeHint ?? Number(l.planning?.grade?.match(/\d+/)?.[0] ?? 6)) <= 6;
  const flow = l.flow ?? [];
  for (const a of flow) {
    if (a.studentText && young && longest(a.studentText) > 18) f.push({ level: "check", area: "age", text: `“${a.title}”: a sentence of ${longest(a.studentText)} words. Shorter sentences suit Grade ${l.planning?.grade ?? "5–6"} readers.`, activityId: a.id });
    if (a.studentText && HARD.some(([re]) => new RegExp(re.source, "i").test(a.studentText!))) f.push({ level: "info", area: "age", text: `“${a.title}”: some words could be simpler (try “Improve with the co-author”).`, activityId: a.id });
  }
  return f;
}
