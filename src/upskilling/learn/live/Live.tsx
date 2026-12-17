import * as React from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, Bug, Check, ChevronRight, ClipboardCheck, Hammer, Hand, History, Laptop, Lightbulb, MessagesSquare, Presentation, Puzzle, CircleHelp, Sparkles, Undo2, X } from "lucide-react";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { GuidePortrait } from "../art";
import { Btn } from "../kit";
import { BeatTrail } from "../project/guide";
import type { Beat } from "../../phases";
import { ACTIVITY, BALLERINA, LIVE_FLOW, LIVE_LESSON_ID, S_PREVIEW, changesOf, flowIndex, type Activity, type Mode } from "./model";
import { LIVE_MOMENTS, SandboxPanel, SandboxStage } from "./moments";
import { CodeArea, CostumeStrip, OpenScratch, ScratchStage, ScriptView, SpriteLookup } from "./scratch";
import { MODE_INFO, MODE_STYLE, studentLabel } from "../../flowui";
import { setClassPace, useClassPace, useMyStudent, useSyncMomentProgress } from "../../progress";
import type { FlowActivity } from "../../types";
import type { TextMoment } from "./content";
import { liveDone, useLV, useLiveData, useLiveRec, useLiveSession, useRun, useSandbox, type LiveRec } from "./state";

/* The classroom live-coding companion. The teacher leads; this page helps each student keep up,
   take part and practise. It never moves on by itself and never locks the student out. */

/* Teaching modes come from the curriculum (the lesson flow of "l-ballerina"), so the Curriculum Manager,
   the Teacher Portal and this page always agree. ACTIVITY[..].mode is only the fallback. */
export const ACT_ICON: Record<Activity, typeof Presentation> = {
  explain: Presentation, demo: Presentation, question: CircleHelp, discuss: MessagesSquare, reflect: Lightbulb,
  setup: Laptop, codealong: Hammer, fix: Bug, explore: Sparkles,
};

/** Moment id → the curriculum activity that covers it, in the lesson version the learner receives. */
function useActs() {
  const flow = useLiveSession().lesson?.flow;
  return React.useMemo(() => {
    const map: Record<string, FlowActivity> = {};
    flow?.forEach((a) => a.moments?.forEach((m) => { map[m] = a; }));
    return map;
  }, [flow]);
}

/** The class pace, shared with the Teacher Portal, as a moment of this lesson (each activity has one moment). */
function useTeacherAt() {
  const { classId } = useMyStudent();
  const pace = useClassPace(classId, LIVE_LESSON_ID);
  const flow = useLiveSession().lesson?.flow;
  const at = pace ? flow?.find((a) => a.id === pace.activityId)?.moments?.[0] ?? null : null;
  const set = (momentId: string | null) => setClassPace(classId, LIVE_LESSON_ID, momentId ? flow?.find((a) => a.moments?.includes(momentId))?.id ?? null : null);
  return [at, set] as const;
}

/** Continue marks these as done: the student has watched, or says they have finished. */
const DECLARED: Activity[] = ["explain", "demo", "setup", "codealong", "explore"];

export function LivePlayer() {
  const navigate = useNavigate();
  const { key, scenes, flow } = useLiveSession();
  const lv = useLV();
  const run = useRun();
  const { pos, furthest, moments: rec } = run;
  const hand = run.hand ?? null;
  const [teacherAt] = useTeacherAt();
  useSyncMomentProgress(LIVE_LESSON_ID, rec, pos, hand, !key.preview);
  const idx = flowIndex(pos);
  const fur = Math.max(idx, flowIndex(furthest));
  const { scene, m } = flow[idx];
  const sceneIdx = scenes.indexOf(scene);
  const vi = scene.moments.indexOf(m);
  const act = ACTIVITY[m.act];
  const acts = useActs();
  const mode: Mode = acts[m.id]?.mode ?? act.mode;
  const nextScene = scenes[sceneIdx + 1];
  const lastInScene = vi === scene.moments.length - 1;
  const last = idx === flow.length - 1;
  const label = m.next ?? (lastInScene && nextScene ? `Next: ${nextScene.title}` : "Continue");
  const lookingBack = idx < fur;
  const tIdx = teacherAt ? flowIndex(teacherAt) : null;
  const main = React.useRef<HTMLElement>(null);
  const [announce, setAnnounce] = React.useState("");
  const C = LIVE_MOMENTS[m.id];

  React.useEffect(() => { if (!run.started) lv.start(); }, [run.started, lv]);
  // Deep link from the Teacher Portal or Curriculum Manager: ?at=<moment id> opens that moment.
  const [params, setParams] = useSearchParams();
  React.useEffect(() => {
    const at = params.get("at");
    if (!at) return;
    if (LIVE_FLOW.some((f) => f.m.id === at)) lv.go(at);
    setParams({}, { replace: true });
  }, [params, setParams, lv]);
  React.useEffect(() => {
    setAnnounce(`${act.label}: ${m.title}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    main.current?.querySelector<HTMLElement>("[data-moment-heading]")?.focus({ preventScroll: true });
  }, [m.id, m.title, act.label]);

  const advance = () => {
    const cur = pos;
    const d = LIVE_FLOW[flowIndex(cur)].m;
    const hasData = Object.keys(rec[cur]?.data ?? {}).length > 0;
    if (DECLARED.includes(d.act) || d.id === "s6.2" || (d.act === "reflect" && hasData)) lv.complete(cur);
    lv.leave(cur);
    const i = flowIndex(cur);
    if (i >= LIVE_FLOW.length - 1) { lv.finish(); if (!key.preview) navigate(`${BALLERINA}/complete`); return; }
    lv.go(LIVE_FLOW[i + 1].m.id);
  };
  const back = () => { if (idx > 0) lv.go(LIVE_FLOW[idx - 1].m.id); };
  const earlier = scene.moments.slice(0, vi);

  return (
    <div className="flex min-h-[calc(100dvh-40px)] flex-col bg-[#f6f8fb]">
      <TopBar idx={idx} fur={fur} tIdx={tIdx} mode={mode} />

      {/* notes from the classroom: never block, always the student's choice */}
      <div className="mx-auto w-full max-w-[1240px] space-y-2 px-3 pt-3 empty:hidden sm:px-5">
        {lookingBack && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#eef1fb] px-4 py-2.5 text-[14.5px] text-[#25366e] animate-fade-in">
            <History className="size-4" /><span className="font-semibold">You're looking back.</span><span className="text-[#25366e]/80">Your answers are saved.</span>
            <Btn tone="primary" size="sm" className="ms-auto" onClick={() => lv.go(LIVE_FLOW[fur].m.id)}><Undo2 className="size-4" />Back to where I was</Btn>
          </div>
        )}
        {tIdx !== null && tIdx > fur && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#fff0ea] px-4 py-2.5 text-[14.5px] text-[#8f2f14] animate-fade-in">
            <Presentation className="size-4" /><span><b>Your class has moved on</b> to “{flow[tIdx].m.title}”.</span>
            <Btn tone="line" size="sm" className="ms-auto" onClick={() => lv.go(LIVE_FLOW[tIdx].m.id)}>Catch up<ArrowRight className="size-4 rtl:rotate-180" /></Btn>
          </div>
        )}
      </div>

      <div className="mx-auto grid w-full max-w-[1240px] flex-1 gap-5 px-3 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(380px,450px)] lg:py-6">
        <main ref={main} className="min-w-0 space-y-3" aria-labelledby="live-scene">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p className="text-[13.5px] font-semibold text-muted">Part {sceneIdx + 1} of {scenes.length}</p><BeatTrail now={beatOfAct(m.act)} /></div>
            <h1 id="live-scene" className="text-[24px] font-bold leading-tight tracking-tight sm:text-[28px]">{scene.title}</h1>
          </div>
          {earlier.length > 0 && (
            <ul className="space-y-1.5">
              {earlier.map((e) => <EarlierRow key={e.id} m={e} r={rec[e.id]} />)}
            </ul>
          )}
          <section key={m.id} className="overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line animate-pop-in">
            <Ribbon act={m.act} mode={mode} say={acts[m.id]?.studentText} />
            <div className="p-5 sm:p-7">{C ? <C id={m.id} /> : null}</div>
          </section>
          {m.guide && (
            <div className="flex items-center gap-3 px-1 animate-fade-in">
              <GuidePortrait size={40} className="ring-2" />
              <p className="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-[14.5px] leading-snug text-cb-deep ring-1 ring-line">{m.guide}</p>
            </div>
          )}
        </main>
        <aside className="min-w-0 lg:sticky lg:top-[84px] lg:max-h-[calc(100dvh-200px)] lg:self-start lg:overflow-y-auto lg:rounded-[28px]" aria-label="Scratch helper">
          <Companion m={m} />
        </aside>
      </div>

      {hand && (
        <div className="mx-auto w-full max-w-[1240px] px-3 pb-2 sm:px-5">
          <p className="flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-[14px] text-amber-950 ring-1 ring-amber-200 animate-fade-in">
            <Hand className="size-4 text-amber-600" /><b>Your hand is up.</b> Your teacher will come over. Keep trying while you wait.
            <span className="text-[12.5px] text-amber-900/70">(Prototype: nothing is sent.)</span>
          </p>
        </div>
      )}

      <div className="sticky bottom-0 z-20 border-t border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-3 py-3 sm:gap-3 sm:px-5">
          <Btn tone="ghost" onClick={back} disabled={idx === 0} aria-label="Previous"><ArrowLeft className="size-5 rtl:rotate-180" /><span className="hidden sm:inline">Previous</span></Btn>
          <button onClick={() => lv.raiseHand(hand ? null : m.id)} aria-pressed={!!hand}
            className={cn("inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[15px] font-semibold transition", hand ? "bg-amber-400 text-amber-950 hover:bg-amber-300" : "border-2 border-line bg-white hover:border-amber-300")}>
            <Hand className="size-5" /><span className="hidden sm:inline">{hand ? "I'm OK now" : "I need help"}</span><span className="sm:hidden">{hand ? "OK now" : "Help"}</span>
          </button>
          <span className="flex-1" />
          <Btn tone={mode === "teacher" ? "primary" : "go"} size="lg" onClick={advance} className="max-w-[62vw]">
            <span className="truncate">{label}</span>{last ? <Check className="size-5 shrink-0" /> : <ArrowRight className="size-5 shrink-0 rtl:rotate-180" />}
          </Btn>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announce}</p>
    </div>
  );
}

/** A code-along lesson moves between learning and making many times; looking back comes at the end. */
const beatOfAct = (act: Activity): Beat => (act === "reflect" ? "back" : ["setup", "codealong", "fix", "explore"].includes(act) ? "make" : "learn");

/* ---------------- top bar ---------------- */

function TopBar({ idx, fur, tIdx, mode }: { idx: number; fur: number; tIdx: number | null; mode: Mode }) {
  const navigate = useNavigate();
  const { key, content, scenes, flow } = useLiveSession();
  const lv = useLV();
  const done = useRun().done;
  const ModeIcon = mode === "teacher" ? Presentation : mode === "guided" ? Hammer : Sparkles;
  const sceneOf = (i: number) => scenes.indexOf(flow[i].scene);
  const cur = sceneOf(idx);
  return (
    <div className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-5">
        <button onClick={() => navigate("/learn-next")} disabled={key.preview} title="Your place is saved" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[14.5px] font-semibold text-muted hover:bg-black/[0.04] hover:text-fg">
          <X className="size-4" /><span className="hidden sm:inline">Exit lesson</span>
        </button>
        <span className="h-6 w-px bg-line" aria-hidden />
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-[16px] font-bold">{content.title}</p>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff1e0] px-2 py-0.5 text-[12.5px] font-bold text-[#b35c00]"><Puzzle className="size-3.5" />Scratch</span>
        </div>
        <span className={cn("ms-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-semibold ring-1", MODE_STYLE[mode].pill)}>
          <ModeIcon className="size-4" /><span className="hidden min-[420px]:inline">{MODE_INFO[mode].name}</span>
        </span>
        <nav aria-label="Lesson progress" className="order-last flex w-full items-center gap-3 md:order-none md:w-auto md:flex-1 md:max-w-[380px] lg:max-w-[440px]">
          <ol className="flex flex-1 gap-1.5">
            {scenes.map((s, si) => {
              const first = flowIndex(s.moments[0].id), lastI = flowIndex(s.moments[s.moments.length - 1].id);
              const reached = fur >= first;
              const fill = done || fur > lastI ? 1 : reached ? (fur - first + 1) / (lastI - first + 2) : 0;
              const teacherHere = tIdx !== null && tIdx >= first && tIdx <= lastI;
              return (
                <li key={s.id} className="relative min-w-0 flex-1">
                  {teacherHere && <span className="absolute -top-1.5 left-1/2 z-10 flex size-3.5 -translate-x-1/2 items-center justify-center rounded-full bg-[#ff7a59] ring-2 ring-white" title="Your teacher is here" />}
                  <button disabled={!reached} onClick={() => lv.go(s.moments[0].id)} aria-current={si === cur ? "step" : undefined} title={reached ? s.title : "Coming up"} aria-label={`Part ${si + 1}: ${reached ? s.title : "coming up"}`}
                    className={cn("block w-full rounded-full py-1.5", reached && si !== cur && "hover:opacity-80")}>
                    <span className={cn("relative block h-2 overflow-hidden rounded-full", si === cur ? "bg-cb-deep/15 ring-2 ring-cb-deep/20" : "bg-black/[0.07]")}>
                      <span className={cn("absolute inset-y-0 start-0 rounded-full transition-all duration-500", fill === 1 ? "bg-cb-green" : "bg-cb-impact")} style={{ width: `${Math.round(fill * 100)}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <span className="shrink-0 text-[12.5px] font-semibold text-muted">{cur + 1}/{scenes.length}</span>
        </nav>
      </div>
    </div>
  );
}

export function Ribbon({ act, mode, say }: { act: Activity; mode: Mode; say?: string }) {
  const a = ACTIVITY[act];
  const st = MODE_STYLE[mode];
  const Icon = ACT_ICON[act];
  // If the curriculum gives this activity a different mode, use the generic wording for that mode.
  const label = mode === a.mode ? a.label : studentLabel({ kind: act, mode });
  // The curriculum's student instruction for this activity, else the generic line for the mode.
  const line = say || (mode === a.mode ? a.line : MODE_INFO[mode].student);
  return (
    <div className={cn("flex items-center gap-3 px-5 py-3 sm:px-7", st.ribbon)}>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-2xl", st.dot)}><Icon className="size-5" /></span>
      <div className="min-w-0">
        <p className={cn("text-[11.5px] font-bold uppercase tracking-wider", st.kicker)}>{MODE_INFO[mode].name}</p>
        <p className="text-[15.5px] font-semibold leading-tight text-fg">{label}</p>
        <p className="text-[14px] leading-snug text-fg/75">{line}</p>
      </div>
    </div>
  );
}

function EarlierRow({ m, r }: { m: TextMoment; r?: LiveRec }) {
  const lv = useLV();
  const Icon = ACT_ICON[m.act];
  const skipped = r?.status === "skipped";
  return (
    <li>
      <button onClick={() => lv.go(m.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white/70 px-3.5 py-2 text-start text-[14.5px] ring-1 ring-line transition hover:bg-white">
        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", liveDone(r) ? "bg-cb-green text-cb-deep" : "bg-black/[0.06] text-muted")}>{liveDone(r) ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}</span>
        <span className="min-w-0 flex-1 truncate font-medium">{m.title}</span>
        {skipped && <span className="text-[12.5px] text-muted">Not done yet</span>}
        <span className="inline-flex items-center text-[13px] font-semibold text-cb-impact">See again<ChevronRight className="size-4 rtl:rotate-180" /></span>
      </button>
    </li>
  );
}

/* ---------------- Scratch helper (companion panel) ---------------- */

export function Companion({ m }: { m: TextMoment }) {
  const c = m.companion;
  const lv = useLV();
  const rec = useLiveRec(m.id);
  const hl = (rec.data?.hl as number | null | undefined) ?? undefined;
  const [costume] = useLiveData<number>("s4.1", "costume", 0);
  const [flips] = useLiveData<number>("s4.1", "flips", 0);
  const ran = () => lv.ran(m.id);
  let body: React.ReactNode = null;
  if (c?.kind === "preview") {
    body = <PreviewBody onRun={ran} />;
  } else if (c?.kind === "sprite") {
    body = <SpriteLookup />;
  } else if (c?.kind === "costumes") {
    body = <CostumeStrip current={costume} onPick={(i) => lv.setData("s4.1", { costume: i, flips: flips + 1 })} />;
  } else if (c?.kind === "sandbox") {
    body = <div className="space-y-3"><SandboxPanel readOnly={c.readOnly} /><SandboxStage onRun={ran} /></div>;
  } else if (c?.kind === "code") {
    const answered = rec.attempts > 0 || !!rec.showMe || liveDone(rec);
    const fixed = c.role === "fix" && liveDone(rec) && c.fixed;
    const script = fixed ? c.fixed! : c.script;
    body = (
      <div className="space-y-3">
        <CodeArea role={c.role} aside={fixed ? <span className="rounded-full bg-cb-green px-2 py-0.5 text-[12px] font-bold text-cb-deep">Fixed!</span> : undefined}>
          <ScriptView key={fixed ? "fixed" : "orig"} script={script} hl={hl} showFresh={c.role !== "fix" || !!fixed} />
        </CodeArea>
        {c.run !== "none" && <ScratchStage key={fixed ? "f" : "o"} script={script} onRun={ran} locked={c.run === "after" && !answered} lockedNote="Answer the question first. Then test it here!" />}
        {c.caption && <p className="px-1 text-[13px] text-muted">{c.caption}</p>}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line">
      <div className="flex items-center gap-2.5 border-b border-line bg-[#fffaf3] px-4 py-2.5">
        <span className="flex size-8 items-center justify-center rounded-xl bg-[#ff8c1a] text-white"><Puzzle className="size-4" /></span>
        <div className="min-w-0 flex-1"><p className="text-[14.5px] font-bold leading-tight">Scratch helper</p><p className="text-[12px] text-muted">A practice copy. Your real project is in Scratch.</p></div>
        <OpenScratch compact />
      </div>
      <div className="p-3 sm:p-4">{body ?? <p className="text-[14px] text-muted">Nothing to show here right now.</p>}</div>
    </div>
  );
}

function PreviewBody({ onRun }: { onRun: () => void }) {
  const [peek, setPeek] = React.useState(false);
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 px-1 text-[14px] font-semibold text-slate-700"><Presentation className="size-4" />Your teacher's finished project</p>
      <ScratchStage script={S_PREVIEW} onRun={onRun} />
      <button onClick={() => setPeek(!peek)} aria-expanded={peek} className="px-1 text-[13.5px] font-semibold text-cb-impact hover:underline">{peek ? "Hide the code" : "Peek at the code"}</button>
      {peek && <CodeArea role="demo"><ScriptView script={S_PREVIEW} showFresh={false} /></CodeArea>}
    </div>
  );
}

/* ---------------- simulated teacher view (reviewers only) ---------------- */

const CHIP: Record<string, { label: string; cls: string }> = {
  done: { label: "By themselves", cls: "bg-emerald-100 text-emerald-900" },
  help: { label: "With help", cls: "bg-amber-100 text-amber-900" },
  skipped: { label: "Not done", cls: "bg-indigo-100 text-indigo-900" },
  none: { label: "Not yet", cls: "bg-slate-100 text-slate-500" },
};
function detail(r?: LiveRec) {
  if (!r) return "";
  const b: string[] = [];
  if (r.attempts) b.push(`${r.attempts} ${r.attempts === 1 ? "answer" : "answers"}`);
  if (r.firstTry === true) b.push("right first time");
  if (r.hint) b.push("hint");
  if (r.showMe) b.push("Show me");
  if (r.askedTeacher) b.push("asked teacher");
  if (r.ran) b.push("ran the project");
  if (r.movedOn) b.push("moved on");
  return b.join(" · ");
}

export function LiveTeacherView({ onClose }: { onClose: () => void }) {
  const acts = useActs();
  const modeOf = (mm: TextMoment): Mode => acts[mm.id]?.mode ?? ACTIVITY[mm.act].mode;
  const persona = usePersona();
  const { content, scenes, flow: textFlow } = useLiveSession();
  const lv = useLV();
  const run = useRun();
  const rec = run.moments;
  const [teacherAt, setTeacherAt] = useTeacherAt();
  const pos = run.pos;
  const hand = run.hand ?? null;
  const sb = useSandbox();
  const done = run.done;
  const t = teacherAt ? flowIndex(teacherAt) : null;
  const setT = (i: number | null) => setTeacherAt(i === null ? null : LIVE_FLOW[Math.max(0, Math.min(LIVE_FLOW.length - 1, i))].m.id);
  const counts = { done: 0, help: 0, skipped: 0, none: 0 };
  for (const f of LIVE_FLOW) counts[(rec[f.m.id]?.status ?? "none") as keyof typeof counts]++;
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const changes = changesOf(sb);

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Teacher view (simulated)">
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <aside className="absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-white shadow-pop animate-slide-in-right">
        <div className="flex items-center gap-3 bg-[#2b2b33] px-4 py-3 text-white">
          <ClipboardCheck className="size-5" />
          <div className="flex-1"><p className="text-[15px] font-semibold">Teacher view (simulated)</p><p className="text-[12.5px] text-white/60">{persona.name} · {content.title}</p></div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <section className="space-y-2.5">
            <h3 className="text-[14px] font-bold">Class pace</h3>
            {t === null ? (
              <>
                <p className="text-[13.5px] text-muted">Play the teacher moving the class through the lesson. The student's screen never moves by itself: they see a note and choose to catch up.</p>
                <Btn tone="primary" size="sm" onClick={() => setT(flowIndex(pos))}><Presentation className="size-4" />Start at the student's place</Btn>
              </>
            ) : (
              <>
                <div className={cn("rounded-2xl p-3 ring-1", MODE_STYLE[modeOf(textFlow[t].m)].pill)}>
                  <p className="text-[12px] font-bold uppercase tracking-wide opacity-80">Class is on</p>
                  <p className="text-[15px] font-semibold">{textFlow[t].scene.title} · {textFlow[t].m.title}</p>
                  <p className="text-[13px] opacity-80">{ACTIVITY[LIVE_FLOW[t].m.act].label}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn tone="line" size="sm" onClick={() => setT(t - 1)} disabled={t === 0}><ArrowLeft className="size-4" />Back</Btn>
                  <Btn tone="go" size="sm" onClick={() => setT(t + 1)} disabled={t === LIVE_FLOW.length - 1}>Move the class on<ArrowRight className="size-4" /></Btn>
                  <Btn tone="ghost" size="sm" onClick={() => setT(null)}>Stop</Btn>
                </div>
              </>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-[14px] font-bold">Help requests</h3>
            {hand ? (
              <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
                <Hand className="size-5 text-amber-600" />
                <p className="flex-1 text-[14px]"><b>{persona.name.split(" ")[0]}</b> needs help: {textFlow[flowIndex(hand)].m.title}</p>
                <Btn tone="line" size="sm" onClick={() => lv.raiseHand(null)}>Helped</Btn>
              </div>
            ) : <p className="text-[13.5px] text-muted">No hands up.</p>}
          </section>

          <section>
            <h3 className="text-[14px] font-bold">Activity record</h3>
            <p className="text-[12.5px] text-muted">Lesson {done ? "complete" : "not finished yet"}.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(["done", "help", "skipped", "none"] as const).map((k) => <span key={k} className={cn("rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold", CHIP[k].cls)}>{CHIP[k].label}: {counts[k]}</span>)}
            </div>
            <div className="mt-3 space-y-3">
              {scenes.map((sc) => (
                <div key={sc.id}>
                  <p className="text-[12.5px] font-semibold text-muted">{sc.title}</p>
                  <ul className="mt-1 divide-y divide-line rounded-xl ring-1 ring-line">
                    {sc.moments.map((mm) => {
                      const r = rec[mm.id];
                      const chip = CHIP[r?.status ?? "none"];
                      return (
                        <li key={mm.id} className="flex items-center gap-2 px-2.5 py-1.5 text-[13px]">
                          <span className={cn("rounded px-1 text-[10.5px] font-bold uppercase", MODE_STYLE[modeOf(mm)].pill)}>{MODE_INFO[modeOf(mm)].short}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate">{mm.title}</span>{detail(r) && <span className="block text-[11.5px] text-subtle">{detail(r)}</span>}</span>
                          <span className={cn("shrink-0 rounded-full px-2 py-px text-[11.5px] font-semibold", chip.cls)}>{chip.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-[14px] font-bold">Their dance</h3>
            {changes.length ? <ul className="mt-1 list-disc ps-5 text-[13.5px]">{changes.map((c) => <li key={c}>{c}</li>)}</ul> : <p className="text-[13.5px] text-muted">No changes yet.</p>}
          </section>
        </div>
      </aside>
    </div>
  );
}


/* ---------------- curriculum preview ---------------- */

/** One moment as students see it, for the Curriculum Manager's live preview: the real moment, its ribbon,
    guide line and Scratch helper. Needs a LiveSessionProvider in preview mode (nothing is saved). */
export function MomentPreview({ id }: { id: string }) {
  const { flow } = useLiveSession();
  const acts = useActs();
  const f = flow.find((x) => x.m.id === id);
  if (!f) return null;
  const { m } = f;
  const C = LIVE_MOMENTS[m.id];
  const mode: Mode = acts[m.id]?.mode ?? ACTIVITY[m.act].mode;
  return (
    <div className="space-y-3">
      <section className="overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line">
        <Ribbon act={m.act} mode={mode} say={acts[m.id]?.studentText} />
        <div className="p-5">{C ? <C id={m.id} /> : null}</div>
      </section>
      {m.guide && (
        <div className="flex items-center gap-3 px-1">
          <GuidePortrait size={36} className="ring-2" />
          <p className="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-[14px] leading-snug text-cb-deep ring-1 ring-line">{m.guide}</p>
        </div>
      )}
      <Companion m={m} />
    </div>
  );
}
