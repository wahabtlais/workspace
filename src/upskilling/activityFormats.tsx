import * as React from "react";
import { ArrowLeft, ArrowRight, Check, Code2, Eye, Hand, Info, ListOrdered, MessageSquareText, MousePointerClick, PenLine, RotateCcw, Shapes, Shuffle, Sparkles, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityAccess, Interaction, InteractionType, SortItem, VisualFrame } from "./types";
import type { ItemDef } from "./pairs";
import { StepCoach } from "./StepCoach";

/* Native CodeBrave activity formats. The same component renders an activity in the Student Portal and in the
   Lesson Studio preview, so what the Curriculum Manager previews is what students get.

   Each format is described once in FORMAT_DEFS: its name, an empty configuration, its deterministic checks and
   the answer the Student Portal records. The Lesson Studio editor (formatEditors.tsx), the student renderer
   below, the lesson checks (lessonValidation.ts) and response capture (pairs.ts) all read the same entry. A new
   format is one new entry plus one editor and one renderer, never a lesson-specific component.
   Objective formats (quiz, order, sort) report whether the first answer was right; open answers go to the teacher. */

export interface FormatIssue { level: "fix" | "check"; text: string; access?: boolean }

interface FormatDef {
  name: string;
  blurb: string;
  icon: LucideIcon;
  /** Right or wrong can be checked. */
  objective: boolean;
  /** An empty configuration, ready to fill in. */
  blank: () => Interaction;
  /** What is missing or inconsistent for the format to work. Deterministic: no AI. */
  validate: (it: Interaction) => FormatIssue[];
  /** The answer the Student Portal records for the activity, if the format has one. */
  item?: (it: Interaction, activityId: string) => ItemDef | undefined;
}

const filled = (xs: string[] | undefined) => (xs ?? []).map((x) => x.trim()).filter(Boolean);
const dupes = (xs: string[]) => xs.filter((x, i) => xs.findIndex((y) => y.toLowerCase() === x.toLowerCase()) !== i);
export const isWebLink = (u?: string) => !!u && /^https?:\/\/\S+\.\S+/.test(u.trim());
const sortAnswer = (s: NonNullable<Interaction["sort"]>, place: (x: SortItem) => number | undefined) =>
  s.items.filter((x) => x.label.trim()).map((x) => `${x.label}: ${s.groups[place(x) ?? -1] ?? "?"}`).join(" · ");

export const FORMAT_DEFS: Record<InteractionType, FormatDef> = {
  quiz: {
    name: "Knowledge check", blurb: "One question, a few answers, an explanation. Right or wrong is checked.", icon: Check, objective: true,
    blank: () => ({ type: "quiz", prompt: "", quiz: { options: ["", ""], answer: 0, explain: "" } }),
    validate: (it) => {
      const q = it.quiz; const out: FormatIssue[] = [];
      if (!q || filled(q.options).length < 2) out.push({ level: "fix", text: "needs at least two answers" });
      else if (!q.options[q.answer]?.trim()) out.push({ level: "fix", text: "the right answer isn't set: tick one of the answers you wrote" });
      if (q && dupes(filled(q.options)).length) out.push({ level: "fix", text: "two answers are the same" });
      if (q && !q.explain.trim()) out.push({ level: "check", text: "no explanation after a right answer" });
      return out;
    },
    item: (it, activityId) => it.quiz && { key: `int.${activityId}`, activityId, kind: "choice", question: it.prompt, options: it.quiz.options, correctAnswer: it.quiz.options[it.quiz.answer], explain: it.quiz.explain, concept: it.quiz.concept },
  },
  order: {
    name: "Put in order", blurb: "Students arrange steps or blocks in the right sequence.", icon: ListOrdered, objective: true,
    blank: () => ({ type: "order", prompt: "", order: { items: ["", "", ""] } }),
    validate: (it) => {
      const items = filled(it.order?.items); const out: FormatIssue[] = [];
      if (items.length < 2) out.push({ level: "fix", text: "fewer than two items to put in order" });
      if (dupes(items).length) out.push({ level: "fix", text: "two items are the same, so students can't tell them apart" });
      return out;
    },
    item: (it, activityId) => it.order && { key: `int.${activityId}`, activityId, kind: "order", question: it.prompt, correctAnswer: filled(it.order.items).join(" → "), explain: it.order.explain, concept: it.order.concept },
  },
  sort: {
    name: "Sort into groups", blurb: "Students place each card in the right group, then check. Right or wrong is checked.", icon: Shapes, objective: true,
    blank: () => ({ type: "sort", prompt: "", sort: { groups: ["", ""], items: [{ id: "s1", emoji: "", label: "", group: 0 }, { id: "s2", emoji: "", label: "", group: 1 }] } }),
    validate: (it) => {
      const s = it.sort; const out: FormatIssue[] = [];
      const groups = filled(s?.groups); const items = (s?.items ?? []).filter((x) => x.label.trim());
      if (groups.length < 2) out.push({ level: "fix", text: "needs at least two named groups" });
      if (items.length < 2) out.push({ level: "fix", text: "needs at least two cards to sort" });
      if (s && items.some((x) => !s.groups[x.group]?.trim())) out.push({ level: "fix", text: "a card belongs to a group that has no name" });
      if (dupes(items.map((x) => x.label.trim())).length) out.push({ level: "fix", text: "two cards have the same name" });
      if (s && groups.length >= 2 && s.groups.some((g, k) => g.trim() && !items.some((x) => x.group === k))) out.push({ level: "check", text: "a group has no cards in it" });
      return out;
    },
    item: (it, activityId) => it.sort && { key: `int.${activityId}`, activityId, kind: "order", question: it.prompt, correctAnswer: sortAnswer(it.sort, (x) => x.group), explain: it.sort.explain, concept: it.sort.concept },
  },
  events: {
    name: "Click to trigger", blurb: "Students click objects to fire an event and watch what happens.", icon: MousePointerClick, objective: false,
    blank: () => ({ type: "events", prompt: "", events: { objects: [{ id: "o1", emoji: "🐱", label: "", event: "when clicked", response: "" }] } }),
    validate: (it) => {
      const objs = it.events?.objects ?? []; const out: FormatIssue[] = [];
      if (!objs.some((o) => o.label.trim() && o.response.trim())) out.push({ level: "fix", text: "no object with a name and a response" });
      else if (objs.some((o) => o.label.trim() && !o.response.trim())) out.push({ level: "check", text: "an object has no response, so nothing happens when students click it" });
      return out;
    },
  },
  visual: {
    name: "Explanation with pictures", blurb: "A picture-led explanation, one frame per idea: a picture, a title and a few words.", icon: Eye, objective: false,
    blank: () => ({ type: "visual", prompt: "", visual: { frames: [{ emoji: "💡", caption: "" }] } }),
    validate: (it) => {
      const fs = it.visual?.frames ?? []; const out: FormatIssue[] = [];
      if (!fs.some((f) => f.caption.trim() || f.text?.trim())) out.push({ level: "fix", text: "no frame has words yet" });
      if (fs.some((f) => f.image?.trim() && !isWebLink(f.image))) out.push({ level: "fix", text: "a picture link isn't a web address (https://…)" });
      if (fs.some((f) => f.image?.trim() && !f.alt?.trim())) out.push({ level: "fix", text: "a picture has no description for students who can't see it (alt text)", access: true });
      return out;
    },
  },
  code: {
    name: "Coding in MakeCode or Scratch", blurb: "Opens the real editor for hands-on coding, with steps students tick here.", icon: Code2, objective: false,
    blank: () => ({ type: "code", prompt: "", code: { tool: "makecode", url: "https://makecode.microbit.org/" } }),
    validate: (it) => (!isWebLink(it.code?.url) ? [{ level: "fix", text: "no valid editor or project link (https://…)" }] : []),
  },
  open: {
    name: "Written answer", blurb: "Students write or type an answer. The teacher reviews it.", icon: PenLine, objective: false,
    blank: () => ({ type: "open", prompt: "" }),
    validate: () => [],
    item: (it, activityId) => ({ key: `int.${activityId}`, activityId, kind: "text", question: it.prompt }),
  },
};

/** Names, descriptions and icons (kept for the places that only need those). */
export const FORMAT_INFO = FORMAT_DEFS as Record<InteractionType, Pick<FormatDef, "name" | "blurb" | "icon" | "objective">>;
export const FORMATS = Object.keys(FORMAT_DEFS) as InteractionType[];
export const blankInteraction = (type: InteractionType): Interaction => FORMAT_DEFS[type].blank();

/** Everything that stops a format from working, including the prompt students read. */
export function formatIssues(it: Interaction): FormatIssue[] {
  const def = FORMAT_DEFS[it.type];
  if (!def) return [{ level: "fix", text: `unknown format “${it.type}”` }];
  // Pictures and coding carry their own words (frames, steps); their heading is optional.
  const promptNeeded = it.type !== "visual" && it.type !== "code";
  return [...(promptNeeded && !it.prompt.trim() ? [{ level: "fix" as const, text: "no question or prompt for students" }] : []), ...def.validate(it)];
}

/** The answer an activity's format records in the Student Portal (none for formats students only explore). */
export const interactionItem = (it: Interaction, activityId: string) => FORMAT_DEFS[it.type]?.item?.(it, activityId);

/** Deterministic shuffle, different from the original order when possible. */
function shuffled<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const out = arr.map((x, i) => ({ x, k: ((h ^ (i * 2654435761)) >>> 0) % 1000 })).sort((a, b) => a.k - b.k).map((r) => r.x);
  return out.length > 1 && out.every((x, i) => x === arr[i]) ? [...out.slice(1), out[0]] : out;
}

export interface FormatAnswer { answer: string; correct?: boolean }

interface ViewProps {
  it: Interaction;
  saved?: string;
  onAnswer?: (a: FormatAnswer) => void;
  /** Lesson Studio preview: links say they open the real tool. */
  preview?: boolean;
  /** Ticked checklist steps (coding steps), kept with the learner's progress. */
  checked?: string[];
  onTick?: (id: string) => void;
}

export function InteractionView({ it, saved, onAnswer, preview, checked, onTick }: ViewProps) {
  const def = FORMAT_DEFS[it.type];
  if (!def) return null;
  const Icon = def.icon;
  return (
    <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-cb-impact"><Icon className="size-4" />{it.code ? `Coding in ${it.code.tool === "scratch" ? "Scratch" : "MakeCode"}` : def.name}</p>
      {it.prompt && <p className="mt-2 whitespace-pre-line text-[18px] font-semibold leading-snug">{it.prompt}</p>}
      <div className="mt-3">
        {it.type === "quiz" && it.quiz && <QuizFormat q={it.quiz} saved={saved} onAnswer={onAnswer} />}
        {it.type === "order" && it.order && <OrderFormat items={filled(it.order.items)} explain={it.order.explain} saved={saved} onAnswer={onAnswer} seed={it.prompt} />}
        {it.type === "sort" && it.sort && <SortFormat s={it.sort} saved={saved} onAnswer={onAnswer} />}
        {it.type === "events" && it.events && <EventsFormat ev={it.events} />}
        {it.type === "visual" && it.visual && <VisualFormat frames={it.visual.frames} steps={it.visual.steps} />}
        {it.type === "code" && it.code && <CodeFormat code={it.code} preview={preview} checked={checked} onTick={onTick} />}
        {it.type === "open" && <OpenFormat saved={saved} onAnswer={onAnswer} />}
      </div>
    </div>
  );
}

const choiceCls = (state: "idle" | "right" | "wrong" | "dim") => cn("w-full rounded-2xl px-4 py-3 text-start text-[16px] font-semibold ring-2 transition",
  state === "right" ? "bg-cb-mint/60 ring-cb-green" : state === "wrong" ? "bg-red-50 ring-red-300" : state === "dim" ? "bg-white text-muted ring-line opacity-60" : "bg-white ring-line hover:ring-cb-green");

const Right = ({ title, children }: { title: string; children?: React.ReactNode }) => <p className="flex items-start gap-2 rounded-2xl bg-cb-mint/40 px-4 py-3 text-[15.5px]"><Check className="mt-0.5 size-5 shrink-0 text-cb-impact" /><span><b>{title}</b> {children}</span></p>;
const Retry = ({ children }: { children: React.ReactNode }) => <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-[15.5px]"><RotateCcw className="mt-0.5 size-5 shrink-0 text-amber-700" /><span>{children}</span></p>;

function QuizFormat({ q, saved, onAnswer }: { q: NonNullable<Interaction["quiz"]>; saved?: string; onAnswer?: (a: FormatAnswer) => void }) {
  const opts = q.options.map((o, i) => ({ o, i })).filter((x) => x.o.trim());
  const [pick, setPick] = React.useState<number | null>(() => { const i = saved ? q.options.indexOf(saved) : -1; return i >= 0 ? i : null; });
  const ok = pick === q.answer;
  return (
    <div className="space-y-2">
      {opts.map(({ o, i }) => (
        <button key={i} onClick={() => { if (ok) return; setPick(i); onAnswer?.({ answer: o, correct: i === q.answer }); }}
          className={choiceCls(pick === null ? "idle" : i === pick ? (ok ? "right" : "wrong") : ok ? "dim" : "idle")}>{o}</button>
      ))}
      {pick !== null && (ok ? <Right title="Yes!">{q.explain}</Right> : <Retry><b>Not quite.</b> {q.retry?.trim() || "Try another answer."}</Retry>)}
    </div>
  );
}

function OrderFormat({ items, explain, saved, onAnswer, seed }: { items: string[]; explain?: string; saved?: string; onAnswer?: (a: FormatAnswer) => void; seed: string }) {
  const pool = React.useMemo(() => shuffled(items, seed || items.join()), [items, seed]);
  const [built, setBuilt] = React.useState<string[]>(() => (saved ? saved.split(" → ").filter((x) => items.includes(x)) : []));
  const [checked, setChecked] = React.useState<boolean | null>(() => (saved ? saved === items.join(" → ") : null));
  const left = pool.filter((x) => !built.includes(x));
  const check = () => { const right = built.join(" → ") === items.join(" → "); setChecked(right); onAnswer?.({ answer: built.join(" → "), correct: right }); };
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-[13.5px] text-muted"><Hand className="size-4" />Tap the cards in the right order.</p>
      <ol className="min-h-[52px] space-y-1.5 rounded-2xl border-2 border-dashed border-line p-2">
        {built.map((x, i) => <li key={x}><button onClick={() => { setBuilt(built.filter((y) => y !== x)); setChecked(null); }} className="flex w-full items-center gap-2 rounded-xl bg-cb-mint/40 px-3 py-2 text-start text-[15.5px] font-semibold"><b className="font-mono text-cb-impact">{i + 1}.</b>{x}</button></li>)}
        {!built.length && <li className="px-2 py-2 text-[14px] text-subtle">Your order appears here.</li>}
      </ol>
      <div className="flex flex-wrap gap-2">{left.map((x) => <button key={x} onClick={() => { setBuilt([...built, x]); setChecked(null); }} className="rounded-xl bg-white px-3 py-2 text-[15px] font-semibold ring-2 ring-line hover:ring-cb-green">{x}</button>)}</div>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={built.length !== items.length} onClick={check} className="inline-flex items-center gap-1.5 rounded-2xl bg-cb-deep px-4 py-2 text-[15px] font-semibold text-white disabled:opacity-40"><Check className="size-4" />Check my order</button>
        <button onClick={() => { setBuilt([]); setChecked(null); }} className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[14px] font-semibold text-muted hover:bg-black/5"><Shuffle className="size-4" />Start again</button>
      </div>
      {checked === true && <Right title="That's the right order.">{explain}</Right>}
      {checked === false && <Retry><b>Not quite. Tap a card to take it out and try again.</b></Retry>}
    </div>
  );
}

/** Each card goes into one group; "Check" marks every card and explains it. Saved as "card: group · …". */
function SortFormat({ s, saved, onAnswer }: { s: NonNullable<Interaction["sort"]>; saved?: string; onAnswer?: (a: FormatAnswer) => void }) {
  const items = s.items.filter((x) => x.label.trim());
  const groups = s.groups.map((g, k) => ({ g, k })).filter((x) => x.g.trim());
  const [place, setPlace] = React.useState<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    for (const part of saved?.split(" · ") ?? []) { const [label, g] = part.split(": "); const it = items.find((x) => x.label === label); const k = s.groups.indexOf(g); if (it && k >= 0) out[it.id] = k; }
    return out;
  });
  const [checked, setChecked] = React.useState(() => !!saved && items.every((x) => place[x.id] !== undefined));
  const all = items.every((x) => place[x.id] !== undefined);
  const right = items.every((x) => place[x.id] === x.group);
  const check = () => { setChecked(true); onAnswer?.({ answer: sortAnswer(s, (x) => place[x.id]), correct: right }); };
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-[13.5px] text-muted"><Hand className="size-4" />Choose a group for each card, then check.</p>
      <ul className="space-y-2">
        {items.map((x) => {
          const at = place[x.id];
          const ok = checked && at === x.group;
          const wrong = checked && at !== undefined && at !== x.group;
          return (
            <li key={x.id} className={cn("rounded-2xl p-3 ring-2", ok ? "bg-cb-mint/40 ring-cb-green" : wrong ? "bg-red-50 ring-red-300" : "bg-[#f8faf9] ring-line")}>
              <div className="flex flex-wrap items-center gap-2">
                {x.emoji && <span className="text-[30px] leading-none" aria-hidden>{x.emoji}</span>}
                <span className="min-w-[120px] flex-1 text-[16px] font-semibold">{x.label}</span>
                <span className="flex flex-wrap gap-1.5" role="group" aria-label={`Group for ${x.label}`}>
                  {groups.map(({ g, k }) => (
                    <button key={k} onClick={() => { setPlace({ ...place, [x.id]: k }); setChecked(false); }} aria-pressed={at === k}
                      className={cn("rounded-xl px-3 py-1.5 text-[14px] font-semibold ring-2 transition", at === k ? "bg-cb-deep text-white ring-cb-deep" : "bg-white ring-line hover:ring-cb-green")}>{g}</button>
                  ))}
                </span>
                {ok && <Check className="size-5 text-cb-impact" aria-label="Right" />}
                {wrong && <X className="size-5 text-red-600" aria-label="Not this group" />}
              </div>
              {checked && at !== undefined && x.why && <p className="mt-1.5 text-[14px] text-fg/75">{x.why}</p>}
            </li>
          );
        })}
      </ul>
      <button disabled={!all} onClick={check} className="inline-flex items-center gap-1.5 rounded-2xl bg-cb-deep px-4 py-2 text-[15px] font-semibold text-white disabled:opacity-40"><Check className="size-4" />Check my groups</button>
      {checked && (right ? <Right title="All in the right groups!">{s.explain}</Right> : <Retry><b>Some cards are in the wrong group.</b> Move the ones marked with a cross, then check again.</Retry>)}
    </div>
  );
}

function EventsFormat({ ev }: { ev: NonNullable<Interaction["events"]> }) {
  const objs = ev.objects.filter((o) => o.label.trim());
  const [fired, setFired] = React.useState<string | null>(null);
  const [seen, setSeen] = React.useState<string[]>([]);
  const cur = objs.find((o) => o.id === fired);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {objs.map((o) => (
          <button key={o.id} onClick={() => { setFired(o.id); setSeen((s) => (s.includes(o.id) ? s : [...s, o.id])); }} aria-pressed={fired === o.id}
            className={cn("flex flex-col items-center gap-1 rounded-2xl p-4 ring-2 transition", fired === o.id ? "bg-cb-mint/50 ring-cb-green" : "bg-[#f8faf9] ring-line hover:ring-cb-green")}>
            <span className={cn("text-[44px] leading-none transition", fired === o.id && "scale-110")} aria-hidden>{o.emoji}</span>
            <span className="text-[15px] font-bold">{o.label}</span>
            {seen.includes(o.id) && <Check className="size-4 text-cb-impact" aria-label="Tried" />}
          </button>
        ))}
      </div>
      <div className="min-h-[64px] rounded-2xl bg-cb-deep px-4 py-3 text-white" aria-live="polite">
        {cur ? <p className="text-[16px]"><span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[13px] text-cb-green">{cur.event}</span> <ArrowRight className="mx-1 inline size-4 rtl:rotate-180" /> <b>{cur.response}</b></p>
          : <p className="text-[15px] text-white/70">Click something to make an event happen.</p>}
      </div>
      {ev.takeaway && seen.length === objs.length && objs.length > 0 && <p className="flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-[15.5px]"><Sparkles className="mt-0.5 size-5 shrink-0 text-sky-700" />{ev.takeaway}</p>}
    </div>
  );
}

function FramePicture({ f, big }: { f: VisualFrame; big?: boolean }) {
  if (f.image?.trim() && isWebLink(f.image)) return <img src={f.image} alt={f.alt ?? ""} className={cn("w-full rounded-xl object-contain", big ? "max-h-64" : "max-h-32")} />;
  return f.emoji ? <span className={cn("leading-none", big ? "text-[84px]" : "text-[48px]")} aria-hidden>{f.emoji}</span> : null;
}

/** Frames side by side, or (steps) one at a time like turning the pages of a story. */
function VisualFormat({ frames, steps }: { frames: VisualFrame[]; steps?: boolean }) {
  const fs = frames.filter((f) => f.caption.trim() || f.emoji.trim() || f.text?.trim() || f.image?.trim());
  const [page, setPage] = React.useState(0);
  if (steps && fs.length > 1) {
    const f = fs[Math.min(page, fs.length - 1)];
    return (
      <div className="rounded-2xl bg-[#f8faf9] p-5 text-center ring-1 ring-line">
        <div key={page} className="flex justify-center animate-pop-in"><FramePicture f={f} big /></div>
        {f.caption && <p className="mx-auto mt-4 max-w-md text-[20px] font-semibold leading-snug">{f.caption}</p>}
        {f.text && <p className="mx-auto mt-1.5 max-w-md text-[16px] text-fg/80">{f.text}</p>}
        <div className="mt-5 flex items-center justify-center gap-3">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[14px] font-semibold text-muted hover:bg-black/5 disabled:opacity-30"><ArrowLeft className="size-4 rtl:rotate-180" />Back</button>
          <span className="text-[13px] text-muted" aria-live="polite">{page + 1} of {fs.length}</span>
          <button disabled={page >= fs.length - 1} onClick={() => setPage(page + 1)} className="inline-flex items-center gap-1 rounded-xl bg-cb-deep px-3 py-1.5 text-[14px] font-semibold text-white disabled:opacity-30">Next<ArrowRight className="size-4 rtl:rotate-180" /></button>
        </div>
      </div>
    );
  }
  return (
    <ol className={cn("grid gap-2", fs.length > 1 && "sm:grid-cols-2", fs.length > 2 && "lg:grid-cols-3")}>
      {fs.map((f, i) => (
        <li key={i} className="flex flex-col items-center gap-2 rounded-2xl bg-[#f8faf9] p-4 text-center ring-1 ring-line">
          {fs.length > 1 && <span className="text-[12px] font-bold text-muted">{i + 1}</span>}
          <FramePicture f={f} />
          {f.caption && <span className="text-[15.5px] font-semibold">{f.caption}</span>}
          {f.text && <span className="text-[14.5px] text-fg/80">{f.text}</span>}
        </li>
      ))}
    </ol>
  );
}

/** An external editor. CodeBrave opens it and keeps the checklist; it can't see what students build there. */
function CodeFormat({ code, preview, checked, onTick }: { code: NonNullable<Interaction["code"]>; preview?: boolean; checked?: string[]; onTick?: (id: string) => void }) {
  const tool = code.tool === "makecode" ? "MakeCode" : "Scratch";
  const steps = filled(code.steps).map((text, k) => ({ id: `code-${k}`, text }));
  const [local, setLocal] = React.useState<string[]>([]);
  const tick = (id: string) => (onTick ? onTick(id) : setLocal((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id])));
  return (
    <div className="space-y-3">
      <StepCoach steps={steps} tool={code.tool} url={code.url} checked={checked ?? local} onTick={tick} preview={preview} always />
      <p className="flex items-start gap-2 text-[13.5px] text-muted"><Info className="mt-0.5 size-4 shrink-0" />Your project stays in {tool}: show it to your teacher when you're done.</p>
      {code.offline && <p className="text-[14px] text-muted">No internet? {code.offline}</p>}
    </div>
  );
}

function OpenFormat({ saved, onAnswer }: { saved?: string; onAnswer?: (a: FormatAnswer) => void }) {
  const [text, setText] = React.useState(saved ?? "");
  return (
    <div className="space-y-2">
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer here…" aria-label="Your answer" className="w-full rounded-2xl border-2 border-line p-3 text-[16px] focus:border-cb-green focus:outline-none" />
      <div className="flex items-center gap-3">
        <button disabled={!text.trim() || text.trim() === saved} onClick={() => onAnswer?.({ answer: text.trim() })} className="inline-flex items-center gap-1.5 rounded-2xl bg-cb-deep px-4 py-2 text-[15px] font-semibold text-white disabled:opacity-40"><MessageSquareText className="size-4" />Save our answer</button>
        {saved && text.trim() === saved && <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-cb-impact"><Check className="size-4" />Saved</span>}
      </div>
    </div>
  );
}

/** Student-facing accessibility support: a sign-language version where one exists. Captions and visual steps
    are properties of the content itself and are checked in the Lesson Studio. */
export function AccessBar({ access }: { access?: ActivityAccess }) {
  if (!access?.signVideo) return null;
  return (
    <a href={access.signVideo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-violet-100 px-3 py-2 text-[14.5px] font-semibold text-violet-900 hover:bg-violet-200">
      <Hand className="size-4" />Watch in {access.signLanguage || "sign language"}
    </a>
  );
}
