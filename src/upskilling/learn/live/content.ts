import type { FlowActivity } from "../../types";
import type { ItemDef } from "../../pairs";
import { LIVE_FLOW, LIVE_SCENES, type LiveMoment } from "./model";

/* Curriculum content of the Dancing Ballerina live-coding lesson: what students read and answer, as data.
   It lives on the lesson (Lesson.experience), so the Curriculum Manager edits it, it is saved in the working
   draft, and it reaches classes only through a published release, like every other lesson field.

   What stays in code (model.ts, moments.tsx, scratch.tsx): the order and kind of the moments, the Scratch stage
   and blocks, the scripts each moment shows, what counts as trying a challenge idea, and button labels.
   Text uses **bold** for emphasis. */

export type BlockKey = "flag" | "move" | "next" | "wait" | "forever";
/** Blocks a code-along step can point to with "Show me". */
export const BLOCK_LABEL: Record<BlockKey, string> = {
  flag: "when green flag clicked (Events)", move: "move 10 steps (Motion)", next: "next costume (Looks)", wait: "wait 1 seconds (Control)", forever: "forever (Control)",
};
/** Challenge ideas the sandbox can recognise. Their wording is curriculum content; the test is in model.ts. */
export type IdeaId = "faster" | "travel" | "edge" | "colour";

export interface LiveOption { label: string; why?: string }
/** A question with one right answer: answers are checked automatically. */
export interface LiveQuestion { prompt: string; options: LiveOption[]; answer: number; hint?: string; explain: string; after?: string; concept?: string }
/** A question with no right answer: the class shares ideas. Answers are kept, never marked. */
export interface LivePoll { prompt: string; note?: string; options: { label: string; reply: string }[] }
export interface LiveStep { text: string; block?: BlockKey }
export interface LiveIdea { id: IdeaId; title: string; hint: string; off?: boolean }
export interface LiveReflect {
  /** "I can…" statements students rate themselves on. */
  can: string[];
  /** The three self-rating labels, lowest first. */
  scale: string[];
  /** Options are the blocks flag, forever, next costume (fixed); forever is the answer. */
  block: LiveQuestion;
}

export interface LiveMomentContent {
  title: string;
  /** What the guide says under the moment. Empty = the guide stays quiet. */
  guide?: string;
  heading?: string;
  lead?: string;
  /** The teacher's points in a demonstration, one at a time. */
  points?: string[];
  outro?: string;
  question?: LiveQuestion;
  poll?: LivePoll;
  steps?: LiveStep[];
  ideas?: LiveIdea[];
  likes?: string[];
  reflect?: LiveReflect;
  /** Feedback when the moment's task is done. */
  done?: { title: string; text: string };
  /** The idea revealed after the question (Spot the pattern). */
  reveal?: { title: string; text: string };
}

export interface LiveContent {
  title: string;
  /** One-line mission. */
  line: string;
  intro: string;
  /** Learning goals shown to students. */
  learn: string[];
  scenes: { id: string; title: string; goal: string }[];
  moments: Record<string, LiveMomentContent>;
}

/** Which content each moment carries, so the editor shows the right fields. */
export const MOMENT_PARTS: Record<string, (keyof LiveMomentContent)[]> = {
  "s1.1": ["heading", "lead"], "s1.2": ["poll"], "s1.3": ["heading", "lead", "steps"],
  "s2.1": ["heading", "points", "outro"], "s2.2": ["question"], "s2.3": ["heading", "steps"],
  "s3.1": ["heading", "points"], "s3.2": ["question"], "s3.3": ["heading", "steps"],
  "s4.1": ["heading", "lead", "done"], "s4.2": ["question"], "s4.3": ["heading", "lead", "steps"],
  "s5.1": ["question", "reveal"], "s5.2": ["heading", "steps"], "s5.3": ["heading", "question"],
  "s6.1": ["heading", "lead", "ideas"], "s6.2": ["heading", "lead", "likes"], "s6.3": ["heading", "reflect"],
};

/** The draft content of the pilot (v0.1). No approved Dancing Ballerina plan is in the repository yet. */
export const BALLERINA_CONTENT: LiveContent = {
  title: "Dancing Ballerina",
  line: "Follow your teacher and bring a ballerina to life with code.",
  intro: "A ballerina is waiting on the Scratch stage. With your teacher, you'll give her a script so she starts, moves, changes pose and keeps on dancing.",
  learn: ["Start a script with the green flag", "Make a sprite move", "Animate with costumes", "Repeat with a forever loop"],
  scenes: [
    { id: "s1", title: "Meet the challenge", goal: "See what you'll make today" },
    { id: "s2", title: "Start the dance", goal: "Start a script with the green flag" },
    { id: "s3", title: "Make her move", goal: "Use a motion block" },
    { id: "s4", title: "Create the animation", goal: "Animate with costumes" },
    { id: "s5", title: "Keep dancing", goal: "Repeat with a forever loop" },
    { id: "s6", title: "Your dance challenge", goal: "Make the dance your own" },
  ],
  moments: {
    "s1.1": { title: "Today's project", guide: "Press the green flag on the stage to watch her dance.", heading: "Meet the dancing ballerina", lead: "Your teacher shows today's project on the board. Press the green flag on the stage to watch it too." },
    "s1.2": {
      title: "How does she dance?",
      poll: {
        prompt: "What makes her look like she's dancing?", note: "There's no wrong answer. Choose your idea, then share it with the class.",
        options: [
          { label: "She changes pose again and again", reply: "That's the big idea! Your teacher will show you how it works." },
          { label: "She moves across the stage", reply: "She can! But that's not all. Watch closely as your teacher builds it." },
          { label: "Somebody filmed a real dancer", reply: "Good guess! In Scratch she's actually a drawing. Let's find out how a drawing can dance." },
        ],
      },
    },
    "s1.3": {
      title: "Get Scratch ready", guide: "Tick each step when you've done it in Scratch.", heading: "Get Scratch ready", lead: "Do these in Scratch while your teacher does them on the board.",
      steps: [{ text: "Open Scratch and start a new project." }, { text: "Click **Choose a Sprite** and find the **Ballerina**." }, { text: "Delete the cat: click the bin on its sprite tile." }],
    },
    "s2.1": {
      title: "The green flag block", heading: "The green flag block",
      points: ["This is **when green flag clicked**. It's in **Events**, the yellow blocks.", "It's a **hat block**. It goes on top of a script.", "When you click the green flag, Scratch runs the blocks **under** it."],
      outro: "Your teacher is going to ask a question about it next.",
    },
    "s2.2": {
      title: "Predict: click the flag",
      question: {
        prompt: "Your teacher clicks the green flag. What happens?",
        options: [{ label: "She starts dancing", why: "Not yet! Nothing under the hat block tells her to dance." }, { label: "Nothing happens yet" }, { label: "The ballerina disappears", why: "No block tells her to hide." }],
        answer: 1, hint: "A hat block only starts a script. Is anything under it?", explain: "There are no blocks under the hat, so there's nothing to do yet.", after: "Check it: click the green flag on the stage.", concept: "Events",
      },
    },
    "s2.3": {
      title: "Add the green flag block", guide: "Stuck? Press Show me, or put your hand up.", heading: "Your turn: add the green flag block",
      steps: [{ text: "Click **Events** (yellow).", block: "flag" }, { text: "Drag **when green flag clicked** into the code area.", block: "flag" }],
    },
    "s3.1": {
      title: "Move 10 steps", heading: "Move 10 steps",
      points: ["Blue **Motion** blocks make a sprite move.", "Your teacher snaps **move 10 steps** under the hat block. It clicks into place.", "Click the flag: she moves 10 steps. Try it on the stage!"],
    },
    "s3.2": {
      title: "Predict: 10 becomes 50",
      question: {
        prompt: "Your teacher changes 10 to 50. What will happen?",
        options: [{ label: "She moves further" }, { label: "She moves more slowly", why: "The number isn't about speed. It's about how far." }, { label: "She moves backwards", why: "50 is still a positive number, so she goes the same way." }],
        answer: 0, hint: "The number tells her how many steps to take.", explain: "50 steps is further than 10 steps.", after: "Check it on the stage. Press **Start again** to put her back.", concept: "Motion",
      },
    },
    "s3.3": {
      title: "Make her move", guide: "Click the flag a few times. What happens?", heading: "Your turn: make her move",
      steps: [{ text: "Click **Motion** (blue).", block: "move" }, { text: "Drag **move 10 steps** under your hat block.", block: "move" }, { text: "Click the green flag in Scratch. Did she move?" }],
    },
    "s4.1": {
      title: "Costumes are poses", guide: "Flip through her costumes. It's like a flipbook!", heading: "Costumes are poses",
      lead: "A **costume** is one picture of a sprite. The Ballerina has four. Show them one after another and she seems to move, like a flipbook.",
      done: { title: "That's animation!", text: "Changing costumes quickly makes her look like she's dancing." },
    },
    "s4.2": {
      title: "Predict: three costumes",
      question: {
        prompt: "Your teacher uses three 'next costume' blocks. What will you see?",
        options: [{ label: "Three poses, one at a time", why: "The computer doesn't stop between blocks. It's very fast!" }, { label: "Only the last pose. It's too fast to see the others" }, { label: "Nothing at all", why: "Each block does change her costume. Just very quickly." }],
        answer: 1, hint: "Is anything telling the computer to slow down?", explain: "Computers run blocks very fast. Without a pause, you only see the end.", after: "Check it on the stage. Watch closely!", concept: "Animation",
      },
    },
    "s4.3": {
      title: "Add a pause", guide: "Tip: type 0.5 into the wait block.", heading: "Your turn: add a pause", lead: "Your teacher puts a **wait** after each costume change. Build it too.",
      steps: [
        { text: "Add **next costume** under the hat. It's in **Looks** (purple).", block: "next" }, { text: "Add **wait 1 seconds** under it. It's in **Control** (orange).", block: "wait" },
        { text: "Click the **1** and type **0.5**." }, { text: "Add **next costume** and **wait** two more times." }, { text: "Click the green flag. Can you see each pose now?" },
      ],
    },
    "s5.1": {
      title: "Spot the pattern",
      question: {
        prompt: "Look at the code on the board. What do you notice?",
        options: [{ label: "The same two blocks again and again" }, { label: "The script is upside down", why: "The hat block is on top, so it's the right way up." }, { label: "It has too many colours", why: "Colours show the kind of block. Look at the order instead." }],
        answer: 0, hint: "Read the blocks from the top. Do any repeat?", explain: "next costume, wait, next costume, wait… The same pair repeats.", concept: "Loops",
      },
      reveal: { title: "Your teacher's idea: use a loop", text: "A loop repeats blocks for you. **forever** repeats them until you click stop." },
    },
    "s5.2": {
      title: "Use a forever loop", guide: "The stop sign stops a forever loop.", heading: "Your turn: use a forever loop",
      steps: [{ text: "Drag **forever** under the hat. It's in **Control**.", block: "forever" }, { text: "Put one **next costume** and one **wait 0.5 seconds** inside it." }, { text: "Drag the extra blocks back to the palette to delete them." }, { text: "Click the flag. Click the stop sign to stop her." }],
    },
    "s5.3": {
      title: "She's flickering!", guide: "Run it first. What looks wrong?", heading: "She's flickering!",
      question: {
        prompt: "A friend's ballerina changes pose far too fast. Run their code on the stage, then choose the best fix.",
        options: [{ label: "Put a wait block inside the loop" }, { label: "Put a wait block above the loop", why: "That waits once, then the loop runs at full speed again." }, { label: "Take the forever loop away", why: "Then she'd only change pose once." }],
        answer: 0, hint: "Where do the blocks repeat? The pause has to repeat too.", explain: "A wait inside the loop pauses after every costume change. Try the fixed code on the stage.", concept: "Debugging",
      },
    },
    "s6.1": {
      title: "Make it your own", guide: "There's no wrong answer. Try something, then run it!", heading: "Make it your own",
      lead: "Change your dance: try it on the stage here, then build it in Scratch. Pick any idea, or try your own.",
      ideas: [
        { id: "faster", title: "Make her dance faster", hint: "Which block decides how long each pose stays on the stage?" },
        { id: "travel", title: "Make her travel across the stage", hint: "Have a look in the blue Motion blocks." },
        { id: "edge", title: "Keep her on the stage", hint: "When she reaches the edge, she needs to turn around. One Motion block does that." },
        { id: "colour", title: "Add a colourful twist", hint: "Try an effect from the purple Looks blocks, or choose a new backdrop." },
      ],
    },
    "s6.2": { title: "Show your dance", heading: "Show your dance", lead: "Your teacher will ask some of you to show your dance to the class.", likes: ["The moves", "The speed", "The colours", "The backdrop"] },
    "s6.3": {
      title: "What did you learn?", guide: "Be honest. 'Not yet' is a fine answer.", heading: "What did you learn?",
      reflect: {
        can: ["Start a script with the green flag", "Animate a sprite with costumes", "Keep her dancing with a forever loop"],
        scale: ["Not yet", "Getting there", "I can!"],
        block: {
          prompt: "Which block keeps her dancing?",
          options: [{ label: "when green flag clicked", why: "The green flag starts the script, but it only runs once. Look for the loop." }, { label: "forever" }, { label: "next costume", why: "next costume changes her pose once. Look for the loop." }],
          answer: 1, explain: "forever repeats the dance until you click stop.", concept: "Loops",
        },
      },
    },
  },
};

/** A moment's content: the lesson's, else the built-in draft (so a missing field never empties a screen). */
export function momentContent(c: LiveContent, id: string): LiveMomentContent {
  return c.moments[id] ?? BALLERINA_CONTENT.moments[id] ?? { title: id };
}

/** A moment as students see it: its structure (model.ts) with its curriculum text. */
export type TextMoment = LiveMoment & { title: string; guide?: string };
export interface TextScene { id: string; title: string; goal: string; moments: TextMoment[] }

/** The lesson's scenes with their text, in teaching order. */
export function liveScenes(c: LiveContent): TextScene[] {
  return LIVE_SCENES.map((s) => {
    const t = c.scenes.find((x) => x.id === s.id) ?? BALLERINA_CONTENT.scenes.find((x) => x.id === s.id);
    return { id: s.id, title: t?.title ?? s.id, goal: t?.goal ?? "", moments: s.moments.map((m) => { const mc = momentContent(c, m.id); return { ...m, title: mc.title, guide: mc.guide?.trim() || undefined }; }) };
  });
}

/* ---------------- answers ---------------- */

/** The answerable items of the lesson, written as they are saved for the pair. Keys are stable across versions. */
export function liveItems(c: LiveContent, flow?: FlowActivity[]): ItemDef[] {
  const act = (m: string) => flow?.find((a) => a.moments?.includes(m))?.id ?? `bl-${m}`;
  const out: ItemDef[] = [];
  for (const { m } of LIVE_FLOW) {
    const mc = momentContent(c, m.id);
    const key = `live.${m.id}`;
    if (mc.poll) out.push({ key, activityId: act(m.id), kind: "choice", question: mc.poll.prompt, options: mc.poll.options.map((o) => o.label) });
    if (mc.question) out.push(questionItem(key, act(m.id), mc.question));
    if (mc.ideas) out.push({ key, activityId: act(m.id), kind: "text", question: `${mc.title}: what did you change in your dance?` });
    if (mc.reflect) {
      out.push({ key: `${key}.can`, activityId: act(m.id), kind: "text", question: `How well can you… ${mc.reflect.can.join(" · ")}`, options: mc.reflect.scale });
      out.push(questionItem(`${key}.block`, act(m.id), mc.reflect.block));
    }
  }
  return out;
}

function questionItem(key: string, activityId: string, q: LiveQuestion): ItemDef {
  const plain = (s: string) => s.replace(/\*\*/g, "");
  return { key, activityId, kind: "choice", question: plain(q.prompt), options: q.options.map((o) => plain(o.label)), correctAnswer: plain(q.options[q.answer]?.label ?? ""), explain: plain(q.explain), ...(q.concept ? { concept: q.concept } : {}) };
}

/* ---------------- earlier text overrides ---------------- */

/** Content with the text overrides saved before the lesson content became editable (Lesson.portalText). */
export function withLegacyText(c: LiveContent, over?: Record<string, string>): LiveContent {
  const out: LiveContent = JSON.parse(JSON.stringify(c));
  if (!over) return out;
  const v = (k: string) => over[k]?.trim() || undefined;
  out.title = v("lesson.title") ?? out.title;
  out.line = v("lesson.line") ?? out.line;
  out.intro = v("lesson.intro") ?? out.intro;
  out.scenes.forEach((s) => { s.title = v(`scene.${s.id}.title`) ?? s.title; s.goal = v(`scene.${s.id}.goal`) ?? s.goal; });
  Object.entries(out.moments).forEach(([id, m]) => { m.title = v(`moment.${id}.title`) ?? m.title; const g = v(`moment.${id}.guide`); if (g) m.guide = g; });
  return out;
}
