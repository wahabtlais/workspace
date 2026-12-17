import * as React from "react";
import { create } from "zustand";
import { ArrowLeft, ArrowRight, Check, Eye, Keyboard, MessagesSquare, Navigation, Pause, Play, Repeat, RotateCcw, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { STRATEGIES } from "../../content/strategies";
import { ICONS, Microbit, useRunner } from "../../interactives";
import { useT, ph, tt } from "../../i18n";
import { METHODS } from "../../methods";
import { CodeBlocks, toFrame, tx } from "../../strategyViews";
import type { CodeLine, Lesson, LiveCodingDemo, PairActivity, PrimmActivity, StrategyKey } from "../../types";
import { StudentAvatar } from "../art";
import { Btn, Choice, Feedback } from "../kit";

/* The three CodeBrave teaching methods as students do them in class. Live coding and PRIMM are a screen of their own
   inside the activity that uses them; pair programming stays beside the work with the swap timer. Nothing here is
   marked or sent to the teacher: the predictions are for talking about. */

function MethodFrame({ m, title, right, children }: { m: StrategyKey; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  const { icon: Icon, label, solid } = METHODS[m];
  return (
    <section aria-label={label} className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-line">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-bold", solid)}><Icon className="size-4" />{label}</span>
        <p className="min-w-0 flex-1 text-[16px] font-semibold">{title}</p>
        {right}
      </header>
      {children}
    </section>
  );
}

/* ---------------- live coding: watch, and say what comes next ---------------- */

export function LiveScreen({ a }: { a: LiveCodingDemo }) {
  const { lang } = useT();
  const [i, setI] = React.useState(0);
  const step = a.steps[i];
  const code = a.steps.slice(0, i + 1).reduce<CodeLine[]>((acc, s) => s.code ?? acc, []);
  const last = i === a.steps.length - 1;
  return (
    <MethodFrame m="live" title={tx(a.title, lang)} right={<span className="flex gap-1.5" aria-label={tt("Step {n} of {total}", { n: i + 1, total: a.steps.length })}>{a.steps.map((_, k) => <span key={k} className={cn("h-2 rounded-full transition-all", k === i ? "w-6 bg-orange-500" : k < i ? "w-2 bg-orange-300" : "w-2 bg-black/10")} />)}</span>}>
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div key={i} className="space-y-3 p-5 animate-fade-in">
          <p className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-orange-700"><Eye className="size-4" />{tt("Your teacher is coding")}</p>
          <p className="text-[19px] font-medium leading-snug">{tx(step.say, lang)}</p>
          {step.mistake && <p className="flex gap-2.5 rounded-2xl bg-red-50 p-3.5 text-[15.5px] text-red-900"><TriangleAlert className="mt-0.5 size-5 shrink-0" /><span><b>{tt("Can you spot it?")}</b> {tx(step.mistake, lang)}</span></p>}
          {step.ask && <p className="flex gap-2.5 rounded-2xl bg-amber-50 p-3.5 text-[16.5px] font-semibold text-amber-950"><MessagesSquare className="mt-0.5 size-5 shrink-0 text-amber-600" />{tx(step.ask, lang)}</p>}
          {last && <p className="rounded-2xl bg-cb-mint/60 p-3.5 text-[16px] font-semibold text-cb-deep">{tx(a.extend, lang)}</p>}
        </div>
        <div className="bg-[#f3f5f7] p-5">
          <p className="mb-2.5 text-[13px] font-semibold text-muted">{tt("The code so far")}</p>
          {code.length ? <CodeBlocks code={code} active={step.code ? code.length - 1 : undefined} /> : <p className="rounded-2xl border-2 border-dashed border-line-strong px-4 py-8 text-center text-[15px] text-muted">{tt("Nothing yet. Watch the board.")}</p>}
        </div>
      </div>
      <footer className="flex items-center gap-2 border-t border-line px-5 py-3">
        <Btn tone="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft className="size-4 rtl:rotate-180" />{tt("Before")}</Btn>
        {!last && <span className="ms-auto text-[14px] text-muted max-sm:hidden">{tt("Say your idea first")}</span>}
        {!last && <Btn tone="soft" className="max-sm:ms-auto" onClick={() => setI(i + 1)}>{tt("Show the next step")}<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
      </footer>
    </MethodFrame>
  );
}

/* ---------------- PRIMM ---------------- */

const STEPS = [
  { key: "predict", name: ph("Predict"), say: ph("Read the code. Don't run it yet!") },
  { key: "run", name: ph("Run"), say: ph("Now see what it really does.") },
  { key: "investigate", name: ph("Investigate"), say: ph("Talk about it with your partner. Tap each one when you have.") },
  { key: "modify", name: ph("Modify"), say: ph("Change one thing at a time. Guess first, then try it in MakeCode.") },
  { key: "make", name: ph("Make"), say: ph("Now use the idea in something of your own.") },
] as const;

export function PrimmScreen({ a }: { a: PrimmActivity }) {
  const { lang } = useT();
  const [at, setAt] = React.useState(0);
  const [far, setFar] = React.useState(0);
  const [pick, setPick] = React.useState<number | null>(null);
  const [ran, setRan] = React.useState(false);
  const [shakes, setShakes] = React.useState(0);
  const [ticks, setTicks] = React.useState<string[]>([]);
  const runner = useRunner();
  const frames = React.useMemo(() => a.run.frames.map(toFrame), [a]);
  const go = (n: number) => { setAt(n); setFar(Math.max(far, n)); };
  const step = STEPS[at];
  const run = () => {
    if (a.run.trigger !== "shake") return runner.run(frames, () => setRan(true));
    runner.show(frames[Math.min(shakes, frames.length - 1)]);
    if (shakes + 1 >= frames.length) setRan(true);
    setShakes(shakes + 1);
  };
  const again = () => { runner.show({ leds: ICONS.blank, ms: 0 }); setShakes(0); };
  const label = a.run.frames[frames.indexOf(runner.frame)]?.label;
  const right = pick === a.predict.answer;
  const doThis = { A: tt("Press A"), B: tt("Press B"), shake: tt("Shake it {n} times", { n: frames.length }), start: tt("Press Run") }[a.run.trigger];
  const board = step.key === "run";
  const ready = step.key === "predict" ? pick !== null : step.key === "run" ? ran : true;

  return (
    <MethodFrame m="primm" title={tx(a.focus, lang)}>
      <ol className="grid grid-cols-5 gap-1.5 px-5 pt-4" aria-label={tt("PRIMM steps")}>
        {STEPS.map((s, k) => (
          <li key={s.key}>
            <button disabled={k > far} onClick={() => setAt(k)} aria-current={k === at ? "step" : undefined} className={cn("flex w-full items-center justify-center gap-2 rounded-2xl px-1 py-2 transition", k === at ? "bg-sky-600 text-white" : k <= far ? "bg-sky-100 text-sky-900 hover:bg-sky-200" : "bg-black/[0.04] text-subtle")}>
              <span className="text-[19px] font-bold leading-none">{tt(s.name)[0]}</span><span className="text-[13.5px] font-semibold max-md:sr-only">{tt(s.name)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="px-5 pt-4 text-[18px] font-semibold">{tt(step.say)}</p>

      <div key={step.key} className={cn("grid gap-5 p-5 animate-fade-in", step.key !== "make" && "md:grid-cols-[1fr_1.1fr]")}>
        {step.key !== "make" && <div className="rounded-2xl bg-[#f3f5f7] p-4"><CodeBlocks code={a.code} /></div>}
        <div className="min-w-0 space-y-3">
          {step.key === "predict" && <>
            <p className="text-[17.5px] font-semibold">{tx(a.predict.q, lang)}</p>
            <div className="grid gap-2">{a.predict.options.map((o, k) => <Choice key={k} disabled={far > 0} state={pick === k ? "picked" : far > 0 ? "dim" : "idle"} onClick={() => setPick(k)}>{tx(o, lang)}</Choice>)}</div>
          </>}
          {board && (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-[#f4fbf7] p-4">
              <Microbit frame={runner.frame} onA={a.run.trigger === "A" ? run : undefined} onB={a.run.trigger === "B" ? run : undefined} onShake={a.run.trigger === "shake" ? run : undefined} highlight={a.run.trigger === "A" ? "A" : a.run.trigger === "B" ? "B" : undefined} />
              {a.run.trigger === "start" && <Btn size="sm" onClick={run} disabled={runner.running}><Play className="size-4" />{tt("Run")}</Btn>}
              <p className="text-[15px] font-semibold text-cb-deep">{label ? tx(label, lang) : doThis}</p>
              {(ran || shakes > 0) && <button onClick={again} className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-fg"><RotateCcw className="size-3.5" />{tt("Start again")}</button>}
            </div>
          )}
          {board && ran && <Feedback tone={right ? "right" : "info"} title={right ? tt("You predicted it!") : tt("Different from your guess. That's how we learn!")}>{tx(a.predict.why, lang)}</Feedback>}
          {(step.key === "investigate" || step.key === "modify") && (step.key === "investigate" ? a.investigate : a.modify).map((q, k) => {
            const id = `${step.key}${k}`, on = ticks.includes(id);
            return (
              <button key={id} aria-pressed={on} onClick={() => setTicks(on ? ticks.filter((x) => x !== id) : [...ticks, id])} className={cn("flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-start text-[16.5px] font-medium leading-snug transition", on ? "border-cb-green bg-cb-mint/40" : "border-line bg-white hover:border-cb-green")}>
                <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", on ? "bg-cb-green text-cb-deep" : "bg-black/[0.07]")}>{on && <Check className="size-4" />}</span>{tx(q, lang)}
              </button>
            );
          })}
          {step.key === "make" && <p className="rounded-2xl bg-cb-mint/50 p-5 text-[20px] font-semibold leading-snug text-cb-deep">{tx(a.make, lang)}</p>}
        </div>
      </div>

      <footer className="flex items-center gap-2 border-t border-line px-5 py-3">
        <Btn tone="ghost" disabled={at === 0} onClick={() => setAt(at - 1)}><ArrowLeft className="size-4 rtl:rotate-180" />{tt("Before")}</Btn>
        {at < STEPS.length - 1 && <Btn tone={ready ? "primary" : "line"} className="ms-auto" disabled={!ready} onClick={() => go(at + 1)}>{tt(STEPS[at + 1].name)}<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
      </footer>
    </MethodFrame>
  );
}

/* ---------------- pair programming ---------------- */

const DEFAULT_PAIR: PairActivity = STRATEGIES["l-name-badge"].pair!;
/** The lesson's own pair task, or CodeBrave's usual roles when the lesson doesn't give one. */
export const pairOf = (l: Pick<Lesson, "strategyContent">): PairActivity => l.strategyContent.pair ?? DEFAULT_PAIR;

/* The timer runs across the activities of a lesson, so it lives outside any one screen. Memory only. */
interface PairRun { lessonId?: string; swaps: number; left: number; running: boolean; due: boolean; patch: (p: Partial<Omit<PairRun, "patch">>) => void }
const usePairRun = create<PairRun>()((set) => ({ swaps: 0, left: 0, running: false, due: false, patch: (p) => set(p) }));

export function PairPanel({ l, names }: { l: Lesson; names: string[] }) {
  const { lang } = useT();
  const a = pairOf(l);
  const total = a.switchMinutes * 60;
  const r = usePairRun();
  const mine = r.lessonId === l.id;
  React.useEffect(() => { if (usePairRun.getState().lessonId !== l.id) usePairRun.getState().patch({ lessonId: l.id, swaps: 0, left: total, running: false, due: false }); }, [l.id, total]);
  React.useEffect(() => {
    if (!r.running) return;
    const id = window.setInterval(() => {
      const s = usePairRun.getState();
      s.patch(s.left <= 1 ? { left: 0, running: false, due: true } : { left: s.left - 1 });
    }, 1000);
    return () => window.clearInterval(id);
  }, [r.running]);
  const swaps = mine ? r.swaps : 0, left = mine ? r.left : total, due = mine && r.due;
  const who = [names[0] ?? tt("Partner 1"), names[1] ?? tt("Partner 2")];
  const [driver, navigator] = swaps % 2 ? [who[1], who[0]] : who;
  const swap = () => r.patch({ swaps: swaps + 1, left: total, running: true, due: false });
  return (
    <section aria-label={tt("Pair programming")} className={cn("overflow-hidden rounded-3xl bg-white shadow-card ring-1 transition", due ? "ring-4 ring-violet-500" : "ring-line")}>
      <p className={cn("flex items-center gap-1.5 px-4 py-2.5 text-[13.5px] font-bold", due ? "bg-violet-600 text-white" : "bg-violet-100 text-violet-900")}>
        {due ? <><Repeat className="size-4" />{tt("Time to swap seats!")}</> : <>{React.createElement(METHODS.pair.icon, { className: "size-4" })}{tt("Work as a pair")}</>}
      </p>
      <div className="grid gap-2 p-3 sm:max-lg:grid-cols-2">
        <Role icon={Keyboard} name={driver} role={tt("Driver")} does={a.driver.map((x) => tx(x, lang))} on />
        <Role icon={Navigation} name={navigator} role={tt("Navigator")} does={a.navigator.map((x) => tx(x, lang))} />
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 py-2.5">
        <span className="font-mono text-[20px] font-bold tabular" aria-label={tt("Time until you swap")}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
        {!due && <button onClick={() => r.patch({ lessonId: l.id, left: left || total, running: !r.running })} aria-label={r.running ? tt("Pause the timer") : tt("Start the timer")} className="rounded-full bg-violet-100 p-2 text-violet-900 hover:bg-violet-200">{r.running ? <Pause className="size-4" /> : <Play className="size-4" />}</button>}
        <Btn size="sm" tone={due ? "go" : "ghost"} className="ms-auto" onClick={swap}><Repeat className="size-4" />{due ? tt("We swapped") : tt("Swap now")}</Btn>
      </div>
    </section>
  );
}

function Role({ icon: Icon, name, role, does, on }: { icon: typeof Keyboard; name: string; role: string; does: string[]; on?: boolean }) {
  return (
    <details className={cn("group rounded-2xl p-2.5", on ? "bg-violet-50" : "bg-[#f3f5f7]")}>
      <summary className="flex cursor-pointer list-none items-center gap-2.5 [&::-webkit-details-marker]:hidden">
        <StudentAvatar name={name} size={36} />
        <span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-bold leading-tight">{name}</span><span className="inline-flex items-center gap-1 text-[13px] font-semibold text-violet-800"><Icon className="size-3.5" />{role}</span></span>
      </summary>
      <ul className="mt-2 space-y-1 text-[14px] leading-snug">{does.map((x) => <li key={x} className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-violet-500" />{x}</li>)}</ul>
    </details>
  );
}
