import * as React from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Circle, ExternalLink, Hammer, Lightbulb, MessageCircleQuestion, PartyPopper, PlayCircle, Sparkles, Telescope, Trophy } from "lucide-react";
import { Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { useT, type TKey } from "../i18n";
import { Interactive } from "../interactives";
import { upUpdate, useUpData } from "../store";
import { LiveCodingCard, PairCard, PrimmCard, STRATEGY_TKEY } from "../strategyViews";
import type { Lang, Lesson, MCQ, StudentLesson, StudentProgress, UpData } from "../types";
import { deliverableToStudents } from "../versions";

type Stage = StudentProgress["stage"];
const STAGE_ICON = { discover: Telescope, understand: Lightbulb, build: Hammer, check: MessageCircleQuestion, reflect: Sparkles } as const;

/** Student content in the chosen language, falling back to English until a translation is published. */
export function studentContent(l: Lesson, lang: Lang): { content: StudentLesson; fallback: boolean } {
  if (lang !== "en" && l.translations[lang] === "published" && l.student[lang]) return { content: l.student[lang]!, fallback: false };
  return { content: l.student.en!, fallback: lang !== "en" };
}

function stagesFor(l: Lesson, c: StudentLesson): Exclude<Stage, "done">[] {
  return ["discover", "understand", "build", ...(l.checkEnabled && c.check?.length ? (["check"] as const) : []), ...(l.reflectEnabled && c.reflect?.length ? (["reflect"] as const) : [])];
}

/** A lesson is open to a class once it has been taught or the teacher has opened it. Lessons of a pilot the class
    takes part in are open to it: the teacher runs them live in class. Never open before it is published: a lesson
    without a release (or without a Student Portal lesson) is closed whatever the class settings say. */
export function lessonAccess(d: UpData, classId: string, lessonId: string) {
  const l = d.lessons.find((x) => x.id === lessonId);
  if (!l || !deliverableToStudents(l)) return false;
  const klass = d.classes.find((c) => c.id === classId);
  const taught = d.sessions.some((s) => s.classId === classId && s.lessonId === lessonId && s.status === "delivered");
  return taught || klass?.openLessonId === lessonId || !!klass?.extraStageIds?.includes(l.stageId);
}

/* ------------------------------------------------------------------ */
/* Preview of a lesson's student content, for staff portals ("Student view"). Students themselves use the
   Student Portal (/learn-next), which runs every lesson; this player never saves anything. */

export function LessonPlayer({ lesson, studentId, lang }: { lesson: Lesson; studentId?: string; lang: Lang; embedded?: boolean }) {
  const { t } = useT();
  const d = useUpData();
  const { content: c, fallback } = studentContent(lesson, lang);
  const stages = stagesFor(lesson, c);
  const saved = studentId ? d.progress.find((p) => p.studentId === studentId && p.lessonId === lesson.id) : undefined;
  const [stage, setStage] = React.useState<Exclude<Stage, "done">>(saved && saved.stage !== "done" && stages.includes(saved.stage as never) ? (saved.stage as never) : "discover");
  const [finished, setFinished] = React.useState(false);
  const [score, setScore] = React.useState<number | undefined>(saved?.checkScore);
  const i = Math.max(0, stages.indexOf(stage));
  const top = React.useRef<HTMLDivElement>(null);

  const save = (patch: Partial<StudentProgress>) => {
    if (!studentId) return;
    upUpdate((dd) => {
      const p = dd.progress.find((x) => x.studentId === studentId && x.lessonId === lesson.id);
      const order = ["discover", "understand", "build", "check", "reflect", "done"];
      if (p) { if (patch.stage && order.indexOf(patch.stage) < order.indexOf(p.stage)) delete patch.stage; Object.assign(p, patch); }
      else dd.progress.push({ studentId, lessonId: lesson.id, stage: "discover", ...patch });
    });
  };
  const go = (s: Exclude<Stage, "done">) => { setStage(s); save({ stage: s }); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const finish = () => { save({ stage: "done", checkScore: score }); setFinished(true); top.current?.scrollIntoView({ behavior: "smooth" }); };

  if (finished) {
    return (
      <div ref={top} className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-card animate-pop-in">
        <PartyPopper className="mx-auto size-12 text-cb-impact" />
        <h1 className="mt-3 text-[28px] font-semibold">{t("lessonComplete")}</h1>
        <p className="mt-1 text-[16px] text-muted">{t("wellDone")}! {c.title}{score !== undefined && c.check ? ` · ${t("score")} ${score}/${c.check.length}` : ""}</p>
        {<button onClick={() => { setFinished(false); setStage("discover"); }} className="mt-6 rounded-xl bg-cb-deep px-5 py-2.5 font-semibold text-white">{t("review")}</button>}
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="kicker text-cb-impact">L{lesson.number} · {lesson.sessions} {lesson.sessions > 1 ? t("sessions") : t("session")}</span>
      </div>
      <h1 className="text-[30px] font-semibold leading-tight">{c.title}</h1>
      <div className="flex flex-wrap gap-1.5">
        {lesson.strategies.filter((k) => k !== "explore").map((k) => <span key={k} className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-medium text-cb-deep ring-1 ring-cb-green/50">{t(STRATEGY_TKEY[k])}</span>)}
      </div>
      {fallback && <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-[14px] text-amber-900">{t("fallbackNotice")}</p>}

      <nav className="grid gap-2" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }} aria-label="Lesson stages">
        {stages.map((s, n) => {
          const Icon = STAGE_ICON[s];
          return (
            <button key={s} onClick={() => go(s)} aria-current={s === stage ? "step" : undefined}
              className={cn("flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center transition sm:flex-row sm:gap-2.5 sm:px-3 sm:text-start",
                s === stage ? "border-cb-deep bg-cb-deep text-white" : n < i ? "border-cb-green/60 bg-cb-mint/50 text-cb-deep" : "border-line bg-white text-muted hover:border-cb-green")}>
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl", s === stage ? "bg-cb-green text-cb-deep" : n < i ? "bg-cb-green/80 text-cb-deep" : "bg-slate-100")}>{n < i ? <Check className="size-4" /> : <Icon className="size-4" />}</span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold leading-tight">{t(`stage_${s}` as TKey)}</span>
                <span className={cn("hidden text-[12px] lg:block", s === stage ? "text-white/70" : "text-subtle")}>{t(`stageHint_${s}` as TKey)}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div key={stage + lang} className="animate-fade-in">
        {stage === "discover" && <Discover c={c} explore={lesson.strategies.includes("explore")} />}
        {stage === "understand" && <Understand c={c} lesson={lesson} />}
        {stage === "build" && <Build c={c} lesson={lesson} />}
        {stage === "check" && <CheckStage c={c} onScore={setScore} />}
        {stage === "reflect" && <Reflect c={c} initial={saved?.reflection} onSave={(r) => save({ reflection: r })} />}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
        <button onClick={() => i > 0 && go(stages[i - 1])} disabled={i === 0} className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-[16px] font-semibold text-muted hover:bg-white disabled:opacity-30"><ArrowLeft className="size-5 rtl:rotate-180" />{t("back")}</button>
        {i < stages.length - 1
          ? <button onClick={() => go(stages[i + 1])} className="inline-flex items-center gap-2 rounded-2xl bg-cb-deep px-7 py-3 text-[16px] font-bold text-white hover:bg-brand-700">{t("next")}: {t(`stage_${stages[i + 1]}` as TKey)}<ArrowRight className="size-5 rtl:rotate-180" /></button>
          : <button onClick={finish} className="inline-flex items-center gap-2 rounded-2xl bg-cb-green px-7 py-3 text-[16px] font-bold text-cb-deep hover:bg-cb-green-dark"><Trophy className="size-5" />{t("finish")}</button>}
      </div>
    </div>
  );
}

/* ---------------- stages ---------------- */

function Discover({ c, explore }: { c: StudentLesson; explore: boolean }) {
  const { t } = useT();
  const [shown, setShown] = React.useState(1);
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-cb-deep p-6 text-white sm:p-8">
        <p className="kicker text-cb-green">{t("stage_discover")}</p>
        <p className="mt-2 text-[24px] font-semibold leading-snug sm:text-[28px]">{c.discover.hook}</p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {c.discover.story.slice(0, shown).map((s, i) => (
          <li key={i} className="animate-pop-in rounded-2xl border-2 border-line bg-white p-5">
            <div className="text-[44px] leading-none">{s.emoji}</div>
            <p className="mt-3 text-[16px] leading-snug">{s.text}</p>
          </li>
        ))}
        {shown < c.discover.story.length && (
          <li><button onClick={() => setShown(shown + 1)} className="flex h-full min-h-32 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-cb-green bg-cb-mint/30 font-semibold text-cb-deep hover:bg-cb-mint/60">
            <ArrowRight className="size-6 rtl:rotate-180" />{t("next")}
          </button></li>
        )}
      </ol>
      {shown >= c.discover.story.length && (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-5 animate-fade-in">
          <MessageCircleQuestion className="mt-0.5 size-6 shrink-0 text-amber-600" />
          <div><p className="kicker text-amber-700">{t("thinkAbout")}</p><p className="mt-1 text-[18px] font-semibold text-amber-950">{c.discover.question}</p></div>
        </div>
      )}
      {explore && c.discover.interactive && <Interactive id={c.discover.interactive} />}
    </div>
  );
}

function Understand({ c, lesson }: { c: StudentLesson; lesson: Lesson }) {
  const { t } = useT();
  const sc = lesson.strategyContent;
  const makeLink = c.build.links.find((l) => l.kind === "makecode")?.url;
  return (
    <div className="space-y-5">
      {c.understand.predict && (
        <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-5">
          <p className="kicker text-sky-700">{t("predict")}</p>
          <MCQCard q={c.understand.predict} />
        </div>
      )}
      <div>
        <h2 className="mb-3 text-[18px] font-semibold">{t("keyIdeas")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {c.understand.concepts.map((k) => (
            <div key={k.name} className="rounded-2xl border-2 border-line bg-white p-5">
              <p className="text-[18px] font-semibold text-cb-deep">{k.name}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed">{k.idea}</p>
              <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[14px] text-muted"><b className="text-fg">{t("example")}:</b> {k.example}</p>
            </div>
          ))}
        </div>
      </div>
      {lesson.strategies.includes("explore") && c.understand.interactives.map((id) => <Interactive key={id} id={id} />)}
      {lesson.strategies.includes("live") && sc.live && <LiveCodingCard a={sc.live} />}
      {lesson.strategies.includes("primm") && sc.primm && <PrimmCard a={sc.primm} makeLink={makeLink} />}
    </div>
  );
}

function Build({ c, lesson }: { c: StudentLesson; lesson: Lesson }) {
  const { t } = useT();
  const [done, setDone] = React.useState<number[]>([]);
  const pair = lesson.strategies.includes("pair") ? lesson.strategyContent.pair : undefined;
  return (
    <div className="space-y-5">
      {pair && <PairCard a={pair} />}
      <div className="rounded-3xl bg-cb-deep p-6 text-white sm:p-8">
        <p className="kicker text-cb-green">{t("project")}</p>
        <h2 className="mt-1 text-[26px] font-semibold">{c.build.project}</h2>
        <p className="mt-1 text-[16px] text-white/75">{c.build.intro}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {c.build.links.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noreferrer"
              className={cn("inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition", l.kind === "makecode" ? "bg-cb-green text-cb-deep hover:bg-white" : "bg-white/10 text-white hover:bg-white/20")}>
              {l.kind === "video" ? <PlayCircle className="size-4" /> : <ExternalLink className="size-4" />}{l.label}
            </a>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border-2 border-line bg-white p-5">
        <h3 className="mb-3 text-[18px] font-semibold">{t("stepsLabel")} <span className="font-mono text-[14px] text-muted">{done.length}/{c.build.steps.length}</span></h3>
        <ol className="space-y-2">
          {c.build.steps.map((s, i) => {
            const ok = done.includes(i);
            return (
              <li key={i}>
                <button onClick={() => setDone(ok ? done.filter((x) => x !== i) : [...done, i])} className={cn("flex w-full items-start gap-3 rounded-xl p-3 text-start transition", ok ? "bg-cb-mint/50" : "hover:bg-canvas")} aria-pressed={ok}>
                  {ok ? <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-cb-impact" /> : <Circle className="mt-0.5 size-6 shrink-0 text-line-strong" />}
                  <span className={cn("text-[16px] leading-snug", ok && "text-muted line-through decoration-cb-green/60")}><b className="me-1.5 font-mono text-cb-impact">{i + 1}.</b>{s}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {c.build.tip && <div className="rounded-2xl bg-sky-50 p-5"><p className="kicker text-sky-700"><Lightbulb className="me-1 inline size-3.5" />{t("tip")}</p><p className="mt-1.5 text-[15px] text-sky-950">{c.build.tip}</p></div>}
        {c.build.challenge && <div className="rounded-2xl bg-amber-50 p-5"><p className="kicker text-amber-700"><Trophy className="me-1 inline size-3.5" />{t("challenge")}</p><p className="mt-1.5 text-[15px] text-amber-950">{c.build.challenge}</p></div>}
      </div>
    </div>
  );
}

function MCQCard({ q, onResult }: { q: MCQ; onResult?: (correct: boolean) => void }) {
  const { t } = useT();
  const [pick, setPick] = React.useState<number | null>(null);
  const [checked, setChecked] = React.useState(false);
  const ok = pick === q.answer;
  return (
    <div className="mt-2">
      <p className="text-[18px] font-semibold">{q.q}</p>
      <div className="mt-3 grid gap-2">
        {q.options.map((o, i) => (
          <button key={i} onClick={() => { if (!checked || !ok) { setPick(i); setChecked(false); } }}
            className={cn("rounded-xl border-2 bg-white px-4 py-3 text-start text-[16px] transition",
              checked && i === q.answer && ok ? "border-cb-green bg-cb-mint/50" : checked && pick === i && !ok ? "border-amber-400 bg-amber-50" : pick === i ? "border-cb-deep" : "border-line hover:border-cb-green")}>
            {o}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button disabled={pick === null || (checked && ok)} onClick={() => { setChecked(true); onResult?.(ok); }} className="rounded-xl bg-cb-deep px-5 py-2.5 font-semibold text-white disabled:opacity-40">{t("checkAnswer")}</button>
        {checked && <p className={cn("text-[15px] font-medium", ok ? "text-cb-impact" : "text-amber-800")}>{ok ? `✓ ${t("correct")} ` : t("tryAgain")}<span className="font-normal text-fg/80">{ok ? q.explain : ""}</span></p>}
      </div>
    </div>
  );
}

function CheckStage({ c, onScore }: { c: StudentLesson; onScore: (n: number) => void }) {
  const { t } = useT();
  const [res, setRes] = React.useState<Record<number, boolean>>({});
  React.useEffect(() => { onScore(Object.values(res).filter(Boolean).length); }, [res]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-muted"><BookOpen className="me-1 inline size-4" />{t("stageHint_check")}</p>
      {(c.check ?? []).map((q, i) => (
        <div key={i} className="rounded-2xl border-2 border-line bg-white p-5">
          <p className="kicker text-muted">{i + 1} / {c.check!.length}</p>
          <MCQCard q={q} onResult={(ok) => setRes((r) => ({ ...r, [i]: r[i] || ok }))} />
        </div>
      ))}
    </div>
  );
}

function Reflect({ c, initial, onSave }: { c: StudentLesson; initial?: string; onSave: (r: string) => void }) {
  const { t } = useT();
  const [text, setText] = React.useState(initial ?? "");
  const [saved, setSaved] = React.useState(false);
  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {(c.reflect ?? []).map((r, i) => <li key={i} className="flex gap-3 rounded-2xl bg-white p-4 text-[17px] font-medium shadow-card"><Sparkles className="mt-1 size-5 shrink-0 text-cb-impact" />{r}</li>)}
      </ul>
      <Textarea rows={4} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder={t("reflectPlaceholder")} className="rounded-2xl text-[16px]" />
      <button onClick={() => { onSave(text); setSaved(true); }} disabled={!text.trim()} className="inline-flex items-center gap-2 rounded-xl bg-cb-deep px-5 py-2.5 font-semibold text-white disabled:opacity-40">{saved ? <><Check className="size-4" />{t("saved")}</> : t("saveReflection")}</button>
    </div>
  );
}
