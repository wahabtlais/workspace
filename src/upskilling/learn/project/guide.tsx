import * as React from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, Hammer, Hand, Laptop, Lightbulb, MessagesSquare, PencilLine, Presentation, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, Trophy, Users, Wrench, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { BEAT_ICON, MODE_STYLE } from "../../flowui";
import { BEATS, beatOf, type Beat } from "../../phases";
import type { FlowActivity, FlowKind, TeachingMode } from "../../types";
import { EXIT_OPTIONS, EXIT_QUESTION, type ExitAnswer } from "../../wrapup";
import { Btn } from "../kit";
import { ph, tt } from "../../i18n";

/* What tells a student where the class is, what to do now, and how to get unstuck. The same in every lesson, and in
   the Lesson Studio preview. Meaning is always carried by a picture and words, never by sound or colour alone. */

export { BEAT_ICON };

/** The three beats of a CodeBrave lesson, with the parts in each. `items` is the lesson, or the current session.
    Every session looks back: `tap` is the quick question at its end, which is there even when the session has no
    wrap-up part of its own. */
export function BeatStrip({ items, current, finished, tap, onGo }: { items: FlowActivity[]; current?: string; finished: (id: string) => boolean; tap: { now: boolean; done: boolean }; onGo?: (id: string) => void }) {
  const of = items.map((a, i) => beatOf(a, i));
  const now = tap.now ? "back" : of[items.findIndex((a) => a.id === current)];
  return (
    <ol aria-label={tt("Where we are in the lesson")} className="flex w-full gap-2.5">
      {BEATS.filter((b) => b.key === "back" || of.includes(b.key)).map((b) => {
        const Icon = BEAT_ICON[b.key];
        const mine = items.filter((_, i) => of[i] === b.key);
        const on = b.key === now;
        const done = mine.every((a) => finished(a.id) || a.kind === "challenge") && (b.key !== "back" || tap.done);
        return (
          <li key={b.key} aria-current={on ? "step" : undefined} className="min-w-0" style={{ flexGrow: Math.max(2, mine.length + (b.key === "back" ? 1 : 0)), flexBasis: 0 }}>
            <span className="flex gap-1">
              {mine.map((a) => (
                <button key={a.id} disabled={!onGo} onClick={() => onGo?.(a.id)} title={a.title} aria-label={a.title} className="flex-1 py-1 enabled:hover:opacity-70">
                  <span className={cn("block h-2 rounded-full transition-colors duration-500", a.id === current && !tap.now ? "bg-cb-impact" : finished(a.id) ? "bg-cb-green" : "bg-black/[0.08]")} />
                </button>
              ))}
              {b.key === "back" && <span className="flex-1 py-1" aria-hidden><span className={cn("block h-2 rounded-full", tap.now ? "bg-cb-impact" : tap.done ? "bg-cb-green" : "bg-black/[0.08]")} /></span>}
            </span>
            <span className={cn("flex items-center gap-1 text-[12.5px] font-semibold", on ? "text-fg" : "text-muted")}>{done && !on ? <Check className="size-3.5 shrink-0 text-cb-green-dark" /> : <Icon className="size-3.5 shrink-0" />}<span className="truncate">{b.name}</span></span>
          </li>
        );
      })}
    </ol>
  );
}

/** The same three beats in one line, for the lessons that have their own progress bar. */
export function BeatTrail({ now, className }: { now: Beat; className?: string }) {
  return (
    <ol aria-label={tt("Where we are in the lesson")} className={cn("flex items-center gap-1 text-[13px] font-semibold", className)}>
      {BEATS.map((b) => {
        const Icon = BEAT_ICON[b.key];
        return <li key={b.key} aria-current={b.key === now ? "step" : undefined} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", b.key === now ? "bg-cb-deep text-white" : "text-muted")}><Icon className="size-3.5" /><span className={cn(b.key !== now && "max-sm:sr-only")}>{b.name}</span></li>;
      })}
    </ol>
  );
}

/* ---------------- do this now ---------------- */

/** The one thing to do, from what the curriculum says the activity is and who leads it. */
const DO: Record<TeachingMode, Partial<Record<FlowKind, [string, LucideIcon]>> & { other: [string, LucideIcon] }> = {
  teacher: {
    explain: [ph("Look at your teacher"), Presentation], demo: [ph("Watch your teacher"), Eye], question: [ph("Think, then answer"), Hand], discuss: [ph("Talk with your class"), MessagesSquare],
    reflect: [ph("Think back"), Lightbulb], check: [ph("Answer the questions"), PencilLine], setup: [ph("Get ready with your teacher"), Laptop], other: [ph("Follow your teacher"), Presentation],
  },
  guided: {
    discuss: [ph("Talk in your group"), MessagesSquare], setup: [ph("Set it up with your class"), Laptop], fix: [ph("Test it and fix it"), Wrench], reflect: [ph("Think back"), Lightbulb],
    check: [ph("Answer the questions"), PencilLine], steps: [ph("Build it with your class"), Hammer], codealong: [ph("Build it with your class"), Hammer], other: [ph("Try it with your class"), Users],
  },
  independent: {
    discuss: [ph("Do this with your partner"), MessagesSquare], fix: [ph("Test it and fix it"), Wrench], challenge: [ph("Extra, if you have time"), Trophy], reflect: [ph("Think back"), Lightbulb],
    check: [ph("Answer the questions"), PencilLine], steps: [ph("Your turn to build"), Hammer], other: [ph("Your turn"), Sparkles],
  },
};
export function doNow(a: Pick<FlowActivity, "kind" | "mode">) { const [label, icon] = DO[a.mode][a.kind] ?? DO[a.mode].other; return { label: tt(label), icon }; }

/** `compact`: the screen below is the work (build steps), so this takes less of it. */
export function DoNow({ a, say, done, compact, slim }: { a: FlowActivity; say?: string; done?: string; compact?: boolean; /** Later screens of the same part: only its name, so the screen itself comes first. */ slim?: boolean }) {
  const st = MODE_STYLE[a.mode];
  const { label, icon: Icon } = doNow(a);
  if (slim) return (
    <div className="flex items-center gap-2.5 px-1">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", st.dot)}><Icon className="size-5" /></span>
      <h1 className="text-[18px] font-bold leading-tight">{a.title}</h1>
      <span className={cn("hidden text-[14px] font-semibold sm:inline", st.kicker)}>{label}</span>
    </div>
  );
  return (
    <section className={cn("rounded-3xl bg-white shadow-card ring-1 ring-line", compact ? "p-4" : "p-5 sm:p-6")}>
      <div className="flex items-start gap-4">
        <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl", !compact && "sm:size-16", st.dot)}><Icon className={cn("size-7", !compact && "sm:size-8")} /></span>
        <div className="min-w-0 flex-1">
          <p className={cn("text-[16px] font-bold", st.kicker)}>{label}</p>
          <h1 className={cn("font-bold leading-tight", compact ? "text-[23px]" : "text-[26px] sm:text-[30px]")}>{a.title}</h1>
          {say && <p className={cn("whitespace-pre-line", compact ? "mt-1 text-[16px] leading-snug" : "mt-2 max-w-[60ch] text-[17.5px] leading-relaxed")}>{say}</p>}
          {a.objective && <p className="mt-2 flex items-start gap-1.5 text-[14.5px] font-semibold text-fg/80"><Sparkles className="mt-0.5 size-4 shrink-0" />{a.objective}</p>}
          {done && <p className={cn("flex items-start gap-2 text-[15.5px]", compact ? "mt-1.5" : "mt-3")}><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-cb-impact" /><span className="font-semibold">{done}</span></p>}
        </div>
      </div>
    </section>
  );
}

/** A part with nothing to tap: one big picture that says where to look. */
export function AwayCard({ a }: { a: FlowActivity }) {
  const talk = a.kind === "discuss";
  const Icon = a.mode === "teacher" ? Eye : talk ? MessagesSquare : Users;
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white px-6 py-8 text-center ring-1 ring-line">
      <span className={cn("flex size-24 items-center justify-center rounded-full", MODE_STYLE[a.mode].dot)}><Icon className="size-12" /></span>
      <p className="text-[24px] font-bold">{a.mode === "teacher" ? tt("Eyes on your teacher") : talk ? tt("Look at each other, not the screen") : tt("Do this together")}</p>
      {a.mode !== "teacher" && <p className="text-[16.5px] text-muted">{tt("Come back here when you've done it.")}</p>}
    </div>
  );
}

/* ---------------- the end of a session ---------------- */

const TAP: Record<ExitAnswer, { icon: string; on: string; say: string }> = {
  "Got it": { icon: "", on: "border-cb-green bg-cb-mint/60", say: ph("Great! Can you explain it to another pair?") },
  Nearly: { icon: "-rotate-90 rtl:rotate-90", on: "border-sky-400 bg-sky-50", say: ph("Good work. Tell your teacher which part is still tricky.") },
  "Not yet": { icon: "", on: "border-amber-400 bg-amber-50", say: ph("That's OK. Your teacher will see this and can go over it again.") },
};
/** One tap to say how today went. The thumbs are the ones classes already use, so nobody has to read or listen. */
export function ExitTap({ about, saved, onPick }: { about?: string; saved?: string; onPick: (a: ExitAnswer) => void }) {
  return (
    <section aria-labelledby="tap-h" className="rounded-3xl bg-white p-5 text-center shadow-card ring-1 ring-line sm:p-7">
      <h2 id="tap-h" className="text-[24px] font-bold leading-tight sm:text-[28px]">{EXIT_QUESTION}</h2>
      {about && <p className="mt-1 text-[16.5px] text-muted">{about}</p>}
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
        {EXIT_OPTIONS.map((o) => {
          const Icon = o === "Not yet" ? ThumbsDown : ThumbsUp;
          return (
            <button key={o} onClick={() => onPick(o)} aria-pressed={saved === o}
              className={cn("flex flex-col items-center gap-3 rounded-3xl border-[3px] px-2 py-5 text-[17px] font-bold transition sm:py-7 sm:text-[20px]", saved === o ? TAP[o].on : "border-line bg-white hover:-translate-y-0.5 hover:border-cb-green", saved && saved !== o && "opacity-60")}>
              <Icon className={cn("size-10 sm:size-14", TAP[o].icon)} strokeWidth={1.75} />
              <span className="inline-flex items-center gap-1">{saved === o && <Check className="size-5" />}{o}</span>
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-4 min-h-6 text-[16.5px] font-medium">{saved && saved in TAP ? tt(TAP[saved as ExitAnswer].say) : tt("Choose together. There is no wrong answer.")}</p>
    </section>
  );
}

/** The bar under the tap: finishing stays possible without it, but quiet. */
export function TapFooter({ label, answered, onBack, onFinish }: { label: string; answered: boolean; onBack: () => void; onFinish: () => void }) {
  return (
    <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
      <Btn tone="ghost" onClick={onBack}><ArrowLeft className="size-4 rtl:rotate-180" />{tt("Back")}</Btn>
      <Btn tone={answered ? "go" : "line"} size={answered ? "lg" : "md"} className="ms-auto" onClick={onFinish}>{label}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
    </div>
  );
}

/* ---------------- moving on, and getting unstuck ---------------- */

/** `screens`: things in this part the student hasn't opened yet. */
export interface Left { steps: number; questions: number; screens?: number }


/** The bar at the bottom. Only one button is green at a time: while steps or questions are left on the screen, the
    green button is the one up there, and moving on stays possible but quiet. Nothing is ever locked. */
export function PlayerFooter({ a, next, left, finished, finish, backDisabled, onBack, onNext, onSkip, helpUp, onHelp, onHint }: {
  a: FlowActivity; next?: FlowActivity; left: Left; finished: boolean;
  /** Set for the last part of a session: what comes after it is the quick tap. */
  finish?: string;
  backDisabled: boolean; onBack: () => void; onNext: () => void; onSkip: () => void;
  helpUp: boolean; onHelp: () => void; onHint?: () => void;
}) {
  const [stuck, setStuck] = React.useState(false);
  React.useEffect(() => setStuck(false), [a.id]);
  const close = React.useCallback(() => setStuck(false), []);
  const todo = left.steps + left.questions + (left.screens ?? 0) > 0;
  const nextBeat = next && beatOf(next) !== beatOf(a) ? BEATS.find((b) => b.key === beatOf(next))!.name : undefined;
  const label = finish ?? (nextBeat ? `Next: ${nextBeat}` : finished || a.mode === "teacher" || todo ? tt("Next") : tt("Done, next"));
  const note = finished ? "" : todo ? (left.steps ? (left.steps > 1 ? tt("{n} steps left", { n: left.steps }) : tt("1 step left")) : left.questions ? (left.questions > 1 ? tt("{n} questions left", { n: left.questions }) : tt("1 question left")) : tt("There is more to see here")) : a.mode === "teacher" ? tt("Wait for your teacher, then go on") : "";
  return (
    <>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-2 px-3 py-3 sm:px-5">
        <Btn tone="ghost" className="max-sm:px-2" disabled={backDisabled} onClick={onBack}><ArrowLeft className="size-4 rtl:rotate-180" /><span className="max-sm:sr-only">{tt("Back")}</span></Btn>
        <Btn tone={helpUp ? "soft" : "line"} className="max-sm:px-3" onClick={() => (helpUp ? onHelp() : setStuck(true))} aria-pressed={helpUp}><Hand className="size-4" />{helpUp ? tt("Lower my hand") : tt("I'm stuck")}</Btn>
        <span className="min-w-0 flex-1 truncate text-end text-[14px] text-muted max-sm:hidden" aria-live="polite">{note}</span>
        {a.kind === "challenge" && <Btn tone="ghost" onClick={onSkip}>{tt("Skip (it's extra)")}</Btn>}
        <Btn tone={todo ? "line" : "go"} size={todo ? "md" : "lg"} className="max-sm:ms-auto max-sm:px-3 max-sm:text-[15px]" onClick={onNext}>{label}<ArrowRight className="size-5 rtl:rotate-180 max-sm:hidden" /></Btn>
      </div>
      {stuck && <StuckSheet a={a} onHint={onHint} onClose={close} onTeacher={() => { onHelp(); close(); }} />}
    </>
  );
}

/** Things to try before waiting for the teacher. The teacher button is always there: no student has to earn it. */
function StuckSheet({ a, onClose, onTeacher, onHint }: { a: FlowActivity; onClose: () => void; onTeacher: () => void; onHint?: () => void }) {
  const hints = (a.hints ?? []).filter((h) => h.trim());
  const [hint, setHint] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    box.current?.focus();
    // Captured first, so Escape closes this sheet and not the preview around it.
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  const make = beatOf(a) === "make";
  // On the body: the footer bar it opens from would otherwise trap it.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={tt("I'm stuck")}>
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div ref={box} tabIndex={-1} className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-pop outline-none animate-pop-in sm:rounded-3xl sm:p-6">
        <div className="flex items-center gap-3">
          <p className="flex-1 text-[23px] font-bold">{tt("That's OK. Try this first")}</p>
          <button onClick={onClose} className="rounded-xl p-2 hover:bg-canvas" aria-label={tt("Close")}><X className="size-5" /></button>
        </div>
        <ol className="mt-4 space-y-2.5">
          <Try n={1} icon={RotateCcw} title={make ? tt("Look at the step again") : tt("Read it again")} text={make ? tt("If it shows blocks, match their colours and words.") : tt("Look at the pictures too.")} />
          <Try n={2} icon={Users} title={tt("Ask your partner")} text={tt("Show them where you got stuck.")} />
          {hints.length > 0 && (
            <Try n={3} icon={Lightbulb} title={tt("Use a hint")} text={hint ? hints.join(" ") : undefined}>
              {!hint && <Btn tone="soft" size="sm" onClick={() => { setHint(true); onHint?.(); }}>{tt("Show the hint")}</Btn>}
            </Try>
          )}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <Btn tone="go" size="lg" onClick={onClose}>{tt("I'll try again")}</Btn>
          <Btn tone="line" size="lg" onClick={onTeacher}><Hand className="size-5" />{tt("Call my teacher")}</Btn>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Try({ n, icon: Icon, title, text, children }: { n: number; icon: LucideIcon; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 rounded-2xl bg-[#f3f8f5] p-3.5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-cb-mint text-cb-deep"><Icon className="size-6" /></span>
      <div className="min-w-0 flex-1"><p className="text-[17px] font-bold">{n}. {title}</p>{text && <p className="text-[15.5px] text-fg/80">{text}</p>}</div>
      {children}
    </li>
  );
}
