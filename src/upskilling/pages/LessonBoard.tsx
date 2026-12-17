import * as React from "react";
import { AlertTriangle, CheckCircle2, Lock, ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FlowActivity, Lesson } from "../types";
import { EXPERIENCE_INFO, experienceOf } from "../flowui";
import { FORMAT_INFO } from "../activityFormats";
import { phaseOf, PHASES, type Beat } from "../phases";
import { lessonParts, missingParts, sessionCount, type LessonPart } from "../signature";
import { BEAT_ICON } from "../learn/project/guide";

/* The lesson as its three parts, session by session: the same words and pictures students see at the top of their
   screen. The parts are fixed (signature.ts); what goes inside them is up to the person writing the lesson. Used
   when planning a new lesson and in "Design the lesson". */

const TONE: Record<Beat, { box: string; icon: string; what: string }> = {
  learn: { box: "bg-sky-50", icon: "bg-sky-200 text-sky-900", what: "The teacher explains. Pairs try it on screen." },
  make: { box: "bg-emerald-50", icon: "bg-cb-green text-cb-deep", what: "Pairs build it in MakeCode or Scratch." },
  back: { box: "bg-amber-50", icon: "bg-amber-200 text-amber-900", what: "A quick question, and what they learned." },
};
const LOCKED = "Every CodeBrave lesson has this part. You choose what goes in it; the part itself can't be removed.";

/** The quick tap, shown where students meet it: nobody has to add it, and nobody can forget it. */
function TapCard() {
  return (
    <p className="mt-2 flex items-center gap-2 rounded-lg border border-dashed border-amber-300 bg-white/60 px-2 py-1.5 text-[12px] text-amber-950" title="Students tap Got it, Nearly or Not yet at the end of every session. The teacher sees the answers on the class page.">
      <span className="flex shrink-0 gap-0.5" aria-hidden><ThumbsUp className="size-3.5" /><ThumbsDown className="size-3.5" /></span>
      <span className="flex-1">Quick tap</span><Lock aria-label="Added to every session" className="size-3 opacity-60" />
    </p>
  );
}

/** Is the structure complete? One line, the same wherever the board appears. */
export function PartsStatus({ l, className }: { l: Pick<Lesson, "sessions" | "flow" | "experience">; className?: string }) {
  const open = missingParts(l).length;
  return open
    ? <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium text-amber-800", className)}><AlertTriangle className="size-4" />{open} part{open === 1 ? "" : "s"} still to fill in</span>
    : <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium text-cb-impact", className)}><CheckCircle2 className="size-4" />Every part is filled in</span>;
}

/** What an activity is, in one short line. */
export function ActivityLine({ a, className }: { a: FlowActivity; className?: string }) {
  const bits = [a.interaction ? FORMAT_INFO[a.interaction.type].name : EXPERIENCE_INFO[experienceOf(a)].label, a.minutes ? `${a.minutes} min` : undefined];
  return <span className={cn("text-[11.5px] text-muted", className)}>{a.kind === "challenge" && <b className="me-1 rounded bg-amber-100 px-1 font-semibold text-amber-900">Extra</b>}{bits.filter(Boolean).join(" · ")}</span>;
}

export function LessonBoard({ l, perSession, card, add, onDrop, sessionTitle }: {
  l: Pick<Lesson, "sessions" | "flow" | "experience">;
  /** Minutes in one session, to show how full each one is. */
  perSession?: number;
  card: (a: FlowActivity, at: { part: LessonPart; k: number; parts: LessonPart[] }) => React.ReactNode;
  add?: (p: LessonPart) => React.ReactNode;
  /** Dropping a dragged activity on a part. */
  onDrop?: (p: LessonPart) => void;
  sessionTitle?: (n: number) => React.ReactNode;
}) {
  const parts = lessonParts(l);
  const n = sessionCount(l);
  const flow = l.flow ?? [];
  return (
    <div className="space-y-4">
      {Array.from({ length: n }, (_, i) => i + 1).map((s) => {
        const mine = parts.filter((p) => p.session === s);
        const time = mine.flatMap((p) => p.items).reduce((t, a) => t + (a.minutes ?? 0), 0);
        return (
          <section key={s} aria-label={`Session ${s}`}>
            {n > 1 && (
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h3 className="rounded-full bg-cb-deep px-3 py-1 text-[13px] font-semibold text-white">Session {s}</h3>
                {sessionTitle?.(s)}
                <Minutes time={time} of={perSession} className="ms-auto" />
              </div>
            )}
            <ol className="grid gap-3 md:grid-cols-3">
              {mine.map((p) => {
                const Icon = BEAT_ICON[p.beat];
                const t = TONE[p.beat];
                const open = !l.experience && (p.state === "empty" || p.state === "unfinished");
                return (
                  <li key={p.beat} onDragOver={onDrop && ((e) => e.preventDefault())} onDrop={onDrop && (() => onDrop(p))} className={cn("flex min-w-0 flex-col rounded-2xl p-2.5", t.box, open && flow.length > 0 && "ring-2 ring-amber-300")}>
                    <div className="flex items-center gap-2 px-0.5" title={LOCKED}>
                      <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", t.icon)}><Icon className="size-4" /></span>
                      <h4 className="flex-1 text-[14.5px] font-bold">{p.name}</h4>
                      <Lock aria-label={LOCKED} className="size-3.5 text-black/35" />
                    </div>
                    <ol className="mt-2 flex-1 space-y-2">
                      {p.items.map((a, k) => <React.Fragment key={a.id}>{card(a, { part: p, k, parts })}</React.Fragment>)}
                      {!p.items.length && <li className="rounded-lg border border-dashed border-black/15 px-3 py-4 text-center text-[12.5px] text-muted">{p.state === "tap" ? "The quick tap ends this session. A question here is a bonus." : t.what}</li>}
                    </ol>
                    {p.beat === "back" && <TapCard />}
                    {add?.(p)}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

export function Minutes({ time, of, className }: { time: number; of?: number; className?: string }) {
  if (!time && !of) return null;
  return <span className={cn("text-[12.5px]", of && time > of ? "font-semibold text-amber-800" : "text-muted", className)}>{time}{of ? ` of ${of}` : ""} min</span>;
}

/** Which step of "Learn together" an activity is. The other two parts have one step each, so nothing to say. */
export const stepName = (a: FlowActivity) => { const p = phaseOf(a); return p === "handson" || p === "wrapup" ? undefined : PHASES.find((x) => x.key === p)!.name; };
