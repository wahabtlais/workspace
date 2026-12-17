import * as React from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Eye, Lightbulb, Pause, Play, Repeat, RotateCcw, TriangleAlert, Users, Vibrate } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT, type TKey } from "./i18n";
import { Block, ICONS, Microbit, textMs, useRunner, type Frame } from "./interactives";
import type { CodeLine, Lang, LiveCodingDemo, PairActivity, PrimmActivity, SimStep, StrategyKey, Tx } from "./types";

/* Teaching strategies as students experience them: PRIMM with a simulated micro:bit, a pair-programming
   card with a role timer, and a “watch & predict” replay of the teacher’s live-coding demo.
   They are shown only for the strategies the Curriculum Manager selected for the lesson. */

export const tx = (o: Tx | undefined, lang: Lang) => (o ? o[lang] ?? o.en : "");

export const STRATEGY_TKEY: Record<StrategyKey, TKey> = { primm: "s_primm", pair: "s_pair", live: "s_live", explore: "tryIt" };

export function toFrame(s: SimStep): Frame {
  if (s.show.startsWith("text:")) { const t = s.show.slice(5); return { text: t, ms: textMs(t) }; }
  return { leds: ICONS[s.show] ?? ICONS.blank, ms: 800 };
}

/** A program as MakeCode-style blocks (block names stay in English, as in the editor). */
export function CodeBlocks({ code, active, className }: { code: CodeLine[]; active?: number; className?: string }) {
  return (
    <div dir="ltr" className={cn("space-y-1", className)}>
      {code.map((c, i) => (
        <div key={i} style={{ paddingInlineStart: (c.indent ?? 0) * 18 }}>
          <Block tone={c.kind} active={active === i} className="inline-block">{c.text}</Block>
        </div>
      ))}
    </div>
  );
}

/* ---------------- PRIMM ---------------- */

const PRIMM_STEPS = ["predict", "run", "investigate", "modify", "make"] as const;
type PrimmStep = (typeof PRIMM_STEPS)[number];

export function PrimmCard({ a, makeLink, compact }: { a: PrimmActivity; makeLink?: string; compact?: boolean }) {
  const { t, lang } = useT();
  const [step, setStep] = React.useState<PrimmStep>("predict");
  const [pick, setPick] = React.useState<number | null>(null);
  const [locked, setLocked] = React.useState(false);
  const [ran, setRan] = React.useState(false);
  const [shakeIdx, setShakeIdx] = React.useState(0);
  const [ticks, setTicks] = React.useState<Record<string, boolean>>({});
  const runner = useRunner();
  const i = PRIMM_STEPS.indexOf(step);
  const frames = a.run.frames.map(toFrame);
  const canGo = (s: PrimmStep) => s === "predict" || locked;
  const doRun = () => {
    if (a.run.trigger === "shake") {
      const n = Math.min(shakeIdx, frames.length - 1);
      runner.show(frames[n]);
      const next = shakeIdx + 1;
      setShakeIdx(next);
      if (next >= frames.length) setRan(true);
      return;
    }
    runner.run(frames, () => setRan(true));
  };
  const reset = () => { runner.show({ leds: ICONS.blank, ms: 0 }); setRan(false); setShakeIdx(0); };
  const shownLabel = (() => { const idx = a.run.frames.findIndex((_, k) => frames[k] === runner.frame); return idx >= 0 ? a.run.frames[idx].label : undefined; })();
  const hint = { A: t("i_pressA"), B: t("i_pressB"), shake: t("i_shake"), start: t("i_run") }[a.run.trigger];
  const right = pick === a.predict.answer;
  const Tick = ({ id, children }: { id: string; children: React.ReactNode }) => (
    <button onClick={() => setTicks((x) => ({ ...x, [id]: !x[id] }))} aria-pressed={!!ticks[id]} className={cn("flex w-full items-start gap-3 rounded-xl p-3 text-start transition", ticks[id] ? "bg-cb-mint/50" : "bg-white hover:bg-canvas")}>
      {ticks[id] ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-cb-impact" /> : <Circle className="mt-0.5 size-5 shrink-0 text-line-strong" />}
      <span className="text-[15px] leading-snug">{children}</span>
    </button>
  );

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-sky-200 bg-sky-50/40">
      <div className="flex flex-wrap items-center gap-2 border-b border-sky-200 bg-white/70 px-4 py-3">
        <span className="rounded-lg bg-sky-600 px-2 py-0.5 font-mono text-[12px] font-bold text-white">PRIMM</span>
        <p className="min-w-0 flex-1 text-[15px] font-semibold">{tx(a.focus, lang)}</p>
      </div>
      <nav className="grid grid-cols-5 gap-1 px-3 pt-3" aria-label="PRIMM steps">
        {PRIMM_STEPS.map((s, n) => (
          <button key={s} disabled={!canGo(s)} onClick={() => setStep(s)} aria-current={s === step ? "step" : undefined}
            className={cn("flex flex-col items-center rounded-xl px-1 py-2 text-center transition disabled:opacity-40", s === step ? "bg-sky-600 text-white" : n < i ? "bg-sky-100 text-sky-900" : "bg-white text-muted hover:bg-sky-50")}>
            <span className="font-mono text-[18px] font-bold leading-none">{s[0].toUpperCase()}</span>
            <span className="mt-0.5 text-[11px] font-medium sm:text-[12px]">{t(`s_${s}` as TKey)}</span>
          </button>
        ))}
      </nav>

      <div className={cn("grid gap-4 p-4", !compact && "md:grid-cols-[minmax(0,1fr)_auto]")}>
        <div className="min-w-0 space-y-3">
          {(step === "predict" || step === "run" || step === "investigate") && <CodeBlocks code={a.code} />}

          {step === "predict" && (
            <div>
              <p className="text-[16px] font-semibold">{tx(a.predict.q, lang)}</p>
              <p className="text-[13px] text-muted">{t("s_predictQ")}</p>
              <div className="mt-2 grid gap-2">
                {a.predict.options.map((o, k) => (
                  <button key={k} disabled={locked} onClick={() => setPick(k)} className={cn("rounded-xl border-2 bg-white px-4 py-2.5 text-start text-[15px] transition", pick === k ? "border-sky-600 ring-2 ring-sky-100" : "border-line hover:border-sky-300", locked && pick !== k && "opacity-50")}>{tx(o, lang)}</button>
                ))}
              </div>
              {!locked
                ? <button disabled={pick === null} onClick={() => { setLocked(true); setStep("run"); }} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 font-semibold text-white disabled:opacity-40"><Lightbulb className="size-4" />{t("s_yourPrediction")}: OK<ArrowRight className="size-4 rtl:rotate-180" /></button>
                : <p className="mt-3 text-[14px] text-sky-900"><Check className="me-1 inline size-4" />{t("s_yourPrediction")}: <b>{tx(a.predict.options[pick!], lang)}</b></p>}
            </div>
          )}

          {step === "run" && (
            <div className="space-y-2">
              <p className="text-[14px] text-muted">{t("s_yourPrediction")}: <b className="text-fg">{pick !== null ? tx(a.predict.options[pick], lang) : "—"}</b></p>
              {shownLabel && <p className="rounded-lg bg-white px-3 py-2 text-[14px] font-medium text-sky-900">{tx(shownLabel, lang)}</p>}
              {ran && (
                <div className={cn("rounded-xl p-4 animate-pop-in", right ? "bg-cb-mint/60" : "bg-amber-50")}>
                  <p className={cn("font-semibold", right ? "text-cb-deep" : "text-amber-900")}>{right ? `✓ ${t("s_wasRight")}` : t("s_wasDifferent")}</p>
                  <p className="mt-1 text-[14px] text-fg/85">{tx(a.predict.why, lang)}</p>
                </div>
              )}
            </div>
          )}

          {step === "investigate" && (
            <div className="space-y-2">
              <p className="text-[14px] text-muted"><Users className="me-1 inline size-4" />{t("s_investigateHint")}</p>
              {a.investigate.map((q, k) => <Tick key={k} id={`i${k}`}>{tx(q, lang)}</Tick>)}
            </div>
          )}

          {step === "modify" && (
            <div className="space-y-2">
              <p className="text-[14px] text-muted">{t("s_modifyHint")}</p>
              <CodeBlocks code={a.code} className="opacity-80" />
              {a.modify.map((q, k) => <Tick key={k} id={`m${k}`}>{tx(q, lang)}</Tick>)}
            </div>
          )}

          {step === "make" && (
            <div className="space-y-3">
              <p className="text-[14px] text-muted">{t("s_makeHint")}</p>
              <p className="rounded-xl bg-white p-4 text-[16px] font-medium leading-snug">{tx(a.make, lang)}</p>
              {makeLink && <a href={makeLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-cb-green px-4 py-2.5 font-semibold text-cb-deep hover:bg-cb-green-dark">{t("openMakeCode")}<ArrowRight className="size-4 rtl:rotate-180" /></a>}
            </div>
          )}
        </div>

        {(step === "run" || step === "modify") && (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-3">
            <Microbit frame={runner.frame} size={compact ? "sm" : "md"}
              onA={a.run.trigger === "A" ? doRun : undefined} onB={a.run.trigger === "B" ? doRun : undefined}
              onShake={a.run.trigger === "shake" ? doRun : undefined} highlight={a.run.trigger === "A" ? "A" : a.run.trigger === "B" ? "B" : undefined} />
            {a.run.trigger === "start" && <button onClick={doRun} disabled={runner.running} className="inline-flex items-center gap-1.5 rounded-full bg-cb-deep px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"><Play className="size-4" />{t("s_runIt")}</button>}
            <p className="text-[12px] text-muted">{a.run.trigger === "shake" ? <><Vibrate className="me-1 inline size-3.5" />{hint} ×{frames.length}</> : hint}</p>
            <button onClick={reset} className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-fg"><RotateCcw className="size-3" />{t("i_reset")}</button>
          </div>
        )}
      </div>

      <div className="flex justify-between border-t border-sky-200 bg-white/60 px-4 py-2.5">
        <button onClick={() => i > 0 && setStep(PRIMM_STEPS[i - 1])} disabled={i === 0} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[14px] font-medium text-muted hover:bg-white disabled:opacity-30"><ArrowLeft className="size-4 rtl:rotate-180" />{t("back")}</button>
        {i < PRIMM_STEPS.length - 1 && <button onClick={() => setStep(PRIMM_STEPS[i + 1])} disabled={!locked || (step === "run" && !ran)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-[14px] font-semibold text-white disabled:opacity-40">{t(`s_${PRIMM_STEPS[i + 1]}` as TKey)}<ArrowRight className="size-4 rtl:rotate-180" /></button>}
      </div>
    </section>
  );
}

/* ---------------- Pair programming ---------------- */

export function PairCard({ a }: { a: PairActivity }) {
  const { t, lang } = useT();
  const total = a.switchMinutes * 60;
  const [left, setLeft] = React.useState(total);
  const [running, setRunning] = React.useState(false);
  const [swaps, setSwaps] = React.useState(0);
  React.useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft((s) => {
      if (s <= 1) { setSwaps((n) => n + 1); return total; }
      return s - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [running, total]);
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const partnerA = swaps % 2 === 0;
  const justSwitched = swaps > 0 && left > total - 4;
  return (
    <section className="overflow-hidden rounded-2xl border-2 border-violet-200 bg-violet-50/40">
      <div className="flex flex-wrap items-center gap-2 border-b border-violet-200 bg-white/70 px-4 py-3">
        <span className="rounded-lg bg-violet-600 px-2 py-0.5 text-[12px] font-bold text-white"><Users className="me-1 inline size-3.5" />{t("s_pair")}</span>
        <p className="min-w-0 flex-1 text-[15px] font-semibold">{tx(a.task, lang)}</p>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-[1fr_1fr_auto]">
        {([["driver", a.driver, partnerA], ["navigator", a.navigator, !partnerA]] as const).map(([role, list, isA]) => (
          <div key={role} className="rounded-xl bg-white p-4">
            <p className="text-[16px] font-semibold">{t(role === "driver" ? "s_driver" : "s_navigator")} <span className="ms-1 rounded-full bg-violet-100 px-2 py-0.5 text-[12px] font-medium text-violet-800">{isA ? "1" : "2"}</span></p>
            <p className="text-[12px] text-muted">{t(role === "driver" ? "s_driverDoes" : "s_navigatorDoes")}</p>
            <ul className="mt-2 space-y-1">{list.map((x, k) => <li key={k} className="flex gap-2 text-[14px]"><span className="mt-[8px] size-1.5 shrink-0 rounded-full bg-violet-500" />{tx(x, lang)}</li>)}</ul>
          </div>
        ))}
        <div className={cn("flex flex-col items-center justify-center rounded-xl p-4 text-center transition", justSwitched ? "bg-violet-600 text-white" : "bg-white")}>
          {justSwitched ? <p className="flex items-center gap-1.5 text-[16px] font-bold"><Repeat className="size-5" />{t("s_switch")}</p> : <p className="text-[12px] text-muted">{t("s_switchIn")}</p>}
          <p className="font-mono text-[30px] font-bold tabular">{mm}</p>
          <button onClick={() => setRunning((r) => !r)} className="mt-1 inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-[13px] font-semibold text-white">{running ? <><Pause className="size-3.5" />{t("s_pause")}</> : <><Play className="size-3.5" />{t("s_startTimer")}</>}</button>
        </div>
      </div>
      {a.talk.length > 0 && (
        <div className="border-t border-violet-200 px-4 py-3">
          <p className="kicker text-violet-700">{t("s_talk")}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">{a.talk.map((x, k) => <span key={k} className="rounded-full bg-white px-3 py-1 text-[14px] ring-1 ring-violet-200">💬 {tx(x, lang)}</span>)}</div>
        </div>
      )}
    </section>
  );
}

/* ---------------- Live coding: watch & predict ---------------- */

export function LiveCodingCard({ a }: { a: LiveCodingDemo }) {
  const { t, lang } = useT();
  const [i, setI] = React.useState(0);
  const [reveal, setReveal] = React.useState(false);
  const step = a.steps[i];
  const codeSoFar = a.steps.slice(0, i + 1).reduce<CodeLine[]>((acc, s) => (s.code ? s.code : acc), []);
  return (
    <section className="overflow-hidden rounded-2xl border-2 border-orange-200 bg-orange-50/40">
      <div className="flex flex-wrap items-center gap-2 border-b border-orange-200 bg-white/70 px-4 py-3">
        <span className="rounded-lg bg-orange-500 px-2 py-0.5 text-[12px] font-bold text-white"><Eye className="me-1 inline size-3.5" />{t("s_watch")}</span>
        <p className="min-w-0 flex-1 text-[15px] font-semibold">{tx(a.title, lang)}</p>
        <span className="font-mono text-[12px] text-muted">{t("s_step")} {i + 1} {t("s_ofLabel")} {a.steps.length}</span>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="rounded-xl bg-white p-4 text-[16px] leading-snug">🧑‍🏫 {tx(step.say, lang)}</p>
          {step.mistake && <p className="flex gap-2 rounded-xl bg-red-50 p-3 text-[14px] text-red-800"><TriangleAlert className="mt-0.5 size-4 shrink-0" /><span><b>{t("s_mistake")}: </b>{tx(step.mistake, lang)}</span></p>}
          {step.ask && (
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-[14px] font-semibold text-amber-900">❓ {tx(step.ask, lang)}</p>
              {!reveal && i < a.steps.length - 1 && <button onClick={() => setReveal(true)} className="mt-2 text-[13px] font-medium text-amber-800 underline">{t("s_whatNext")}</button>}
            </div>
          )}
        </div>
        <div className="rounded-xl bg-white p-3">
          <p className="kicker mb-2 text-muted">{t("s_noteCode")}</p>
          {codeSoFar.length ? <CodeBlocks code={codeSoFar} active={step.code ? codeSoFar.length - 1 : undefined} /> : <p className="text-[13px] text-muted">…</p>}
        </div>
      </div>
      {i === a.steps.length - 1 && <p className="mx-4 mb-3 rounded-xl bg-cb-mint/50 p-3 text-[14px] font-medium text-cb-deep">{t("s_tryThis")}: {tx(a.extend, lang)}</p>}
      <div className="flex justify-between border-t border-orange-200 bg-white/60 px-4 py-2.5">
        <button onClick={() => { setI(Math.max(0, i - 1)); setReveal(false); }} disabled={i === 0} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[14px] font-medium text-muted hover:bg-white disabled:opacity-30"><ArrowLeft className="size-4 rtl:rotate-180" />{t("back")}</button>
        <button onClick={() => { setI(Math.min(a.steps.length - 1, i + 1)); setReveal(false); }} disabled={i === a.steps.length - 1} className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1.5 text-[14px] font-semibold text-white disabled:opacity-40">{t("s_showStep")}<ArrowRight className="size-4 rtl:rotate-180" /></button>
      </div>
    </section>
  );
}

/** Live-coding demo as presenter slides for the teacher. */
export function liveSlides(a: LiveCodingDemo, lang: Lang) {
  return a.steps.map((s, i) => ({
    title: `${i + 1}. ${tx(s.say, lang)}`,
    bullets: [...(s.code ?? []).map((c) => `${"  ".repeat(c.indent ?? 0)}${c.text}`), ...(s.ask ? [`Ask: ${tx(s.ask, lang)}`] : [])],
    notes: s.mistake ? `Planned mistake: ${tx(s.mistake, lang)}` : undefined,
  }));
}
