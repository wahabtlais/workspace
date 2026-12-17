import type * as React from "react";
import { MethodCards } from "../../methods";
import { useClassLesson } from "../../versions";
import { useMyStudent } from "../../progress";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Check, FlaskConical, Hammer, PartyPopper, Presentation, Puzzle, Sparkles } from "lucide-react";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { GuidePortrait } from "../art";
import { Btn } from "../kit";
import { BALLERINA, IDEA_TESTS, LIVE_FIRST, LIVE_LESSON, S_PREVIEW, changesOf, sandboxScript, type Blk } from "./model";
import { BACKDROPS, BlockChip, DancerArt, ScratchStage, ScriptView, CodeArea } from "./scratch";
import { liveDone, useLV, useLiveSession, useLiveState, useRun, useSandbox } from "./state";
import { MODE_INFO, MODE_STYLE } from "../../flowui";
import { LessonTap } from "../project/ProjectLesson";
import { ph, tt } from "../../i18n";

const firstName = (n: string) => n.split(" ")[0];

/** The Ballerina pages open only to classes that take the lesson (its pilot). */
export function LiveGate({ children }: { children: React.ReactNode }) {
  const { open } = useLiveSession();
  if (open) return <>{children}</>;
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <GuidePortrait size={88} className="mx-auto" />
      <h1 className="mt-4 text-[26px] font-bold">{tt("This lesson isn't open to your class")}</h1>
      <p className="mt-2 text-[16px] text-muted">{tt("Dancing Ballerina is a pilot lesson. Your teacher will tell you if your class joins it.")}</p>
      <Link to="/learn-next" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-cb-deep px-5 py-3 text-[16px] font-semibold text-white hover:bg-cb-deep/90"><ArrowLeft className="size-5 rtl:rotate-180" />{tt("My learning")}</Link>
    </div>
  );
}

/** Theatre illustration: the ballerina mid-dance, with a few blocks floating around her. */
export function BallerinaHero({ className, small }: { className?: string; small?: boolean }) {
  return (
    <div className={cn("relative aspect-[4/3] overflow-hidden rounded-[24px]", className)} aria-hidden>
      {BACKDROPS.theatre.layer}
      <div className="absolute inset-x-0 bottom-[6%] flex items-end justify-center gap-[2%]">
        <DancerArt costume={1} className="w-[14%] opacity-25" />
        <DancerArt costume={2} className="w-[34%] drop-shadow-[0_8px_20px_rgba(255,214,140,0.35)]" />
        <DancerArt costume={3} className="w-[14%] opacity-25" />
      </div>
      {!small && (
        <>
          <div className="absolute start-[16%] top-[14%] -rotate-6"><BlockChip b={{ op: "flag" }} className="scale-[.8] origin-left" /></div>
          <div className="absolute end-[15%] top-[30%] rotate-3"><BlockChip b={{ op: "next" }} className="scale-[.8] origin-right" /></div>
        </>
      )}
    </div>
  );
}

const ScratchChip = ({ dark }: { dark?: boolean }) => (
  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold", dark ? "bg-white/10 text-[#ffb366]" : "bg-[#fff1e0] text-[#b35c00]")}><Puzzle className="size-4" />{tt("Scratch")}</span>
);
const LiveChip = ({ dark }: { dark?: boolean }) => (
  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold", dark ? "bg-white/10 text-[#ffb39c]" : "bg-[#fff0ea] text-[#8f2f14]")}><Presentation className="size-4" />{LIVE_LESSON.format}</span>
);

/* ================================================================== */
/* Lesson introduction                                                 */

const HOW: { mode: "teacher" | "guided" | "independent"; icon: typeof Presentation; title: string; line: string }[] = [
  { mode: "teacher", icon: Presentation, title: ph("Your teacher leads"), line: ph("They explain and show each idea on the board. You watch, think and answer.") },
  { mode: "guided", icon: Hammer, title: ph("You code along"), line: ph("You build the same code in Scratch, one step at a time.") },
  { mode: "independent", icon: Sparkles, title: ph("You make it yours"), line: ph("You try your own ideas. Your teacher is still there to help.") },
];
const LEARN_BLOCKS: Blk[] = [{ op: "flag" }, { op: "move", n: 10 }, { op: "next" }, { op: "forever", body: [] }];

export function LiveIntro() {
  const navigate = useNavigate();
  const state = useLiveState();
  const { content, key } = useLiveSession();
  const lv = useLV();
  const { classId } = useMyStudent();
  const lesson = useClassLesson("l-ballerina", classId);
  const begin = () => { if (state === "new") lv.start(); navigate(`${BALLERINA}/live`); };
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <Link to="/learn-next" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold text-muted hover:bg-white hover:text-fg"><ArrowLeft className="size-4 rtl:rotate-180" />{tt("My learning")}</Link>

      <section className="mt-3 overflow-hidden rounded-[28px] bg-white shadow-pop ring-1 ring-line">
        <div className="grid md:grid-cols-[1.05fr_1fr]">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2"><ScratchChip /><LiveChip /></div>
            <h1 className="mt-3 text-[34px] font-bold leading-tight tracking-tight sm:text-[42px]">{content.title}</h1>
            <p className="mt-2 text-[18px] font-medium text-fg/85">{content.line}</p>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">{content.intro}</p>
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#fff0ea] p-4 ring-1 ring-[#ffcdb9]">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ff7a59] text-white"><Presentation className="size-5" /></span>
              <div><p className="text-[13px] font-bold uppercase tracking-wide text-[#c2410c]">{tt("In class, with your teacher")}</p><p className="text-[15.5px] leading-snug text-[#5c1f0c]">{tt("Your teacher leads this lesson. This page helps you follow along, answer questions and practise.")}</p></div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {state === "new" && <Btn tone="go" size="lg" onClick={begin} className="px-7 text-[18px]">{tt("Start lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
              {state === "progress" && <Btn tone="go" size="lg" onClick={begin} className="px-7 text-[18px]">{tt("Rejoin the lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
              {state === "complete" && <>
                <Btn tone="go" size="lg" onClick={() => navigate(`${BALLERINA}/complete`)}>{tt("See your dance")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
                <Btn tone="line" size="lg" onClick={() => { lv.go(LIVE_FIRST); navigate(`${BALLERINA}/live`); }}>{tt("Look back at the lesson")}</Btn>
              </>}
            </div>
          </div>
          <div className="flex items-center justify-center bg-[#2b0b18] p-4 sm:p-6"><BallerinaHero className="w-full max-w-[440px] shadow-pop" /></div>
        </div>
      </section>

      {lesson && <div className="mt-6"><MethodCards l={lesson} /></div>}

      <section className="mt-6 grid gap-5 md:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[19px] font-bold">{tt("What you'll make")}</h2>
          <p className="mb-3 text-[14.5px] text-muted">{tt("The finished dance. Click the green flag to watch it.")}</p>
          <ScratchStage script={S_PREVIEW} />
        </div>
        <div className="space-y-5">
          <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <h2 className="text-[19px] font-bold">{tt("How this lesson works")}</h2>
            <ul className="mt-3 space-y-2.5">
              {HOW.map((h) => (
                <li key={h.title} className="flex items-start gap-3">
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", MODE_STYLE[h.mode].dot)}><h.icon className="size-5" /></span>
                  <div><p className={cn("text-[11.5px] font-bold uppercase tracking-wider", MODE_STYLE[h.mode].kicker)}>{MODE_INFO[h.mode].name}</p><p className="text-[15.5px] font-bold">{tt(h.title)}</p><p className="text-[14.5px] leading-snug text-muted">{tt(h.line)}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <h2 className="text-[19px] font-bold">{tt("Blocks you'll use")}</h2>
            <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">{LEARN_BLOCKS.map((b, i) => <BlockChip key={i} b={b} />)}</div>
          </div>
        </div>
      </section>
      <p className="mt-6 text-[12.5px] leading-relaxed text-subtle"><FlaskConical className="me-1.5 inline size-3.5 align-[-2px]" />Pilot lesson, version {key.version}. Draft lesson flow until the approved Dancing Ballerina plan is added. Scratch is not connected: the stage on this page is a simulation.</p>
    </div>
  );
}

/* ================================================================== */
/* Completion                                                          */

export function LiveComplete() {
  const navigate = useNavigate();
  const persona = usePersona();
  const { content, scenes, flow } = useLiveSession();
  const lv = useLV();
  const run = useRun();
  const done = run.done;
  const rec = run.moments;
  const sb = useSandbox();
  const name = firstName(persona.name);
  const notDone = flow.filter((f) => rec[f.m.id]?.status === "skipped" || !rec[f.m.id]?.status);
  const helped = flow.filter((f) => rec[f.m.id]?.status === "help").length;
  const tried = (content.moments["s6.1"]?.ideas ?? []).filter((i) => !i.off && IDEA_TESTS[i.id]?.(sb));
  const changes = changesOf(sb);
  const reopen = (id: string) => { lv.go(id); navigate(`${BALLERINA}/live`); };

  if (!done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <GuidePortrait size={88} className="mx-auto" />
        <h1 className="mt-4 text-[26px] font-bold">{tt("Almost there!")}</h1>
        <p className="mt-2 text-[16px] text-muted">{tt("Finish the lesson with your class to see your dance here.")}</p>
        <Btn tone="go" size="lg" className="mt-6" onClick={() => navigate(`${BALLERINA}/live`)}>{tt("Rejoin the lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-[28px] bg-[#2b0b18] text-white shadow-pop">
        <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_340px]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-cb-green px-3.5 py-1 text-[14px] font-bold text-cb-deep animate-pop-in"><PartyPopper className="size-4" />{tt("Lesson complete")}</p>
            <h1 className="mt-3 text-[32px] font-bold leading-tight sm:text-[38px]">{tt("Your ballerina is dancing, {name}!", { name })}</h1>
            <p className="mt-2 max-w-md text-[16.5px] text-white/80">{tt("You started a script with the green flag, made her move, animated her costumes and kept her dancing with a loop.")}</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-1"><ScratchStage script={sandboxScript(sb)} backdrop={sb.backdrop} /></div>
        </div>
      </section>

      <LessonTap lessonId="l-ballerina" />

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[18px] font-bold">{tt("Your dance code")}</h2>
          <CodeArea role="experiment" sub={tt("What you built today.")}><ScriptView script={sandboxScript(sb)} showFresh={false} /></CodeArea>
          {changes.length > 0 ? <p className="text-[14.5px] text-muted">{tt("You made it your own: {changes}.", { changes: changes.join(", ").toLowerCase() })}</p> : <p className="text-[14.5px] text-muted">{tt("You built the class dance.")}</p>}
          {tried.length > 0 && <ul className="flex flex-wrap gap-1.5">{tried.map((t) => <li key={t.id} className="inline-flex items-center gap-1 rounded-full bg-[#ecf0ff] px-2.5 py-1 text-[13px] font-semibold text-[#2846a8]"><Sparkles className="size-3.5" />{t.title}</li>)}</ul>}
        </div>
        <div className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[18px] font-bold">{tt("Your lesson")}</h2>
          <ul className="flex flex-wrap gap-1.5">
            {scenes.map((s) => {
              const ok = s.moments.every((m) => liveDone(rec[m.id]));
              return <li key={s.id} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13.5px] font-semibold", ok ? "bg-cb-mint/50 text-cb-deep" : "bg-slate-100 text-slate-600")}>{ok && <Check className="size-3.5" />}{s.title}</li>;
            })}
          </ul>
          {helped > 0 && <p className="text-[14.5px] leading-snug text-muted">{tt("You used help in a few places. Asking is part of learning!")}</p>}
          <div className="flex items-start gap-3 rounded-2xl bg-[#fff0ea] p-3.5">
            <Presentation className="mt-0.5 size-5 shrink-0 text-[#c2410c]" />
            <p className="text-[14.5px] leading-snug text-[#5c1f0c]">{tt("Show your teacher your dance in Scratch before the lesson ends. Remember to save your project!")}</p>
          </div>
          <Btn tone="line" size="sm" onClick={() => reopen(LIVE_FIRST)}>{tt("Look back at the lesson")}</Btn>
        </div>
      </section>

      {notDone.length > 0 && (
        <section className="rounded-3xl bg-[#eef1fb] p-5">
          <h2 className="text-[18px] font-bold text-[#25366e]">{tt("You can still try")}</h2>
          <p className="text-[14.5px] text-[#25366e]/80">{tt("You moved on before doing these. Try them any time.")}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {notDone.map((f) => (
              <li key={f.m.id}><button onClick={() => reopen(f.m.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-start text-[15px] font-semibold ring-1 ring-[#d5dcf3] hover:ring-[#25366e]/40">
                <Sparkles className="size-5 text-[#4a5fb0]" /><span className="flex-1">{f.m.title}</span><ArrowRight className="size-4 rtl:rotate-180" />
              </button></li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-line">
        <GuidePortrait size={54} />
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-bold">{tt("Great dancing today!")}</p>
          <p className="text-[14.5px] text-muted">{tt("Your teacher will open the next Scratch lesson in class.")}</p>
        </div>
        <Btn tone="go" size="lg" onClick={() => navigate("/learn-next")}>{tt("Back to my learning")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
      </section>
    </div>
  );
}
