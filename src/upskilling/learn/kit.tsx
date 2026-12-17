import * as React from "react";
import { Check, CircleAlert, Eye, Lightbulb, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { L, useMomentData, useRec } from "./state";

/* Student UI kit for the lesson prototype: large targets, short text, calm colours.
   Feedback never relies on colour alone (icon + words). */

export interface MomentProps { id: string; active: boolean }

/** Lets a moment's own button move the lesson on (e.g. "I accept the mission"). Provided by the Player. */
export const FlowCtx = React.createContext<{ advance: () => void }>({ advance: () => undefined });
export const useAdvance = () => React.useContext(FlowCtx).advance;

export type MomentEntry = { C: React.ComponentType<MomentProps>; Summary?: React.ComponentType<{ id: string }> };

export function Btn({ tone = "primary", size = "md", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "go" | "soft" | "ghost" | "line"; size?: "sm" | "md" | "lg" }) {
  return (
    <button {...p} className={cn(
      "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100",
      size === "sm" ? "px-3.5 py-2 text-[14px]" : size === "lg" ? "px-7 py-3.5 text-[17px]" : "px-5 py-2.5 text-[15px]",
      tone === "primary" && "bg-cb-deep text-white hover:bg-brand-700",
      tone === "go" && "bg-cb-green text-cb-deep hover:bg-cb-green-dark",
      tone === "soft" && "bg-cb-mint/60 text-cb-deep hover:bg-cb-mint",
      tone === "ghost" && "text-muted hover:bg-black/[0.04] hover:text-fg",
      tone === "line" && "border-2 border-line bg-white text-fg hover:border-cb-green",
      className)} />
  );
}

export function Heading({ kicker, children, className }: { kicker?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      {kicker && <p className="kicker text-cb-impact">{kicker}</p>}
      <h2 data-moment-heading tabIndex={-1} className="text-[22px] font-semibold leading-snug outline-none sm:text-[26px]">{children}</h2>
    </div>
  );
}

export function Lead({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[17px] leading-relaxed text-fg/85", className)}>{children}</p>;
}

type ChoiceState = "idle" | "picked" | "right" | "wrong" | "answer" | "dim";
export function Choice({ state = "idle", children, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { state?: ChoiceState }) {
  return (
    <button {...p} aria-pressed={state === "picked" || state === "right" || state === "wrong"}
      className={cn("relative flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3 text-start text-[16px] font-medium transition",
        state === "idle" && "border-line hover:-translate-y-0.5 hover:border-cb-green hover:shadow-sm",
        state === "picked" && "border-cb-deep bg-cb-mint/30",
        state === "right" && "border-cb-green bg-cb-mint/50",
        state === "answer" && "border-dashed border-cb-green bg-cb-mint/30",
        state === "wrong" && "border-amber-400 bg-amber-50",
        state === "dim" && "border-line opacity-55",
        className)}>
      {children}
      {state === "right" && <Check className="ms-auto size-5 shrink-0 text-cb-impact" aria-label="right" />}
      {state === "wrong" && <CircleAlert className="ms-auto size-5 shrink-0 text-amber-600" aria-label="not quite" />}
    </button>
  );
}

export function Feedback({ tone, title, children }: { tone: "right" | "wrong" | "info"; title?: string; children?: React.ReactNode }) {
  const Icon = tone === "right" ? Check : tone === "wrong" ? RotateCcw : Sparkles;
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-2xl px-4 py-3 animate-pop-in",
      tone === "right" ? "bg-cb-mint/60 text-cb-deep" : tone === "wrong" ? "bg-amber-50 text-amber-950" : "bg-sky-50 text-sky-950")}>
      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full", tone === "right" ? "bg-cb-green text-cb-deep" : tone === "wrong" ? "bg-amber-200 text-amber-900" : "bg-sky-200 text-sky-900")}><Icon className="size-4" /></span>
      <div className="text-[15.5px] leading-snug">{title && <p className="font-semibold">{title}</p>}{children && <div className={cn(title && "mt-0.5")}>{children}</div>}</div>
    </div>
  );
}

/** After a wrong try: the hint is part of the feedback (Guided level), then Try again or Show me. */
export function HelpRow({ hint, onTryAgain, onShowMe, showMeLabel = "Show me" }: { hint?: string; onTryAgain?: () => void; onShowMe?: () => void; showMeLabel?: string }) {
  return (
    <div className="space-y-2.5 animate-fade-in">
      {hint && <p className="flex items-start gap-2 text-[15px] text-amber-950/90"><Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" /><span><b className="font-semibold">Hint:</b> {hint}</span></p>}
      <div className="flex flex-wrap gap-2">
        {onTryAgain && <Btn tone="line" size="sm" onClick={onTryAgain}><Undo2 className="size-4" />Try again</Btn>}
        {onShowMe && <Btn tone="soft" size="sm" onClick={onShowMe}><Eye className="size-4" />{showMeLabel}</Btn>}
      </div>
    </div>
  );
}

export function SummaryLine({ title, detail }: { title: string; detail?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2.5 text-[15px] ring-1 ring-line">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-cb-green text-cb-deep"><Check className="size-3.5" /></span>
      <span className="font-medium">{title}</span>
      {detail && <span className="min-w-0 truncate text-muted">{detail}</span>}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-3xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6", className)}>{children}</div>;
}

/* ---------------- one-answer question with flexible progression ---------------- */

export interface QOption { label: React.ReactNode; art?: React.ReactNode; why?: string }

/** Attempt → feedback → hint → Try again / Show me → Continue after engaging (spec §2.10). */
export function Question({ id, prompt, kicker, options, answer, right, hint, showMe, cols = 1, onSolved, onPick }: {
  id: string; prompt: React.ReactNode; kicker?: string; options: QOption[]; answer: number; right: string; hint?: string; showMe?: string; cols?: 1 | 2 | 3; onSolved?: () => void;
  /** Each answer as it is given (not practice when looking back). */
  onPick?: (i: number, correct: boolean) => void;
}) {
  const rec = useRec(id);
  const [pick, setPick] = useMomentData<number | null>(id, "pick", null);
  const [shown, setShown] = useMomentData<boolean>(id, "shown", false);
  const solved = pick === answer || shown;
  const choose = (i: number) => {
    if (solved && rec.status) { setPick(i); return; } // looking back: practice only, record unchanged
    setPick(i);
    L().attempt(id, i === answer);
    onPick?.(i, i === answer);
    if (i === answer) onSolved?.();
  };
  const showAnswer = () => { L().help(id, "showMe"); setShown(true); setPick(answer); L().complete(id, { help: true }); onSolved?.(); };
  const wrong = pick !== null && pick !== answer;
  return (
    <div className="space-y-4">
      {typeof prompt === "string" ? <Heading kicker={kicker}>{prompt}</Heading> : prompt}
      <div className={cn("grid gap-2.5", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-3")}>
        {options.map((o, i) => (
          <Choice key={i} onClick={() => choose(i)}
            state={pick === i ? (i === answer ? "right" : "wrong") : wrong ? "idle" : solved && i !== answer ? "dim" : "idle"}>
            {o.art}<span>{o.label}</span>
          </Choice>
        ))}
      </div>
      {pick === answer && <Feedback tone="right" title={shown ? "Here's the answer." : "Yes!"}>{right}</Feedback>}
      {wrong && (
        <div className="space-y-3">
          <Feedback tone="wrong" title="Not quite.">{options[pick!].why}</Feedback>
          <HelpRow hint={hint} onTryAgain={() => setPick(null)} onShowMe={showMe !== undefined ? showAnswer : undefined} />
        </div>
      )}
      {rec.movedOn && pick !== answer && !wrong && <Feedback tone="info" title="The answer">{right}</Feedback>}
    </div>
  );
}

/* ---------------- put things in order (tap to place) ---------------- */

export interface OrderItem { id: string; label: string; art: React.ReactNode }

/** Tap a card to put it in the next empty place; tap a placed card to take it back. Works with touch and keyboard. */
export function OrderTask({ id, items, answer, slots = ["First", "Next", "Last"], checkLabel = "Check my order", onCheck, locked }: {
  id: string; items: OrderItem[]; answer?: string[]; slots?: string[]; checkLabel?: string; onCheck: (order: string[], correct: boolean) => void; locked?: boolean;
}) {
  const [order, setOrder] = useMomentData<string[]>(id, "order", []);
  const [checked, setChecked] = useMomentData<boolean>(id, "checked", false);
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const place = (iid: string) => { if (locked) return; setChecked(false); setOrder(order.includes(iid) ? order.filter((x) => x !== iid) : [...order, iid]); };
  const full = order.length === items.length;
  const correct = !!answer && order.join() === answer.join();
  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-3 gap-2 sm:gap-3">
        {slots.map((s, i) => {
          const it = order[i] ? byId[order[i]] : undefined;
          return (
            <li key={s} className="flex flex-col items-center gap-1.5">
              <span className="kicker text-muted">{s}</span>
              <button disabled={!it || locked} onClick={() => it && place(it.id)} aria-label={it ? `${s}: ${it.label}. Tap to take it back.` : `${s}: empty`}
                className={cn("flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition",
                  it ? (checked && answer ? (answer[i] === it.id ? "border-cb-green bg-cb-mint/40" : "border-amber-400 bg-amber-50") : "border-cb-deep/30 bg-white shadow-sm") : "border-dashed border-line-strong bg-white/60")}>
                {it ? <>{it.art}<span className="text-center text-[13px] font-semibold leading-tight">{it.label}</span></> : <span className="text-[13px] text-subtle">{i + 1}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {!locked && !full && (
        <div className="flex flex-wrap justify-center gap-2.5">
          {items.filter((i) => !order.includes(i.id)).map((i) => (
            <button key={i.id} onClick={() => place(i.id)} className="flex w-28 flex-col items-center gap-1 rounded-2xl border-2 border-line bg-white p-2 transition hover:-translate-y-0.5 hover:border-cb-green hover:shadow-sm sm:w-32">
              {i.art}<span className="text-center text-[13px] font-semibold leading-tight">{i.label}</span>
            </button>
          ))}
        </div>
      )}
      {!locked && full && !(checked && correct) && (
        <div className="flex justify-center"><Btn onClick={() => { setChecked(true); onCheck(order, correct); }}>{checkLabel}</Btn></div>
      )}
    </div>
  );
}

export function useOrderState(id: string) {
  const [order, setOrder] = useMomentData<string[]>(id, "order", []);
  const [checked, setChecked] = useMomentData<boolean>(id, "checked", false);
  return { order, setOrder, checked, setChecked };
}
