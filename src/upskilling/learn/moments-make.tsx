import * as React from "react";
import { ArrowRight, BadgeCheck, Cable, Check, Columns2, Download, ExternalLink, Eye, Hand, HelpCircle, Hourglass, Lightbulb, Maximize2, PlayCircle, RotateCcw, SkipForward, Square, Undo2, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Block, Microbit } from "../interactives";
import { LedThumb } from "./art";
import { framesOf, planOrDefault } from "./badge";
import { Btn, Choice, Feedback, Heading, Lead, Panel, Question, useAdvance, type MomentEntry, type MomentProps } from "./kit";
import { PARTNER, type BadgeItem } from "./model";
import { recordResponse } from "../pairs";
import { useMyStudent } from "../progress";
import { useClassLesson } from "../versions";
import { badgeItems } from "../wrapup";
import { usePlayer } from "./moments-understand";
import { L, useLearn, useMomentData, useOut, useRec, type Verification } from "./state";

/* ---------------- shared ---------------- */

const itemLabel = (it: BadgeItem) => (it.kind === "icon" ? `show icon ${it.value}` : `show string "${it.value}"`);

export function PlanCode({ items, itemsB, active, show = 99 }: { items: BadgeItem[]; itemsB?: BadgeItem[]; active?: number; show?: number }) {
  const visible = (list: BadgeItem[]) => list.filter((it) => (it.kind === "icon" ? show >= 6 : show >= (/^my name is$/i.test(it.value.trim()) ? 4 : 5)));
  return (
    <div className="space-y-3" dir="ltr">
      {[{ ev: "on button A pressed", list: items }, ...(itemsB ? [{ ev: "on button B pressed", list: itemsB }] : [])].map((g, gi) => (
        <div key={g.ev} className="space-y-1.5">
          <Block tone="input">{g.ev}</Block>
          <div className="ms-4 min-h-6 space-y-1.5 border-s-4 border-[#d400d4]/40 ps-2">
            {visible(g.list).map((it, i) => <Block key={i} tone="basic" active={gi === 0 && active === i} className="animate-pop-in">{itemLabel(it)}</Block>)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BadgeStatus({ v, note, size = "md" }: { v: Verification; note?: string; size?: "sm" | "md" }) {
  const map = {
    not_requested: { Icon: Hand, title: "Show your badge to your teacher", body: "When it works on the micro:bit, your teacher will check it.", cls: "bg-white ring-1 ring-line text-fg", icls: "bg-slate-100 text-slate-600" },
    waiting: { Icon: Hourglass, title: "Waiting for your teacher", body: "Show your badge to your teacher. You can keep going meanwhile.", cls: "bg-[#fff6d8] ring-1 ring-amber-200 text-amber-950", icls: "bg-amber-200 text-amber-900" },
    verified: { Icon: BadgeCheck, title: "Badge checked by your teacher", body: "Your teacher saw your badge working on a real micro:bit.", cls: "bg-cb-deep text-white", icls: "bg-cb-green text-cb-deep" },
    try_again: { Icon: RotateCcw, title: "Your teacher asked you to try again", body: note || "Have another look at your badge, then show your teacher again.", cls: "bg-[#ffe9e3] ring-1 ring-[#ffc6b8] text-[#7a2a16]", icls: "bg-[#ffc6b8] text-[#7a2a16]" },
  }[v];
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl", size === "sm" ? "p-3" : "p-4", map.cls)}>
      <span className={cn("flex shrink-0 items-center justify-center rounded-xl", size === "sm" ? "size-9" : "size-11", map.icls)}><map.Icon className={size === "sm" ? "size-5" : "size-6"} /></span>
      <div><p className={cn("font-semibold", size === "sm" ? "text-[14.5px]" : "text-[16px]")}>{map.title}</p><p className={cn("opacity-80", size === "sm" ? "text-[13px]" : "text-[14px]")}>{map.body}</p></div>
    </div>
  );
}

/* ================= C1 Your badge, your blocks ================= */

function C1_1({ id }: MomentProps) {
  const out = useOut();
  const plan = planOrDefault(out);
  const r = usePlayer();
  const rec = useRec(id);
  return (
    <div className="space-y-4">
      <Heading kicker="Create">This is what you'll build</Heading>
      <div className="grid items-center gap-6 rounded-3xl bg-white p-5 ring-1 ring-line md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3">
          <Microbit frame={r.frame} onA={r.running ? undefined : () => r.play(framesOf(plan), () => L().complete(id))} highlight={r.running ? undefined : "A"} />
          <Btn tone={rec.status ? "line" : "go"} size="sm" disabled={r.running} onClick={() => r.play(framesOf(plan), () => L().complete(id))}><PlayCircle className="size-4" />{rec.status ? "Play again" : "Play the preview"}</Btn>
        </div>
        <PlanCode items={plan} itemsB={out.option === "B" ? out.planB : undefined} active={r.active} />
      </div>
      <p className="text-[15px] text-muted">In MakeCode, you'll put these blocks together. Then your real micro:bit will do this.</p>
    </div>
  );
}

const BLOCKS = [
  { key: "event", block: <Block tone="input">on button A pressed</Block>, what: "Waits for someone to press button A. The blocks inside run when they do.", cat: "Input", color: "#d400d4" },
  { key: "string", block: <Block tone="basic">show string "My name is"</Block>, what: "Shows words on the LED lights, one letter at a time.", cat: "Basic", color: "#1e5fb3" },
  { key: "icon", block: <Block tone="basic">show icon ♥</Block>, what: "Shows a picture on the LED lights.", cat: "Basic", color: "#1e5fb3" },
];
function C1_2({ id }: MomentProps) {
  const out = useOut();
  const list = out.option === "B" ? [...BLOCKS, { key: "eventB", block: <Block tone="input">on button B pressed</Block>, what: "Waits for button B: your partner's badge goes inside.", cat: "Input", color: "#d400d4" }] : BLOCKS;
  const [opened, setOpened] = useMomentData<string[]>(id, "opened", []);
  const open = (k: string) => { if (opened.includes(k)) return; const n = [...opened, k]; setOpened(n); if (n.length === list.length) L().complete(id); };
  return (
    <Panel className="space-y-3">
      <Heading>The blocks you need</Heading>
      <p className="text-[15px] text-muted">Tap each block to see what it does and where to find it.</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {list.map((b) => {
          const isOpen = opened.includes(b.key);
          return (
            <button key={b.key} onClick={() => open(b.key)} aria-expanded={isOpen} className={cn("rounded-2xl border-2 p-3 text-start transition", isOpen ? "border-cb-green/50 bg-white" : "border-line bg-white hover:border-cb-green")}>
              <div className="flex items-center justify-between gap-2"><div className="min-w-0">{b.block}</div>{isOpen && <Check className="size-5 shrink-0 text-cb-impact" />}</div>
              {isOpen && (
                <div className="mt-2 space-y-1.5 animate-fade-in">
                  <p className="text-[14.5px]">{b.what}</p>
                  <p className="text-[13px] text-muted">Find it in <span className="rounded-full px-2 py-0.5 text-[12px] font-bold text-white" style={{ background: b.color }}>{b.cat}</span></p>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/* ================= simulated MakeCode ================= */

type McArea = "toolbox" | "workspace" | "simulator" | "download";
const CATS: [string, string][] = [["Basic", "#1e5fb3"], ["Input", "#d400d4"], ["Music", "#e63022"], ["Led", "#5c2d91"], ["Radio", "#e3008c"], ["Loops", "#00a65a"], ["Logic", "#00a4a6"], ["Variables", "#dc143c"], ["Math", "#9400d3"]];

/** A stand-in for MakeCode, clearly labelled. In class, students use the real MakeCode in another tab or window. */
export function SimMakeCode({ step = 99, items, itemsB, highlight, hotspots, onHotspot, className, compact }: {
  step?: number; items: BadgeItem[]; itemsB?: BadgeItem[]; highlight?: McArea; hotspots?: { area: McArea; state: "next" | "done" | "wait" }[]; onHotspot?: (a: McArea) => void; className?: string; compact?: boolean;
}) {
  const r = usePlayer();
  const hot = (a: McArea) => hotspots?.find((h) => h.area === a);
  const ring = (a: McArea) => (highlight === a ? "ring-4 ring-cb-green ring-offset-2" : "");
  const spot = (a: McArea, pos: string) => {
    const h = hot(a);
    if (!h) return null;
    return (
      <button onClick={() => onHotspot?.(a)} disabled={h.state === "wait"} aria-label={`MakeCode ${a}${h.state === "done" ? ", seen" : ""}`} className={cn("absolute z-10", pos)}>
        {h.state === "done" ? <span className="flex size-8 items-center justify-center rounded-full bg-cb-green text-cb-deep shadow-lg"><Check className="size-4" /></span>
          : h.state === "next" ? <span className="relative flex size-8"><span className="absolute inset-0 animate-ping rounded-full bg-cb-green/70" /><span className="relative size-8 rounded-full bg-cb-green ring-4 ring-white" /></span>
            : <span className="block size-5 rounded-full bg-white/70 ring-2 ring-slate-300" />}
      </button>
    );
  };
  return (
    <div className={cn("relative flex flex-col overflow-hidden rounded-2xl bg-[#f0f3f9] ring-1 ring-[#cfd7ea]", className)} dir="ltr">
      <div className="flex items-center gap-2 bg-[#3454d1] px-3 py-2 text-white">
        <span className="flex size-6 items-center justify-center rounded bg-white/20 text-[11px] font-bold">MC</span>
        <span className="text-[13px] font-semibold">MakeCode</span>
        <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">Simulated</span>
        <span className="ms-auto hidden gap-1 sm:flex"><span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#3454d1]">Blocks</span><span className="rounded px-2 py-0.5 text-[11px]">JavaScript</span></span>
      </div>
      <div className={cn("grid flex-1 gap-0", compact ? "grid-cols-[96px_1fr]" : "grid-cols-[120px_110px_1fr] sm:grid-cols-[150px_120px_1fr]")}>
        {!compact && (
          <div className={cn("relative flex flex-col items-center gap-2 border-e border-[#cfd7ea] bg-[#e4e9f5] p-2", ring("simulator"))}>
            {spot("simulator", "end-1 top-1")}
            <div className="origin-top scale-[.62] sm:scale-75"><Microbit frame={r.frame} size="sm" onA={step >= 4 && !r.running ? () => r.play(framesOf(items.filter((it) => (it.kind === "icon" ? step >= 6 : true)))) : undefined} /></div>
            <div className={cn("relative -mt-8 w-full sm:-mt-6", ring("download"))}>
              {spot("download", "-end-1 -top-3")}
              <span className="flex items-center justify-center gap-1.5 rounded-lg bg-[#5c2d91] px-2 py-2 text-[12px] font-semibold text-white"><Download className="size-3.5" />Download</span>
            </div>
          </div>
        )}
        <div className={cn("relative space-y-1 border-e border-[#cfd7ea] bg-white p-2", ring("toolbox"))}>
          {spot("toolbox", "end-1 top-1")}
          {CATS.map(([n, c]) => <div key={n} className="flex items-center gap-1.5 rounded px-1 py-1 text-[11.5px] font-medium text-slate-700"><span className="size-2.5 rounded-sm" style={{ background: c }} />{n}</div>)}
        </div>
        <div className={cn("relative min-h-52 bg-[linear-gradient(#e7ecf7_1px,transparent_1px),linear-gradient(90deg,#e7ecf7_1px,transparent_1px)] bg-[size:20px_20px] p-3", ring("workspace"))}>
          {spot("workspace", "end-2 top-2")}
          {step >= 2 && (
            <div className="mb-3 flex flex-wrap gap-2 opacity-70">
              <Block tone="basic" className="bg-[#1e90ff]">on start</Block>
              <Block tone="loop" className="bg-[#1e90ff]">forever</Block>
            </div>
          )}
          {step >= 3 && <PlanCode items={items} itemsB={itemsB && step >= 7 ? itemsB : undefined} show={step} />}
          {step < 2 && <p className="pt-10 text-center text-[12px] text-slate-400">Workspace</p>}
        </div>
      </div>
    </div>
  );
}

/* ================= C2 Get ready for MakeCode ================= */

const TOUR: { area: McArea; name: string; text: string }[] = [
  { area: "toolbox", name: "Toolbox", text: "All the blocks live here, in coloured groups. Basic is blue. Input is pink." },
  { area: "workspace", name: "Workspace", text: "Drag blocks here and snap them together to build your program." },
  { area: "simulator", name: "Simulator", text: "A micro:bit on the screen. Press A here to test your program." },
  { area: "download", name: "Download", text: "Sends your program to the real micro:bit." },
];
function C2_1({ id }: MomentProps) {
  const out = useOut();
  const [seen, setSeen] = useMomentData<McArea[]>(id, "seen", []);
  const [open, setOpen] = useMomentData<McArea | null>(id, "open", null);
  const nextArea = TOUR.find((t) => !seen.includes(t.area))?.area;
  const tap = (a: McArea) => {
    setOpen(a);
    if (seen.includes(a) || a !== nextArea) return;
    const n = [...seen, a];
    setSeen(n);
    if (n.length === TOUR.length) L().complete(id);
  };
  const cur = TOUR.find((t) => t.area === open);
  return (
    <div className="space-y-4">
      <Heading kicker="MakeCode tour">Tap the glowing dot to meet each part of MakeCode.</Heading>
      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <SimMakeCode items={planOrDefault(out)} step={1} highlight={open ?? undefined} onHotspot={tap}
          hotspots={TOUR.map((t) => ({ area: t.area, state: seen.includes(t.area) ? "done" : t.area === nextArea ? "next" : "wait" }))} />
        <div className="min-h-32">
          {cur ? (
            <Panel className="space-y-1.5 animate-pop-in"><p className="kicker text-cb-impact">{cur.name}</p><p className="text-[16px]">{cur.text}</p></Panel>
          ) : <div className="rounded-3xl border-2 border-dashed border-line p-5 text-[15px] text-muted">The tour goes in the order you'll use the parts.</div>}
        </div>
      </div>
      <p className="text-[13px] text-muted">This picture of MakeCode is simulated for the prototype.</p>
    </div>
  );
}

const C2_2 = ({ id }: MomentProps) => (
  <Panel>
    <Question id={id} prompt="Where do you drag blocks to build your program?" answer={1} cols={3}
      options={[{ label: "The toolbox", why: "The toolbox is where blocks wait. Where do you build?" }, { label: "The workspace" }, { label: "The simulator", why: "The simulator tests your program. Where do you build it?" }]}
      right="You drag blocks into the workspace and snap them together." hint="It's the big space with the grid." showMe="" />
  </Panel>
);

function C2_3({ id }: MomentProps) {
  const advance = useAdvance();
  return (
    <Panel className="space-y-4">
      <Heading kicker="Pair programming">Choose your roles</Heading>
      <div className="grid gap-3 sm:grid-cols-2">
        {[["Driver", "Lea", "Uses the mouse and keyboard in MakeCode."], ["Navigator", PARTNER, "Reads the steps, checks the plan, and helps spot mistakes."]].map(([role, who, what]) => (
          <div key={role} className="rounded-2xl bg-canvas p-4">
            <p className="kicker text-cb-impact">{role}</p>
            <p className="mt-1 text-[18px] font-semibold">{who}</p>
            <p className="text-[14.5px] text-muted">{what}</p>
          </div>
        ))}
      </div>
      <p className="flex items-center gap-2 text-[14.5px] text-muted"><Users className="size-4" />Swap roles every 5 minutes. Your teacher will remind you.</p>
      <div className="flex justify-end"><Btn tone="go" onClick={() => { L().complete(id); advance(); }}>We're ready<ArrowRight className="size-4 rtl:rotate-180" /></Btn></div>
    </Panel>
  );
}

/* ================= C3 Build (works beside MakeCode) ================= */

interface Step { key: string; text: string; check: string; stuck: string; doing: string }
function buildSteps(name: string, option?: "A" | "B"): Step[] {
  const s: Step[] = [
    { key: "open", text: "Open MakeCode.", check: "MakeCode is open.", stuck: "Ask your teacher if the page doesn't open.", doing: "opening MakeCode" },
    { key: "new", text: "Click New Project. Type the name Name Badge. Click Create.", check: "You see 'on start' and 'forever' blocks.", stuck: "Those two blocks come with every new project. You can leave them empty.", doing: "starting a new project" },
    { key: "event", text: "Click Input. Drag 'on button A pressed' into the workspace.", check: "A pink block that says 'on button A pressed'.", stuck: "Input is pink. Look near the top of the toolbox.", doing: "adding 'on button A pressed'" },
    { key: "intro", text: "Click Basic. Drag 'show string' inside 'on button A pressed'. Type: My name is", check: "'show string' clicks into place inside the pink block.", stuck: "Drop it so it snaps in. You'll hear a click.", doing: "adding 'My name is'" },
    { key: "name", text: `Add another 'show string' under it. Type your name${name ? ` (${name})` : ""}.`, check: "Two 'show string' blocks, one under the other.", stuck: "Your name in English letters.", doing: "adding your name" },
    { key: "icon", text: "From Basic, add 'show icon' at the bottom. Pick your feeling icon.", check: "Three blocks inside, in your planned order.", stuck: "Click the small picture in 'show icon' to change it.", doing: "adding your feeling icon" },
  ];
  if (option === "B") s.push({ key: "eventB", text: "Add 'on button B pressed' from Input, and build your partner's badge inside it.", check: "Two pink blocks, one for A and one for B.", stuck: "Click the 'A' in the block to change it to 'B'.", doing: "building your partner's badge" });
  s.push({ key: "check", text: "Check the order. Does it match your plan?", check: "The same order as your plan.", stuck: "The micro:bit runs blocks from top to bottom.", doing: "checking the order" });
  return s;
}
const stepNumberFor = (k: string) => ({ open: 1, new: 2, event: 3, intro: 4, name: 5, icon: 6, eventB: 7, check: 8 })[k] ?? 0;

function useWide() {
  const [wide, setWide] = React.useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches);
  React.useEffect(() => { const m = window.matchMedia("(min-width: 1024px)"); const f = () => setWide(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return wide;
}

function C3({ id }: MomentProps) {
  const out = useOut();
  const plan = planOrDefault(out);
  const nameItem = plan.find((i) => i.kind === "text" && !/^my name is$/i.test(i.value.trim()));
  const steps = buildSteps(nameItem?.value ?? "", out.option);
  const [done, setDone] = useMomentData<string[]>(id, "done", []);
  const [helped, setHelped] = useMomentData<string[]>(id, "helped", []);
  const [stuckOpen, setStuckOpen] = React.useState(false);
  const [replay, setReplay] = React.useState(0);
  const [overlay, setOverlay] = React.useState(false);
  const [welcome, setWelcome] = React.useState(false);
  const layout = useLearn((s) => s.layout);
  const wide = useWide();
  // Side by side needs room: on tablets in portrait and phones the lesson always shows one step at a time (spec §2.13).
  const side = wide && layout !== "full";
  const cur = steps.find((s) => !done.includes(s.key));
  const allDone = !cur;
  const builtStep = Math.max(0, ...done.map(stepNumberFor));
  const finishStep = () => {
    if (!cur) return;
    const n = [...done, cur.key];
    setDone(n);
    setStuckOpen(false);
    if (n.length === steps.length) L().complete(id, { help: helped.length > 0 });
  };
  const stuck = () => { setStuckOpen(!stuckOpen); if (cur && !helped.includes(cur.key)) setHelped([...helped, cur.key]); };

  // Welcome back when the student returns from the real MakeCode tab (page visibility, not focus).
  React.useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible" && useLearn.getState().makecodeOpenedAt && !side) setWelcome(true); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [side]);
  const openReal = () => { L().markMakeCode(); window.open("https://makecode.microbit.org/#editor", "codebrave-makecode"); };
  const openSim = () => { L().markMakeCode(); setOverlay(true); };
  const closeSim = () => { setOverlay(false); if (cur) setWelcome(true); };

  const stepCard = cur && (
    <div key={cur.key} className="space-y-3 animate-pop-in">
      <p className="text-[19px] font-semibold leading-snug">{cur.text}</p>
      <p className="flex items-start gap-2 rounded-xl bg-cb-mint/40 px-3 py-2 text-[14.5px] text-cb-deep"><Eye className="mt-0.5 size-4 shrink-0" /><span><b>Check:</b> {cur.check}</span></p>
      {(!side || stuckOpen) && <div key={replay} className="overflow-hidden rounded-xl ring-1 ring-[#cfd7ea]">
        <SimMakeCode compact items={plan} itemsB={out.option === "B" ? out.planB : undefined} step={stepNumberFor(cur.key)} highlight={cur.key === "open" || cur.key === "new" ? undefined : "workspace"} className="pointer-events-none max-h-56" />
      </div>}
      {stuckOpen && <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[14.5px] text-amber-950 animate-fade-in"><Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" />{cur.stuck}</p>}
      <div className="flex flex-wrap gap-2">
        {cur.key === "open" && (side
          ? <Btn tone="primary" onClick={() => L().markMakeCode()}><Maximize2 className="size-4" />It's open on the right</Btn>
          : <Btn tone="primary" onClick={openSim}><Maximize2 className="size-4" />Open MakeCode</Btn>)}
        <Btn tone="go" onClick={finishStep}><Check className="size-4" />Done, next step</Btn>
        <Btn tone="line" size="sm" onClick={stuck}><HelpCircle className="size-4" />Stuck?</Btn>
        {!side && <Btn tone="ghost" size="sm" onClick={() => setReplay(replay + 1)}><RotateCcw className="size-4" />Show me again</Btn>}
      </div>
    </div>
  );

  const finished = (
    <ol className="space-y-1.5">
      {steps.filter((s) => done.includes(s.key)).map((s) => (
        <li key={s.key} className="flex items-center gap-2 text-[14px] text-muted"><span className="flex size-5 items-center justify-center rounded-full bg-cb-green text-cb-deep"><Check className="size-3" /></span><span className="line-clamp-1">{s.text}</span></li>
      ))}
    </ol>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Heading kicker="Build in MakeCode">{allDone ? "All steps done!" : "One step at a time"}</Heading>
        {wide && <div className="inline-flex rounded-2xl bg-white p-1 text-[13px] ring-1 ring-line" role="group" aria-label="Layout">
          <button onClick={() => L().setLayout("compact")} aria-pressed={side} className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold", side ? "bg-cb-deep text-white" : "text-muted")}><Columns2 className="size-4" />Side by side</button>
          <button onClick={() => L().setLayout("full")} aria-pressed={!side} className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold", !side ? "bg-cb-deep text-white" : "text-muted")}><Square className="size-4" />One at a time</button>
        </div>}
      </div>

      {side ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(300px,380px)_1fr]">
          <div className="space-y-4 rounded-3xl bg-white p-4 ring-1 ring-line">
            <p className="kicker text-muted">Name Badge · Build</p>
            {finished}
            {stepCard}
            {allDone && <Feedback tone="right" title="You built your badge!">Now let's test it.</Feedback>}
          </div>
          <div className="space-y-2">
            <SimMakeCode items={plan} itemsB={out.option === "B" ? out.planB : undefined} step={builtStep} highlight={cur && cur.key !== "open" && cur.key !== "new" ? "workspace" : undefined} className="min-h-[420px]" />
            <p className="text-[12.5px] text-muted">Simulated MakeCode, for this prototype. In class this is the real MakeCode in its own window, next to the lesson. The blocks appear here as you finish each step.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr_minmax(0,320px)]">
          <Panel className="space-y-4">
            {cur && done.length > 0 && <div><p className="kicker mb-2 text-muted">Done so far</p>{finished}</div>}
            {cur && (
              <div className="rounded-2xl bg-[#eef1fb] p-4">
                <p className="kicker text-[#3454d1]">Your next step in MakeCode</p>
                {stepCard}
              </div>
            )}
            {allDone && <>{finished}<Feedback tone="right" title="You built your badge!">Now let's test it.</Feedback></>}
          </Panel>
          <div className="space-y-3">
            <Panel className="space-y-2.5">
              <p className="text-[15px] font-semibold">MakeCode</p>
              <Btn tone="primary" className="w-full" onClick={openSim}><Maximize2 className="size-4" />Open MakeCode (simulated)</Btn>
              <Btn tone="line" size="sm" className="w-full" onClick={openReal}><ExternalLink className="size-4" />Open the real MakeCode</Btn>
              <p className="text-[12.5px] text-muted">The real MakeCode opens in another tab. This prototype can't see your work there; it keeps your place here.</p>
            </Panel>
          </div>
        </div>
      )}

      {overlay && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-ink-950/60 p-2 backdrop-blur-sm sm:p-6 animate-fade-in" role="dialog" aria-label="MakeCode (simulated)">
          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-2">
            <div className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-pop">
              {cur && <p className="min-w-0 flex-1 truncate px-2 text-[14px]"><b>Your step:</b> {cur.text}</p>}
              <Btn tone="go" size="sm" onClick={closeSim}><Undo2 className="size-4" />Back to the lesson</Btn>
            </div>
            <SimMakeCode items={plan} itemsB={out.option === "B" ? out.planB : undefined} step={builtStep + 1} className="flex-1" />
          </div>
        </div>
      )}
      {welcome && cur && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950/40 p-4 animate-fade-in" role="dialog" aria-label="Welcome back">
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-pop animate-pop-in">
            <p className="text-[20px] font-semibold">Welcome back! You were {cur.doing}.</p>
            <div className="grid gap-2">
              <Btn tone="go" onClick={() => { finishStep(); setWelcome(false); }}><Check className="size-4" />I finished this step</Btn>
              <Btn tone="line" onClick={() => { stuck(); setStuckOpen(true); setWelcome(false); }}><HelpCircle className="size-4" />I need help with this step</Btn>
              <Btn tone="ghost" onClick={() => { setReplay(replay + 1); setWelcome(false); }}><RotateCcw className="size-4" />Show me the step again</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= T1 Test and fix ================= */

function T1_1({ id }: MomentProps) {
  const out = useOut();
  const plan = planOrDefault(out);
  const r = usePlayer();
  const choose = (v: "same" | "different") => { L().setOut({ testResult: v }); L().complete(id); };
  return (
    <div className="space-y-4">
      <Heading kicker="Test">What should happen, and what happened?</Heading>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel className="flex flex-col items-center gap-3">
          <p className="kicker text-muted">What should happen (your plan)</p>
          <Microbit frame={r.frame} onA={r.running ? undefined : () => r.play(framesOf(plan))} highlight={r.running ? undefined : "A"} />
          <p className="text-[13px] text-muted">Press A to see your plan</p>
        </Panel>
        <Panel className="flex flex-col justify-center gap-3">
          <p className="kicker text-muted">What happened</p>
          <Lead>Press button A on MakeCode's simulator. Did it do the same?</Lead>
          <div className="grid gap-2">
            <Choice state={out.testResult === "same" ? "picked" : "idle"} onClick={() => choose("same")}>Yes, the same!</Choice>
            <Choice state={out.testResult === "different" ? "picked" : "idle"} onClick={() => choose("different")}>Something was different</Choice>
          </div>
        </Panel>
      </div>
      {out.testResult === "same" && <Feedback tone="right" title="It works in the simulator!">Next, the real micro:bit. <button className="ms-1 underline underline-offset-2" onClick={() => choose("different")}>Something looks wrong?</button></Feedback>}
    </div>
  );
}

const FIXES = [
  { k: "nothing", p: "Nothing happens when I press A", fix: "Check that your blocks are inside the pink 'on button A pressed' block. Loose blocks don't run." },
  { k: "order", p: "The order is wrong", fix: "Move the blocks so they match your plan, from top to bottom." },
  { k: "name", p: "My name looks wrong", fix: "Check the spelling in the second 'show string'. Use English letters." },
  { k: "icon", p: "There's no picture at the end", fix: "Add 'show icon' from Basic at the bottom, inside the pink block." },
];
function T1_2({ id }: MomentProps) {
  const [pick, setPick] = useMomentData<string | null>(id, "pick", null);
  const f = FIXES.find((x) => x.k === pick);
  return (
    <div className="space-y-4">
      <Heading kicker="Fix it">What was different?</Heading>
      <div className="grid gap-2.5 sm:grid-cols-2">{FIXES.map((x) => <Choice key={x.k} state={pick === x.k ? "picked" : "idle"} onClick={() => setPick(x.k)}>{x.p}</Choice>)}</div>
      {f && (
        <Panel className="space-y-3 animate-pop-in">
          <p className="flex items-start gap-2 text-[16px]"><Lightbulb className="mt-0.5 size-5 shrink-0 text-amber-600" />{f.fix}</p>
          <Btn tone="go" onClick={() => L().complete(id)}><Check className="size-4" />I tried the fix</Btn>
        </Panel>
      )}
    </div>
  );
}

function T1_3({ id }: MomentProps) {
  const [ans, setAns] = useMomentData<string | null>(id, "ans", null);
  const pick = (a: string) => { setAns(a); L().complete(id, { help: a === "no" }); };
  return (
    <Panel className="space-y-3">
      <Heading>Did it work this time?</Heading>
      <div className="flex flex-wrap gap-2"><Choice state={ans === "yes" ? "picked" : "idle"} onClick={() => pick("yes")}>Yes!</Choice><Choice state={ans === "no" ? "picked" : "idle"} onClick={() => pick("no")}>Still not working</Choice></div>
      {ans === "yes" && <Feedback tone="right" title="You fixed it!">That's called debugging.</Feedback>}
      {ans === "no" && <Feedback tone="info" title="Ask your teacher.">Put your hand up. Your teacher will come to you. You can still continue.</Feedback>}
    </Panel>
  );
}

/* ================= T2 On the real micro:bit ================= */

const SEND = [
  { Icon: Cable, t: "Connect the micro:bit to the computer with the USB cable." },
  { Icon: Download, t: "In MakeCode, click Download." },
  { Icon: Lightbulb, t: "Wait for the light on the back of the micro:bit to stop flashing." },
];
function T2_1({ id }: MomentProps) {
  const [n, setN] = useMomentData<number>(id, "n", 0);
  const next = () => { const v = n + 1; setN(v); if (v === SEND.length) L().complete(id); };
  const s = SEND[Math.min(n, SEND.length - 1)];
  return (
    <div className="space-y-4">
      <Heading kicker="Send it">Send your badge to the micro:bit</Heading>
      <div className="flex flex-wrap items-center gap-2">
        {SEND.slice(0, n).map((x) => <span key={x.t} className="inline-flex items-center gap-1.5 rounded-full bg-cb-mint/60 px-3 py-1 text-[13px] font-semibold text-cb-deep"><Check className="size-3.5" /><x.Icon className="size-3.5" /></span>)}
      </div>
      {n < SEND.length ? (
        <Panel key={n} className="flex flex-col items-center gap-4 text-center animate-pop-in sm:flex-row sm:text-start">
          <span className="flex size-24 shrink-0 items-center justify-center rounded-[28%] bg-[#e0ecff] text-[#2c5cc5]"><s.Icon className="size-12" strokeWidth={1.6} /></span>
          <div className="space-y-3"><p className="text-[19px] font-semibold">{s.t}</p><Btn tone="go" onClick={next}><Check className="size-4" />Done</Btn></div>
        </Panel>
      ) : <Feedback tone="right" title="Sent!">Your program is on the micro:bit.</Feedback>}
      <p className="text-[13px] text-muted">These steps depend on your school's devices. In this prototype nothing is sent to a real micro:bit. <a className="font-medium text-cb-impact underline underline-offset-2" href="https://youtu.be/ilxmk_OYiE0" target="_blank" rel="noreferrer">Watch how (video)</a></p>
    </div>
  );
}

function T2_5({ id }: MomentProps) {
  const [ans, setAns] = useMomentData<string | null>(id, "ans", null);
  const pick = (a: string) => { setAns(a); L().complete(id); };
  return (
    <Panel className="space-y-3">
      <Heading>Press button A on your real micro:bit. Does it work?</Heading>
      <div className="flex flex-wrap gap-2"><Choice state={ans === "yes" ? "picked" : "idle"} onClick={() => pick("yes")}>Yes!</Choice><Choice state={ans === "no" ? "picked" : "idle"} onClick={() => pick("no")}>Not yet</Choice></div>
      {ans === "yes" && <Feedback tone="right" title="Your badge works!">It says who you are and how you feel.</Feedback>}
      {ans === "no" && <Feedback tone="info" title="Try these">Check the cable. Click Download again. Still stuck? Ask your teacher.</Feedback>}
    </Panel>
  );
}

function T2_6() {
  const v = useLearn((s) => s.verification);
  const note = useLearn((s) => s.teacherNote);
  React.useEffect(() => { if (useLearn.getState().verification === "not_requested") L().setVerification("waiting"); }, []);
  return (
    <div className="space-y-3">
      <Heading kicker="Show your teacher">Show your badge to your teacher</Heading>
      <BadgeStatus v={v} note={note} />
      <p className="text-[14px] text-muted">Your teacher checks the real badge. You can keep going: this never stops your lesson.</p>
    </div>
  );
}

/* ================= T3 Quick check ================= */

/** A check question whose answers are also saved for the teacher, like the checks in every other lesson. */
function CheckQuestion(p: React.ComponentProps<typeof Question>) {
  const { studentId, present, classId } = useMyStudent();
  const item = badgeItems(useClassLesson("l-name-badge", classId)?.flow).find((x) => x.key === `badge.${p.id}`);
  return <Question {...p} onPick={(i, correct) => item && recordResponse(studentId, present, classId, "l-name-badge", { item, answer: p.options[i].label?.toString() ?? "", correct })} />;
}

const T3_1 = ({ id }: MomentProps) => <CheckQuestion id={id} kicker="A few quick questions. It's OK to make mistakes." prompt="In the Name Badge, which part is the input?" answer={0}
  options={[{ label: "Pressing button A" }, { label: "The LED lights", why: "The lights show things. They are the output." }, { label: "The smiley", why: "The smiley is shown at the end. It's part of the output." }]}
  right="Pressing button A goes in. It starts the badge." hint="What do you do to start the badge?" showMe="" />;
const T3_2 = ({ id }: MomentProps) => <CheckQuestion id={id} kicker="Quick check" prompt="What is sequencing?" answer={1}
  options={[{ label: "Making the micro:bit go faster", why: "Speed isn't it. Think about the socks and shoes." }, { label: "Putting instructions in a specific order" }, { label: "Drawing a picture on the lights", why: "That's an icon. Think about the order of blocks." }]}
  right="Sequencing means putting instructions in a specific order. The micro:bit runs them top to bottom." hint="Remember the socks and shoes." showMe="" />;
const T3_3 = ({ id }: MomentProps) => <CheckQuestion id={id} kicker="Quick check" prompt="Which part of the micro:bit showed the output?" answer={0}
  options={[{ label: "The LED lights" }, { label: "Button A", why: "Button A is the input. What showed your name?" }, { label: "The USB port", why: "The USB port sends programs and power. What showed your name?" }]}
  right="The LED lights showed your name and your icon." hint="Where did you see your name?" showMe="" />;

/* ================= T4 Reflect ================= */

const STATEMENTS = ["I can name the parts of the micro:bit.", "I can explain input, processor and output.", "I can explain sequencing.", "I can use MakeCode blocks to show icons.", "I made a Name Badge that shows how I feel.", "I sent my program to a micro:bit."];
const SCALE = ["Not yet", "With help", "On my own"];
function T4_1({ id }: MomentProps) {
  const [ratings, setRatings] = useMomentData<number[]>(id, "ratings", []);
  const rate = (i: number, v: number) => { const n = [...ratings]; n[i] = v; setRatings(n); if (n.filter((x) => x !== undefined && x !== null).length === STATEMENTS.length) L().complete(id); };
  const cur = STATEMENTS.findIndex((_, i) => ratings[i] === undefined || ratings[i] === null);
  return (
    <div className="space-y-4">
      <Heading kicker="Reflect · There are no wrong answers">What can you do now?</Heading>
      <ul className="space-y-2">
        {STATEMENTS.map((s, i) => (i < (cur === -1 ? STATEMENTS.length : cur) ? (
          <li key={s} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 text-[15px] ring-1 ring-line">
            <span>{s}</span>
            <span className="flex gap-1">{SCALE.map((l, v) => <button key={l} onClick={() => rate(i, v)} aria-pressed={ratings[i] === v} className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", ratings[i] === v ? "bg-cb-deep text-white" : "text-muted hover:bg-canvas")}>{l}</button>)}</span>
          </li>
        ) : i === cur ? (
          <li key={s} className="space-y-3 rounded-3xl bg-white p-5 shadow-card ring-1 ring-line animate-pop-in">
            <p className="text-[19px] font-semibold">{s}</p>
            <div className="grid grid-cols-3 gap-2">{SCALE.map((l, v) => <Choice key={l} onClick={() => rate(i, v)} className="justify-center text-center text-[15px]">{l}</Choice>)}</div>
          </li>
        ) : null))}
      </ul>
    </div>
  );
}

function Prompt({ id, q, starters, optional }: { id: string; q: string; starters?: string[]; optional?: boolean }) {
  const advance = useAdvance();
  const rec = useRec(id);
  const [text, setText] = useMomentData<string>(id, "text", "");
  const [draft, setDraft] = React.useState(text);
  return (
    <div className="space-y-4">
      <Heading kicker={optional ? "Reflect · Optional" : "Reflect"}>{q}</Heading>
      {starters && <div className="flex flex-wrap gap-2">{starters.map((s) => <button key={s} onClick={() => setDraft(draft ? `${draft} ${s}` : s)} className="rounded-full bg-cb-mint/60 px-3 py-1.5 text-[14px] font-medium text-cb-deep hover:bg-cb-mint">{s}</button>)}</div>}
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="Write your answer here…" aria-label={q}
        className="w-full rounded-2xl border-2 border-line bg-white p-4 text-[17px] leading-relaxed focus:border-cb-green focus:outline-none" />
      <div className="flex flex-wrap items-center gap-2">
        <Btn tone="primary" disabled={!draft.trim()} onClick={() => { setText(draft); L().complete(id); }}><Check className="size-4" />{rec.status === "done" && text === draft ? "Saved" : "Save my answer"}</Btn>
        {optional && !rec.status && <Btn tone="ghost" onClick={() => { L().skip(id); advance(); }}><SkipForward className="size-4" />Skip</Btn>}
        {rec.status === "skipped" && <span className="text-[14px] text-muted">Skipped · you can still answer it now</span>}
      </div>
      {rec.status === "done" && text && <Feedback tone="right">Thanks for thinking about your learning!</Feedback>}
    </div>
  );
}
const T4_2 = ({ id }: MomentProps) => <Prompt id={id} q="What did you learn about how the micro:bit works?" starters={["I learned that…"]} />;
const T4_3 = ({ id }: MomentProps) => <Prompt id={id} optional q="How is the micro:bit like other computers you know?" starters={["The micro:bit is like a … because…"]} />;

function T4_4({ id }: MomentProps) {
  const advance = useAdvance();
  const rec = useRec(id);
  const [inp, setInp] = useMomentData<string | null>(id, "input", null);
  const [outp, setOutp] = useMomentData<string | null>(id, "output", null);
  const parts = ["Button A", "The chip", "The LED lights", "The USB port"];
  const set = (which: "i" | "o", v: string) => { if (which === "i") setInp(v); else setOutp(v); const st = useLearn.getState().rec[id]?.data; if ((which === "i" ? v : st?.input) && (which === "o" ? v : st?.output)) L().complete(id); };
  return (
    <div className="space-y-4">
      <Heading kicker="Reflect · Optional">Which part of the micro:bit was the input? Which part showed the output?</Heading>
      {[["i", "Input", inp], ["o", "Output", outp]].map(([k, label, val]) => (
        <div key={k as string} className="space-y-2">
          <p className="text-[15px] font-semibold">{label}</p>
          <div className="flex flex-wrap gap-2">{parts.map((p) => <Choice key={p} onClick={() => set(k as "i" | "o", p)} state={val === p ? "picked" : "idle"} className="min-h-11 py-2 text-[15px]">{p}</Choice>)}</div>
        </div>
      ))}
      {!rec.status && <Btn tone="ghost" onClick={() => { L().skip(id); advance(); }}><SkipForward className="size-4" />Skip</Btn>}
      {rec.status === "skipped" && <span className="text-[14px] text-muted">Skipped · you can still answer it now</span>}
    </div>
  );
}

function T4_5({ id }: MomentProps) {
  const rec = useRec(id);
  const [trying, setTrying] = useMomentData<boolean>(id, "trying", false);
  const [extra, setExtra] = useMomentData<string>(id, "extra", "");
  return (
    <div className="space-y-3 rounded-[26px] bg-gradient-to-br from-[#f3ecff] to-[#e6dcff] p-5 ring-1 ring-[#d3c8ff] sm:p-6">
      <p className="kicker text-ai-700">Extra challenge · optional</p>
      <h2 data-moment-heading tabIndex={-1} className="text-[20px] font-semibold outline-none">Make your badge tell a longer story: add your favourite colour, animal or hobby.</h2>
      <p className="text-[15px] text-fg/80">Why did you choose that order? Tell your partner.</p>
      {!trying && !rec.status && (
        <div className="flex flex-wrap gap-2">
          <Btn tone="primary" onClick={() => setTrying(true)}>I'll try it</Btn>
          <Btn tone="ghost" onClick={() => L().skip(id)}><SkipForward className="size-4" />Skip</Btn>
        </div>
      )}
      {(trying || rec.status === "done") && (
        <div className="space-y-2 animate-fade-in">
          <input value={extra} onChange={(e) => setExtra(e.target.value.replace(/[^\x20-\x7E]/g, ""))} maxLength={16} placeholder="e.g. I like cats" className="h-11 w-full rounded-xl border-2 border-white bg-white px-3 font-mono text-[16px] focus:border-ai-500 focus:outline-none" />
          <div className="flex flex-wrap items-center gap-3">
            <LedThumb text={extra || "…"} size={56} />
            <Btn tone="primary" size="sm" disabled={!extra.trim()} onClick={() => L().complete(id)}><Check className="size-4" />Add it to my badge</Btn>
          </div>
          <p className="text-[12.5px] text-muted">Prototype: this stays on this device. Whether to store personal details is an open privacy question (Q17).</p>
        </div>
      )}
      {rec.status === "skipped" && <p className="flex items-center gap-2 text-[14px] text-muted">Skipped · <button className="font-semibold text-ai-700 underline underline-offset-2" onClick={() => setTrying(true)}>Try it</button></p>}
      {rec.status === "done" && <Feedback tone="right" title="Challenge done!">Your badge tells a longer story now.</Feedback>}
      <X className="hidden" />
    </div>
  );
}

export const MAKE_MOMENTS: Record<string, MomentEntry> = {
  "c1.1": { C: C1_1 }, "c1.2": { C: C1_2 },
  "c2.1": { C: C2_1 }, "c2.2": { C: C2_2 }, "c2.3": { C: C2_3 },
  "c3.1": { C: C3 },
  "t1.1": { C: T1_1 }, "t1.2": { C: T1_2 }, "t1.3": { C: T1_3 },
  "t2.1": { C: T2_1 }, "t2.5": { C: T2_5 }, "t2.6": { C: T2_6 },
  "t3.1": { C: T3_1 }, "t3.2": { C: T3_2 }, "t3.3": { C: T3_3 },
  "t4.1": { C: T4_1 }, "t4.2": { C: T4_2 }, "t4.3": { C: T4_3 }, "t4.4": { C: T4_4 }, "t4.5": { C: T4_5 },
};
