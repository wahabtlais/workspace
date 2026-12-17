import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleHelp, ClipboardList, EyeOff, Flag, History, MessageCircle, Target, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GuidePortrait } from "./art";
import { Btn, FlowCtx, SummaryLine, type MomentEntry } from "./kit";
import { MOMENT_DEF, SCENES, STAGES, flowOf, type MomentDef, type SceneDef, type StageId } from "./model";
import { DISCOVER_MOMENTS, FrameStrip, MissionCard } from "./moments-discover";
import { CodeFrame, IpoFrame, UNDERSTAND_MOMENTS } from "./moments-understand";
import { MAKE_MOMENTS } from "./moments-make";
import { isDone, useLearn, type Rec } from "./state";
import { ICONS } from "../interactives";
import { HelpPanel } from "./help";
import { BeatTrail } from "./project/guide";
import type { Beat } from "../phases";
import { StudentModeRibbon, useLessonFlow, useMomentActivities } from "../flowui";
import { useClassPace, useMyStudent, useSyncMomentProgress } from "../progress";

/** The lesson in the curriculum data: its lesson flow gives each moment's teaching mode. */
const LESSON_ID = "l-name-badge";

const REGISTRY: Record<string, MomentEntry> = { ...DISCOVER_MOMENTS, ...UNDERSTAND_MOMENTS, ...MAKE_MOMENTS };

/** What the guide says for a moment. null = stays quiet (thinking time, teacher demo). */
const MOMENT_GUIDE: Record<string, string | null> = {
  "d1.3": "A computer this small? Let's look at computers you already know.",
  "d2.3": "Think about it first. You'll find out soon!",
  "d2.4": "A micro:bit is a computer, but it doesn't look like a laptop! Which of these are computers too?",
  "d3.1": "That's a badge that talks! Soon you'll make your own.",
  "d3.2": "To do this, you need to know how a computer works. Let's explore!",
  "e1.2": "Take turns: one points, one guesses. Any guess is a good start.",
  "u1.4": "Watch the boxes at the top light up.",
  "u2.1": null, "u2.2": null,
  "u2.3": "What did you see? Think back to the demo.",
  "u3.2": "Remember the socks and shoes? Blocks work the same way.",
  "x1.1": null,
  "x1.2": "Now let's see if you were right.",
  "x1.6": "Change the code, then run it. See what happens!",
  "x2.2": "Your badge needs 'My name is', your name and an icon.",
  "c3.1": "Do one step, then come back. I'll keep your place.",
  "t1.1": "Mistakes are normal. Testing helps you find them.",
  "t2.6": "Your teacher will check it when they can.",
  "t4.1": "Be honest. 'Not yet' is a fine answer!",
};

const FRAMES: Partial<Record<NonNullable<SceneDef["frame"]>, React.ComponentType<{ momentId: string; children: React.ReactNode }>>> = { ipo: IpoFrame, code: CodeFrame };

const requiredDone = (m: MomentDef, r?: Rec) => m.type === "optional" || isDone(r) || r?.status === "skipped";

export function useFlowInfo() {
  const out = useLearn((s) => s.out);
  const pos = useLearn((s) => s.pos);
  const furthest = useLearn((s) => s.furthest);
  const flow = React.useMemo(() => flowOf(out), [out]);
  const idx = Math.max(0, flow.findIndex((f) => f.m.id === pos));
  const fur = Math.max(idx, flow.findIndex((f) => f.m.id === furthest));
  return { flow, idx, fur };
}

/** Stage state for the six-stage path (no numbers, spec §2.12). */
export function useStageStatus() {
  const { flow, idx, fur } = useFlowInfo();
  const complete = useLearn((s) => s.lessonDone);
  return STAGES.map((st) => {
    const ix = flow.map((f, i) => (f.scene.stage === st.id ? i : -1)).filter((i) => i >= 0);
    const first = ix[0], last = ix[ix.length - 1];
    const done = complete || fur > last;
    const fill = done ? 1 : fur < first ? 0 : (fur - first) / (last - first + 1);
    return { ...st, first, done, reached: fur >= first, current: flow[idx]?.scene.stage === st.id, fill };
  });
}

export function StagePath({ onGo, dark, compact }: { onGo?: (momentId: string) => void; dark?: boolean; compact?: boolean }) {
  const stages = useStageStatus();
  const { flow } = useFlowInfo();
  return (
    <nav aria-label="Lesson stages" className="w-full">
      <ol className="flex w-full gap-1.5">
        {stages.map((s) => {
          const can = !!onGo && (s.done || s.reached);
          return (
            <li key={s.id} className="min-w-0 flex-1">
              <button disabled={!can} onClick={() => can && onGo?.(flow[s.first].m.id)} aria-current={s.current ? "step" : undefined}
                title={!s.reached ? "You'll get here soon" : s.hint}
                className={cn("group flex w-full flex-col gap-1.5 rounded-xl px-1 py-1 text-start transition", can && !s.current && "hover:bg-black/[0.04]", dark && can && !s.current && "hover:bg-white/10")}>
                <span className={cn("relative h-2 w-full overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-black/[0.07]")}>
                  <span className={cn("absolute inset-y-0 start-0 rounded-full transition-all duration-500", s.done ? "bg-cb-green" : dark ? "bg-cb-green/80" : "bg-cb-impact")} style={{ width: `${Math.round(s.fill * 100)}%` }} />
                </span>
                {!compact && (
                  <span className={cn("hidden items-center gap-1 truncate text-[12.5px] font-semibold sm:flex",
                    s.current ? (dark ? "text-white" : "text-fg") : s.reached ? (dark ? "text-white/70" : "text-muted") : dark ? "text-white/35" : "text-subtle")}>
                    {s.done && <Check className="size-3.5 shrink-0 text-cb-green" />}<span className="truncate">{s.name}</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function sceneOfStage(stage: StageId) { return SCENES.find((s) => s.stage === stage)!; }

/* ------------------------------------------------------------------ */

export function LessonPlayer() {
  const navigate = useNavigate();
  const { flow, idx, fur } = useFlowInfo();
  const rec = useLearn((s) => s.rec);
  const guideHidden = useLearn((s) => s.guideHidden);
  const go = useLearn((s) => s.go);
  const { scene, m } = flow[idx];
  // Class pace set in the Teacher Portal: shown, never forced.
  const { classId } = useMyStudent();
  const activity = useMomentActivities(LESSON_ID, classId)[m.id];
  const pace = useClassPace(classId, LESSON_ID);
  const paceAct = useLessonFlow(LESSON_ID, classId)?.find((a) => a.id === pace?.activityId);
  const paceMoment = paceAct?.moments?.find((id) => flow.some((f) => f.m.id === id));
  // Shared progress: this lesson's moments roll up into the curriculum activities the Teacher Portal shows.
  useSyncMomentProgress(LESSON_ID, rec, m.id);
  // Deep link from the Teacher Portal or Curriculum Manager: ?at=<moment id> opens that screen.
  const [params, setParams] = useSearchParams();
  React.useEffect(() => {
    const at = params.get("at");
    if (!at) return;
    if (flow.some((f) => f.m.id === at)) { useLearn.getState().start(); go(at); }
    setParams({}, { replace: true });
  }, [params, flow, go, setParams]);
  const sceneMoments = flow.filter((f) => f.scene.id === scene.id).map((f) => f.m);
  const vi = sceneMoments.findIndex((x) => x.id === m.id);
  let g = vi;
  while (g > 0 && sceneMoments[g].present === "below") g--;
  const group = sceneMoments.slice(g, vi + 1);
  const r = rec[m.id];
  const def = MOMENT_DEF[m.id];
  const lastInScene = vi === sceneMoments.length - 1;
  const nextScene = flow.slice(idx + 1).find((f) => f.scene.id !== scene.id)?.scene;
  const sceneDone = sceneMoments.every((x) => requiredDone(x, rec[x.id]));
  const canContinue = !!(r?.status || r?.engaged || def.type === "optional" || def.need === "");
  const lookingBack = idx < fur;
  const [announce, setAnnounce] = React.useState("");
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [pin, setPin] = React.useState<null | "mission" | "plan">(null);
  const [earlierOpen, setEarlierOpen] = React.useState(false);
  const top = React.useRef<HTMLDivElement>(null);
  const prevScene = React.useRef(scene.id);

  // "Seen" moments complete as soon as they are shown.
  React.useEffect(() => { if (def.seen) useLearn.getState().complete(m.id); useLearn.getState().start(); }, [m.id, def.seen]);
  React.useEffect(() => {
    setAnnounce(`New: ${m.title}`);
    if (prevScene.current !== scene.id) { prevScene.current = scene.id; top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    setEarlierOpen(false);
  }, [m.id, m.title, scene.id]);

  const advance = React.useCallback(() => {
    const st = useLearn.getState();
    const cur = st.pos;
    const d = MOMENT_DEF[cur];
    if (d.need === "" && !st.rec[cur]?.status) st.complete(cur);
    st.leave(cur);
    const f2 = flowOf(useLearn.getState().out);
    const i2 = f2.findIndex((f) => f.m.id === cur);
    if (i2 >= f2.length - 1) { st.finish(); navigate("/learn-next/name-badge/complete"); return; }
    st.go(f2[i2 + 1].m.id);
  }, [navigate]);
  const back = () => { if (idx > 0) go(flow[idx - 1].m.id); };

  const missionPinned = isDone(rec["d3.2"]);
  const planPinned = isDone(rec["x2.2"]);
  const guideLine = m.id in MOMENT_GUIDE ? MOMENT_GUIDE[m.id] : vi === 0 ? scene.guide : MOMENT_GUIDE[sceneMoments[0].id] === undefined ? scene.guide : null;
  const earlier = sceneMoments.slice(0, vi).filter((x) => isDone(rec[x.id]) || rec[x.id]?.status === "skipped");
  const label = def.next ?? (lastInScene && nextScene ? `Continue: ${nextScene.title}` : "Continue");
  const Frame = scene.frame ? FRAMES[scene.frame] : undefined;
  // The MakeCode companion needs the full width; the guide moves to its compact bar.
  const roomy = scene.frame === "companion";

  const body = (
    <div key={scene.id} className="space-y-4 animate-slide-in-right">
      {group.map((gm, gi) => {
        const isActive = gm.id === m.id;
        const entry = REGISTRY[gm.id];
        const fromActive = group.length - 1 - gi;
        if (!isActive && (fromActive > 2 || gm.present !== "below" || group[gi + 1]?.present === "below")) {
          const S = entry?.Summary;
          return <div key={gm.id} className="animate-fade-in">{S ? <S id={gm.id} /> : <SummaryLine title={gm.title} />}</div>;
        }
        return <MomentShell key={gm.id} id={gm.id} active={isActive} entry={entry} />;
      })}
    </div>
  );

  return (
    <FlowCtx.Provider value={{ advance }}>
      <div className="flex min-h-[calc(100dvh-40px)] flex-col bg-[#f4fbf7]">
        {/* lesson bar */}
        <div className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:px-5">
            <Link to="/learn-next/name-badge" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold hover:bg-black/[0.04]"><ArrowLeft className="size-4 rtl:rotate-180" />Name Badge</Link>
            <div className="order-3 w-full md:order-none md:w-auto md:flex-1"><StagePath onGo={(id) => go(id)} /></div>
            <div className="ms-auto flex items-center gap-1.5">
              {missionPinned && <PinButton icon={Target} label="My mission" active={pin === "mission"} onClick={() => setPin(pin === "mission" ? null : "mission")} />}
              {planPinned && <PinButton icon={ClipboardList} label="My badge plan" active={pin === "plan"} onClick={() => setPin(pin === "plan" ? null : "plan")} />}
              <button onClick={() => setHelpOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[14px] font-semibold text-cb-deep hover:bg-cb-mint/50"><CircleHelp className="size-4" /><span className="hidden sm:inline">Help</span></button>
            </div>
          </div>
          <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-3 pb-2 text-[14px] sm:px-5">
            <BeatTrail now={STAGE_BEAT[scene.stage]} className="order-last ms-auto shrink-0" /><span className="text-muted">Now:</span><span className="min-w-0 truncate font-semibold"><span className="font-medium text-cb-impact sm:hidden">{STAGES.find((s) => s.id === scene.stage)?.name} · </span>{scene.title}</span>
          </div>
          {pin && (
            <div className="mx-auto max-w-[1200px] px-3 pb-3 sm:px-5">
              <div className="relative rounded-3xl bg-white p-4 shadow-pop ring-1 ring-line animate-pop-in">
                <button onClick={() => setPin(null)} className="absolute end-3 top-3 rounded-lg p-1 text-muted hover:bg-canvas" aria-label="Close"><X className="size-4" /></button>
                {pin === "mission" ? <MissionCard compact /> : <PlanPreview />}
              </div>
            </div>
          )}
        </div>

        {lookingBack && (
          <div className="mx-auto mt-3 flex w-full max-w-[1200px] items-center gap-3 px-3 sm:px-5">
            <div className="flex w-full flex-wrap items-center gap-3 rounded-2xl bg-[#eef1fb] px-4 py-2.5 text-[14.5px] text-[#25366e]">
              <History className="size-4" /><span className="font-semibold">You're looking back.</span><span className="text-[#25366e]/80">Your answers are saved.</span>
              <Btn tone="primary" size="sm" className="ms-auto" onClick={() => go(flow[fur].m.id)}><Undo2 className="size-4" />Back to where I was</Btn>
            </div>
          </div>
        )}

        {/* Class pace is shown whether or not the class's activity has its own screen here; "Go there" only when it does. */}
        {paceAct && paceAct.id !== activity?.id && (
          <div className="mx-auto mt-3 flex w-full max-w-[1200px] px-3 sm:px-5">
            <div className="flex w-full flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-2.5 text-[14.5px] ring-2 ring-cb-impact/40">
              <Flag className="size-4 text-cb-impact" /><span><b>Your class is at</b> “{paceAct.title}”.</span>
              <span className="text-muted">{paceMoment ? "You can keep going where you are." : "That part happens with your teacher, away from this screen."}</span>
              {paceMoment && <Btn tone="soft" size="sm" className="ms-auto" onClick={() => go(paceMoment)}>Go there<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
            </div>
          </div>
        )}
        {paceAct && paceAct.id === activity?.id && (
          <div className="mx-auto mt-3 flex w-full max-w-[1200px] px-3 sm:px-5">
            <p className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 text-[14px] ring-1 ring-cb-impact/30"><Flag className="size-4 text-cb-impact" /><b>Your class is here.</b></p>
          </div>
        )}

        {/* workspace */}
        <div ref={top} className={cn("mx-auto grid w-full max-w-[1200px] flex-1 scroll-mt-28 gap-5 px-3 py-5 sm:px-5 lg:py-7", !roomy && "lg:grid-cols-[1fr_260px]")}>
          <main className="min-w-0" aria-labelledby="scene-title">
            <p id="scene-title" className="sr-only">{scene.title}</p>
            {activity && <StudentModeRibbon key={activity.id} activity={activity} withText className="mb-4 animate-fade-in" />}
            {Frame ? <Frame momentId={m.id}>{body}</Frame> : body}
            {sceneDone && lastInScene && scene.done && (
              <p className="mt-5 flex items-center gap-2 rounded-2xl bg-cb-deep px-4 py-3 text-[15.5px] font-semibold text-white animate-pop-in">
                <span className="flex size-6 items-center justify-center rounded-full bg-cb-green text-cb-deep"><Check className="size-4" /></span>{scene.done}
              </p>
            )}
          </main>
          {/* guide panel (desktop) */}
          <aside className={roomy ? "hidden" : "hidden lg:block"}>
            <div className="sticky top-36 space-y-4">
              {!guideHidden && (
                <div className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-line">
                  <div className="flex items-center gap-3">
                    <GuidePortrait size={56} />
                    <div><p className="text-[13px] font-semibold">Your guide</p><button onClick={() => useLearn.getState().setGuideHidden(true)} className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-fg"><EyeOff className="size-3" />Hide guide</button></div>
                  </div>
                  {guideLine ? <p key={guideLine} className="mt-3 rounded-2xl rounded-tl-sm bg-cb-mint/50 px-3.5 py-2.5 text-[15px] leading-snug text-cb-deep animate-fade-in">{guideLine}</p>
                    : <p className="mt-3 text-[13px] text-muted">Thinking time. I'll be quiet.</p>}
                </div>
              )}
              {guideHidden && <button onClick={() => useLearn.getState().setGuideHidden(false)} className="inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[13px] font-medium text-muted ring-1 ring-line hover:text-fg"><MessageCircle className="size-4" />Show guide</button>}
              {earlier.length > 0 && <EarlierList items={earlier} onGo={go} />}
            </div>
          </aside>
        </div>

        {/* mobile guide bar + earlier */}
        <div className={cn("mx-auto w-full max-w-[1200px] space-y-2 px-3 pb-3 sm:px-5", !roomy && "lg:hidden")}>
          {!guideHidden && guideLine && (
            <div className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 ring-1 ring-line">
              <GuidePortrait size={36} className="ring-2" />
              <p className="flex-1 text-[14px] leading-snug text-cb-deep">{guideLine}</p>
              <button onClick={() => useLearn.getState().setGuideHidden(true)} className="p-1 text-muted" aria-label="Hide guide"><EyeOff className="size-4" /></button>
            </div>
          )}
          {earlier.length > 0 && (
            <div>
              <button onClick={() => setEarlierOpen(!earlierOpen)} aria-expanded={earlierOpen} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-[13.5px] font-medium text-muted hover:text-fg"><History className="size-4" />Earlier in this activity<ChevronDown className={cn("size-4 transition", earlierOpen && "rotate-180")} /></button>
              {earlierOpen && <EarlierList items={earlier} onGo={go} bare />}
            </div>
          )}
        </div>

        {/* footer */}
        <div className="sticky bottom-0 z-20 border-t border-black/5 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-3 py-3 sm:px-5">
            <Btn tone="ghost" onClick={back} disabled={idx === 0}><ArrowLeft className="size-5 rtl:rotate-180" /><span className="hidden sm:inline">Previous</span></Btn>
            <p className="min-w-0 flex-1 truncate text-center text-[13.5px] text-muted" aria-live="polite">{!canContinue && def.need ? def.need : ""}</p>
            <Btn tone={lastInScene ? "go" : "primary"} size="lg" onClick={advance} disabled={!canContinue} className="max-w-[70vw]">
              <span className="truncate">{label}</span><ArrowRight className="size-5 shrink-0 rtl:rotate-180" />
            </Btn>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{announce}</p>
      </div>
      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
    </FlowCtx.Provider>
  );
}

/** The six stages of Name Badge, as the three beats every CodeBrave lesson shares. */
const STAGE_BEAT: Record<StageId, Beat> = { discover: "learn", explore: "learn", understand: "learn", experiment: "learn", create: "make", test: "back" };

function MomentShell({ id, active, entry }: { id: string; active: boolean; entry?: MomentEntry }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!active) return;
    const el = ref.current;
    const h = el?.querySelector<HTMLElement>("[data-moment-heading]");
    h?.focus({ preventScroll: true });
    const t = window.setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    return () => window.clearTimeout(t);
  }, [active, id]);
  const C = entry?.C;
  return (
    <section ref={ref} data-active={active || undefined} className={cn("scroll-mt-40 animate-pop-in", active && "relative")}>
      {C ? <C id={id} active={active} /> : <p className="text-muted">{id}</p>}
    </section>
  );
}

function PinButton({ icon: Icon, label, active, onClick }: { icon: typeof Target; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-expanded={active} aria-label={label} title={label} className={cn("inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13.5px] font-semibold transition", active ? "bg-cb-deep text-white" : "bg-[#fff6d8] text-amber-900 hover:bg-[#ffecb0]")}>
      <Icon className="size-4" /><span className="hidden xl:inline">{label}</span>
    </button>
  );
}

function PlanPreview() {
  const out = useLearn((s) => s.out);
  const strip = (items: typeof out.plan) => items.map((it) => (it.kind === "icon" ? { leds: ICONS[it.value] } : { text: it.value }));
  return (
    <div className="space-y-3 pe-6">
      <p className="kicker text-cb-impact">My badge plan · option {out.option ?? "A"}</p>
      <div><p className="mb-1.5 text-[13px] font-semibold text-muted">Button A</p><FrameStrip items={strip(out.plan)} /></div>
      {out.option === "B" && <div><p className="mb-1.5 text-[13px] font-semibold text-muted">Button B</p><FrameStrip items={strip(out.planB)} /></div>}
    </div>
  );
}

function EarlierList({ items, onGo, bare }: { items: MomentDef[]; onGo: (id: string) => void; bare?: boolean }) {
  return (
    <div className={cn(!bare && "rounded-3xl bg-white/70 p-3 ring-1 ring-line")}>
      {!bare && <p className="kicker mb-1.5 px-1 text-muted">Earlier in this activity</p>}
      <ul className="space-y-0.5">
        {items.map((x) => (
          <li key={x.id}><button onClick={() => onGo(x.id)} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-start text-[13.5px] hover:bg-white">
            <span className="flex size-4 items-center justify-center rounded-full bg-cb-green/80 text-cb-deep"><Check className="size-2.5" /></span>{x.title}
          </button></li>
        ))}
      </ul>
    </div>
  );
}
