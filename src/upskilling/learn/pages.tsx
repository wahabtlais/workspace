import * as React from "react";
import { usePortalTextSync } from "./portalText";
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router";
import { ArrowLeft, ArrowRight, Cable, Check, ChevronDown, CircleHelp, ClipboardCheck, Cpu, Eye, FlaskConical, Laptop, Lightbulb, ListChecks, Puzzle, Search, Lock, MoreHorizontal, PartyPopper, RotateCcw, Sparkles, Users, X } from "lucide-react";
import { Logo } from "@/components/shell/Brand";
import { usePersona } from "@/store/hooks";
import { useDemo } from "@/store/demoStore";
import { cn } from "@/lib/utils";
import { RoleGate } from "../Layout";
import { useScrollTop } from "../ui";
import { ICONS } from "../interactives";
import { BadgeHero, GuidePortrait, LedThumb, StoryArt, StudentAvatar } from "./art";
import { Btn } from "./kit";
import { MOMENT_DEF, NAME_BADGE, PARTNER, STAGES, flowOf, type BadgeItem } from "./model";
import { BadgeStatus } from "./moments-make";
import { HelpPanel } from "./help";
import { useStageStatus } from "./Player";
import { isDone, useLearn, type Rec, type Verification } from "./state";
import { BallerinaHero } from "./live/pages";
import { confirmOf, CONFIRM_INFO, MODE_INFO, MODE_STYLE, ModeLegend, useLessonFlow } from "../flowui";
import { LiveTeacherView } from "./live/Live";
import { BALLERINA } from "./live/model";
import { LiveSessionProvider, useLiveState } from "./live/state";
import { useUp } from "../store";
import { lessonAccess, studentContent } from "../pages/Student";
import { clearStudentProgress, STATUS_INFO, useMyStudent, useStudentProgress, type ShownStatus } from "../progress";
import { lessonComplete, LessonTap, projectPath } from "./project/ProjectLesson";
import { OfflineControls, PairGate, SeatChip, SyncBadge } from "./PairGate";
import type { ActivityProgress, Lesson, Stage } from "../types";
import { LangSwitch, useT, ph, tt } from "../i18n";
import { deliverableToStudents, releasedLesson, useClassLesson } from "../versions";
import { MethodBadges, MethodCards } from "../methods";
import { AssessmentCard, NotesForYou, StartAgain } from "./home";

export const LEARN_BASE = "/learn-next";
const LESSON = `${LEARN_BASE}/name-badge`;

const firstName = (n: string) => n.split(" ")[0];
const iconOf = (items: BadgeItem[]) => items.find((i) => i.kind === "icon")?.value ?? "happy";
const nameOf = (items: BadgeItem[], fallback: string) => items.find((i) => i.kind === "text" && i.value.trim().toLowerCase() !== "my name is")?.value ?? fallback;

/** Where the student is: not started, in progress, or complete. */
function useLessonState() {
  const started = useLearn((s) => s.started);
  const complete = useLearn((s) => s.lessonDone);
  return complete ? "complete" : started ? "progress" : "new";
}

/* ------------------------------------------------------------------ */
/* The learning journey: every lesson the class follows, in curriculum order, whatever it runs on
   (the Name Badge lesson, the live-coding lesson, or the lesson player for lessons built from activities).
   One progress source for all of them: the shared activity records of the learner at this device (a pair). */

type Runtime = "badge" | "live" | "player";
const runtimeOf = (l: Lesson): Runtime => (l.portal?.path === LESSON ? "badge" : l.portal?.path === BALLERINA ? "live" : "player");
const finishedRec = (p?: ActivityProgress) => p?.status === "completed" || p?.status === "skipped";

export interface JourneyItem {
  /** The lesson as this class is taught it (its release; see versions.ts). */
  l: Lesson;
  version: string;
  open: boolean; started: boolean; complete: boolean; today: boolean;
  /** Activities finished / in the lesson (extra challenges not counted). */
  done: number; total: number;
}
interface JourneyGroup { id: string; title: string; kit?: string; items: JourneyItem[] }
interface JourneyStage { id: string; title: string; pilot: boolean; groups: JourneyGroup[] }

function useJourney() {
  const { studentId, classId } = useMyStudent();
  const d = useUp((s) => s.data);
  return React.useMemo(() => {
    const k = d.classes.find((c) => c.id === classId);
    const all = [d.stage, ...d.otherStages];
    const own = all.find((s) => s.id === k?.stageId) ?? d.stage;
    const extra = (k?.extraStageIds ?? []).map((id) => all.find((s) => s.id === id)).filter((s): s is Stage => !!s && s.id !== own.id);
    const mine = d.activityProgress.filter((p) => p.studentId === studentId);
    const item = (live: Lesson): JourneyItem => {
      // Only published lessons are listed (see `visible`), so this is always a release, never the working draft.
      const l = releasedLesson(live, k)!;
      const version = l.version;
      const prog = Object.fromEntries(mine.filter((p) => p.lessonId === l.id).map((p) => [p.activityId, p]));
      const flow = (l.flow ?? []).filter((a) => a.kind !== "challenge");
      return {
        l, version, open: lessonAccess(d, classId, l.id), today: k?.openLessonId === l.id,
        started: Object.keys(prog).length > 0, complete: lessonComplete(l.flow ?? [], prog),
        done: flow.filter((a) => finishedRec(prog[a.id])).length, total: flow.length,
      };
    };
    // Students see published lessons (a release) of their stage, and of the pilots their class takes part in.
    // Unpublished drafts never reach students, pilot or not.
    const visible = (l: Lesson) => deliverableToStudents(l);
    const stages: JourneyStage[] = [own, ...extra].map((st) => {
      const pilot = st.id !== own.id;
      const lessons = d.lessons.filter((l) => l.stageId === st.id && visible(l));
      const groups: JourneyGroup[] = st.parts.map((p) => ({ id: p.id, title: p.title, kit: p.kit, items: lessons.filter((l) => l.partId === p.id).sort((a, b) => a.number - b.number).map(item) }))
        .filter((g) => g.items.length);
      const loose = lessons.filter((l) => !st.parts.some((p) => p.id === l.partId)).sort((a, b) => a.number - b.number).map(item);
      if (loose.length) groups.push({ id: `${st.id}-more`, title: tt("More lessons"), items: loose });
      return { id: st.id, title: st.title, pilot, groups };
    }).filter((s) => s.groups.length);
    const items = stages.flatMap((s) => s.groups.flatMap((g) => g.items));
    // Where the class is: the lesson the teacher has open today, else the first open lesson not finished yet.
    const current = items.find((x) => x.today && x.open) ?? items.find((x) => x.open && !x.complete);
    return { stages, items, current };
  }, [d, studentId, classId]);
}

/* ================================================================== */
/* Layout: a light, friendly shell, unlike the staff workspaces         */

export function LearnLayout({ bare }: { bare?: boolean }) {
  useScrollTop();
  usePortalTextSync(); // curriculum text overrides for Name Badge, before any page renders
  const persona = usePersona();
  const resetCount = useDemo((s) => s.resetCount);
  const [help, setHelp] = React.useState(false);
  const [changing, setChanging] = React.useState(false);
  const { seat } = useMyStudent();
  const gate = !seat || changing;
  const { dir, lang } = useT();
  return (
    <RoleGate role="student">
      {/* Dancing Ballerina's session (the class's version of its content, the pair's place in it) for every page */}
      <LiveSessionProvider>
      <div dir={dir} lang={lang} className="min-h-[calc(100dvh-40px)] bg-[#f4fbf7] text-fg">
        {!bare && (
          <header className="bg-cb-deep text-white">
            <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
              <Link to={LEARN_BASE} className="flex items-center gap-3" aria-label={tt("My learning home")}><Logo className="h-[22px]" /></Link>
              <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[13px] font-medium text-white/85 sm:inline">{tt("My learning")}</span>
              <div className="ms-auto flex items-center gap-1.5">
                <span className="hidden md:inline-flex"><LangSwitch tone="dark" /></span>
                {!gate && <SyncBadge />}
                {!gate && <SeatChip onChange={() => setChanging(true)} />}
                <button onClick={() => setHelp(true)} className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[14px] font-semibold text-white/85 hover:bg-white/10"><CircleHelp className="size-4" /><span className="hidden sm:inline">{tt("Help")}</span></button>
                <StudentAvatar name={persona.name} size={36} className="ring-2 ring-white/20" />
              </div>
            </div>
          </header>
        )}
        {gate
          ? <PairGate changing={changing && !!seat} onDone={() => setChanging(false)} />
          : <div key={`${resetCount}-${lang}`} className="animate-fade-in"><Outlet /></div>}
        {bare && !gate && <div className="fixed bottom-[88px] end-3 z-40"><SyncBadge light /></div>}
        <PrototypeMenu lifted={bare} />
        <HelpPanel open={help} onClose={() => setHelp(false)} />
      </div>
      </LiveSessionProvider>
    </RoleGate>
  );
}

/* ================================================================== */
/* Home                                                                */

export function LearnHome() {
  const persona = usePersona();
  const navigate = useNavigate();
  const { lang } = useT();
  const nb = useLessonState();
  const live = useLiveState();
  const out = useLearn((s) => s.out);
  const verification = useLearn((s) => s.verification);
  const planned = out.plan.length > 0;
  const name = firstName(persona.name);
  const hour = new Date().getHours();
  const hello = hour < 12 ? tt("Good morning") : hour < 18 ? tt("Good afternoon") : tt("Good evening");
  const { stages, items, current } = useJourney();
  const doneCount = items.filter((x) => x.complete).length;
  const hero = current ?? items.filter((x) => x.open).at(-1);
  const anyStarted = items.some((x) => x.started);
  const guideLine = !current ? tt("You've finished every open lesson. Your next lesson opens in class.") : anyStarted ? tt("Welcome back! I kept your place.") : tt("Your first mission is waiting. Ready?");

  /** Where a lesson opens: the part you were on if you've started, else its introduction. */
  const entry = (x: JourneyItem) => {
    const rt = runtimeOf(x.l);
    if (rt === "badge") return nb === "progress" ? `${LESSON}/play` : nb === "complete" ? `${LESSON}/complete` : LESSON;
    if (rt === "live") return live === "progress" ? `${BALLERINA}/live` : live === "complete" ? `${BALLERINA}/complete` : BALLERINA;
    return x.started && !x.complete ? `${projectPath(x.l.id)}/play` : projectPath(x.l.id);
  };
  const title = (l: Lesson) => (l.student.en ? studentContent(l, lang).content.title : l.title);
  const line = (l: Lesson) => (l.student.en ? studentContent(l, lang).content.tagline : l.focus) || l.focus;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-10">
      {/* greeting */}
      <section className="flex flex-wrap items-center gap-4">
        <StudentAvatar name={persona.name} size={64} className="ring-4 ring-white" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] text-muted">{tt("{greeting},", { greeting: hello })}</p>
          <h1 className="text-[30px] font-bold leading-tight tracking-tight sm:text-[36px]">{name}!</h1>
        </div>
        <div className="flex w-full items-center gap-3 rounded-3xl rounded-br-md bg-white sm:w-auto py-2 pe-4 ps-2 shadow-card ring-1 ring-line">
          <GuidePortrait size={44} />
          <p className="max-w-[220px] text-[14.5px] leading-snug text-cb-deep">{guideLine}</p>
        </div>
      </section>

      {/* the lesson the class is on */}
      {hero && (
        <section aria-labelledby="now-h">
          <div className="relative overflow-hidden rounded-[28px] bg-cb-deep text-white shadow-pop">
            <Dots />
            <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_280px]">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-cb-green">
                  {hero.complete ? <><Check className="size-4" />{tt("Lesson complete")}</> : hero.today ? <><Sparkles className="size-4" />{tt("Today in class")}</> : hero.started ? tt("Keep going") : <><Sparkles className="size-4" />{tt("Your next lesson")}</>}
                </p>
                <h2 id="now-h" className="mt-3 text-[30px] font-bold leading-tight sm:text-[38px]">{title(hero.l)}</h2>
                <p className="mt-1.5 max-w-md text-[17px] text-white/80">{line(hero.l)}</p>
                <MethodBadges l={hero.l} main className="mt-3.5" />
                {hero.total > 0 && (
                  <div className="mt-5 max-w-md">
                    <div className="flex gap-1" aria-hidden>{Array.from({ length: hero.total }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < hero.done ? "bg-cb-green" : "bg-white/15")} />)}</div>
                    <p className="mt-1.5 text-[14px] text-white/75">{hero.done === 0 ? tt("{n} parts", { n: hero.total }) : tt("{n} of {total} parts done", { n: hero.done, total: hero.total })}{hero.l.portal ? ` · ${hero.l.portal.environment}` : ""}</p>
                  </div>
                )}
                {hero.complete && runtimeOf(hero.l) === "badge" && <div className="mt-4 max-w-md"><BadgeStatus v={verification} size="sm" /></div>}
                <div className="mt-6 flex flex-wrap gap-2">
                  <Btn tone="go" size="lg" onClick={() => navigate(entry(hero))}>{hero.complete ? tt("Look back at the lesson") : hero.started ? tt("Continue") : tt("Start the lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
                  {hero.started && !hero.complete && <Link to={hero.l.portal!.path} className="inline-flex items-center rounded-2xl px-4 text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white">{tt("About this lesson")}</Link>}
                </div>
              </div>
              <LessonArt l={hero.l} name={planned ? nameOf(out.plan, name).toUpperCase() : name.toUpperCase()} icon={ICONS[iconOf(out.plan)] ?? ICONS.happy} />
            </div>
          </div>
        </section>
      )}

      <AssessmentCard />
      <NotesForYou done={items.filter((x) => x.complete).map((x) => ({ title: title(x.l) }))} total={items.length} next={hero ? title(hero.l) : undefined} />

      {/* one journey: every lesson in curriculum order */}
      <section aria-labelledby="journey-h">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="journey-h" className="text-[21px] font-bold">{tt("Your learning journey")}</h2>
            <p className="text-[14.5px] text-muted">{stages[0]?.title ?? tt("Your lessons")} · {tt("{n} of {total} lessons done", { n: doneCount, total: items.length })}</p>
          </div>
          <JourneyDots items={items} current={current} />
        </div>
        <div className="space-y-6">
          {stages.map((st) => (
            <div key={st.id}>
              {st.groups.map((g) => (
                <div key={g.id} className="mb-4">
                  {/* A pilot the class takes part in is named by its stage (it has one part). */}
                  <p className="mb-2 text-[12.5px] font-bold uppercase tracking-wide text-subtle">{st.pilot && st.groups.length === 1 ? st.title : g.title}{g.kit ? ` · ${g.kit}` : ""}</p>
                  <ol className="relative space-y-2.5 before:absolute before:bottom-6 before:start-[27px] before:top-6 before:w-0.5 before:bg-black/10">
                    {g.items.map((x) => <JourneyRow key={x.l.id} x={x} current={x === current} title={title(x.l)} line={line(x.l)} onOpen={() => navigate(entry(x))} />)}
                  </ol>
                </div>
              ))}
            </div>
          ))}
          {!items.length && <p className="rounded-3xl bg-white p-5 text-[15px] text-muted ring-1 ring-line">{tt("Your lessons appear here when your teacher starts them in class.")}</p>}
        </div>
      </section>

      {/* what the Name Badge shows */}
      {planned && (
        <section className="grid items-center gap-5 rounded-[28px] bg-white p-5 shadow-card ring-1 ring-line sm:p-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-[21px] font-bold">{tt("Your badge")}</h2>
            <p className="text-[14.5px] text-muted">{tt("This is what your Name Badge shows when you press A.")}</p>
            <ul className="mt-3 flex flex-wrap items-center gap-2">
              {out.plan.map((it, i) => <li key={i}>{it.kind === "icon" ? <LedThumb leds={ICONS[it.value]} size={46} /> : <span className="inline-flex h-[46px] items-center rounded-xl bg-[#1d1d1f] px-3 font-mono text-[14px] font-semibold text-[#ff5a4e]">{it.value}</span>}</li>)}
            </ul>
          </div>
          <div className="md:w-72"><BadgeStatus v={verification} size="sm" /></div>
        </section>
      )}

      <StartAgain />
      <p className="text-[12.5px] leading-relaxed text-subtle"><FlaskConical className="me-1.5 inline size-3.5 align-[-2px]" />{tt("Student Portal prototype with fictional data. Your work is saved on this device. “Idea to remember” is chosen by fixed rules from your lessons, not by a live AI.")}</p>
    </div>
  );
}

/** One lesson on the journey: done, the one the class is on, open, or not opened yet by the teacher. */
function JourneyRow({ x, current, title, line, onOpen }: { x: JourneyItem; current: boolean; title: string; line: string; onOpen: () => void }) {
  const state = x.complete ? "done" : !x.open ? "later" : current ? "now" : x.started ? "started" : "open";
  const chip = { done: tt("Done"), later: tt("Opens in class"), now: x.today ? tt("Today") : tt("Up next"), started: tt("In progress"), open: tt("Ready") }[state];
  const body = (
    <>
      <span className={cn("relative z-[1] flex size-14 shrink-0 items-center justify-center rounded-2xl text-[18px] font-bold",
        state === "done" ? "bg-cb-green text-cb-deep" : state === "later" ? "bg-[#eef1ef] text-subtle" : state === "now" ? "bg-cb-deep text-white" : "bg-cb-mint text-cb-deep")}>
        {state === "done" ? <Check className="size-6" /> : state === "later" ? <Lock className="size-5" /> : x.l.number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("text-[17px] font-bold leading-snug", state === "later" && "text-fg/60")}>{title}</span>
          <span className={cn("rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold",
            state === "done" ? "bg-cb-mint text-cb-deep" : state === "now" ? "bg-cb-green text-cb-deep" : state === "started" ? "bg-sky-100 text-sky-900" : state === "later" ? "bg-black/5 text-muted" : "bg-cb-mint/60 text-cb-deep")}>{chip}</span>
        </span>
        {state !== "later" && <MethodBadges l={x.l} main size="sm" className="mt-1.5" />}
        <span className={cn("mt-1 block text-[14px] leading-snug", state === "later" ? "text-subtle" : "text-muted")}>{state === "later" ? tt("Your teacher opens this lesson when your class is ready.") : line}</span>
        {state !== "later" && x.total > 0 && (
          <span className="mt-2 flex items-center gap-2 text-[12.5px] text-muted">
            <span className="flex w-28 gap-0.5" aria-hidden>{Array.from({ length: x.total }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < x.done ? "bg-cb-green" : "bg-black/10")} />)}</span>
            {x.complete ? tt("{n} parts", { n: x.total }) : tt("{n} of {total} parts", { n: x.done, total: x.total })}{x.l.portal ? ` · ${x.l.portal.environment}` : ""}{x.l.sessions > 1 ? ` · ${tt("{n} sessions", { n: x.l.sessions })}` : ""}
          </span>
        )}
      </span>
      {state !== "later" && <ArrowRight className="size-5 shrink-0 text-cb-impact rtl:rotate-180" />}
    </>
  );
  const cls = cn("flex w-full items-center gap-4 rounded-3xl p-3 pe-4 text-start transition",
    state === "now" ? "bg-white shadow-pop ring-2 ring-cb-green" : state === "later" ? "bg-white/50 ring-1 ring-dashed ring-black/10" : "bg-white ring-1 ring-line hover:ring-cb-green");
  return (
    <li aria-current={current ? "step" : undefined}>
      {state === "later" ? <div className={cls}>{body}</div> : <button onClick={onOpen} className={cls}>{body}</button>}
    </li>
  );
}

/** The lesson's own picture: the badge, the stage, or the story. */
function LessonArt({ l, name, icon }: { l: Lesson; name: string; icon: (typeof ICONS)[string] }) {
  const rt = runtimeOf(l);
  if (rt === "badge") return <BadgeHero className="mx-auto w-full max-w-[240px] -rotate-3 drop-shadow-xl" leds={icon} name={name} />;
  if (rt === "live") return <BallerinaHero small className="mx-auto w-full max-w-[280px] rotate-1 shadow-xl" />;
  const story = l.student.en?.discover.story.filter((s) => s.emoji).slice(0, 4) ?? [];
  if (!story.length) return <span className="mx-auto"><LedThumb leds={ICONS.happy} size={120} /></span>;
  return (
    <div className="mx-auto grid w-full max-w-[240px] grid-cols-2 gap-2.5" aria-hidden>
      {story.map((s, i) => <div key={i} className={cn("flex aspect-[4/3] items-center justify-center rounded-2xl bg-white/95 text-[40px] shadow-lg", i % 2 ? "rotate-2" : "-rotate-2")}>{s.emoji}</div>)}
    </div>
  );
}

function Dots() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-[0.18]" preserveAspectRatio="none">
      <defs><pattern id="cbdots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#36e29d" /></pattern></defs>
      <rect width="100%" height="100%" fill="url(#cbdots)" />
    </svg>
  );
}

/** One dot per lesson, in journey order: done, the lesson the class is on, or not yet. */
function JourneyDots({ items, current }: { items: JourneyItem[]; current?: JourneyItem }) {
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={tt("{n} of {total} lessons done", { n: items.filter((x) => x.complete).length, total: items.length })}>
      {items.map((x) => (
        <span key={x.l.id} className={cn("rounded-full transition-all", x === current ? "h-3 w-6 bg-cb-impact" : x.complete ? "size-3 bg-cb-green" : "size-3 bg-black/10")} />
      ))}
    </div>
  );
}

/** Links into the earlier portal (/learn/:lessonId) open the same lesson here. */
export function LegacyLessonRedirect() {
  const { lessonId = "" } = useParams();
  const path = useUp((s) => s.data.lessons.find((l) => l.id === lessonId)?.portal?.path);
  return <Navigate to={path ?? LEARN_BASE} replace />;
}

/* ================================================================== */
/* Lesson overview                                                     */

const NEED_ICON = [Laptop, Cpu, Cable, Users];

export function LessonOverview() {
  const navigate = useNavigate();
  const state = useLessonState();
  const go = useLearn((s) => s.go);
  const stages = useStageStatus();
  const [more, setMore] = React.useState(false);
  const { classId } = useMyStudent();
  const flow = useLessonFlow("l-name-badge", classId) ?? [];
  const lesson = useClassLesson("l-name-badge", classId);
  const begin = () => { useLearn.getState().start(); navigate(`${LESSON}/play`); };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <Link to={LEARN_BASE} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold text-muted hover:bg-white hover:text-fg"><ArrowLeft className="size-4 rtl:rotate-180" />{tt("My learning")}</Link>

      <section className="mt-3 overflow-hidden rounded-[28px] bg-white shadow-pop ring-1 ring-line">
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className="p-6 sm:p-8">
            <p className="text-[14px] font-semibold text-cb-impact">{tt("Lesson {n}", { n: NAME_BADGE.number })}</p>
            <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-[42px]">{NAME_BADGE.title}</h1>
            <p className="mt-3 text-[17.5px] leading-relaxed text-fg/85">{NAME_BADGE.teaser} {tt("May has an idea…")}</p>
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#fff6d8] p-4 ring-1 ring-amber-200">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-300 text-amber-950"><Sparkles className="size-5" /></span>
              <div><p className="text-[13px] font-bold uppercase tracking-wide text-amber-800">{tt("Your mission")}</p><p className="text-[17px] font-semibold leading-snug text-amber-950">{NAME_BADGE.mission}</p></div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {state === "new" && <Btn tone="go" size="lg" onClick={begin} className="px-7 text-[18px]">{tt("Start lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
              {state === "progress" && <Btn tone="go" size="lg" onClick={begin} className="px-7 text-[18px]">{tt("Continue")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
              {state === "complete" && <>
                <Btn tone="go" size="lg" onClick={() => navigate(`${LESSON}/complete`)}>{tt("See what you made")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
                <Btn tone="line" size="lg" onClick={() => { go("d1.1"); navigate(`${LESSON}/play`); }}>{tt("Look back at the lesson")}</Btn>
              </>}
            </div>
          </div>
          <div className="relative flex items-center justify-center bg-[#e9f8f0] p-6">
            <StoryArt frame={1} className="w-full max-w-[380px]" />
          </div>
        </div>
      </section>

      {/* stages: a calm row, no numbers or counts */}
      <section className="mt-6" aria-labelledby="stages-h">
        <h2 id="stages-h" className="mb-3 text-[19px] font-bold">{tt("Your path through the lesson")}</h2>
        <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((s, i) => (
            <li key={s.id} className={cn("relative rounded-2xl p-3.5 ring-1", s.done ? "bg-cb-mint/40 ring-cb-green/40" : s.current && state !== "new" ? "bg-white ring-2 ring-cb-impact" : "bg-white ring-line")}>
              <span className={cn("flex size-8 items-center justify-center rounded-full text-[14px] font-bold", s.done ? "bg-cb-green text-cb-deep" : "bg-cb-deep/[0.07] text-cb-deep")}>{s.done ? <Check className="size-4" /> : React.createElement(STAGE_ICON[i], { className: "size-4" })}</span>
              <p className="mt-2 text-[15.5px] font-bold">{s.name}</p>
              <p className="text-[13.5px] text-muted">{s.hint}</p>
              {/* who leads each activity in this stage (from the curriculum's lesson flow) */}
              <span className="mt-2.5 flex gap-1" aria-label={flow.filter((a) => a.stage === s.name).map((a) => MODE_INFO[a.mode].name).join(", ")}>
                {flow.filter((a) => a.stage === s.name).map((a) => <span key={a.id} title={`${a.title}: ${MODE_INFO[a.mode].name}`} className={cn("h-1.5 flex-1 rounded-full", MODE_STYLE[a.mode].bar)} />)}
              </span>
            </li>
          ))}
        </ol>
        {flow.length > 0 && (
          <div className="mt-4 rounded-3xl bg-white p-4 ring-1 ring-line">
            <h3 className="mb-2.5 text-[15.5px] font-bold">{tt("Who leads each part")}</h3>
            <ModeLegend audience="student" />
          </div>
        )}
      </section>

      {lesson && <div className="mt-6"><MethodCards l={lesson} /></div>}

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[17px] font-bold">{tt("You'll need")}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {NAME_BADGE.need.map((n, i) => { const I = NEED_ICON[i] ?? Check; return <li key={n} className="flex items-center gap-2.5 rounded-xl bg-[#f4fbf7] px-3 py-2.5 text-[14.5px] font-medium"><I className="size-5 text-cb-impact" />{n === "A partner" ? `${tt("A partner")} (${PARTNER})` : n}</li>; })}
          </ul>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[17px] font-bold">{tt("You'll make")}</h2>
          <p className="mt-2 flex items-center gap-3 text-[15.5px]"><LedThumb leds={ICONS.happy} size={44} />{NAME_BADGE.make}</p>
          <button onClick={() => setMore(!more)} aria-expanded={more} className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-cb-impact hover:underline">{tt("What you'll learn")}<ChevronDown className={cn("size-4 transition", more && "rotate-180")} /></button>
          {more && <ul className="mt-2 space-y-1.5 animate-fade-in">{NAME_BADGE.learn.map((l) => <li key={l} className="flex items-start gap-2 text-[14.5px]"><Check className="mt-0.5 size-4 shrink-0 text-cb-green-dark" />{l}</li>)}</ul>}
        </div>
      </section>
    </div>
  );
}

const STAGE_ICON = [Search, Eye, Lightbulb, FlaskConical, Puzzle, ListChecks];

/* ================================================================== */
/* Completion: "Lesson complete" and "Badge checked" are separate      */

export function LessonComplete() {
  const navigate = useNavigate();
  const persona = usePersona();
  const complete = useLearn((s) => s.lessonDone);
  const out = useLearn((s) => s.out);
  const rec = useLearn((s) => s.rec);
  const verification = useLearn((s) => s.verification);
  const note = useLearn((s) => s.teacherNote);
  const go = useLearn((s) => s.go);
  const flow = React.useMemo(() => flowOf(out), [out]);
  const skipped = flow.filter((f) => rec[f.m.id]?.status === "skipped");
  const helped = flow.filter((f) => rec[f.m.id]?.status === "help").length;
  const plan = out.plan.length ? out.plan : null;
  const name = firstName(persona.name);
  const reopen = (id: string) => { go(id); navigate(`${LESSON}/play`); };
  const journey = useJourney().items;
  const nextLesson = journey[journey.findIndex((x) => x.l.id === "l-name-badge") + 1]?.l;

  if (!complete) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <GuidePortrait size={88} className="mx-auto" />
        <h1 className="mt-4 text-[26px] font-bold">{tt("Almost there!")}</h1>
        <p className="mt-2 text-[16px] text-muted">{tt("Finish the lesson to see your badge here.")}</p>
        <Btn tone="go" size="lg" className="mt-6" onClick={() => navigate(`${LESSON}/play`)}>{tt("Continue the lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-10">
      <section className="relative overflow-hidden rounded-[28px] bg-cb-deep px-6 py-8 text-center text-white shadow-pop sm:px-10">
        <Confetti />
        <p className="relative inline-flex items-center gap-2 rounded-full bg-cb-green px-3.5 py-1 text-[14px] font-bold text-cb-deep animate-pop-in"><PartyPopper className="size-4" />{tt("Lesson complete")}</p>
        <h1 className="relative mt-3 text-[32px] font-bold leading-tight sm:text-[40px]">{tt("You made a Name Badge, {name}!", { name })}</h1>
        <p className="relative mx-auto mt-2 max-w-lg text-[16.5px] text-white/80">{tt("You found out what a computer is, met the micro:bit, and put instructions in order to make it introduce you.")}</p>
        <BadgeHero className="relative mx-auto mt-5 w-full max-w-[230px] rotate-2 drop-shadow-2xl" leds={ICONS[iconOf(out.plan)] ?? ICONS.happy} name={(plan ? nameOf(plan, name) : name).toUpperCase()} />
      </section>

      <LessonTap lessonId="l-name-badge" />

      {/* the second, separate state */}
      <section className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="flex items-center gap-2 text-[18px] font-bold"><ClipboardCheck className="size-5 text-cb-impact" />{tt("Badge check")}</h2>
          <BadgeStatus v={verification} note={note} />
          {verification === "not_requested" && <Btn tone="primary" onClick={() => useLearn.getState().setVerification("waiting")}>{tt("My badge is ready to check")}</Btn>}
          {verification === "try_again" && <Btn tone="primary" onClick={() => useLearn.getState().setVerification("waiting")}>{tt("I fixed it. Check again")}</Btn>}
          <p className="text-[12.5px] text-subtle">{tt("Prototype: open")} <b>{tt("Prototype › Teacher view")}</b> {tt("to play the teacher.")}</p>
        </div>
        <div className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[18px] font-bold">{tt("Your lesson")}</h2>
          <ul className="flex flex-wrap gap-1.5">{STAGES.map((s) => <li key={s.id} className="inline-flex items-center gap-1 rounded-full bg-cb-mint/50 px-2.5 py-1 text-[13.5px] font-semibold text-cb-deep"><Check className="size-3.5" />{s.name}</li>)}</ul>
          {helped > 0 && <p className="text-[14.5px] leading-snug text-muted">{tt("You used hints or Show me in a few places. That's how learning works!")}</p>}
          <Btn tone="line" size="sm" onClick={() => reopen("d1.1")}>{tt("Look back at the lesson")}</Btn>
        </div>
      </section>

      {skipped.length > 0 && (
        <section className="rounded-3xl bg-[#eef1fb] p-5">
          <h2 className="text-[18px] font-bold text-[#25366e]">{tt("You can still try")}</h2>
          <p className="text-[14.5px] text-[#25366e]/80">{tt("You skipped these. They're extra, so try them any time.")}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {skipped.map((f) => (
              <li key={f.m.id}><button onClick={() => reopen(f.m.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-start text-[15px] font-semibold ring-1 ring-[#d5dcf3] hover:ring-[#25366e]/40">
                <Sparkles className="size-5 text-[#4a5fb0]" /><span className="flex-1">{f.m.title}</span><ArrowRight className="size-4 rtl:rotate-180" />
              </button></li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-line">
        <LedThumb leds={ICONS.surprised} size={54} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-muted">{tt("Next lesson")}</p>
          <p className="text-[18px] font-bold">{nextLesson?.title ?? tt("Your next lesson")}</p>
          <p className="text-[14.5px] text-muted">{nextLesson?.student.en?.tagline} {tt("Your teacher opens it when your class is ready.")}</p>
        </div>
        <Btn tone="go" size="lg" onClick={() => navigate(LEARN_BASE)}>{tt("Back to my learning")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
      </section>
    </div>
  );
}

function Confetti() {
  const bits = React.useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53) % 100, r: (i * 29) % 360, c: ["#36e29d", "#ffd166", "#ff8fab", "#8ecae6", "#b8ffde"][i % 5], w: 6 + (i % 3) * 3 })), []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {bits.map((b, i) => <span key={i} className="absolute rounded-sm animate-pop-in" style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.w, height: b.w * 0.45, background: b.c, transform: `rotate(${b.r}deg)`, opacity: 0.75, animationDelay: `${i * 25}ms` }} />)}
    </div>
  );
}

/* ================================================================== */
/* Prototype menu + simulated teacher view (reviewers only)             */

function PrototypeMenu({ lifted }: { lifted?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [teacher, setTeacher] = React.useState(false);
  const navigate = useNavigate();
  // In the Dancing Ballerina lesson the menu plays that lesson's teacher instead.
  const path = useLocation().pathname;
  const live = path.startsWith(BALLERINA);
  // Project-format lessons: the teacher side is the real Teacher Portal (portal switch in the prototype bar).
  const project = path.match(/^\/learn-next\/lesson\/([^/]+)/)?.[1];
  const { studentId } = useMyStudent();
  const lessonId = project ?? (live ? "l-ballerina" : path.startsWith(`${LEARN_BASE}/name-badge`) ? "l-name-badge" : undefined);
  return (
    <>
      <div className={cn("fixed start-3 z-40", lifted ? "bottom-[88px]" : "bottom-4")}>
        {open && (
          <div className="mb-2 w-72 rounded-2xl bg-white p-1.5 text-[14px] shadow-pop ring-1 ring-line animate-pop-in">
            <p className="px-2.5 pb-1 pt-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-subtle">{tt("Prototype")}</p>
            {!project && <MenuItem onClick={() => { setTeacher(true); setOpen(false); }} icon={ClipboardCheck}>{tt("Teacher view (simulated)")}</MenuItem>}
            {project ? <MenuItem onClick={() => { if (window.confirm(tt("Clear your progress in this lesson? Answers in this prototype will be cleared."))) { clearStudentProgress(studentId, project); navigate(projectPath(project)); } setOpen(false); }} icon={RotateCcw}>{tt("Reset this lesson")}</MenuItem>
              : live
              ? <MenuItem onClick={() => { if (window.confirm(tt("Start Dancing Ballerina again from the beginning? Answers in this prototype will be cleared."))) { clearStudentProgress(studentId, "l-ballerina"); navigate(BALLERINA); } setOpen(false); }} icon={RotateCcw}>{tt("Reset Dancing Ballerina")}</MenuItem>
              : <MenuItem onClick={() => { if (window.confirm(tt("Start the Name Badge lesson again from the beginning? Answers in this prototype will be cleared."))) { useLearn.getState().reset(); clearStudentProgress(studentId, "l-name-badge"); navigate(LEARN_BASE); } setOpen(false); }} icon={RotateCcw}>{tt("Reset the lesson")}</MenuItem>}
            {lessonId && <ContentStatus lessonId={lessonId} />}
            <OfflineControls />
          </div>
        )}
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={tt("Prototype menu")} className="inline-flex items-center gap-1.5 rounded-full bg-[#2b2b33] p-2 sm:px-3 sm:py-1.5 text-[12.5px] font-semibold text-white/90 shadow-pop hover:bg-black">
          {open ? <X className="size-3.5" /> : <MoreHorizontal className="size-3.5" />}<span className="hidden sm:inline">{tt("Prototype")}</span>
        </button>
      </div>
      {teacher && (live ? <LiveTeacherView onClose={() => setTeacher(false)} /> : <TeacherSim onClose={() => setTeacher(false)} />)}
    </>
  );
}

/** Prototype only (not part of the student experience): how much of what students see here is approved.
    Same statuses as the Curriculum Manager and the Teacher Portal run sheet. */
function ContentStatus({ lessonId }: { lessonId: string }) {
  const { classId } = useMyStudent();
  const flow = useLessonFlow(lessonId, classId) ?? [];
  const at = new URLSearchParams(useLocation().search).get("at");
  const cur = flow.find((a) => a.id === at);
  const line = (label: string, key: "modeStatus" | "studentStatus") => {
    const n = (k: keyof typeof CONFIRM_INFO) => flow.filter((a) => (a[key] ?? "proposed") === k).length;
    return <li>{label}: {n("confirmed")} confirmed · {n("proposed")} proposed{n("to_confirm") ? ` · ${n("to_confirm")} awaiting confirmation` : ""}</li>;
  };
  if (!flow.length) return null;
  return (
    <div className="mt-1 border-t border-line px-2.5 pb-1.5 pt-2 text-[12px] text-muted">
      <p className="font-semibold text-fg">{tt("Curriculum status of this lesson")}</p>
      <ul className="mt-0.5 space-y-0.5">{line(tt("Teaching modes"), "modeStatus")}{line(tt("Student instructions"), "studentStatus")}</ul>
      {cur && <p className="mt-1">This part: mode {confirmOf(cur.modeStatus).label.toLowerCase()}, instructions {confirmOf(cur.studentStatus).label.toLowerCase()}.</p>}
      <p className="mt-1 text-subtle">Proposed wording is shown for the demo; it is not approved curriculum.</p>
    </div>
  );
}

function MenuItem({ onClick, icon: Icon, children }: { onClick: () => void; icon: typeof X; children: React.ReactNode }) {
  return <button onClick={onClick} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start hover:bg-canvas"><Icon className="size-4 text-muted" />{children}</button>;
}

const REC_CHIP: Record<string, { label: string; cls: string }> = {
  done: { label: ph("Independently"), cls: "bg-emerald-100 text-emerald-900" },
  help: { label: ph("With help"), cls: "bg-amber-100 text-amber-900" },
  skipped: { label: ph("Skipped (optional)"), cls: "bg-indigo-100 text-indigo-900" },
  none: { label: ph("Not yet"), cls: "bg-slate-100 text-slate-500" },
};

function recDetail(r?: Rec) {
  if (!r) return "";
  const bits: string[] = [];
  if (r.attempts) bits.push(`${r.attempts} ${r.attempts === 1 ? "try" : "tries"}`);
  if (r.firstTry === true) bits.push(tt("right first time"));
  if (r.hint) bits.push("hint");
  if (r.showMe) bits.push(tt("Show me"));
  if (r.movedOn) bits.push(tt("moved on"));
  return bits.join(" · ");
}

function TeacherSim({ onClose }: { onClose: () => void }) {
  const persona = usePersona();
  const out = useLearn((s) => s.out);
  const rec = useLearn((s) => s.rec);
  const complete = useLearn((s) => s.lessonDone);
  const v = useLearn((s) => s.verification);
  const [note, setNote] = React.useState("");
  const flow = React.useMemo(() => flowOf(out), [out]);
  // Shared activity progress (what the Teacher Portal reads), not this tab's local moment record.
  const { studentId, classId } = useMyStudent();
  const prog = useStudentProgress(studentId, "l-name-badge");
  const acts = useLessonFlow("l-name-badge", classId) ?? [];
  const set = (nv: Verification, n?: string) => useLearn.getState().setVerification(nv, n);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={tt("Teacher view (simulated)")}>
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <aside className="absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-white shadow-pop animate-slide-in-right">
        <div className="flex items-center gap-3 border-b border-line bg-[#2b2b33] px-4 py-3 text-white">
          <ClipboardCheck className="size-5" />
          <div className="flex-1"><p className="text-[15px] font-semibold">{tt("Teacher view (simulated)")}</p><p className="text-[12.5px] text-white/60">{persona.name} · Name Badge</p></div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/10" aria-label={tt("Close")}><X className="size-5" /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <section className="space-y-2.5">
            <h3 className="text-[14px] font-bold">{tt("Badge check")}</h3>
            <BadgeStatus v={v} note={v === "try_again" ? useLearn.getState().teacherNote : undefined} size="sm" />
            <div className="flex flex-wrap gap-2">
              <Btn tone="go" size="sm" onClick={() => set("verified")} disabled={v === "verified"}>{tt("Badge works: mark checked")}</Btn>
              <Btn tone="line" size="sm" onClick={() => set("try_again", note.trim() || undefined)}>{tt("Ask to try again")}</Btn>
              {v !== "not_requested" && <Btn tone="ghost" size="sm" onClick={() => set("not_requested")}>{tt("Clear")}</Btn>}
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tt("Optional note for “try again”")} className="h-9 w-full rounded-xl border border-line px-3 text-[13.5px] focus:border-cb-impact focus:outline-none" />
            <p className="text-[12.5px] text-muted">Lesson {complete ? "complete" : tt("not finished yet")}. The badge check is separate: only the teacher can confirm the badge works on a real micro:bit.</p>
          </section>
          <section>
            <h3 className="text-[14px] font-bold">{tt("Activity record")}</h3>
            <p className="text-[12px] text-muted">{tt("The same records the Teacher Portal shows, by curriculum activity. Screen detail below each.")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(STATUS_INFO) as ShownStatus[]).map((k) => <span key={k} className={cn("rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold", STATUS_INFO[k].chip)}>{STATUS_INFO[k].label}: {acts.filter((a) => (prog[a.id]?.status ?? "not_started") === k).length}</span>)}
            </div>
            <ul className="mt-3 space-y-2">
              {acts.map((a) => {
                const p = prog[a.id];
                const st = STATUS_INFO[p?.status ?? "not_started"];
                const ms = flow.filter((f) => a.moments?.includes(f.m.id)).map((f) => f.m);
                return (
                  <li key={a.id} className="rounded-xl ring-1 ring-line">
                    <div className="flex items-center gap-2 px-2.5 py-1.5 text-[13px]">
                      <span className={cn("size-2.5 shrink-0 rounded-full", MODE_STYLE[a.mode].bar)} title={MODE_INFO[a.mode].name} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{a.title}</span>
                      {p?.assisted && <span className="text-[11px] text-amber-800">helped</span>}
                      <span className={cn("shrink-0 rounded-full px-2 py-px text-[11.5px] font-semibold", st.chip)}>{st.label}</span>
                    </div>
                    {ms.length > 0 && (
                      <ul className="border-t border-line px-2.5 py-1 text-[12px] text-muted">
                        {ms.map((m) => {
                          const r = rec[m.id];
                          const chip0 = REC_CHIP[r?.status ?? "none"]; const chip = { ...chip0, label: tt(chip0.label) };
                          return <li key={m.id} className="flex items-center gap-2 py-0.5"><span className="min-w-0 flex-1 truncate">{m.title}{MOMENT_DEF[m.id].type === "optional" && ` (${tt("optional")})`}{recDetail(r) && <span className="text-subtle"> · {recDetail(r)}</span>}</span><span>{isDone(r) || r?.status ? chip.label : tt("Not yet")}</span></li>;
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
