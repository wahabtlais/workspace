/* Finds the coding blocks named in a build step ("Add a “show icon” block inside “on button A pressed”") and says
   which drawer of the editor each one is in. Students then see the blocks as pictures in the editor's own colours,
   in every lesson and every language (block names stay in English, as in the editor), and nobody has to draw or tag
   anything: the Curriculum Manager just writes the step.

   Only blocks on the lists below are recognised. Anything else in the text stays text; nothing is guessed. */

export type CodeTool = "makecode" | "scratch";
export interface Drawer { name: string; color: string; dark?: boolean }
export interface FoundBlock { text: string; drawer: Drawer }

const MC = {
  input: { name: "Input", color: "#c400c4" },
  basic: { name: "Basic", color: "#1676d2" },
  loops: { name: "Loops", color: "#00863d" },
  logic: { name: "Logic", color: "#007f82" },
  variables: { name: "Variables", color: "#dc143c" },
  music: { name: "Music", color: "#d1391b" },
  radio: { name: "Radio", color: "#d1007c" },
  pins: { name: "Pins", color: "#b22222" },
  math: { name: "Math", color: "#9400d3" },
} satisfies Record<string, Drawer>;

const SC = {
  events: { name: "Events", color: "#ffbf00", dark: true },
  motion: { name: "Motion", color: "#3373cc" },
  looks: { name: "Looks", color: "#774dcb" },
  sound: { name: "Sound", color: "#a63fa6" },
  control: { name: "Control", color: "#ffab19", dark: true },
  sensing: { name: "Sensing", color: "#5cb1d6", dark: true },
  operators: { name: "Operators", color: "#59c059", dark: true },
  variables: { name: "Variables", color: "#ff8c1a", dark: true },
} satisfies Record<string, Drawer>;

/** First match wins, so the more specific block comes first. Tested against the start of a block name. */
const KNOWN: Record<CodeTool, [RegExp, Drawer][]> = {
  makecode: [
    [/^on (button|shake|logo|pin|tilt|free ?fall|screen (up|down))\b/i, MC.input],
    [/^(button \S+ is pressed|temperature|light level|acceleration|compass heading)\b/i, MC.input],
    [/^(on start|forever|pause|clear screen)\b/i, MC.basic],
    [/^show (icon|string|number|leds?|arrow)\b/i, MC.basic],
    [/^(repeat\b|while |for )/i, MC.loops],
    [/^(if|else)\b/i, MC.logic],
    [/^(play (tone|melody|sound)|start melody|set volume)\b/i, MC.music],
    [/^(radio|on radio received)\b/i, MC.radio],
    [/^(servo|digital (write|read)|analog (write|read))\b/i, MC.pins],
    [/^pick random\b/i, MC.math],
    [/^(set|change) \S+ (to|by)\b/i, MC.variables],
  ],
  scratch: [
    [/^(when|broadcast)\b/i, SC.events],
    [/^(if on edge|move|turn|glide|go to|point (in|towards)|(set|change) [xy] (to|by))\b/i, SC.motion],
    [/^(say|think|show|hide|next (costume|backdrop)|switch (costume|backdrop)|(set|change) (size|color|colour))\b/i, SC.looks],
    [/^(play sound|start sound|stop all sounds|(set|change) volume)\b/i, SC.sound],
    [/^(wait|repeat|forever|if|else|stop|create clone)\b/i, SC.control],
    [/^(touching|ask|key \S+ pressed|mouse down)\b/i, SC.sensing],
    [/^pick random\b/i, SC.operators],
    [/^(set|change) \S+ (to|by)\b/i, SC.variables],
  ],
};

/** Block names clear enough to recognise without quotation marks. */
const PLAIN: Record<CodeTool, RegExp> = {
  makecode: /\bon button (?:A\s?\+\s?B|A|B) pressed\b|\bon shake\b|\bon start\b|\bshow (?:icon|string|number|leds)\b|\bclear screen\b|\b(?:set (?!it\b|the\b|them\b|your\b)\w+ to|change (?!it\b|the\b|them\b|your\b)\w+ by) \d+/gi,
  scratch: /\bwhen (?:the )?(?:green )?flag clicked\b|\bmove \d+ steps\b|\bnext costume\b|\bwait \d+(?:\.\d+)? seconds?\b|\bif on edge,? bounce\b/gi,
};

const QUOTE = /[“"«]\s*([^“”"«»]+?)\s*[”"»]/g;

const drawerOf = (text: string, tool: CodeTool) => KNOWN[tool].find(([re]) => re.test(text))?.[1];

/** The blocks a step names, in the order it names them, once each. */
export function blocksIn(step: string, tool: CodeTool = "makecode"): FoundBlock[] {
  const hits: { at: number; text: string }[] = [];
  const rest = step.replace(QUOTE, (whole: string, inner: string, at: number) => {
    // “if temp > 20 then … else …”: the test and the other case are shown as two pieces.
    inner.split(/\s*(?:…|\.\.\.)\s*/).filter(Boolean).forEach((part, k) => hits.push({ at: at + k / 10, text: part }));
    return " ".repeat(whole.length);
  });
  for (const m of rest.matchAll(PLAIN[tool])) hits.push({ at: m.index, text: m[0] });
  const out: FoundBlock[] = [];
  for (const h of hits.sort((a, b) => a.at - b.at)) {
    const text = h.text.replace(/[.,!?،]+$/, "");
    const drawer = drawerOf(text, tool);
    if (drawer && !out.some((b) => b.text.toLowerCase() === text.toLowerCase())) out.push({ text, drawer });
  }
  return out;
}

export type StepPicture = "test" | "download" | "connect";
const PICTURES: [StepPicture, RegExp][] = [
  ["connect", /\b(connect|plug|wire|cable)|وصّل|branche/i],
  ["test", /\b(simulator|test)\b|المحاكي|simulateur/i],
  ["download", /\bdownload|نزّل|télécharge/i],
];
/** What a step with no blocks is about, for its picture. */
export const pictureOf = (step: string): StepPicture | undefined => PICTURES.find(([, re]) => re.test(step))?.[0];

/** Whether these steps are done in the coding editor (rather than, say, wiring a sensor). */
export const usesEditor = (steps: string[], tool: CodeTool = "makecode") =>
  steps.some((s) => blocksIn(s, tool).length > 0 || /makecode|scratch/i.test(s) || ["test", "download"].includes(pictureOf(s) ?? ""));
