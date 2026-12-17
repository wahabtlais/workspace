import * as React from "react";
import { Link, useLocation, useParams } from "react-router";
import { BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, ChevronLeft, ChevronRight, Clock, Cpu, ExternalLink, Eye, FileText, GraduationCap, Lightbulb, ListChecks, MessagesSquare, Monitor, Package, PlayCircle, Presentation, Sparkles, Target, Users } from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { fmtDate, LangSwitch, useT, tt } from "../i18n";
import { attendanceRate, lessonLabel, stage1Lessons, trainingHours, useUpData, useUpLookup } from "../store";
import { STRATEGY_INFO } from "../content/strategies";
import { LiveCodingCard, liveSlides, PairCard, PrimmCard } from "../strategyViews";
import { TODAY } from "../seed";
import type { ClassSession, Lesson, Observation, PlanBlock, PlanItem, StrategyKey } from "../types";
import { MethodBadge, MethodBadges } from "../methods";
import { classDelivery } from "../versions";
import { Empty, Kicker, Meter, PageTitle, Panel, Pill, PlanItems, Presenter, type PillTone } from "../ui";
import { LessonPlayer } from "./Student";
import { LessonFlowView, ModeStrip } from "../flowui";

/* ================================================================== */
/* Lessons index + lesson plan viewer (Teacher, Trainer, Curriculum Manager) */

/** `releasedOnly` (the Teacher Portal): list only published lessons, as their newest release reads (see
    classDelivery in versions.ts), never the working draft. */
export function LessonsIndex({ base, title, sub, releasedOnly }: { base: string; title: string; sub?: string; releasedOnly?: boolean }) {
  const d = useUpData();
  const shown = (l: Lesson) => (releasedOnly ? classDelivery(d, undefined, l.id)?.lesson : l);
  // Pilot lessons: lessons of a pilot stage, tried out with selected classes outside the stage being taught.
  const pilots = d.lessons.filter((l) => d.otherStages.some((st) => st.pilot && st.id === l.stageId) && l.portal).map(shown).filter((l): l is Lesson => !!l);
  return (
    <div>
      <PageTitle kicker={d.stage.title} title={title} sub={sub ?? `${d.stage.sessions} sessions · Grades ${d.stage.grades.join(" & ")}`} />
      <div className="space-y-6">
        {d.stage.parts.filter((part) => stage1Lessons(d).some((l) => l.partId === part.id)).map((part) => (
          <section key={part.id}>
            <div className="mb-2 flex items-baseline gap-2"><h2 className="text-[16px] font-semibold">{part.title}</h2><span className="text-[13px] text-muted">{part.kit}</span></div>
            <div className="grid gap-3 md:grid-cols-2">
              {stage1Lessons(d).filter((l) => l.partId === part.id).map(shown).filter((l): l is Lesson => !!l).map((l) => <LessonCard key={l.id} l={l} to={`${base}/${l.id}`} />)}
            </div>
          </section>
        ))}
        {pilots.length > 0 && (
          <section>
            <div className="mb-2 flex flex-wrap items-baseline gap-2"><h2 className="text-[16px] font-semibold">Pilot lessons</h2><span className="text-[13px] text-muted">Lessons being tried out with selected classes. Not part of the Stage 1 schedule.</span></div>
            <div className="grid gap-3 md:grid-cols-2">
              {pilots.map((l) => <LessonCard key={l.id} l={l} to={`${base}/${l.id}`} extra={<p className="mt-2 text-[12px] font-medium text-amber-800">{l.status === "published" ? `Pilot release v${l.version}` : "Draft"} · {[d.stage, ...d.otherStages].find((s) => s.id === l.stageId)?.title}</p>} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export function LessonCard({ l, to, extra }: { l: Lesson; to: string; extra?: React.ReactNode }) {
  return (
    <Link to={to} className="group flex gap-4 rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-cb-green">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-cb-deep font-mono text-[18px] font-bold text-cb-green">{l.number}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[16px] font-semibold">{l.title}</h3>
          <Pill tone={l.sessions > 1 ? "blue" : "grey"}>{l.sessions} session{l.sessions > 1 ? "s" : ""}</Pill>
          {l.history.some((h) => h.status === "in_review") && <Pill tone="amber">v{l.history.find((h) => h.status === "in_review")!.version} in review</Pill>}
        </div>
        <p className="mt-0.5 text-[13px] text-muted">{l.focus}</p>
        <div className="mt-2 flex flex-wrap gap-1">{l.concepts.map((c) => <span key={c} className="rounded bg-canvas px-1.5 py-0.5 text-[11px] text-muted">{c}</span>)}</div>
        {l.flow?.length ? <ModeStrip flow={l.flow} className="mt-2.5" /> : null}
        {extra}
      </div>
      <ChevronRight className="mt-1 size-4 shrink-0 text-subtle transition group-hover:text-cb-impact rtl:rotate-180" />
    </Link>
  );
}

/* The lesson plan as a teacher reads it: each part of the lesson in its own colour, with its time and the teaching
   method it uses, so the shape of the lesson shows before any of the text is read. */

type PlanTone = { edge: string; head: string; num: string; dot: string };
const PLAN_TONES: Record<"warm" | "wrap" | "ext", PlanTone> & { act: PlanTone[] } = {
  warm: { edge: "border-s-amber-400", head: "bg-amber-50 text-amber-950", num: "bg-amber-400 text-amber-950", dot: "bg-amber-400" },
  act: [
    { edge: "border-s-sky-500", head: "bg-sky-50 text-sky-950", num: "bg-sky-600 text-white", dot: "bg-sky-500" },
    { edge: "border-s-violet-500", head: "bg-violet-50 text-violet-950", num: "bg-violet-600 text-white", dot: "bg-violet-500" },
    { edge: "border-s-emerald-500", head: "bg-emerald-50 text-emerald-950", num: "bg-emerald-600 text-white", dot: "bg-emerald-500" },
    { edge: "border-s-orange-500", head: "bg-orange-50 text-orange-950", num: "bg-orange-500 text-white", dot: "bg-orange-500" },
  ],
  ext: { edge: "border-s-fuchsia-500", head: "bg-fuchsia-50 text-fuchsia-950", num: "bg-fuchsia-600 text-white", dot: "bg-fuchsia-500" },
  wrap: { edge: "border-s-teal-500", head: "bg-teal-50 text-teal-950", num: "bg-teal-600 text-white", dot: "bg-teal-500" },
};
const MINUTES = /\(?\s*(\d+\s*(?:[-–]|to)?\s*\d*)\s*min(?:ute)?s?\s*\)?/i;
const planText = (items: PlanItem[]): string => items.map((i) => (typeof i === "string" ? i : `${i.text} ${planText(i.sub ?? [])}`)).join(" ");
/** The methods a part of the plan uses, read from its words. */
function planMethods(b: PlanBlock): StrategyKey[] {
  const s = `${b.title} ${planText(b.items)} ${(b.notes ?? []).join(" ")}`.toLowerCase();
  return (["live", "primm", "pair"] as const).filter((k) => (k === "live" ? /live[- ]cod|demonstrat|code along|code-along/ : k === "primm" ? /primm|predict/ : /pair|driver|navigator/).test(s));
}
const blockTitle = (b: PlanBlock) => b.title.replace(MINUTES, "").replace(/[\s:·–-]+$/, "").trim() || b.title;
const blockMinutes = (b: PlanBlock) => MINUTES.exec(b.title)?.[1].replace(/\s+/g, "");
const hasContent = (b?: PlanBlock) => !!b && (b.items.length > 0 || !!b.notes?.length || !!b.code?.length);

function Block({ b, tone, step, icon }: { b: PlanBlock; tone: PlanTone; step?: number; icon?: React.ReactNode }) {
  // Lessons made in the Studio are taught from their activities: nothing to show here unless someone wrote it.
  if (!hasContent(b)) return null;
  const mins = blockMinutes(b);
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-s-[6px] border-line bg-surface shadow-card", tone.edge)}>
      <header className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3", tone.head)}>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg text-[15px] font-bold [&_svg]:size-4", tone.num)}>{step ?? icon}</span>
        <h3 className="min-w-0 flex-1 text-[16px] font-bold leading-tight">{blockTitle(b)}</h3>
        {planMethods(b).map((m) => <MethodBadge key={m} m={m} size="sm" />)}
        {mins && <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[12.5px] font-semibold ring-1 ring-black/5"><Clock className="size-3.5" />{tt("{n} min", { n: mins })}</span>}
      </header>
      <div className="space-y-3 p-4">
        <PlanItems items={b.items} />
        {b.notes?.map((n) => <p key={n} className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[13.5px] text-amber-950"><Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" />{n}</p>)}
        {b.code && (
          <div className="flex flex-wrap gap-2">
            {b.code.map((c) => <a key={c.url} href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-cb-green/60 bg-cb-mint/30 px-3 py-1.5 text-[13px] font-medium text-cb-deep hover:bg-cb-mint/60">{c.url.includes("youtu") ? <PlayCircle className="size-3.5" /> : <ExternalLink className="size-3.5" />}{c.label}</a>)}
          </div>
        )}
      </div>
    </section>
  );
}

export function TeachingPlanView({ l }: { l: Lesson }) {
  const p = l.plan;
  const parts = [
    { b: p.warmUp, tone: PLAN_TONES.warm, icon: <Sparkles /> },
    ...p.activities.map((b, i) => ({ b, tone: PLAN_TONES.act[i % PLAN_TONES.act.length], step: i + 1 })),
    ...(p.extension ? [{ b: p.extension, tone: PLAN_TONES.ext, icon: <GraduationCap /> }] : []),
    { b: p.wrapUp, tone: PLAN_TONES.wrap, icon: <MessagesSquare /> },
  ].filter((x) => hasContent(x.b));
  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-gradient-to-br from-cb-mint/60 to-sky-50 p-5 ring-1 ring-cb-green/30">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-cb-impact"><BookOpen className="size-4" />{tt("What this lesson is about")}</p>
        <p className="mt-1.5 text-[15.5px] leading-relaxed">{p.overview}</p>
        <MethodBadges l={l} className="mt-3" />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
          <p className="flex items-center gap-1.5 text-[15px] font-bold text-emerald-950"><Target className="size-4" />{tt("By the end, students can")}</p>
          <ol className="mt-3 space-y-2">{p.outcomes.map((o, i) => <li key={i} className="flex gap-2.5 text-[14px]"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[12px] font-bold text-white">{i + 1}</span><span className="pt-0.5">{o}</span></li>)}</ol>
        </section>
        <section className="rounded-2xl bg-orange-50 p-5 ring-1 ring-orange-200">
          <p className="flex items-center gap-1.5 text-[15px] font-bold text-orange-950"><Package className="size-4" />{tt("Have ready")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">{p.materials.map((m, i) => <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[13.5px] ring-1 ring-orange-200"><CheckCircle2 className="size-3.5 text-orange-600" />{typeof m === "string" ? m : <a href={m.url} target="_blank" rel="noreferrer" className="text-cb-impact underline">{m.label}</a>}</li>)}</ul>
        </section>
      </div>
      {parts.length > 1 && (
        <nav aria-label={tt("Lesson parts")} className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface p-2">
          {parts.map((x, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight className="size-4 text-subtle rtl:rotate-180" />}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-[12.5px] font-medium"><span className={cn("size-2.5 rounded-full", x.tone.dot)} />{blockTitle(x.b).slice(0, 34)}{blockMinutes(x.b) && <span className="text-muted">· {blockMinutes(x.b)}′</span>}</span>
            </React.Fragment>
          ))}
        </nav>
      )}
      {parts.map((x, i) => <Block key={i} b={x.b} tone={x.tone} step={"step" in x ? x.step : undefined} icon={"icon" in x ? x.icon : undefined} />)}
    </div>
  );
}

export function SlideDeck({ l }: { l: Lesson }) {
  const { dir } = useT();
  const [i, setI] = React.useState(0);
  const [present, setPresent] = React.useState(false);
  if (!l.slides.length) return <Empty>No slides yet for this lesson.</Empty>;
  const s = l.slides[i];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div>
        <div className="relative flex aspect-video flex-col justify-center overflow-hidden rounded-xl bg-cb-deep p-8 text-white">
          <span className="absolute -end-10 -top-10 size-40 rounded-full bg-cb-green/15" aria-hidden />
          <p className="kicker text-cb-green">{l.title} · {i + 1}/{l.slides.length}</p>
          <h3 className="mt-3 text-[26px] font-semibold leading-tight">{s.title}</h3>
          <ul className="mt-4 space-y-1.5 text-[15px] text-white/80">{s.bullets.map((b) => <li key={b} className="flex gap-2"><span className="text-cb-green">▸</span>{b}</li>)}</ul>
          <img src={`${import.meta.env.BASE_URL}brand/codebrave-logo-white.png`} alt="" className="absolute bottom-4 end-5 h-4 opacity-60" />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <Button variant="secondary" size="sm" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}><ChevronLeft className="rtl:rotate-180" />Previous</Button>
          <div className="flex gap-1">{l.slides.map((_, n) => <button key={n} onClick={() => setI(n)} className={cn("size-2 rounded-full", n === i ? "bg-cb-deep" : "bg-line-strong")} aria-label={`Slide ${n + 1}`} />)}</div>
          <Button variant="secondary" size="sm" onClick={() => setI(Math.min(l.slides.length - 1, i + 1))} disabled={i === l.slides.length - 1}>Next<ChevronRight className="rtl:rotate-180" /></Button>
        </div>
      </div>
      <div className="space-y-2">
        <Button className="w-full" onClick={() => setPresent(true)}><Presentation />Present full screen</Button>
        <p className="text-[12px] text-muted">Opens full screen from slide {i + 1}. Arrow keys or Space to move, N for notes, Esc to exit.</p>
        <ol className="max-h-80 space-y-1 overflow-y-auto scrollbar-thin">{l.slides.map((x, n) => <li key={n}><button onClick={() => setI(n)} className={cn("w-full truncate rounded-md px-2 py-1.5 text-start text-[13px]", n === i ? "bg-cb-mint/60 font-medium" : "hover:bg-canvas")}>{n + 1}. {x.title}</button></li>)}</ol>
      </div>
      {present && <Presenter slides={l.slides} title={`L${l.number} · ${l.title}`} start={i} dir={dir} onClose={() => setPresent(false)} />}
    </div>
  );
}

export function StrategiesView({ l }: { l: Lesson }) {
  const { lang, dir } = useT();
  const [demo, setDemo] = React.useState(false);
  const sc = l.strategyContent;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["explore", "primm", "pair", "live"] as const).map((k) => <Pill key={k} tone={l.strategies.includes(k) ? "green" : "grey"}>{l.strategies.includes(k) ? "✓" : "–"} {STRATEGY_INFO[k].label}</Pill>)}
      </div>
      {l.strategies.map((k) => (
        <Panel key={k} title={STRATEGY_INFO[k].label} sub={STRATEGY_INFO[k].short}
          action={k === "live" && sc.live ? <Button size="sm" onClick={() => setDemo(true)}><Presentation />Present demo</Button> : undefined}>
          <p className="text-[14px] text-muted">{STRATEGY_INFO[k].what}</p>
          {sc.rationale[k] && <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[13px]"><b>Why in this lesson: </b>{sc.rationale[k]}</p>}
          <div className="mt-3">
            {k === "primm" && sc.primm && <PrimmCard a={sc.primm} compact />}
            {k === "pair" && sc.pair && <PairCard a={sc.pair} />}
            {k === "live" && sc.live && <LiveCodingCard a={sc.live} />}
            {k === "explore" && <p className="text-[13px] text-muted">Interactive simulations in the student lesson: see the Student view tab.</p>}
          </div>
        </Panel>
      ))}
      {!l.strategies.length && <Empty>No teaching strategies selected for this lesson yet.</Empty>}
      {demo && sc.live && <Presenter slides={liveSlides(sc.live, lang)} title={`Live coding · ${l.title}`} dir={dir} onClose={() => setDemo(false)} />}
    </div>
  );
}

export function StudentPreview({ l }: { l: Lesson }) {
  const { lang } = useT();
  if (l.portal) return (
    <div className="rounded-2xl border-2 border-dashed border-cb-green/60 bg-[#f4fbf7] p-5 sm:p-6">
      <p className="flex items-center gap-1.5 text-[13px] font-medium text-cb-impact"><Monitor className="size-4" />Students do this lesson in the Student Portal</p>
      <h3 className="mt-2 text-[18px] font-semibold">{l.title} · {l.portal.format}</h3>
      <p className="mt-1 max-w-2xl text-[14px] text-muted">Every screen shows students the teaching mode from the lesson flow, so they know when to watch you, when to follow along and when to work on their own.{l.portal.environment === "Scratch" ? " Students build in Scratch on their own device; the portal is a companion. It is not connected to Scratch, and class pacing is simulated in this prototype." : ""}</p>
      {l.flow?.length ? <ModeStrip flow={l.flow} className="mt-4 max-w-xl" /> : null}
      <Link to={l.portal.path} className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-cb-deep px-3.5 py-2 text-[14px] font-semibold text-white hover:bg-cb-deep/90"><PlayCircle className="size-4" />Open the student lesson</Link>
      <p className="mt-2 text-[12px] text-muted">Use the portal switch in the top bar to come back. Student progress there is the prototype's own and can be reset from its menu.</p>
    </div>
  );
  return (
    <div className="rounded-2xl border-2 border-dashed border-cb-green/60 bg-[#f4fbf7] p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-medium text-cb-impact"><Monitor className="size-4" />Exactly what students see. Progress is not saved in preview.</p>
        <LangSwitch />
      </div>
      <LessonPlayer key={l.id + lang} lesson={l} lang={lang} embedded />
    </div>
  );
}

export function ResourcesList({ l }: { l: Lesson }) {
  const links = l.plan.activities.flatMap((a) => a.code ?? []);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {links.length > 0 && <Panel title="MakeCode projects & videos" icon={<ExternalLink />}>
        <ul className="space-y-2">{links.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[14px] text-cb-impact hover:underline">{c.url.includes("youtu") ? <PlayCircle className="size-4" /> : <ExternalLink className="size-4" />}{c.label}</a></li>)}</ul>
      </Panel>}
      <Panel title="Hardware for this lesson" icon={<Cpu />}>
        <div className="flex flex-wrap gap-1.5">{l.hardware.map((h) => <Pill key={h} tone="mint">{h}</Pill>)}</div>
        <p className="mt-3 text-[13px] text-muted">Teaching resources: class slides ({l.slides.length}), Wrap Up Card, student lesson ({Object.keys(l.student).length} language{Object.keys(l.student).length > 1 ? "s" : ""}).</p>
      </Panel>
    </div>
  );
}

export function LessonDetail({ base, actions, extraTabs, defaultTab = "plan" }: { base: string; actions?: (l: Lesson) => React.ReactNode; extraTabs?: { value: string; label: React.ReactNode; content: (l: Lesson) => React.ReactNode }[]; defaultTab?: string }) {
  const { lessonId = "" } = useParams();
  const d = useUpData();
  const tab = (useLocation().state as { tab?: string } | null)?.tab ?? defaultTab;
  const l = d.lessons.find((x) => x.id === lessonId);
  if (!l) return <Empty>Lesson not found.</Empty>;
  const st = [d.stage, ...d.otherStages].find((x) => x.id === l.stageId) ?? d.stage;
  return (
    <div>
      <Link to={base} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />All lessons</Link>
      <PageTitle kicker={`${st.title.split(":")[0]} · ${st.parts.find((p) => p.id === l.partId)?.title} · Lesson ${l.number}`} title={l.title}
        sub={l.focus} actions={actions?.(l)} />
      <div className="mb-5 flex flex-wrap gap-2">
        <Pill tone="blue"><Clock />{l.sessions} session{l.sessions > 1 ? "s" : ""}</Pill>
        {l.concepts.map((c) => <Pill key={c} tone="mint">{c}</Pill>)}
        <Pill tone={l.status === "published" ? "green" : "amber"} dot>v{l.version} · {l.status === "published" ? "Published" : l.status === "in_review" ? "In review" : l.status}</Pill>
      </div>
      <Tabs key={tab} defaultValue={tab}>
        <TabsList className="mb-5">
          <TabsTrigger value="flow"><span className="flex items-center gap-1.5"><ClipboardCheck className="size-4" />Lesson flow</span></TabsTrigger>
          <TabsTrigger value="plan"><span className="flex items-center gap-1.5"><FileText className="size-4" />Teaching plan</span></TabsTrigger>
          <TabsTrigger value="sessions"><span className="flex items-center gap-1.5"><ListChecks className="size-4" />Sessions</span></TabsTrigger>
          <TabsTrigger value="slides"><span className="flex items-center gap-1.5"><Presentation className="size-4" />Slides</span></TabsTrigger>
          <TabsTrigger value="strategies"><span className="flex items-center gap-1.5"><Users className="size-4" />Strategies</span></TabsTrigger>
          <TabsTrigger value="student"><span className="flex items-center gap-1.5"><Eye className="size-4" />Student view</span></TabsTrigger>
          <TabsTrigger value="resources"><span className="flex items-center gap-1.5"><Package className="size-4" />Resources</span></TabsTrigger>
          {extraTabs?.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="flow"><LessonFlowView l={l} audience={base.startsWith("/teach") ? "teacher" : "trainer"} /></TabsContent>
        <TabsContent value="plan"><TeachingPlanView l={l} /></TabsContent>
        <TabsContent value="sessions"><SessionsView l={l} /></TabsContent>
        <TabsContent value="slides"><SlideDeck l={l} /></TabsContent>
        <TabsContent value="strategies"><StrategiesView l={l} /></TabsContent>
        <TabsContent value="student"><StudentPreview l={l} /></TabsContent>
        <TabsContent value="resources"><ResourcesList l={l} /></TabsContent>
        {extraTabs?.map((t) => <TabsContent key={t.value} value={t.value}>{t.content(l)}</TabsContent>)}
      </Tabs>
    </div>
  );
}

export function SessionsView({ l }: { l: Lesson }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {l.sessionPlan.map((s) => (
        <Panel key={s.n} title={`Session ${s.n}${s.title ? `: ${s.title}` : ""}`} icon={<CalendarDays />}>
          <ul className="space-y-1.5">{s.covers.map((c) => <li key={c} className="flex gap-2 text-[14px]"><span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-cb-green" />{c}</li>)}</ul>
        </Panel>
      ))}
      <p className="text-[12px] text-muted md:col-span-3">{l.sessions > 1 ? "Session split follows the activity order of the lesson plan. The Curriculum Manager can adjust it." : "Single-session lesson."}</p>
    </div>
  );
}

/* ================================================================== */
/* Schedule */

export const SESSION_TONE: Record<ClassSession["status"], PillTone> = { planned: "grey", delivered: "green", missed: "red", rescheduled: "amber" };

export function SessionRow({ s, right, showSchool = true }: { s: ClassSession; right?: React.ReactNode; showSchool?: boolean }) {
  const lk = useUpLookup();
  const d = useUpData();
  const { lang } = useT();
  // The lesson as this class receives it (its release); a lesson never published shows its name only.
  const l = classDelivery(d, s.classId, s.lessonId)?.lesson ?? lk.lesson(s.lessonId);
  const c = lk.klass(s.classId)!;
  const isToday = s.date === TODAY;
  return (
    <div className={cn("flex flex-wrap items-center gap-3 px-4 py-3", isToday && "bg-cb-mint/25")}>
      <div className="w-24 shrink-0">
        <p className="text-[13px] font-semibold">{fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })}</p>
        <p className="font-mono text-[12px] text-muted">{s.time}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium">{lessonLabel(l, s.sessionNo)}</p>
        <p className="text-[12px] text-muted">{showSchool ? `${lk.school(c.schoolId)?.name} · ` : ""}Grade {c.grade}{c.section} · {lk.teacher(c.teacherId)?.name} · {c.room}</p>
        {s.teacherNote && <p className="mt-0.5 text-[12px] text-amber-800">{s.teacherNote}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {isToday && <Pill tone="dark">Today</Pill>}
        {!s.approvedBySchool && <Pill tone="amber">Awaiting school approval</Pill>}
        <Pill tone={SESSION_TONE[s.status]} dot>{tt(s.status)}</Pill>
        {right}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Teacher development profile (Trainer + Project Manager) */

/** privateNotes: hide trainer–teacher check-in notes (for managers who only need to know a check-in happened). */
export function TeacherProfile({ teacherId, backTo, actions, obsBase, privateNotes }: { teacherId: string; backTo: string; actions?: React.ReactNode; obsBase?: string; privateNotes?: boolean }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const t = lk.teacher(teacherId);
  if (!t) return <Empty>Teacher not found.</Empty>;
  const school = lk.school(t.schoolId)!;
  const group = d.groups.find((g) => g.id === t.groupId)!;
  const hours = trainingHours(d, t.id);
  const classes = d.classes.filter((c) => c.teacherId === t.id);
  const sessions = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
  const checkIns = d.checkIns.filter((c) => c.teacherId === t.id).sort((a, b) => b.date.localeCompare(a.date));
  const obs = d.observations.filter((o) => o.teacherId === t.id).sort((a, b) => b.date.localeCompare(a.date));
  const followUps = obs.flatMap((o) => o.followUps.map((f) => ({ ...f, obs: o })));

  type Ev = { date: string; kind: string; title: string; body?: string; tone: PillTone; to?: string };
  const timeline: Ev[] = [
    ...group.plan.filter((s) => s.status === "delivered").map((s) => ({ date: s.date, kind: "Training", title: s.title, body: s.attendance?.[t.id] ? `Attended · ${s.hours} h` : "Absent", tone: (s.attendance?.[t.id] ? "green" : "red") as PillTone })),
    ...checkIns.filter((c) => c.status !== "scheduled").map((c) => ({ date: c.date, kind: "Check-in", title: `Week ${c.week} check-in (${c.mode})`, body: c.status === "missed" ? "Missed" : privateNotes ? "Held. Notes stay between the trainer and the teacher." : c.notes, tone: (c.status === "missed" ? "red" : "blue") as PillTone })),
    ...obs.filter((o) => o.status !== "scheduled").map((o) => ({ date: o.date, kind: "Observation", title: `${lessonLabel(lk.lesson(o.lessonId), o.sessionNo)} · ${lk.className(o.classId)}`, body: o.status === "draft" ? "Draft, not yet shared" : o.feedback, tone: "ai" as PillTone, to: obsBase ? `${obsBase}/${o.id}` : undefined })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <Link to={backTo} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Back</Link>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center">
        <Avatar name={t.name} size={56} />
        <div className="min-w-0 flex-1">
          <Kicker>Teacher development profile</Kicker>
          <h1 className="text-[26px] font-semibold">{t.name}</h1>
          <p className="text-[14px] text-muted">{school.name} · {group.name} · {t.experience === "beginner" ? "New to programming" : t.experience === "some" ? "Some coding experience" : "Experienced"}</p>
        </div>
        {actions}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Training" icon={<GraduationCap />}>
          <p className="text-[28px] font-semibold tabular">{hours.done}<span className="text-[15px] text-muted"> / {hours.required} h</span></p>
          <Meter value={hours.done} max={hours.required} tone={hours.done >= hours.required ? "green" : "amber"} className="mt-2" />
          <p className="mt-2 text-[13px] text-muted">{hours.done >= hours.required ? "Required training complete." : `${hours.required - hours.done} h still needed before implementation.`}</p>
        </Panel>
        <Panel title="Classes" icon={<Users />}>
          <ul className="space-y-2">{classes.map((c) => { const ss = sessions.filter((s) => s.classId === c.id); const del = ss.filter((s) => s.status === "delivered").length; return <li key={c.id} className="text-[14px]"><div className="flex justify-between"><span>Grade {c.grade}{c.section} · {c.day} {c.time}</span><span className="font-mono text-[12px] text-muted">{del}/{d.stage.sessions}</span></div><Meter value={del} max={d.stage.sessions} className="mt-1" /></li>; })}</ul>
          <p className="mt-2 text-[12px] text-muted">Attendance across sessions: {attendanceRate(sessions) ?? "—"}%</p>
        </Panel>
        <Panel title="Follow-up actions" icon={<ListChecks />}>
          {followUps.length ? <ul className="space-y-1.5">{followUps.map((f) => <li key={f.id} className="flex gap-2 text-[13px]"><CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", f.done ? "text-cb-impact" : "text-line-strong")} /><span className={cn(f.done && "text-muted line-through")}>{f.text} <span className="text-subtle">· {f.owner} · {fmtDate(f.due, lang)}</span></span></li>)}</ul> : <Empty>No follow-ups yet.</Empty>}
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Development history" sub="Training, check-ins and observations over time" icon={<Clock />}>
          <ol className="relative space-y-4 border-s border-line ps-5">
            {timeline.map((e, i) => (
              <li key={i} className="relative">
                <span className="absolute -start-[25px] top-1.5 size-2.5 rounded-full bg-cb-green ring-4 ring-white" />
                <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[12px] text-muted">{fmtDate(e.date, lang)}</span><Pill tone={e.tone}>{e.kind}</Pill></div>
                <p className="mt-0.5 text-[14px] font-medium">{e.to ? <Link to={e.to} className="hover:underline">{e.title}</Link> : e.title}</p>
                {e.body && <p className="text-[13px] text-muted">{e.body}</p>}
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title="Observation scores over time" sub="1 = beginning · 4 = strong" icon={<Eye />}>
          {obs.filter((o) => o.ratings && o.status === "shared").length ? (
            <div className="space-y-3">
              {Object.keys(obs.find((o) => o.ratings)?.ratings ?? {}).map((k) => (
                <div key={k}>
                  <p className="text-[13px]">{k}</p>
                  <div className="mt-1 flex gap-1">{obs.filter((o) => o.status === "shared" && o.ratings?.[k]).reverse().map((o) => <span key={o.id} title={fmtDate(o.date, lang)} className={cn("flex h-6 flex-1 items-center justify-center rounded font-mono text-[12px] font-semibold", (o.ratings![k] ?? 0) >= 3 ? "bg-cb-mint text-cb-deep" : "bg-amber-100 text-amber-900")}>{o.ratings![k]}</span>)}</div>
                </div>
              ))}
            </div>
          ) : <Empty>No shared observations yet.</Empty>}
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Observation record (read view) */

export function ObservationRecord({ o, compact }: { o: Observation; compact?: boolean }) {
  const lk = useUpLookup();
  const { lang } = useT();
  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-wrap gap-2 text-[13px] text-muted">
          <span>{fmtDate(o.date, lang, { weekday: "long", day: "numeric", month: "long" })}</span>·<span>{lk.classLabel(o.classId)}</span>·<span>{lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}</span>
        </div>
      )}
      {o.ratings && (
        <div className="flex flex-wrap gap-2">{Object.entries(o.ratings).map(([k, v]) => <span key={k} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px]">{k} <b className="ms-1 font-mono">{v}/4</b></span>)}</div>
      )}
      {o.strategyUse && Object.keys(o.strategyUse).length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[12px]"><span className="text-muted">Teaching strategies:</span>{Object.entries(o.strategyUse).map(([k, v]) => <Pill key={k} tone={v === "strong" ? "green" : v === "developing" ? "amber" : "grey"}>{STRATEGY_INFO[k as keyof typeof STRATEGY_INFO].label}: {v === "not_observed" ? "not observed" : v}</Pill>)}</div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-cb-mint/40 p-4"><p className="kicker text-cb-impact">Strengths & positive practice</p><ul className="mt-2 space-y-1 text-[14px]">{o.strengths.map((s) => <li key={s}>• {s}</li>)}</ul></div>
        <div className="rounded-xl bg-amber-50 p-4"><p className="kicker text-amber-700">Areas to improve</p><ul className="mt-2 space-y-1 text-[14px]">{o.improvements.map((s) => <li key={s}>• {s}</li>)}</ul></div>
      </div>
      {o.feedback && <div><p className="kicker text-muted">Feedback</p><p className="mt-1 text-[14px] leading-relaxed">{o.feedback}</p></div>}
      {o.recommendations.length > 0 && <div><p className="kicker text-muted">Recommendations</p><ul className="mt-1 space-y-1 text-[14px]">{o.recommendations.map((r) => <li key={r}>→ {r}</li>)}</ul></div>}
      {o.followUps.length > 0 && <div><p className="kicker text-muted">Follow-up actions</p><ul className="mt-1 space-y-1">{o.followUps.map((f) => <li key={f.id} className="flex gap-2 text-[14px]"><CheckCircle2 className={cn("mt-0.5 size-4", f.done ? "text-cb-impact" : "text-line-strong")} /><span className={cn(f.done && "text-muted line-through")}>{f.text}</span><span className="text-[12px] text-subtle">({f.owner}, by {fmtDate(f.due, lang)})</span></li>)}</ul></div>}
      {o.acknowledgedAt && <p className="rounded-lg bg-canvas px-3 py-2 text-[13px] text-muted">Acknowledged by the teacher on {fmtDate(o.acknowledgedAt, lang)}{o.teacherResponse ? `: “${o.teacherResponse}”` : "."}</p>}
    </div>
  );
}
