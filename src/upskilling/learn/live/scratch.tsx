import * as React from "react";
import { ExternalLink, Flag, Hammer, MousePointerClick, Presentation, RotateCcw, RotateCw, Search, Sparkles, Bug, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { catOf, type Backdrop, type Blk, type Category, type Script } from "./model";

/* Scratch companion visuals, drawn in code. Nothing here connects to Scratch:
   the stage is a small simulator that runs the blocks shown on this page. */

export const SCRATCH_URL = "https://scratch.mit.edu/projects/editor/";

export const CAT: Record<Category | "sound", { bg: string; dark: string; name: string }> = {
  motion: { bg: "#4C97FF", dark: "#3373CC", name: "Motion" },
  looks: { bg: "#9966FF", dark: "#774DCB", name: "Looks" },
  sound: { bg: "#CF63CF", dark: "#BD42BD", name: "Sound" },
  events: { bg: "#FFBF00", dark: "#CC9900", name: "Events" },
  control: { bg: "#FFAB19", dark: "#CF8B17", name: "Control" },
};

/* ================================================================== */
/* Blocks                                                              */

export interface BlockEdit {
  onNum: (b: Blk, v: number) => void;
  onRemove?: (b: Blk) => void;
  removable?: (b: Blk) => boolean;
}

function GreenFlag({ className }: { className?: string }) {
  return <Flag className={cn("size-[18px] shrink-0", className)} fill="#4CBF56" stroke="#2f7d35" strokeWidth={2} aria-label="green flag" />;
}

function Num({ v, b, edit, min, max, step }: { v: number; b: Blk; edit?: BlockEdit; min: number; max: number; step: number }) {
  const [text, setText] = React.useState(String(v));
  React.useEffect(() => setText(String(v)), [v]);
  if (!edit) return <span className="inline-flex min-w-[34px] justify-center rounded-full bg-white px-2.5 py-0.5 text-[14.5px] font-semibold text-[#575e75]">{v}</span>;
  return (
    <input type="number" inputMode="decimal" value={text} min={min} max={max} step={step} aria-label="Number"
      onChange={(e) => { setText(e.target.value); const n = parseFloat(e.target.value); if (!Number.isNaN(n)) edit.onNum(b, Math.min(max, Math.max(min, n))); }}
      onBlur={() => setText(String(v))}
      className="h-8 w-[64px] rounded-full bg-white px-2 text-center text-[15px] font-semibold text-[#575e75] outline-none ring-2 ring-white focus:ring-[#0fbd8c]" />
  );
}

function label(b: Blk, edit?: BlockEdit): React.ReactNode {
  switch (b.op) {
    case "flag": return <>when <GreenFlag /> clicked</>;
    case "move": return <>move <Num v={b.n} b={b} edit={edit} min={-100} max={100} step={5} /> steps</>;
    case "next": return <>next costume</>;
    case "wait": return <>wait <Num v={b.s} b={b} edit={edit} min={0} max={3} step={0.1} /> seconds</>;
    case "bounce": return <>if on edge, bounce</>;
    case "color": return <>change <span className="rounded-md bg-black/15 px-1.5 py-0.5">color</span> effect by <Num v={b.n} b={b} edit={edit} min={-100} max={100} step={5} /></>;
    case "forever": return <>forever</>;
  }
}

/** Speakable text for a block (screen readers and summaries). */
export function blockText(b: Blk): string {
  switch (b.op) {
    case "flag": return "when green flag clicked";
    case "move": return `move ${b.n} steps`;
    case "next": return "next costume";
    case "wait": return `wait ${b.s} seconds`;
    case "bounce": return "if on edge, bounce";
    case "color": return `change color effect by ${b.n}`;
    case "forever": return "forever";
  }
}

const shade = "shadow-[inset_0_-2px_0_rgba(0,0,0,0.14)]";

function Tag({ children, tone = "new" }: { children: React.ReactNode; tone?: "new" | "hl" }) {
  return <span className={cn("ms-2 shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold uppercase tracking-wide", tone === "new" ? "bg-[#0fbd8c] text-white" : "bg-cb-deep text-white")}>{children}</span>;
}

function OneBlock({ b, depth, edit, showFresh, hl }: { b: Blk; depth: number; edit?: BlockEdit; showFresh?: boolean; hl?: boolean }) {
  const c = CAT[catOf(b)];
  const mark = (showFresh && b.fresh) || hl;
  const rm = edit?.onRemove && edit.removable?.(b);
  const tail = (
    <>
      {rm && <button onClick={() => edit!.onRemove!(b)} aria-label={`Remove ${blockText(b)}`} className="ms-1.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-muted ring-1 ring-line hover:text-fg"><X className="size-3.5" /></button>}
      {showFresh && b.fresh && <Tag>new</Tag>}
      {hl && !(showFresh && b.fresh) && <Tag tone="hl">look</Tag>}
    </>
  );
  if (b.op === "forever") {
    return (
      <div className="flex items-start" style={{ zIndex: 40 - depth }}>
        <div className={cn("relative flex flex-col items-start rounded-[8px] transition", mark && "outline outline-[3px] outline-offset-2 outline-[#0fbd8c]")}>
          <div className={cn("flex min-h-[44px] w-[170px] items-center rounded-[8px] rounded-bl-none px-3 py-2 text-[15.5px] font-semibold text-white", shade)} style={{ background: c.bg }}>forever</div>
          <div className="flex">
            <div className="w-5 self-stretch" style={{ background: c.bg }} />
            <div className="flex min-h-[40px] flex-col items-start py-1">
              {b.body.map((x, i) => <OneBlock key={i} b={x} depth={depth + i + 1} edit={edit} showFresh={showFresh} />)}
            </div>
          </div>
          <div className={cn("flex h-7 w-[170px] items-center justify-end rounded-[8px] rounded-tl-none pe-2.5", shade)} style={{ background: c.bg }}><RotateCw className="size-4 text-white/90" aria-hidden /></div>
        </div>
        <div className="flex items-center pt-2.5">{tail}</div>
      </div>
    );
  }
  const hat = b.op === "flag";
  return (
    <div className="flex items-center" style={{ zIndex: 40 - depth }}>
      <div className={cn("relative transition", hat && "mt-4", mark && "rounded-[8px] outline outline-[3px] outline-offset-2 outline-[#0fbd8c]")}>
        {hat && <span aria-hidden className="absolute -top-[13px] start-0 h-7 w-[86px] rounded-[50%]" style={{ background: c.bg }} />}
        <div className={cn("relative flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 py-2 text-[15.5px] font-semibold text-white [text-shadow:0_1px_0_rgba(0,0,0,0.18)]", shade)} style={{ background: c.bg }}>
          {label(b, edit)}
        </div>
        {/* the puzzle tab that joins blocks */}
        <span aria-hidden className="absolute -bottom-[6px] start-4 z-10 h-[7px] w-6 rounded-b-[5px]" style={{ background: c.bg }} />
      </div>
      {tail}
    </div>
  );
}

/** A Scratch script, large and readable. `showFresh` marks the blocks that are new in this step. */
export function ScriptView({ script, edit, showFresh = true, hl, className }: { script: Script; edit?: BlockEdit; showFresh?: boolean; hl?: number; className?: string }) {
  return (
    <div className={cn("isolate flex flex-col items-start", className)} role="list" aria-label={`Script: ${script.map(blockText).join(", then ")}`}>
      {script.map((b, i) => <div role="listitem" key={i}><OneBlock b={b} depth={i} edit={edit} showFresh={showFresh} hl={hl === i} /></div>)}
    </div>
  );
}

/** One block on its own (for answers and chips). */
export function BlockChip({ b, className }: { b: Blk; className?: string }) {
  return <div className={cn("isolate inline-flex", className)}><OneBlock b={{ ...b, fresh: false }} depth={0} /></div>;
}

/* ---------------- code frames: who wrote this code ---------------- */

export type CodeRole = "demo" | "build" | "fix" | "experiment";
export const ROLE: Record<CodeRole, { label: string; sub: string; icon: typeof Presentation; frame: string; head: string }> = {
  demo: { label: "On the board", sub: "Your teacher's code. Just watch for now.", icon: Presentation, frame: "border-2 border-dashed border-slate-300 bg-[#f8f9fc]", head: "text-slate-700" },
  build: { label: "Build this in Scratch", sub: "Make your code look like this.", icon: Hammer, frame: "border-2 border-cb-green bg-[#f3fcf7]", head: "text-cb-deep" },
  fix: { label: "A friend's code", sub: "Something is wrong. Can you find it?", icon: Bug, frame: "border-2 border-amber-300 bg-amber-50/60", head: "text-amber-900" },
  experiment: { label: "Your dance", sub: "Change the numbers and blocks. Then run it!", icon: Sparkles, frame: "border-2 border-[#9fb4f5] bg-[#f4f7ff]", head: "text-[#2846a8]" },
};

export function CodeArea({ role, children, aside, sub }: { role: CodeRole; children: React.ReactNode; aside?: React.ReactNode; sub?: string }) {
  const r = ROLE[role];
  return (
    <div className={cn("rounded-2xl p-3", r.frame)}>
      <div className="mb-2 flex items-start gap-2">
        <r.icon className={cn("mt-0.5 size-[18px] shrink-0", r.head)} />
        <div className="min-w-0 flex-1"><p className={cn("text-[14.5px] font-bold leading-tight", r.head)}>{r.label}</p><p className="text-[12.5px] text-muted">{sub ?? r.sub}</p></div>
        {aside}
      </div>
      <div className="overflow-x-auto rounded-xl bg-white/80 bg-[radial-gradient(#dfe3ea_1px,transparent_1px)] p-3 pb-4 [background-size:14px_14px]">{children}</div>
    </div>
  );
}

/* ================================================================== */
/* The ballerina (four costumes)                                        */

const POSES: { arms: [string, string]; legs: [string, string]; feet: [number, number][] }[] = [
  { arms: ["M45 37 Q35 22 46 10", "M55 37 Q65 22 54 10"], legs: ["M47 60 L48 112", "M53 60 L52 112"], feet: [[48, 114], [52, 114]] },
  { arms: ["M45 37 Q34 33 23 38", "M55 37 Q66 33 77 38"], legs: ["M47 60 L49 112", "M53 60 L65 82 L51 92"], feet: [[49, 114], [50, 92]] },
  { arms: ["M45 37 Q35 26 26 18", "M55 37 Q68 40 80 45"], legs: ["M47 60 L48 112", "M53 60 Q70 66 90 61"], feet: [[48, 114], [91, 61]] },
  { arms: ["M45 37 Q38 24 44 11", "M55 37 Q66 41 74 51"], legs: ["M47 60 L37 110", "M53 60 L63 110"], feet: [[36, 112], [64, 112]] },
];

export function DancerArt({ costume = 0, className, title, style }: { costume?: number; className?: string; title?: string; style?: React.CSSProperties }) {
  const p = POSES[((costume % 4) + 4) % 4];
  return (
    <svg viewBox="0 0 100 140" className={className} style={style} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {p.legs.map((d, i) => <path key={i} d={d} stroke="#ffd3e2" strokeWidth={5.5} />)}
        {p.legs.map((d, i) => <path key={`o${i}`} d={d} stroke="#f3a9c4" strokeWidth={0.8} opacity={0.5} />)}
      </g>
      {p.feet.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={3.6} ry={2.6} fill="#ff4f93" />)}
      <path d="M44 35 h12 l-1.2 21 h-9.6z" fill="#ff5d9e" />
      <ellipse cx="50" cy="57" rx="21" ry="5.8" fill="#ffb8d4" stroke="#ff86b8" strokeWidth="1" />
      <ellipse cx="50" cy="55.5" rx="15" ry="3.6" fill="#ffd1e3" />
      <g fill="none" strokeLinecap="round">{p.arms.map((d, i) => <path key={i} d={d} stroke="#f2c09f" strokeWidth={4.2} />)}</g>
      <rect x="48" y="31" width="4" height="5" rx="1.5" fill="#f2c09f" />
      <circle cx="50" cy="24" r="9" fill="#f6caa9" />
      <path d="M41 23.5 a9 9 0 0 1 18 0 q-4 -4.6 -9 -4.6 q-5 0 -9 4.6z" fill="#4a2f22" />
      <circle cx="50" cy="12.5" r="5" fill="#4a2f22" />
      <circle cx="50" cy="12.5" r="5" fill="none" stroke="#ff5d9e" strokeWidth="1.2" strokeDasharray="3 3" />
      <circle cx="46.8" cy="25.5" r="1" fill="#3b2a20" /><circle cx="53.2" cy="25.5" r="1" fill="#3b2a20" />
      <path d="M47.8 28.6 q2.2 1.6 4.4 0" stroke="#c2566f" strokeWidth="1" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="27.8" r="1.6" fill="#ff8fab" opacity=".35" /><circle cx="55" cy="27.8" r="1.6" fill="#ff8fab" opacity=".35" />
    </svg>
  );
}

/* ================================================================== */
/* Simulated stage                                                     */

export const BACKDROPS: Record<Backdrop, { name: string; layer: React.ReactNode; swatch: string }> = {
  plain: { name: "Plain", swatch: "linear-gradient(#ffffff,#eef0f5)", layer: <div className="absolute inset-0 bg-white"><div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-b from-[#f1f2f7] to-[#e6e8f0]" /></div> },
  theatre: {
    name: "Theatre", swatch: "linear-gradient(90deg,#b3123b,#3b1020 40%,#3b1020 60%,#b3123b)",
    layer: <div className="absolute inset-0 bg-[#2b0b18]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(255,236,170,0.55),transparent_60%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-b from-[#9c6a43] to-[#6d4529]" />
      <div className="absolute inset-y-0 start-0 w-[13%] bg-gradient-to-r from-[#8e0d2d] via-[#c2163f] to-[#8e0d2d]" />
      <div className="absolute inset-y-0 end-0 w-[13%] bg-gradient-to-r from-[#8e0d2d] via-[#c2163f] to-[#8e0d2d]" />
      <div className="absolute inset-x-0 top-0 h-[9%] bg-[#a5102f]" />
    </div>,
  },
  park: {
    name: "Park", swatch: "linear-gradient(#bfe6ff 60%,#8fd46b 60%)",
    layer: <div className="absolute inset-0 bg-gradient-to-b from-[#a9dcff] to-[#e8f7ff]">
      <div className="absolute end-[10%] top-[10%] size-[14%] rounded-full bg-[#ffd95a] shadow-[0_0_30px_#ffe58a]" />
      <div className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-b from-[#9fdc77] to-[#6dbb4b]" />
    </div>,
  },
  night: {
    name: "Night", swatch: "linear-gradient(#1d2357,#3b2f7a)",
    layer: <div className="absolute inset-0 bg-gradient-to-b from-[#1d2357] to-[#3b2f7a]">
      <div className="absolute inset-0 opacity-80 bg-[radial-gradient(white_1px,transparent_1.5px)] [background-size:38px_31px]" />
      <div className="absolute start-[12%] top-[10%] size-[10%] rounded-full bg-[#fff6c8] shadow-[0_0_24px_#fff6c8]" />
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-[#2a2350]" />
    </div>,
  },
};

interface Sprite { x: number; costume: number; dir: 1 | -1; hue: number }
const START: Sprite = { x: -70, costume: 0, dir: 1, hue: 0 };

/** Runs a script on the simulated sprite. Straight blocks with no wait run in one go, like Scratch. */
function useRunner() {
  const [sp, setSp] = React.useState<Sprite>(START);
  const [running, setRunning] = React.useState(false);
  const [note, setNote] = React.useState<null | "empty" | "done">(null);
  const cur = React.useRef<Sprite>({ ...START });
  const token = React.useRef(0);
  const commit = () => setSp({ ...cur.current });
  React.useEffect(() => () => { token.current++; }, []);
  const stop = React.useCallback(() => { token.current++; setRunning(false); }, []);
  const reset = React.useCallback(() => { token.current++; setRunning(false); cur.current = { ...START }; setSp({ ...START }); setNote(null); }, []);
  const run = React.useCallback(async (script: Script) => {
    const me = ++token.current;
    const alive = () => token.current === me;
    const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    setRunning(true); setNote(null);
    const body = script.slice(1);
    if (!body.length) { await sleep(400); if (alive()) { setRunning(false); setNote("empty"); } return; }
    const exec = async (blocks: Blk[]): Promise<void> => {
      for (const b of blocks) {
        if (!alive()) return;
        const s = cur.current;
        if (b.op === "move") { s.x = Math.max(-215, Math.min(215, s.x + b.n * s.dir)); commit(); }
        else if (b.op === "next") { s.costume = (s.costume + 1) % 4; commit(); }
        else if (b.op === "color") { s.hue = (s.hue + b.n + 200) % 200; commit(); }
        else if (b.op === "bounce") { if ((s.x >= 190 && s.dir > 0) || (s.x <= -190 && s.dir < 0)) { s.dir = s.dir > 0 ? -1 : 1; commit(); } }
        else if (b.op === "wait") { await sleep(b.s * 1000); }
        else if (b.op === "forever") { while (alive()) { await exec(b.body); await sleep(1000 / 30); } return; }
      }
    };
    await exec(body);
    if (alive()) { setRunning(false); setNote("done"); }
  }, []);
  return { sp, running, note, run, stop, reset };
}

export function ScratchStage({ script, backdrop = "plain", locked, lockedNote, onRun, className }: {
  script: Script; backdrop?: Backdrop; locked?: boolean; lockedNote?: string; onRun?: () => void; className?: string;
}) {
  const { sp, running, note, run, stop, reset } = useRunner();
  const go = () => { if (locked) return; onRun?.(); void run(script); };
  return (
    <div className={cn("rounded-2xl bg-white p-2 ring-1 ring-line", className)}>
      <div className="mb-2 flex items-center gap-1.5 px-1">
        <button onClick={go} disabled={locked} aria-label="Click the green flag (run)" title="Run"
          className={cn("flex size-10 items-center justify-center rounded-xl transition hover:bg-[#e9f9ec] disabled:opacity-40", running && "bg-[#e9f9ec]")}><GreenFlag className="size-6" /></button>
        <button onClick={stop} disabled={!running} aria-label="Stop" title="Stop" className="flex size-10 items-center justify-center rounded-xl transition hover:bg-red-50 disabled:opacity-35">
          <svg viewBox="0 0 24 24" className="size-6" aria-hidden><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill="#ec5959" stroke="#b84848" /></svg>
        </button>
        <button onClick={reset} className="ms-1 inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[12.5px] font-semibold text-muted hover:bg-canvas hover:text-fg"><RotateCcw className="size-3.5" />Start again</button>
        <span className="ms-auto whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-slate-600">Simulated<span className="hidden min-[380px]:inline"> stage</span></span>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-black/5">
        {BACKDROPS[backdrop].layer}
        <div className="absolute bottom-[7%] h-[62%] -translate-x-1/2 transition-[left] duration-100" style={{ left: `${((sp.x + 240) / 480) * 100}%` }}>
          {/* rotation style "left-right": she faces the way she moves */}
          <DancerArt costume={sp.costume} className="h-full w-auto" title={`Ballerina, costume ${sp.costume + 1}`}
            style={{ filter: sp.hue ? `hue-rotate(${sp.hue * 1.8}deg)` : undefined, transform: sp.dir < 0 ? "scaleX(-1)" : undefined }} />
        </div>
        {locked && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 p-4 text-center backdrop-blur-[2px]">
            <p className="max-w-[240px] rounded-2xl bg-white px-4 py-3 text-[14px] font-medium text-cb-deep shadow-card ring-1 ring-line">{lockedNote ?? "Answer first, then test it here."}</p>
          </div>
        )}
      </div>
      <p className="mt-1.5 min-h-[20px] px-1 text-[13px] text-muted" aria-live="polite">
        {running ? <span className="inline-flex items-center gap-1.5 font-semibold text-[#2f7d35]"><span className="size-2 animate-pulse rounded-full bg-[#4CBF56]" />Running…</span>
          : note === "empty" ? "It ran, but there are no blocks under the hat. Nothing to do!"
          : note === "done" ? "Finished." : locked ? "" : "Click the green flag to run it."}
      </p>
    </div>
  );
}

/* ================================================================== */
/* Helpers shown in the companion                                      */

/** Show me: where to find a block in Scratch's block palette. */
export function PaletteHint({ b }: { b: Blk }) {
  const target = catOf(b);
  const order: (Category | "sound")[] = ["motion", "looks", "sound", "events", "control"];
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-line animate-pop-in">
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-cb-deep"><MousePointerClick className="size-4" />Where to find it in Scratch</p>
      <div className="flex items-start gap-3">
        <ul className="w-[92px] shrink-0 space-y-1 rounded-xl bg-[#f9f9fb] p-1.5 ring-1 ring-line">
          {order.map((k) => (
            <li key={k} className={cn("flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[12px] font-semibold", k === target ? "bg-white text-fg shadow-sm ring-2 ring-[#0fbd8c]" : "text-muted")}>
              <span className="size-3.5 shrink-0 rounded-full" style={{ background: CAT[k].bg }} />{CAT[k].name}
            </li>
          ))}
        </ul>
        <div className="min-w-0 pt-1">
          <p className="text-[13.5px] leading-snug">1. Click <b>{CAT[target].name}</b>.</p>
          <p className="mb-2 text-[13.5px] leading-snug">2. Drag this block into the code area:</p>
          <BlockChip b={b.op === "forever" ? { op: "forever", body: [] } : b} />
        </div>
      </div>
    </div>
  );
}

/** Scratch's costume list, simplified. */
export function CostumeStrip({ current, onPick }: { current: number; onPick: (i: number) => void }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3">
      <ol className="space-y-1.5" aria-label="Costumes">
        {[0, 1, 2, 3].map((i) => (
          <li key={i}>
            <button onClick={() => onPick(i)} aria-pressed={current === i} aria-label={`Costume ${i + 1}`}
              className={cn("relative flex w-full items-center justify-center rounded-xl bg-white p-1 ring-2 transition", current === i ? "ring-[#4C97FF]" : "ring-line hover:ring-[#4C97FF]/50")}>
              <span className="absolute start-1 top-0.5 text-[11px] font-bold text-muted">{i + 1}</span>
              <DancerArt costume={i} className="h-16" />
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-col items-center justify-center rounded-xl bg-[#f9f9fb] p-2 ring-1 ring-line">
        <DancerArt key={current} costume={current} className="h-44 animate-pop-in" title={`Costume ${current + 1}`} />
        <p className="text-[13px] font-semibold text-muted">Costume {current + 1} of 4</p>
      </div>
    </div>
  );
}

/** What to look for when choosing the sprite. An illustration, not a control. */
export function SpriteLookup() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl bg-[#f9f9fb] px-3 py-2.5 text-[14px] text-muted ring-1 ring-line" aria-hidden>
        <Search className="size-4" /><span className="font-semibold text-fg">Ballerina</span><span className="ms-auto text-[12px]">Choose a Sprite</span>
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-2 ring-[#4C97FF]">
        <DancerArt costume={0} className="h-20" />
        <div><p className="text-[15px] font-bold">Ballerina</p><p className="text-[13px] text-muted">She has 4 costumes: 4 dance poses.</p></div>
      </div>
      <p className="text-[12.5px] text-subtle">Picture of what to look for. Your Scratch may look a little different.</p>
    </div>
  );
}

export function OpenScratch({ compact }: { compact?: boolean }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", compact && "gap-y-0")}>
      <a href={SCRATCH_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8c1a] px-3 py-2 text-[14px] font-semibold text-white hover:bg-[#e67a0e]">
        Open Scratch<ExternalLink className="size-4" />
      </a>
      {!compact && <p className="text-[12.5px] leading-snug text-subtle">Opens in a new tab. This page can't see your Scratch project.</p>}
    </div>
  );
}
