import * as React from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, BookOpen, Box, Check, CheckCircle2, Cpu, ExternalLink, Flag, Hand, Lightbulb, EyeOff, History, ListChecks, MessageCircle, MessageCircleQuestion, MessagesSquare, PartyPopper, PlayCircle, Presentation, Sparkles, Trophy, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Interactive } from "../../interactives";
import { useUp } from "../../store";
import { lessonAccess, studentContent } from "../../pages/Student";
import { MODE_INFO, MODE_STYLE, ModeLegend } from "../../flowui";
import { recordActivity, STATUS_INFO, toggleStep, useClassPace, useMyStudent, useStudentProgress } from "../../progress";
import { resolve, type ItemKind } from "../../content/items";
import type { ActivityProgress, FlowActivity, Lesson, MCQ, ScreenRef, StudentLesson } from "../../types";
import { lessonItems, recordResponse, type ItemDef } from "../../pairs";
import { useClassLesson } from "../../versions";
import { AccessBar, FORMAT_DEFS, interactionItem, InteractionView } from "../../activityFormats";
import type { CodeTool } from "../../codeblocks";
import { EDITOR_HOME } from "../../coauthorPlanContract";
import { OpenTool, StepCoach } from "../../StepCoach";
import { GuidePortrait } from "../art";
import { Btn, Choice, Feedback } from "../kit";
import { beatOf } from "../../phases";
import { endsSession, exitItem, exitKey } from "../../wrapup";
import { useLearn } from "../state";
import { firstName } from "../../pairs";
import { MethodBadge, MethodCards, methodsAt } from "../../methods";
import { LiveScreen, PairPanel, PrimmScreen } from "./MethodScreens";
import { AwayCard, BeatStrip, DoNow, ExitTap, PlayerFooter, TapFooter, type Left } from "./guide";
import { ph, tt } from "../../i18n";

/* Project-format lessons in the Student Portal: Emoji Story!, Step Counter, Classroom Buddy.
   Everything students see comes from the curriculum: the lesson flow (activities, modes, sessions,
   screens) and the lesson's approved student content. Two formats share navigation and progress:
   - story (one session): the lesson reads like a storybook, part by part;
   - project (several sessions): sessions with their own activities, and the kit students build with. */

const BASE = "/learn-next";
export const projectPath = (id: string) => `${BASE}/lesson/${id}`;

type Prog = Record<string, ActivityProgress>;
const finished = (p?: ActivityProgress) => p?.status === "completed" || p?.status === "skipped";

/* Answers given on this device are saved for the learner at it (a pair, or one student) and synced later. */
export type AnswerApi = { save: (item: ItemDef, answer: string, correct?: boolean) => void; saved: (key: string) => string | undefined };
const AnswerCtx = React.createContext<AnswerApi | null>(null);

function useAnswerApi(lessonId: string): AnswerApi {
  const { studentId, classId, present } = useMyStudent();
  const mine = useUp((s) => s.data.responses);
  return React.useMemo(() => ({
    save: (item, answer, correct) => recordResponse(studentId, present, classId, lessonId, { item, answer, correct }),
    saved: (key) => mine.find((r) => r.learnerId === studentId && r.lessonId === lessonId && r.itemKey === key)?.answer,
  }), [studentId, classId, present, lessonId, mine]);
}

function useProjectLesson() {
  const { lessonId = "" } = useParams();
  const { studentId, classId } = useMyStudent();
  // The release this class is taught (see versions.ts), not the Curriculum Manager's working draft.
  const l = useClassLesson(lessonId, classId);
  const lang = useUp((s) => s.lang);
  const prog = useStudentProgress(studentId, lessonId);
  const pace = useClassPace(classId, lessonId);
  const open = useUp((s) => lessonAccess(s.data, classId, lessonId));
  const c = l?.student.en ? studentContent(l, lang).content : undefined;
  return { l, c, flow: l?.flow ?? [], prog, pace, open, studentId, classId };
}

export function isProjectLesson(l: Lesson) { return !!l.portal?.path.startsWith(`${BASE}/lesson/`) && !!l.flow?.length && !!l.student.en; }
const multi = (l: Lesson) => l.sessions > 1;

function sessionsOf(l: Lesson, flow: FlowActivity[]) {
  const ns = [...new Set(flow.map((a) => a.session ?? 1))].sort((a, b) => a - b);
  return ns.map((n) => ({ n, title: l.sessionPlan.find((s) => s.n === n)?.title, items: flow.filter((a) => (a.session ?? 1) === n) }));
}
function chapters(flow: FlowActivity[]) {
  const g: { stage: string; items: FlowActivity[] }[] = [];
  flow.forEach((a) => { const last = g[g.length - 1]; if (last?.stage === a.stage) last.items.push(a); else g.push({ stage: a.stage, items: [a] }); });
  return g;
}
/** Where to pick up: the first activity not finished yet. */
function resumeAt(flow: FlowActivity[], prog: Prog) { return (flow.find((a) => !finished(prog[a.id])) ?? flow[0])?.id; }
export function lessonComplete(flow: FlowActivity[], prog: Prog) { return flow.length > 0 && flow.every((a) => finished(prog[a.id]) || a.kind === "challenge"); }

/** True once this device's saved work has loaded. It arrives just after the page on a refresh, so the activity is
    drawn again then: the student comes back to the step and the answers they left, not to the start. */
const useSavedWorkLoaded = () => React.useSyncExternalStore((on) => useUp.persist.onFinishHydration(on), () => useUp.persist.hasHydrated(), () => true);

/** What is still waiting on an activity's screen: build steps not ticked and questions not answered. It only guides
    (which button is green, tt("2 steps left")); students can always move on. */
export function leftToDo(l: Lesson, a: FlowActivity, checked: string[], saved: (key: string) => string | undefined): Left {
  const steps = (a.screens ?? []).filter((s) => s.kind === "steps").flatMap((s) => resolve(l.student.en!, "steps", s.items).map((x) => x.id));
  const code = a.interaction?.type === "code" ? (a.interaction.code?.steps ?? []).filter((x) => x.trim()).map((_, k) => `code-${k}`) : [];
  const items = lessonItems({ flow: [a], student: l.student, checkEnabled: l.checkEnabled, reflectEnabled: l.reflectEnabled });
  return { steps: [...steps, ...code].filter((id) => !checked.includes(id)).length, questions: items.filter((x) => saved(x.key) === undefined).length };
}
/** Screens that go with the one before them, rather than being something of their own to do. */
const EXTRAS: ScreenRef["kind"][] = ["links", "tip", "challenge"];
/** An activity's screens as students meet them: one thing at a time. Screens with nothing to show are left out. */
export function pagesOf(l: Lesson, a: FlowActivity, c: StudentLesson): ScreenRef[][] {
  const shows = (s: ScreenRef) => {
    switch (s.kind) {
      case "discuss": return !!a.ask?.length;
      case "interactive": return !!s.ref;
      case "predict": return !!c.understand.predict;
      case "tip": return !!c.build.tip;
      case "challenge": return !!c.build.challenge;
      case "check": return l.checkEnabled && !!c.check?.length;
      case "reflect": return l.reflectEnabled && !!c.reflect?.length;
      default: return true;
    }
  };
  const pages: ScreenRef[][] = [];
  (a.screens ?? []).filter(shows).forEach((s) => { if (pages.length && EXTRAS.includes(s.kind)) pages[pages.length - 1].push(s); else pages.push([s]); });
  return pages;
}
/** A teaching method as a screen of its own, next to the screens the curriculum gives the activity. */
type Page = (ScreenRef | { kind: "live" | "primm" })[];
/** The screens of an activity with its teaching method in place: before the building starts, else after the idea has
    been shown. Pair programming has no screen: it stays beside the work (PairPanel). */
export function playPages(l: Lesson, a: FlowActivity, c: StudentLesson): Page[] {
  const pages: Page[] = [...pagesOf(l, a, c)];
  const mine = methodsAt(l, a);
  const add = (["live", "primm"] as const).filter((m) => mine.includes(m) && l.strategyContent[m]).map((kind): Page => [{ kind }]);
  const build = pages.findIndex((p) => p[0].kind === "steps");
  pages.splice(a.interaction ? 0 : build >= 0 ? build : pages.length, 0, ...add);
  return pages;
}
const isScreen = (s: Page[number]): s is ScreenRef => s.kind !== "live" && s.kind !== "primm";

/** The button that opens the next screen says what it is. */
const GO_TO: Record<Page[number]["kind"], string> = {
  live: ph("Watch the live coding"), primm: ph("Guess and run"),
  story: ph("See the story"), discuss: ph("Talk about it"), interactive: ph("Now try it"), concepts: ph("See the big idea"), predict: ph("Make a guess"), steps: ph("Start building"),
  links: ph("Go on"), tip: ph("Go on"), challenge: ph("Go on"), check: ph("Answer the questions"), reflect: ph("Write what you think"),
};

/** What the guide says beside the screen. Short, kind, and never an instruction the screen doesn't give. */
const SAYS: Record<Page[number]["kind"], string> = {
  live: ph("Watch the board and say what comes next. Wrong guesses are welcome!"), primm: ph("Guess before you run it. That's how programmers think."),
  story: ph("Let's start with a story. Have you ever seen something like this?"), discuss: ph("Every idea counts. Listen to your partner too."), interactive: ph("Play with it. You can't break anything!"),
  concepts: ph("This is the big idea today. Can you say it in your own words?"), predict: ph("What do you think will happen? Any guess is a good start."), steps: ph("Do one step in the editor, then come back. I'll keep your place."),
  links: ph("Have a look, then come back here."), tip: ph("Here's something useful."), challenge: ph("This one is extra. Try it if you like!"), check: ph("Take your time. You can try again."), reflect: ph("Be honest. “Not yet” is a fine answer!"),
};
function guideSays(a: FlowActivity, at: Page[number]["kind"] | undefined, finishedIt: boolean, help: boolean) {
  if (help) return tt("Your teacher knows. Keep trying while you wait!");
  if (at) return tt(SAYS[at]);
  if (finishedIt) return tt("You finished this part. Well done!");
  if (a.interaction) return a.interaction.type === "code" ? SAYS.steps : a.interaction.type === "quiz" || a.interaction.type === "order" ? SAYS.check : SAYS.interactive;
  return a.mode === "teacher" ? null : a.mode === "guided" ? tt("Try it with your class. Ask your partner if you get stuck.") : tt("You two can do this!");
}

const toolOf = (l: Lesson): CodeTool => (/scratch/i.test(l.portal?.environment ?? "") ? "scratch" : "makecode");

/** The same quick tap on the last page of a lesson that has its own screens (Name Badge, Dancing Ballerina). */
export function LessonTap({ lessonId }: { lessonId: string }) {
  const { classId } = useMyStudent();
  const l = useClassLesson(lessonId, classId);
  const api = useAnswerApi(lessonId);
  const item = l && exitItem(l, 1);
  return item ? <ExitTap about={l.concepts.join(" · ")} saved={api.saved(item.key)} onPick={(x) => api.save(item, x)} /> : null;
}

function NotHere({ title }: { title?: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <GuidePortrait size={88} className="mx-auto" />
      <h1 className="mt-4 text-[24px] font-bold">{title ?? tt("This lesson isn't here yet")}</h1>
      <p className="mt-2 text-[15.5px] text-muted">{tt("Your teacher opens each lesson when your class is ready.")}</p>
      <Link to={BASE} className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-cb-deep px-5 py-2.5 font-semibold text-white"><ArrowLeft className="size-4 rtl:rotate-180" />{tt("My learning")}</Link>
    </div>
  );
}

/* ================================================================== */
/* Overview                                                            */

export function ProjectOverview() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { l, c, flow, prog, pace, open } = useProjectLesson();
  if (!l || !c || !isProjectLesson(l)) return <NotHere />;
  if (!open) return <NotHere title={tt("{title} opens soon", { title: l.title })} />;
  const started = Object.keys(prog).length > 0;
  const complete = lessonComplete(flow, prog);
  const at = resumeAt(flow, prog);
  const play = (id?: string) => navigate(`${projectPath(l.id)}/play${id ? `?at=${id}` : ""}`);
  const paceAct = pace ? flow.find((a) => a.id === pace.activityId) : undefined;
  const story = !multi(l);
  const justDone = story ? 0 : Number(params.get("finished")) || 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <Link to={BASE} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold text-muted hover:bg-white hover:text-fg"><ArrowLeft className="size-4 rtl:rotate-180" />{tt("My learning")}</Link>

      <section className={cn("relative overflow-hidden rounded-[28px] text-white shadow-pop", story ? "bg-[#3b2a6b]" : "bg-cb-deep")}>
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0">
            <p className={cn("inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold", story ? "text-[#ffd166]" : "text-cb-green")}>
              {story ? <BookOpen className="size-4" /> : <Box className="size-4" />}{tt("Lesson {n}", { n: l.number })}{l.portal!.format !== "Lesson" && ` · ${tt(l.portal!.format)}`}
            </p>
            <h1 className="mt-3 text-[34px] font-bold leading-tight sm:text-[42px]">{c.title}</h1>
            {c.tagline && <p className="mt-2 max-w-md text-[17px] text-white/80">{c.tagline}</p>}
            <div className="mt-5 rounded-2xl bg-white/10 p-4">
              <p className="text-[12.5px] font-bold uppercase tracking-wide text-white/60">{tt("Your mission")}</p>
              <p className="text-[18px] font-semibold leading-snug">{c.build.project === c.title && l.focus ? l.focus : c.build.project}</p>
              {c.build.intro && <p className="text-[14.5px] text-white/75">{c.build.intro}</p>}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Btn tone="go" size="lg" onClick={() => play(complete ? flow[0].id : at)}>{complete ? tt("Look back at the lesson") : started ? tt("Continue") : tt("Start lesson")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
              {complete && <span className="inline-flex items-center gap-2 rounded-full bg-cb-green px-3 py-1 text-[14px] font-bold text-cb-deep"><PartyPopper className="size-4" />{tt("Lesson complete")}</span>}
            </div>
          </div>
          {story && c.discover.story.length > 1 ? <StoryStrip c={c} /> : <KitCard l={l} />}
        </div>
      </section>

      {justDone > 0 && <SessionDone n={justDone} l={l} flow={flow} prog={prog} onClose={() => setParams({})} onNext={(id) => play(id)} />}
      {paceAct && <PaceBanner act={paceAct} onGo={() => play(paceAct.id)} />}

      {story ? (
        <section aria-labelledby="chapters-h">
          <h2 id="chapters-h" className="mb-3 text-[19px] font-bold">{l.portal!.format === "Lesson" ? tt("Your lesson, part by part") : tt("Your story, part by part")}</h2>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {chapters(flow).map((ch, i) => {
              const done = ch.items.every((a) => finished(prog[a.id]) || a.kind === "challenge");
              return (
                <li key={ch.stage} className={cn("flex flex-col rounded-3xl bg-white p-4 ring-1", done ? "ring-cb-green/50" : "ring-line")}>
                  <p className="flex items-center justify-between text-[12.5px] font-bold uppercase tracking-wide text-[#6b4fc4]">{tt("Part {n}", { n: i + 1 })}{done && <CheckCircle2 className="size-4 text-cb-impact" />}</p>
                  <p className="text-[17px] font-bold">{ch.stage}</p>
                  <ul className="mt-2 flex-1 space-y-1.5">{ch.items.map((a) => <ActivityRow key={a.id} a={a} p={prog[a.id]} onOpen={() => play(a.id)} pace={pace?.activityId === a.id} />)}</ul>
                </li>
              );
            })}
          </ol>
        </section>
      ) : (
        <section aria-labelledby="sessions-h">
          <h2 id="sessions-h" className="mb-3 text-[19px] font-bold">{tt("{n} sessions, one project", { n: l.sessions })}</h2>
          <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {sessionsOf(l, flow).map((s) => {
              const n = s.items.filter((a) => finished(prog[a.id])).length;
              const here = s.items.some((a) => a.id === pace?.activityId);
              return (
                <li key={s.n} className={cn("flex flex-col rounded-3xl bg-white p-5", here ? "ring-2 ring-cb-impact" : "ring-1 ring-line")}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-bold uppercase tracking-wide text-cb-impact">{tt("Session {n}", { n: s.n })}</p>
                    {here && <span className="rounded-full bg-cb-mint px-2 py-0.5 text-[12px] font-semibold text-cb-deep">{tt("Your class is here")}</span>}
                  </div>
                  {s.title && <p className="text-[18px] font-bold leading-snug">{s.title}</p>}
                  <div className="mt-2 flex h-1.5 gap-0.5">{s.items.map((a) => <span key={a.id} className={cn("flex-1 rounded-full", finished(prog[a.id]) ? "bg-cb-green" : prog[a.id] ? "bg-sky-300" : "bg-black/10")} />)}</div>
                  <p className="mt-1 text-[12.5px] text-muted">{n === s.items.length ? tt("All done") : n === 0 ? tt("{n} parts", { n: s.items.length }) : tt("{n} done · {m} to go", { n, m: s.items.length - n })}</p>
                  <ul className="mt-3 flex-1 space-y-1.5">{s.items.map((a) => <ActivityRow key={a.id} a={a} p={prog[a.id]} onOpen={() => play(a.id)} pace={pace?.activityId === a.id} />)}</ul>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <MethodCards l={l} />

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[17px] font-bold">{tt("Who leads each part")}</h2>
          <div className="mt-3"><ModeLegend audience="student" /></div>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-[17px] font-bold">{tt("What you'll learn")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{l.concepts.map((k) => <li key={k} className="rounded-full bg-cb-mint/50 px-3 py-1 text-[14px] font-semibold text-cb-deep">{tt(k)}</li>)}</ul>
          {story && <p className="mt-4 text-[14px] text-muted"><Cpu className="me-1.5 inline size-4 align-[-3px]" />{tt("You'll need: {things}", { things: l.hardware.join(", ") })}</p>}
        </div>
      </section>
    </div>
  );
}

function ActivityRow({ a, p, onOpen, pace }: { a: FlowActivity; p?: ActivityProgress; onOpen: () => void; pace?: boolean }) {
  return (
    <li>
      <button onClick={onOpen} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-start text-[14px] hover:bg-[#f4fbf7]">
        <span className={cn("size-2.5 shrink-0 rounded-full", MODE_STYLE[a.mode].bar)} title={MODE_INFO[a.mode].name} />
        <span className="min-w-0 flex-1 truncate">{a.title}{a.kind === "challenge" && <span className="text-subtle"> (extra)</span>}</span>
        {pace && <Flag className="size-3.5 shrink-0 text-cb-impact" aria-label={tt("Your class is here")} />}
        {p && finished(p) ? <Check className="size-4 shrink-0 text-cb-impact" aria-label={STATUS_INFO[p.status].label} /> : p ? <span className="size-2 shrink-0 rounded-full bg-sky-400" aria-label={STATUS_INFO[p.status].label} /> : null}
      </button>
    </li>
  );
}

function StoryStrip({ c }: { c: StudentLesson }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 self-center" aria-hidden>
      {c.discover.story.map((s, i) => (
        <div key={i} className={cn("flex aspect-[4/3] items-center justify-center rounded-2xl bg-white/95 text-[46px] shadow-lg", i % 2 ? "rotate-2" : "-rotate-2")}>{s.emoji}</div>
      ))}
    </div>
  );
}

function KitCard({ l }: { l: Lesson }) {
  return (
    <div className="self-center rounded-3xl bg-white/10 p-5">
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-cb-green"><Box className="size-4" />{tt("Your kit")}</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {l.hardware.map((h) => <li key={h} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-[14.5px] font-semibold"><Cpu className="size-4 shrink-0 opacity-70" />{h}</li>)}
      </ul>
    </div>
  );
}

/** Shown on the overview after a student finishes the last part of a session. */
function SessionDone({ n, l, flow, prog, onClose, onNext }: { n: number; l: Lesson; flow: FlowActivity[]; prog: Prog; onClose: () => void; onNext: (id: string) => void }) {
  const ss = sessionsOf(l, flow);
  const cur = ss.find((s) => s.n === n);
  const left = cur ? cur.items.filter((a) => !finished(prog[a.id]) && a.kind !== "challenge") : [];
  const next = ss.find((s) => s.n > n);
  return (
    <div className="flex flex-wrap items-start gap-4 rounded-3xl bg-cb-mint/60 p-5 ring-1 ring-cb-green/50 animate-fade-in" role="status">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-cb-green text-cb-deep"><PartyPopper className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[18px] font-bold">{tt("You've reached the end of Session {n}.", { n })}</p>
        <p className="mt-0.5 text-[15px] text-fg/80">
          {left.length > 1 ? tt("{n} parts of this session are not finished yet. You can go back to them any time.", { n: left.length }) : left.length ? tt("One part of this session is not finished yet. You can go back to it any time.") : tt("Every part of this session is done.")}
          {next ? ` ${tt("Next time: Session {n}", { n: next.n })}${next.title ? `, ${next.title}` : ""}.` : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {left[0] && <Btn tone="soft" size="sm" onClick={() => onNext(left[0].id)}>Go back to “{left[0].title}”</Btn>}
          <Btn tone="ghost" size="sm" onClick={onClose}>{tt("OK")}</Btn>
        </div>
      </div>
    </div>
  );
}

function PaceBanner({ act, onGo, here }: { act: FlowActivity; onGo?: () => void; here?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-3 py-2 ring-2 ring-cb-impact/40">
      <span className="flex size-9 items-center justify-center rounded-xl bg-cb-mint text-cb-deep"><Flag className="size-4" /></span>
      <p className="min-w-0 flex-1 text-[15px]">{here ? <b>{tt("Your class is here.")}</b> : <b>{tt("Your class is at “{part}”.", { part: act.title })}</b>}</p>
      {!here && onGo && <Btn tone="soft" size="sm" onClick={onGo}>{tt("Go there")}<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
    </div>
  );
}

/* ================================================================== */
/* Player                                                              */

export function ProjectPlayer() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { l, c, flow, prog, pace, open, studentId } = useProjectLesson();
  const answers = useAnswerApi(l?.id ?? "");
  const [list, setList] = React.useState(false);
  const loaded = useSavedWorkLoaded();
  const [more, setMore] = React.useState(0);
  const [onPage, setOnPage] = React.useState<Page[number]["kind"] | undefined>();
  const guideHidden = useLearn((s) => s.guideHidden);
  const { present } = useMyStudent();
  const students = useUp((s) => s.data.students);
  const at = flow.find((a) => a.id === params.get("at"))?.id ?? resumeAt(flow, prog);
  const i = flow.findIndex((a) => a.id === at);
  const a = flow[i] as FlowActivity | undefined;
  const lessonId = l?.id ?? "";
  const aid = a?.id;

  React.useEffect(() => {
    if (aid && open) recordActivity(studentId, lessonId, aid, "started");
    window.scrollTo({ top: 0 });
  }, [aid, open, studentId, lessonId, loaded]);
  if (!l || !c || !isProjectLesson(l)) return <NotHere />;
  if (!open) return <NotHere title={tt("{title} opens soon", { title: l.title })} />;
  if (!a) return <NotHere />;

  const go = (id: string) => setParams({ at: id });
  // Every session ends with one quick tap, after its last part (?tap=1, so a refresh stays on it).
  const session = a.session ?? 1;
  const ends = endsSession(flow, i);
  const tapping = ends && params.get("tap") === "1";
  const tapped = answers.saved(exitKey(session));
  const tapItem = exitItem(l, session);
  const p = prog[a.id];
  const helpUp = p?.status === "needs_help";
  const story = !multi(l);
  // Moving past the last part of a session goes back to the overview, which says what's done and what's next.
  const leave = () => { if (ends) { setParams({ at: a.id, tap: "1" }); window.scrollTo({ top: 0 }); } else go(flow[i + 1].id); };
  const finishSession = () => navigate(flow[i + 1] ? `${projectPath(l.id)}?finished=${session}` : projectPath(l.id));
  const next = () => { recordActivity(studentId, l.id, a.id, "completed", undefined, true); leave(); };
  const skip = () => { recordActivity(studentId, l.id, a.id, "skipped", undefined, true); leave(); };
  const toggleHelp = () => recordActivity(studentId, l.id, a.id, helpUp ? "started" : "needs_help", !helpUp || undefined, true);
  const sessions = sessionsOf(l, flow);
  const paceAct = pace ? flow.find((x) => x.id === pace.activityId) : undefined;

  const part = story ? flow : flow.filter((x) => (x.session ?? 1) === session);
  const earlier = part.slice(0, part.findIndex((x) => x.id === a.id)).filter((x) => finished(prog[x.id]));
  const methods = methodsAt(l, a);
  const says = tapping ? null : guideSays(a, onPage, finished(p), helpUp);
  const names = present.map((id) => firstName(students.find((s) => s.id === id)?.name ?? ""));

  return (
    <div className="min-h-[calc(100dvh-40px)] bg-[#f4fbf7] pb-28">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2.5 sm:px-5">
          <Link to={projectPath(l.id)} aria-label={tt("Back to the lesson")} className="inline-flex min-w-0 items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold hover:bg-black/[0.04]"><ArrowLeft className="size-4 shrink-0 rtl:rotate-180" /><span className="truncate">{c.title}</span></Link>
          <div className="order-3 w-full md:order-none md:w-auto md:flex-1"><BeatStrip items={part} current={tapping ? undefined : a.id} tap={{ now: tapping, done: !!tapped }} finished={(id) => finished(prog[id])} onGo={go} /></div>
          <button onClick={() => setList(true)} className="ms-auto inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[14px] font-semibold text-cb-deep hover:bg-cb-mint/50"><ListChecks className="size-4" /><span className="max-sm:sr-only">{tt("All parts")}</span></button>
        </div>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-[14px] sm:px-5">
          {!story && (
            <nav aria-label={tt("Sessions")} className="flex gap-1">
              {sessions.map((s) => {
                const on = s.n === session;
                const done = s.items.every((x) => finished(prog[x.id]) || x.kind === "challenge");
                return (
                  <button key={s.n} title={s.title} onClick={() => go((s.items.find((x) => !finished(prog[x.id])) ?? s.items[0]).id)} aria-current={on ? "step" : undefined}
                    className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold transition", on ? "bg-cb-deep text-white" : "bg-black/[0.05] text-muted hover:bg-cb-mint/60")}>
                    {done && <Check className="size-3.5" />}{tt("Session {n}", { n: s.n })}
                  </button>
                );
              })}
            </nav>
          )}
          <p className="min-w-0 flex-1 truncate"><span className="text-muted">{tt("Now:")} </span><span className="font-semibold">{tapping ? tt("Look back") : a.title}</span></p>
          {!tapping && methods.length > 0 && <span className="flex gap-1.5">{methods.map((m) => <MethodBadge key={m} m={m} />)}</span>}
        </div>
      </header>

      <div className={cn("mx-auto grid w-full max-w-[1200px] gap-5 px-3 py-5 sm:px-5", !tapping && "lg:grid-cols-[minmax(0,1fr)_270px]")}>
        <main key={tapping ? "tap" : a.id} className={cn("min-w-0 space-y-4 animate-slide-in-right", tapping && "mx-auto w-full max-w-3xl")}>
          {tapping && tapItem ? <ExitTap about={story ? l.concepts.join(" · ") : sessions.find((s) => s.n === session)?.title} saved={tapped} onPick={(x) => answers.save(tapItem, x)} /> : <>
          {paceAct && <PaceBanner act={paceAct} here={paceAct.id === a.id} onGo={() => go(paceAct.id)} />}
          <ActivityView key={`${a.id}-${loaded}`} l={l} c={c} a={a} story={story} answers={answers} onMore={setMore} onPage={setOnPage} checked={p?.checked ?? []} onTick={(id) => toggleStep(studentId, l.id, a.id, id)}
            onHint={() => recordActivity(studentId, l.id, a.id, p?.status ?? "started", true)} />
          {helpUp && <Feedback tone="info" title={tt("Your teacher can see you'd like help.")}>{tt("Keep trying while you wait, or look back at an earlier part.")}</Feedback>}
          </>}
        </main>
        {!tapping && (
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-32 lg:self-start">
            {methods.includes("pair") && <PairPanel l={l} names={names} />}
            {guideHidden
              ? <button onClick={() => useLearn.getState().setGuideHidden(false)} className="inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[13px] font-medium text-muted ring-1 ring-line hover:text-fg"><MessageCircle className="size-4" />{tt("Show guide")}</button>
              : (
                <div className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-line">
                  <div className="flex items-center gap-3">
                    <GuidePortrait size={52} />
                    <div><p className="text-[13px] font-semibold">{tt("Your guide")}</p><button onClick={() => useLearn.getState().setGuideHidden(true)} className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-fg"><EyeOff className="size-3" />{tt("Hide guide")}</button></div>
                  </div>
                  {says ? <p key={says} className="mt-3 rounded-2xl rounded-tl-sm bg-cb-mint/50 px-3.5 py-2.5 text-[15px] leading-snug text-cb-deep animate-fade-in">{says}</p> : <p className="mt-3 text-[13.5px] text-muted">{tt("Listening time. I'll be quiet.")}</p>}
                </div>
              )}
            {earlier.length > 0 && (
              <div className="rounded-3xl bg-white/70 p-3 ring-1 ring-line max-lg:hidden">
                <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-muted"><History className="size-3.5" />{story ? tt("Earlier in this lesson") : tt("Earlier in this session")}</p>
                <ul className="space-y-0.5">{earlier.map((x) => <li key={x.id}><button onClick={() => go(x.id)} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-start text-[13.5px] hover:bg-white"><span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-cb-green/80 text-cb-deep"><Check className="size-2.5" /></span>{x.title}</button></li>)}</ul>
              </div>
            )}
          </aside>
        )}
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur">
        {tapping ? <TapFooter label={flow[i + 1] ? tt("Finish Session {n}", { n: session }) : tt("Finish lesson")} answered={!!tapped} onBack={() => go(a.id)} onFinish={finishSession} /> : <PlayerFooter a={a} next={flow[i + 1]} left={{ ...leftToDo(l, a, p?.checked ?? [], answers.saved), screens: more }} finished={finished(p)}
          finish={ends ? (beatOf(a, i) === "back" ? tt("One last thing") : tt("Next: Look back")) : undefined}
          backDisabled={i === 0} onBack={() => go(flow[i - 1].id)} onNext={next} onSkip={skip} helpUp={helpUp} onHelp={toggleHelp}
          onHint={() => recordActivity(studentId, l.id, a.id, p?.status ?? "started", true)} />}
      </footer>

      {list && <PartsSheet l={l} flow={flow} prog={prog} current={a.id} paceId={pace?.activityId} onPick={(id) => { go(id); setList(false); }} onClose={() => setList(false)} />}
    </div>
  );
}

/** One activity as students meet it: heading, student instructions, the curriculum's screens, the activity's
    format, discussion prompts, links, the "done when" line and hints. The Student Portal player and the Lesson
    Studio preview both render this, so the preview is the real thing. Students read only student-facing fields;
    the plan's facilitation text (`teacher`, `students`) is for the teacher and never appears here. */
export function ActivityView({ l, c, a, story, answers, checked, onTick, onHint, preview, onMore, onPage }: {
  l: Lesson; c: StudentLesson; a: FlowActivity; story: boolean; answers: AnswerApi;
  checked: string[]; onTick: (id: string) => void; onHint?: () => void; preview?: boolean;
  /** How many of the activity's screens the student hasn't opened yet. */
  onMore?: (n: number) => void;
  /** The kind of screen the student is on, for the guide beside it. */
  onPage?: (kind: Page[number]["kind"] | undefined) => void;
}) {
  const [hint, setHint] = React.useState(false);
  const say = a.studentText || MODE_INFO[a.mode].student;
  // Completion line: the curriculum's check; for teacher-led parts the teacher moves the class on; where the
  // curriculum gives none, none is shown: the steps, questions and the green button say what is next.
  const done = a.studentDone ? tt("You're done when: {what}", { what: `${a.studentDone.charAt(0).toLowerCase()}${a.studentDone.slice(1)}` }) : a.mode === "teacher" ? tt("You're done when your teacher moves the class on.") : undefined;
  const pages = React.useMemo(() => playPages(l, a, c), [l, a, c]);
  const [at, setAt] = React.useState(0);
  const [far, setFar] = React.useState(0);
  const page = Math.min(at, Math.max(0, pages.length - 1));
  const last = page >= pages.length - 1;
  const deck = React.useRef<HTMLDivElement>(null);
  const turn = (n: number) => { setAt(n); setFar(Math.max(far, n)); window.setTimeout(() => deck.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); };
  const more = Math.max(0, pages.length - 1 - far);
  React.useEffect(() => onMore?.(more), [more, onMore]);
  const kind = pages[page]?.[0].kind;
  React.useEffect(() => onPage?.(kind), [kind, onPage]);
  const waiting = pages[page] ? leftToDo(l, { ...a, screens: pages[page].filter(isScreen), interaction: undefined }, checked, answers.saved) : { steps: 0, questions: 0 };
  const hasScreens = pages.length > 0;
  const prompts = a.askStudents && a.ask?.length && !a.screens?.some((s) => s.kind === "discuss") ? a.ask : undefined;
  const links = (a.studentLinks ?? []).filter((k) => k.label.trim() && k.url.trim());
  const hints = (a.hints ?? []).filter((h) => h.trim());
  return (
    <>
      <DoNow a={a} say={say} slim={page > 0} compact={a.interaction?.type === "code" || pages.length > 1 || a.screens?.some((s) => s.kind === "steps")} done={done} />

      <AnswerCtx.Provider value={answers}>
        <AccessBar access={a.access} />
        {hasScreens ? (
          <div ref={deck} key={page} className={cn("scroll-mt-40 space-y-4", page > 0 && "animate-fade-in")}>
            {pages[page].map((s, k) => !isScreen(s) ? (s.kind === "live" ? <LiveScreen key={k} a={l.strategyContent.live!} /> : <PrimmScreen key={k} a={l.strategyContent.primm!} />) : <Screen key={`${a.id}-${page}-${k}`} s={s} a={a} c={c} l={l} story={story} checked={checked} onTick={onTick} preview={preview} />)}
            {pages.length > 1 && (
              <nav aria-label={tt("In this part")} className="flex flex-wrap items-center gap-3">
                {page > 0 && <Btn tone="ghost" onClick={() => turn(page - 1)}><ArrowLeft className="size-4 rtl:rotate-180" />{tt("Before this")}</Btn>}
                <span className="flex gap-1.5">{pages.map((x, k) => <button key={k} onClick={() => turn(k)} aria-label={`${k + 1} / ${pages.length}: ${tt(GO_TO[x[0].kind])}`} aria-current={k === page ? "step" : undefined} className="p-1.5"><span className={cn("block size-3 rounded-full", k === page ? "bg-cb-deep" : k <= far ? "bg-cb-green" : "bg-black/15")} /></button>)}</span>
                {!last && <Btn size="lg" tone={waiting.steps + waiting.questions ? "line" : "go"} className="ms-auto" onClick={() => turn(page + 1)}>{tt(GO_TO[pages[page + 1][0].kind])}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
              </nav>
            )}
          </div>
        ) : !a.interaction && !prompts && <AwayCard a={a} />}
        {last && prompts && <DiscussCard ask={prompts} />}
        {last && a.interaction && <ActivityInteraction a={a} checked={checked} onTick={onTick} preview={preview} />}
        {last && links.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {links.map((x) => (
              <a key={`${x.label}-${x.url}`} href={x.url} target="_blank" rel="noreferrer" className={cn("inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[15px] font-semibold transition", x.kind === "project" ? "bg-cb-deep text-white hover:bg-brand-700" : "bg-white text-fg ring-1 ring-line hover:ring-cb-green")}>
                {x.kind === "video" ? <PlayCircle className="size-4" /> : <ExternalLink className="size-4" />}{x.label}
              </a>
            ))}
          </div>
        )}
      </AnswerCtx.Provider>

      {hints.length ? (
        hint ? <Feedback tone="info" title={tt("Hint")}>{hints.join(" ")}</Feedback>
          : <Btn tone="ghost" size="sm" onClick={() => { setHint(true); onHint?.(); }}><Lightbulb className="size-4" />{tt("Need a hint?")}</Btn>
      ) : null}
    </>
  );
}

function DiscussCard({ ask }: { ask: string[] }) {
  return (
    <div className="rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200">
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-amber-800"><MessagesSquare className="size-4" />{tt("Talk about it")}</p>
      <ul className="mt-3 grid gap-2">{ask.map((q) => <li key={q} className="rounded-2xl bg-white px-4 py-3 text-[17px] font-semibold text-amber-950">{q}</li>)}</ul>
    </div>
  );
}

/* ---------------- screens: each renders one section of the approved student content ---------------- */

type ScreenProps = { s: ScreenRef; a: FlowActivity; c: StudentLesson; l: Lesson; story: boolean; checked: string[]; onTick: (stepId: string) => void; preview?: boolean };

/** In a teacher-led activity, hands-on screens wait for the teacher: students try them when asked. */
function WhenAsked({ a, children }: { a: FlowActivity; children: React.ReactNode }) {
  if (a.mode !== "teacher") return <>{children}</>;
  return (
    <div className="space-y-2">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-[13px] font-semibold text-violet-900"><Presentation className="size-3.5" />{tt("Try this when your teacher asks")}</p>
      {children}
    </div>
  );
}

function Screen(props: ScreenProps) {
  const { s, a } = props;
  const body = <ScreenBody {...props} />;
  return s.kind === "interactive" || s.kind === "predict" ? <WhenAsked a={a}>{body}</WhenAsked> : body;
}

function ScreenBody({ s, a, c, l, story, checked, onTick, preview }: ScreenProps) {
  // Items are chosen by stable id (resolved against the English content, where ids live) and read in the student's language.
  const pick = <T,>(kind: ItemKind, arr: T[]) => resolve(l.student.en!, kind, s.items).map(({ i, id }) => ({ k: i, id, x: arr[i] })).filter((r) => r.x !== undefined);
  switch (s.kind) {
    case "story": return <StoryScreen c={c} book={story} />;
    case "discuss": return a.ask?.length ? <DiscussCard ask={a.ask} /> : null;
    case "interactive": return s.ref ? <Interactive id={s.ref} /> : null;
    case "concepts": return (
      <div className="grid auto-cols-fr gap-3 sm:grid-flow-col">
        {pick("concepts", c.understand.concepts).map(({ id, x }) => (
          <div key={id} className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <p className="text-[19px] font-bold text-cb-deep">{x.name}</p>
            <p className="mt-1.5 text-[16px] leading-relaxed">{x.idea}</p>
            <p className="mt-3 rounded-xl bg-[#f4fbf7] px-3 py-2 text-[14.5px] text-muted"><b className="text-fg">{tt("For example:")}</b> {x.example}</p>
          </div>
        ))}
      </div>
    );
    case "predict": return c.understand.predict ? (
      <div className="rounded-3xl bg-sky-50 p-5 ring-1 ring-sky-200">
        <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-sky-800"><MessageCircleQuestion className="size-4" />{tt("Predict")}</p>
        <Quiz q={c.understand.predict} item={{ key: "predict", activityId: a.id }} />
      </div>
    ) : null;
    case "steps": return (
      <StepCoach title={c.build.project} tool={toolOf(l)} url={EDITOR_HOME[toolOf(l)]} checked={checked} onTick={onTick} preview={preview}
        steps={pick("steps", c.build.steps).map(({ id, x }) => ({ id, text: x }))} />
    );
    case "links": {
      const links = pick("links", c.build.links);
      // Coding with no step list: the way into the editor still comes first, the sample second.
      const editor = links.some(({ x }) => x.kind === "makecode") && !a.screens?.some((x) => x.kind === "steps");
      return (
        <div className="space-y-3">
          {editor && <OpenTool tool={toolOf(l)} url={EDITOR_HOME[toolOf(l)]} preview={preview} />}
          <div className="flex flex-wrap gap-2">
            {links.map(({ id, x }) => (
              <a key={id} href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[15px] font-semibold text-fg ring-1 ring-line transition hover:ring-cb-green">
                {x.kind === "video" ? <PlayCircle className="size-4" /> : <ExternalLink className="size-4" />}{x.label}
              </a>
            ))}
          </div>
        </div>
      );
    }
    case "tip": return c.build.tip ? <div className="rounded-3xl bg-sky-50 p-5"><p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-sky-800"><Lightbulb className="size-4" />{tt("Tip")}</p><p className="mt-1.5 text-[16px] text-sky-950">{c.build.tip}</p></div> : null;
    case "challenge": return c.build.challenge ? <div className="rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200"><p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-amber-800"><Trophy className="size-4" />{tt("Challenge")}</p><p className="mt-1.5 text-[16.5px] font-medium text-amber-950">{c.build.challenge}</p></div> : null;
    case "check": return l.checkEnabled && c.check?.length ? <QuestionDeck qs={c.check} activityId={a.id} /> : null;
    case "reflect": return l.reflectEnabled && c.reflect?.length ? <ReflectScreen l={l} c={c} activityId={a.id} /> : null;
  }
}

function StoryScreen({ c, book }: { c: StudentLesson; book: boolean }) {
  const [page, setPage] = React.useState(book ? 0 : c.discover.story.length);
  const all = page >= c.discover.story.length;
  return (
    <div className="space-y-4">
      <div className={cn("rounded-3xl p-6 text-white sm:p-8", book ? "bg-[#3b2a6b]" : "bg-cb-deep")}>
        <p className="text-[24px] font-semibold leading-snug sm:text-[28px]">{c.discover.hook}</p>
      </div>
      {book && !all ? (
        <div className="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-line sm:p-10">
          <div key={page} className="text-[84px] leading-none animate-pop-in">{c.discover.story[page].emoji}</div>
          <p className="mx-auto mt-5 max-w-md text-[21px] font-medium leading-snug">{c.discover.story[page].text}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="text-[13px] text-muted">{tt("Page {n} of {total}", { n: page + 1, total: c.discover.story.length })}</span>
            <Btn tone="primary" size="sm" onClick={() => setPage(page + 1)}>{tt("Turn the page")}<ArrowRight className="size-4 rtl:rotate-180" /></Btn>
          </div>
        </div>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {c.discover.story.map((x, k) => <li key={k} className="rounded-2xl bg-white p-4 ring-1 ring-line"><div className="text-[40px] leading-none">{x.emoji}</div><p className="mt-2.5 text-[15.5px] leading-snug">{x.text}</p></li>)}
        </ol>
      )}
      {all && (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-5 animate-fade-in">
          <MessageCircleQuestion className="mt-0.5 size-6 shrink-0 text-amber-600" />
          <div><p className="text-[12.5px] font-bold uppercase tracking-wide text-amber-700">{tt("Think about it")}</p><p className="mt-1 text-[18px] font-semibold text-amber-950">{c.discover.question}</p></div>
        </div>
      )}
    </div>
  );
}

function Quiz({ q, item }: { q: MCQ; item: { key: string; activityId: string } }) {
  const api = React.useContext(AnswerCtx);
  const [pick, setPick] = React.useState<number | null>(() => { const i = q.options.indexOf(api?.saved(item.key) ?? ""); return i >= 0 ? i : null; });
  const ok = pick === q.answer;
  const choose = (k: number) => {
    if (ok) return;
    setPick(k);
    // English question text is kept with the answer so the teacher reads it the same way in any language.
    api?.save({ key: item.key, activityId: item.activityId, kind: "choice", question: q.q, options: q.options, correctAnswer: q.options[q.answer], explain: q.explain, concept: q.concept }, q.options[k], k === q.answer);
  };
  return (
    <div className="mt-2 space-y-3">
      <p className="text-[18px] font-semibold">{q.q}</p>
      <div className="grid gap-2">
        {q.options.map((o, k) => <Choice key={k} state={pick === null ? "idle" : k === pick ? (ok ? "right" : "wrong") : ok ? "dim" : "idle"} onClick={() => choose(k)}>{o}</Choice>)}
      </div>
      {pick !== null && (ok ? <Feedback tone="right" title={tt("Yes!")}>{q.explain}</Feedback> : <Feedback tone="wrong" title={tt("Not quite. Try another answer.")} />)}
    </div>
  );
}

/** The lesson's check, one question on screen at a time. */
function QuestionDeck({ qs, activityId }: { qs: MCQ[]; activityId: string }) {
  const api = React.useContext(AnswerCtx);
  const answered = (k: number) => api?.saved(`check.${k}`) !== undefined;
  const [k, setK] = React.useState(() => { const i = qs.findIndex((_, x) => !answered(x)); return i < 0 ? 0 : i; });
  const right = api?.saved(`check.${k}`) === qs[k].options[qs[k].answer];
  return (
    <section aria-label={tt("Questions")} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-line">
      <div className="flex items-center gap-3">
        <p className="text-[14px] font-bold text-cb-impact">{tt("Question {n} of {total}", { n: k + 1, total: qs.length })}</p>
        <div className="flex flex-1 gap-1.5">
          {qs.map((_, x) => <button key={x} onClick={() => setK(x)} aria-label={answered(x) ? tt("Question {n}, answered", { n: x + 1 }) : tt("Question {n}", { n: x + 1 })} aria-current={x === k ? "step" : undefined} className="flex-1 py-2"><span className={cn("block h-2.5 rounded-full", answered(x) ? "bg-cb-green" : x === k ? "bg-cb-deep" : "bg-black/10")} /></button>)}
        </div>
      </div>
      <Quiz key={k} q={qs[k]} item={{ key: `check.${k}`, activityId }} />
      {k < qs.length - 1 && answered(k) && <Btn tone={right && qs.some((_, x) => !answered(x)) ? "go" : "ghost"} className="mt-4" onClick={() => setK(k + 1)}>{tt("Next question")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>}
    </section>
  );
}

function ReflectScreen({ l, c, activityId }: { l: Lesson; c: StudentLesson; activityId: string }) {
  const api = React.useContext(AnswerCtx);
  const saved = api?.saved("reflect");
  const [text, setText] = React.useState(saved ?? "");
  // Saved as the pair's answer; the teacher reviews it (no score, no right or wrong).
  const save = () => api?.save({ key: "reflect", activityId, kind: "text", question: (l.student.en?.reflect ?? c.reflect ?? []).join(" · ") }, text.trim());
  return (
    <div className="space-y-3 rounded-3xl bg-white p-5 ring-1 ring-line">
      <ul className="space-y-2">{(c.reflect ?? []).map((r) => <li key={r} className="flex gap-3 text-[17px] font-medium"><Sparkles className="mt-1 size-5 shrink-0 text-cb-impact" />{r}</li>)}</ul>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={tt("Write your thoughts here…")} aria-label={tt("Your reflection")} className="w-full rounded-2xl border-2 border-line p-3 text-[16px] focus:border-cb-green focus:outline-none" />
      <div className="flex items-center gap-3">
        <Btn tone="primary" size="sm" disabled={!text.trim() || text.trim() === saved} onClick={save}>{tt("Save my reflection")}</Btn>
        {saved && text.trim() === saved && <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-cb-impact"><Check className="size-4" />{tt("Saved")}</span>}
      </div>
    </div>
  );
}

/** The activity's native format. What it records (if anything) comes from the format's own definition. */
function ActivityInteraction({ a, checked, onTick, preview }: { a: FlowActivity; checked: string[]; onTick: (id: string) => void; preview?: boolean }) {
  const api = React.useContext(AnswerCtx);
  const it = a.interaction!;
  const item = interactionItem(it, a.id);
  const objective = FORMAT_DEFS[it.type]?.objective;
  const saved = item ? api?.saved(item.key) : undefined;
  const onAnswer = item ? (x: { answer: string; correct?: boolean }) => api?.save(item, x.answer, objective ? x.correct : undefined) : undefined;
  return <WhenAsked a={a}><InteractionView it={it} saved={saved} onAnswer={onAnswer} preview={preview} checked={checked} onTick={onTick} /></WhenAsked>;
}

function PartsSheet({ l, flow, prog, current, paceId, onPick, onClose }: { l: Lesson; flow: FlowActivity[]; prog: Prog; current: string; paceId?: string; onPick: (id: string) => void; onClose: () => void }) {
  const groups = multi(l)
    ? sessionsOf(l, flow).map((s) => ({ key: `s${s.n}`, title: `Session ${s.n}${s.title ? ` · ${s.title}` : ""}`, items: s.items }))
    : chapters(flow).map((g) => ({ key: g.stage, title: g.stage, items: g.items }));
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={tt("All parts of the lesson")}>
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <aside className="absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-white shadow-pop animate-slide-in-right">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <p className="flex-1 text-[16px] font-bold">{tt("All parts")}</p>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-canvas" aria-label={tt("Close")}><X className="size-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {groups.map((g) => (
            <div key={g.key}>
              <p className="mb-1 text-[12.5px] font-bold uppercase tracking-wide text-muted">{g.title}</p>
              <ul className="space-y-0.5">
                {g.items.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => onPick(a.id)} aria-current={a.id === current ? "step" : undefined} className={cn("flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-start text-[14.5px]", a.id === current ? "bg-cb-mint/50 font-semibold" : "hover:bg-canvas")}>
                      <span className={cn("size-2.5 shrink-0 rounded-full", MODE_STYLE[a.mode].bar)} />
                      <span className="min-w-0 flex-1">{a.title}</span>
                      {a.id === paceId && <span className="rounded-full bg-cb-mint px-1.5 text-[11px] font-semibold text-cb-deep">{tt("Class")}</span>}
                      {finished(prog[a.id]) ? <Check className="size-4 text-cb-impact" /> : prog[a.id]?.status === "needs_help" ? <Hand className="size-4 text-amber-600" /> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-[12.5px] text-subtle">{tt("You can open any part, any time.")}</p>
        </div>
      </aside>
    </div>
  );
}
