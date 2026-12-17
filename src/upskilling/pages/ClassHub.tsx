import * as React from "react";
import { Link, useParams } from "react-router";
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck, CloudUpload, Flag, Hand, HelpCircle, History, Lightbulb, NotebookPen, Shuffle, Split, UserMinus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { fmtDate, useT } from "../i18n";
import { newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import { TODAY } from "../seed";
import { activePairs, classInsights, isPairId, joinNames, learnerName, lessonItems, moveStudent, namesOf, pairHasRecords, pairWholeClass, reviewResponse, splitPair, unpairedStudents, type ClassInsights, type ItemInsight } from "../pairs";
import { classDelivery } from "../versions";
import { classLessons } from "../strengths";
import { exitKey } from "../wrapup";
import { ClassStrengths } from "./ClassStrengths";
import type { Klass, Lesson, PairResponse, ReviewState } from "../types";
import { Empty, PageTitle, Panel } from "../ui";

/* The class as the teacher needs it: where the class is in the lesson, what the pairs understood, and what
   to focus on next. Pairs are the unit of work; nothing here says which member of a pair did what. */

const REVIEW_INFO: Record<ReviewState, { label: string; tone: string }> = {
  understood: { label: "Understood", tone: "bg-emerald-100 text-emerald-900" },
  partly: { label: "Partly understood", tone: "bg-amber-100 text-amber-900" },
  unclear: { label: "Unclear or incomplete", tone: "bg-orange-100 text-orange-900" },
};

/** The lesson to look at first: today's, else the most recent one with answers, else the latest taught. */
function defaultLesson(d: ReturnType<typeof useUpData>, k: Klass) {
  // The lesson the pairs answered most recently, else today's lesson.
  const withAnswers = d.responses.filter((r) => r.classId === k.id).sort((a, b) => b.at.localeCompare(a.at))[0];
  if (withAnswers) return withAnswers.lessonId;
  const today = d.sessions.find((s) => s.classId === k.id && s.date === TODAY);
  if (today) return today.lessonId;
  return d.sessions.filter((s) => s.classId === k.id && s.status === "delivered").sort((a, b) => b.date.localeCompare(a.date))[0]?.lessonId ?? d.stage.lessonIds[0];
}

export function ClassLearning({ k, base }: { k: Klass; base: "/teach" | "/trainer" }) {
  const d = useUpData();
  const { pilots, all: options } = classLessons(d, k);
  const [chosen, setLessonId] = React.useState<string>();
  const picked = chosen ?? defaultLesson(d, k);
  // Only published lessons are shown: a default that was never published (e.g. a session planned for a draft) falls back.
  const lessonId = options.includes(picked) ? picked : options[0];
  const ins = React.useMemo(() => (lessonId ? classInsights(d, k.id, lessonId) : undefined), [d, k.id, lessonId]);
  if (!lessonId || !ins) return <Empty>No published lesson has started in this class yet.</Empty>;
  const latest = d.lessons.find((l) => l.id === lessonId)?.releases?.at(-1)?.version;
  return (
    <div className="space-y-5">
      <ClassStrengths k={k} base={base} />
      <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl border border-line bg-surface px-5 py-4 text-[16px] font-semibold hover:border-cb-green [&::-webkit-details-marker]:hidden"><ChevronRight className="size-5 text-cb-impact transition group-open:rotate-90" />Look closer, lesson by lesson</summary>
      <div className="mt-5 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted">Lesson</span>
        {options.map((lid) => { const l = classDelivery(d, k.id, lid)!.lesson; return (
          <button key={lid} onClick={() => setLessonId(lid)} aria-pressed={lid === lessonId} className={cn("rounded-full border px-3 py-1 text-[13px] font-medium transition", lid === lessonId ? "border-cb-deep bg-cb-deep text-white" : "border-line bg-surface hover:border-cb-green")}>
            {pilots.includes(lid) ? "Pilot" : `L${l.number}`} · {l.title}{d.sessions.some((s) => s.classId === k.id && s.lessonId === lid && s.date === TODAY) ? " · today" : ""}
          </button>
        ); })}
        <span className="ms-auto inline-flex items-center gap-1.5 text-[12.5px] text-muted" title="The curriculum version this class is taught. It changes only when the Project Manager moves the class.">
          <BookOpen className="size-3.5" />Version {ins.version}{latest && latest !== ins.version && <span className="rounded bg-sky-50 px-1.5 text-sky-800">v{latest} published</span>}
        </span>
      </div>
      <WhereIsClass ins={ins} base={base} />
      <Understanding ins={ins} base={base} />
      <FocusNext ins={ins} k={k} />
      </div>
      </details>
    </div>
  );
}

/* 1 · Where is my class in the lesson? */
function WhereIsClass({ ins, base }: { ins: ClassInsights; base: string }) {
  const current = ins.perLearner.filter((x) => x.learner.current);
  const finished = current.filter((x) => x.total && x.done === x.total).length;
  const paceIdx = ins.flow.findIndex((a) => a.id === ins.pace?.activityId);
  const help = current.filter((x) => x.help);
  return (
    <Panel title="Where is the class?" icon={<Flag />} action={<Link to={`${base}/lessons/${ins.lesson.id}`} className="text-[13px] font-medium text-cb-impact hover:underline">Lesson guide →</Link>}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px]">
          <span><b className="text-[20px] tabular">{finished}</b><span className="text-muted"> of {current.length} pairs finished the lesson</span></span>
          {paceIdx >= 0 && <span className="inline-flex items-center gap-1.5"><Flag className="size-4 text-cb-impact" />Class is at <b>{ins.flow[paceIdx].title}</b></span>}
          {help.length > 0 && <span className="inline-flex items-center gap-1.5 text-amber-800"><Hand className="size-4" />{help.length} pair{help.length > 1 ? "s" : ""} asked for help</span>}
        </div>
        <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Activities in order">
          {ins.flow.map((a, i) => {
            const done = current.filter((x) => ins.prog.some((p) => p.studentId === x.learner.id && p.activityId === a.id && (p.status === "completed" || p.status === "skipped"))).length;
            const pct = current.length ? done / current.length : 0;
            return (
              <li key={a.id} className="min-w-[68px] flex-1" title={`${a.title}: ${done} of ${current.length} pairs done`}>
                <div className={cn("relative h-9 overflow-hidden rounded-md ring-1", i === paceIdx ? "ring-2 ring-cb-impact" : "ring-line")}>
                  <div className="absolute inset-y-0 start-0 bg-cb-green/70" style={{ width: `${pct * 100}%` }} />
                  <span className="relative flex h-full items-center justify-center font-mono text-[12px] font-semibold">{done}/{current.length}</span>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted">{i + 1}. {a.title}</p>
              </li>
            );
          })}
        </ol>
        {help.length > 0 && <p className="flex flex-wrap gap-1.5">{help.map((x) => <Link key={x.learner.id} to={`${base}/pairs/${x.learner.id}`} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[12.5px] text-amber-950 ring-1 ring-amber-200"><Hand className="size-3.5" />{x.learner.name}</Link>)}</p>}
      </div>
    </Panel>
  );
}

/* 2 · What did the pairs understand? */
function Understanding({ ins, base }: { ins: ClassInsights; base: string }) {
  const [onlyAttention, setOnlyAttention] = React.useState(true);
  if (!ins.items.length) return <Panel title="What did the pairs understand?" icon={<Lightbulb />}><Empty>This lesson has no questions on student screens yet.</Empty></Panel>;
  const rows = ins.perLearner.filter((x) => x.started).sort((a, b) => Number(b.attention) - Number(a.attention) || b.wrong - a.wrong);
  const shown = rows.filter((x) => !onlyAttention || x.attention || x.unanswered || x.toReview);
  // Questions the class has come to. The rest wait for their session.
  const met = ins.items.filter((it) => Object.keys(it.byLearner).length || it.unanswered.length);
  const later = ins.items.length - met.length;
  return (
    <Panel title="What did the pairs understand?" icon={<Lightbulb />}
      action={ins.pendingOnDevices > 0 ? <span className="inline-flex items-center gap-1 text-[12.5px] text-muted" title="Saved on student laptops, not yet synced. They appear here when the laptops are back online."><CloudUpload className="size-3.5" />{ins.pendingOnDevices} answer{ins.pendingOnDevices > 1 ? "s" : ""} not synced yet</span> : undefined}>
      <div className="space-y-4">
        {met.length > 0 && <Legend items={met} />}
        <div className="grid gap-3 lg:grid-cols-2">{met.map((it) => <ItemCard key={it.item.key} it={it} ins={ins} base={base} />)}</div>
        {later > 0 && <p className="text-[13px] text-muted">{later} more question{later > 1 ? "s" : ""} later in this lesson.</p>}
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold">Pairs</h3>
            <label className="ms-auto inline-flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={onlyAttention} onChange={(e) => setOnlyAttention(e.target.checked)} />Only pairs that need attention</label>
          </div>
          <div className="overflow-x-auto rounded-lg ring-1 ring-line">
            <table className="w-full text-[13px]">
              <thead className="bg-canvas text-muted"><tr>{["Pair", "Activities", "Incorrect", "Incomplete understanding", "Unanswered", "Awaiting review", ""].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {shown.map((x) => (
                  <tr key={x.learner.id} className={cn(x.attention && "bg-amber-50/40")}>
                    <td className="px-3 py-2"><Link to={`${base}/pairs/${x.learner.id}`} className="font-medium hover:underline">{x.learner.name}</Link>{!x.learner.current && <span className="ms-1.5 text-[11px] text-subtle">earlier pair</span>}{x.help && <Hand className="ms-1.5 inline size-3.5 text-amber-600" aria-label="Asked for help" />}</td>
                    <td className="px-3 py-2 tabular">{x.done}/{x.total}</td>
                    <td className="px-3 py-2">{x.wrong ? <span className="rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-900 tabular">{x.wrong}</span> : <span className="text-subtle">0</span>}</td>
                    <td className="px-3 py-2">{x.unclear ? <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900 tabular">{x.unclear}</span> : <span className="text-subtle">0</span>}</td>
                    <td className="px-3 py-2">{x.unanswered ? <span className="rounded bg-slate-100 px-1.5 py-0.5 tabular">{x.unanswered}</span> : <span className="text-subtle">0</span>}</td>
                    <td className="px-3 py-2">{x.toReview ? <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-900 tabular">{x.toReview}</span> : <span className="text-subtle">0</span>}</td>
                    <td className="px-3 py-2 text-end"><Link to={`${base}/pairs/${x.learner.id}`} className="inline-flex items-center gap-1 text-cb-impact hover:underline">Open answers<ArrowRight className="size-3.5 rtl:rotate-180" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length ? <p className="mt-2 text-[13px] text-muted">No pair has started this lesson in the Student Portal yet.</p>
            : !shown.length && <p className="mt-2 text-[13px] text-muted">No pair needs attention in this lesson.</p>}
        </div>
      </div>
    </Panel>
  );
}

/** Only the colours that are on the page, by name. What each means is in its tooltip. */
function Legend({ items }: { items: ItemInsight[] }) {
  const any = (pick: (i: ItemInsight) => string[]) => items.some((i) => pick(i).length > 0);
  const marks: [string, string, string, boolean][] = [
    ["bg-emerald-500", "Right first time", "The first answer was right, or you marked a written answer understood", any((i) => [...(i.item.correctAnswer ? i.correct : []), ...i.understood])],
    ["bg-red-500", "Incorrect", "The first answer was wrong", any((i) => i.incorrect)],
    ["bg-amber-400", "Incomplete understanding", "You marked a written answer partly understood or unclear", any((i) => [...i.partly, ...i.unclear])],
    ["bg-sky-400", "Awaiting your review", "Written answers you haven't read yet", any((i) => i.awaitingReview)],
    ["bg-violet-400", "No right answer", "Opinion questions: kept, never marked", items.some((i) => i.item.kind !== "text" && !i.item.correctAnswer && i.answered.length > 0)],
    ["bg-slate-400", "Incomplete answer", "Started an answer but didn't finish it", any((i) => i.incomplete)],
    ["bg-slate-300", "Unanswered", "Reached the question, sent no answer", any((i) => i.unanswered)],
  ];
  return <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">{marks.filter((m) => m[3]).map(([c, l, m]) => <li key={l} title={m} className="inline-flex items-center gap-1.5"><span className={cn("size-2.5 rounded-sm", c)} />{l}</li>)}</ul>;
}

function Bar({ parts, total }: { parts: [number, string][]; total: number }) {
  return <div className="flex h-2.5 overflow-hidden rounded-full bg-black/[0.06]">{parts.map(([n, c], i) => n > 0 && <div key={i} className={c} style={{ width: `${(n / Math.max(total, 1)) * 100}%` }} />)}</div>;
}

function ItemCard({ it, ins, base }: { it: ItemInsight; ins: ClassInsights; base: string }) {
  const [open, setOpen] = React.useState(false);
  const d = useUpData();
  const name = (id: string) => learnerName(d, id);
  const act = ins.flow.find((a) => a.id === it.item.activityId);
  const text = it.item.kind === "text";
  const noRight = !text && !it.item.correctAnswer;
  const incomplete = it.partly.length + it.unclear.length;
  const total = (text ? it.awaitingReview.length + it.understood.length + incomplete : noRight ? it.answered.length : it.correct.length + it.incorrect.length) + it.unanswered.length + it.incomplete.length;
  const flagged = text ? incomplete : noRight ? 0 : it.incorrect.length;
  return (
    <div className={cn("rounded-xl border p-3", flagged ? "border-red-200 bg-red-50/30" : "border-line bg-surface")}>
      <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{act?.title}{it.item.concept ? ` · ${it.item.concept}` : ""}</p>
      <p className="mt-0.5 text-[14px] font-semibold leading-snug">{it.item.question}</p>
      <div className="mt-2">
        {text
          ? <Bar total={total} parts={[[it.understood.length, "bg-emerald-500"], [incomplete, "bg-amber-400"], [it.awaitingReview.length, "bg-sky-400"], [it.incomplete.length, "bg-slate-400"], [it.unanswered.length, "bg-slate-300"]]} />
          : noRight ? <Bar total={total} parts={[[it.answered.length, "bg-violet-400"], [it.incomplete.length, "bg-slate-400"], [it.unanswered.length, "bg-slate-300"]]} />
          : <Bar total={total} parts={[[it.correct.length, "bg-emerald-500"], [it.incorrect.length, "bg-red-500"], [it.incomplete.length, "bg-slate-400"], [it.unanswered.length, "bg-slate-300"]]} />}
      </div>
      <p className="mt-1.5 flex flex-wrap gap-x-3 text-[12.5px]">
        {text ? <>
          <span><b>{it.understood.length}</b> understood</span>
          {incomplete > 0 && <span className="text-amber-800"><b>{incomplete}</b> incomplete understanding</span>}
          {it.awaitingReview.length > 0 && <span className="text-sky-800"><b>{it.awaitingReview.length}</b> awaiting review</span>}
        </> : noRight ? <>
          <span className="text-violet-900"><b>{it.answered.length}</b> answered · no right answer</span>
        </> : <>
          <span><b>{it.correct.length}</b> correct</span>
          {it.incorrect.length > 0 && <span className="text-red-800"><b>{it.incorrect.length}</b> incorrect{it.fixedLater.length ? ` (${it.fixedLater.length} corrected later)` : ""}</span>}
        </>}
        {it.incomplete.length > 0 && <span className="text-slate-700"><b>{it.incomplete.length}</b> incomplete answer{it.incomplete.length > 1 ? "s" : ""}</span>}
        {it.unanswered.length > 0 && <span className="text-muted"><b>{it.unanswered.length}</b> unanswered</span>}
      </p>
      {noRight && it.choices.length > 0 && (
        <ul className="mt-2 space-y-1">{it.choices.map((c) => (
          <li key={c.answer} className="text-[12.5px]"><span className="rounded bg-violet-100 px-1.5 py-0.5 font-medium text-violet-900">“{c.answer}”</span> <span className="text-muted">{c.learners.map(name).join(", ")}</span></li>
        ))}</ul>
      )}
      {!text && it.wrong.length > 0 && (
        <ul className="mt-2 space-y-1">{it.wrong.map((w) => (
          <li key={w.answer} className="text-[12.5px]"><span className="rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-900">{w.answer.startsWith("(") ? w.answer : `“${w.answer}”`}</span> <span className="text-muted">{w.learners.map(name).join(", ")}</span></li>
        ))}</ul>
      )}
      {!text && it.item.correctAnswer && flagged > 0 && <p className="mt-2 rounded-lg bg-canvas px-2.5 py-1.5 text-[12.5px]"><b>Right answer:</b> {it.item.correctAnswer}.{it.item.explain && <> <span className="text-muted">{it.item.explain}</span></>}</p>}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-cb-impact hover:underline">
        {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5 rtl:rotate-180" />}{text ? (it.awaitingReview.length ? `Review ${it.awaitingReview.length} answer${it.awaitingReview.length > 1 ? "s" : ""}` : "Read the answers") : "See every pair's answer"}
      </button>
      {open && <AnswerList it={it} base={base} />}
    </div>
  );
}

function AnswerList({ it, base }: { it: ItemInsight; base: string }) {
  const d = useUpData();
  const order = [...it.awaitingReview, ...it.incomplete, ...it.incorrect, ...it.unclear, ...it.partly, ...it.understood, ...it.correct, ...it.answered];
  return (
    <ul className="mt-2 divide-y divide-line rounded-lg bg-surface ring-1 ring-line">
      {order.map((id) => <li key={id} className="px-2.5 py-2"><ResponseRow r={it.byLearner[id]!} base={base} /></li>)}
      {it.unanswered.map((id) => <li key={id} className="px-2.5 py-2 text-[12.5px] text-muted"><Link to={`${base}/pairs/${id}`} className="font-medium text-fg hover:underline">{learnerName(d, id)}</Link> · no answer sent</li>)}
    </ul>
  );
}

/** One answer, with review controls for written answers. */
export function ResponseRow({ r, base, showQuestion }: { r: PairResponse; base: string; showQuestion?: boolean }) {
  const d = useUpData();
  const persona = usePersona();
  const name = learnerName(d, r.learnerId);
  return (
    <div className="space-y-1 text-[13px]">
      {showQuestion && <p className="text-[12px] text-muted">{r.question}</p>}
      <div className="flex flex-wrap items-start gap-2">
        {!showQuestion && <Link to={`${base}/pairs/${r.learnerId}`} className="font-medium hover:underline">{name}</Link>}
        {r.kind === "text" ? <p className="min-w-0 flex-1 italic">“{r.answer}”</p> : (
          <p className="min-w-0 flex-1">
            <span className={cn("rounded px-1.5 py-0.5 font-medium", r.correct === undefined ? "bg-violet-100 text-violet-900" : r.correct ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900")}>{r.fixedLater ? "First answer wrong, then corrected" : r.answer}</span>
            {r.correct === false && !r.fixedLater && r.correctAnswer && <span className="ms-1.5 text-muted">right answer: {r.correctAnswer}</span>}
            {r.tries > 1 && <span className="ms-1.5 text-[11.5px] text-subtle">{r.tries} tries</span>}
          </p>
        )}
        {r.partial && <span className="rounded bg-slate-200 px-1.5 text-[11px] text-slate-700">incomplete</span>}
        {r.sync !== "synced" && <span className="rounded bg-slate-100 px-1.5 text-[11px] text-muted">not synced</span>}
      </div>
      {r.kind === "text" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(REVIEW_INFO) as ReviewState[]).map((st) => (
            <button key={st} onClick={() => reviewResponse(r.id, st, persona.name)} aria-pressed={r.review?.state === st}
              className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1", r.review?.state === st ? `${REVIEW_INFO[st].tone} ring-transparent` : "bg-surface text-muted ring-line hover:text-fg")}>{REVIEW_INFO[st].label}</button>
          ))}
          {!r.review && <span className="text-[11.5px] text-sky-800">Awaiting your review</span>}
        </div>
      )}
      <p className="text-[11px] text-subtle">At the laptop: {joinNames(namesOf(d, r.present))} · v{r.version}{r.history?.length ? ` · earlier: ${r.history.map((h) => `“${h.answer}”`).join(", ")}` : ""}</p>
    </div>
  );
}

/* 3 · What should I focus on next? */
function FocusNext({ ins, k }: { ins: ClassInsights; k: Klass }) {
  const d = useUpData();
  const name = (id: string) => learnerName(d, id);
  const current = ins.perLearner.filter((x) => x.learner.current).length || 1;
  const items: { tone: "red" | "amber" | "sky" | "grey"; title: string; why: string }[] = [];
  for (const it of ins.items) {
    if (it.item.kind === "text") continue;
    if (it.incorrect.length >= 2 || it.incorrect.length / current >= 0.25) {
      const top = it.wrong[0];
      items.push({ tone: "red", title: `Revisit: ${it.item.question}`, why: `${it.incorrect.length} pair${it.incorrect.length > 1 ? "s" : ""} answered incorrectly${top && !top.answer.startsWith("(") ? `, most often “${top.answer}”` : ""}. Right answer: ${it.item.correctAnswer}.${it.item.explain ? ` ${it.item.explain}` : ""}` });
    }
  }
  const incomplete = ins.items.flatMap((i) => [...i.partly, ...i.unclear]);
  if (incomplete.length) items.push({ tone: "amber", title: "Follow up on incomplete understanding", why: `Written answers you marked partly understood or unclear: ${[...new Set(incomplete)].map(name).join(", ")}.` });
  const review = ins.items.reduce((n, i) => n + i.awaitingReview.length, 0);
  if (review) items.push({ tone: "sky", title: `Read ${review} written answer${review > 1 ? "s" : ""}`, why: "They are waiting for your review. Mark each as understood, partly understood, or unclear." });
  const unans = [...new Set(ins.items.flatMap((i) => i.unanswered))];
  if (unans.length) items.push({ tone: "grey", title: "Unanswered questions", why: `${unans.map(name).join(", ")} reached a question without sending an answer. Check whether they ran out of time or were stuck.` });
  // Only activities the class has started: the next session's are not "unfinished".
  const started = new Set(ins.prog.map((p) => p.activityId));
  const unfinished = ins.flow.filter((a) => a.mode !== "teacher" && started.has(a.id)).map((a) => ({ a, n: ins.perLearner.filter((x) => x.learner.current && x.started && !ins.prog.some((p) => p.studentId === x.learner.id && p.activityId === a.id && (p.status === "completed" || p.status === "skipped"))).length })).filter((x) => x.n >= Math.max(2, current / 4));
  if (unfinished.length) items.push({ tone: "grey", title: "Activities many pairs didn't finish", why: unfinished.map((x) => `${x.a.title} (${x.n} pairs)`).join(", ") + "." });
  const next = d.sessions.filter((s) => s.classId === k.id && s.date > TODAY && s.status === "planned").sort((a, b) => a.date.localeCompare(b.date))[0];
  const save = () => {
    const nl = next ? d.lessons.find((l) => l.id === next.lessonId) : undefined;
    upUpdate((dd) => { dd.prepNotes.unshift({ id: newId("prep"), teacherId: k.teacherId, lessonId: nl?.id ?? ins.lesson.id, classId: k.id, title: `Focus from ${ins.lesson.title} (Grade ${k.grade}${k.section})`, items: items.map((x) => `${x.title}. ${x.why}`), date: TODAY }); });
    notify("Saved to the lesson preparation notes", nl ? `It appears when preparing “${nl.title}”.` : undefined);
  };
  const tone = { red: "border-s-red-500", amber: "border-s-amber-400", sky: "border-s-sky-400", grey: "border-s-slate-300" };
  return (
    <Panel title="From this lesson, go over again" icon={<CircleHelp />}
      action={items.length > 0 ? <Button size="sm" variant="secondary" onClick={save}><NotebookPen />Save to lesson prep</Button> : undefined}>
      {items.length ? <ul className="space-y-2">{items.map((x) => <li key={x.title} className={cn("rounded-lg border-s-4 bg-canvas/60 px-3 py-2", tone[x.tone])}><p className="text-[14px] font-semibold">{x.title}</p><p className="text-[13px] text-muted">{x.why}</p></li>)}</ul>
        : <p className="text-[13.5px] text-muted">Nothing stands out yet. When pairs answer the lesson's questions, misunderstandings show up here.</p>}
    </Panel>
  );
}

/* ================================================================== */
/* Pair board: create, change, split and re-form pairs; one-day changes for absences. */

export function PairBoard({ k, base = "/teach" }: { k: Klass; base?: "/teach" | "/trainer" }) {
  const d = useUpData();
  const persona = usePersona();
  const pairs = activePairs(d, k.id);
  const loose = unpairedStudents(d, k);
  const [sel, setSel] = React.useState<string | null>(null);
  const [todayOnly, setTodayOnly] = React.useState(false);
  const [history, setHistory] = React.useState(false);
  const today = d.sessions.find((s) => s.classId === k.id && s.date === TODAY);
  const absent = (id: string) => today?.attendance?.[id] === "A";
  const name = (id: string) => d.students.find((s) => s.id === id)?.name ?? id;
  const ended = d.pairs.filter((p) => p.classId === k.id && (p.endedAt || (p.onlyOn && p.onlyOn !== TODAY)));
  const move = (target: string | "alone") => {
    if (!sel) return;
    moveStudent(k.id, sel, target, todayOnly, persona.name);
    notify(todayOnly ? "Changed for today" : "Pairs updated", todayOnly ? "Regular pairs come back tomorrow." : "Work done before the change stays with the earlier pair.");
    setSel(null);
  };
  const regroup = (mix: boolean) => {
    if (!window.confirm(`${mix ? "Mix the whole class into new pairs" : "Pair the class in roster order"}? Earlier pairs keep the work they did.`)) return;
    let order = k.studentIds;
    if (mix) { order = [...k.studentIds]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    pairWholeClass(k.id, persona.name, order);
    notify("New pairs created");
  };
  const chip = (id: string) => (
    <button key={id} onClick={() => setSel(sel === id ? null : id)} aria-pressed={sel === id} title={absent(id) ? "Absent today" : "Select to move"}
      className={cn("inline-flex items-center gap-1.5 rounded-full py-0.5 pe-2.5 ps-0.5 text-[13px] ring-1 transition", sel === id ? "bg-cb-deep text-white ring-cb-deep" : absent(id) ? "bg-surface text-muted line-through ring-line" : "bg-surface ring-line hover:ring-cb-green")}>
      <Avatar name={name(id)} size={22} />{name(id)}
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[13px] text-muted">{pairs.length} pairs working {today ? "today" : "now"}.{today?.attendance ? " Absent students are crossed out." : ""} Tap a student, then tap the pair to move them to.</p>
        <span className="ms-auto flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => regroup(false)}><Users />Pair in roster order</Button>
          <Button size="sm" variant="ghost" onClick={() => regroup(true)}><Shuffle />Mix new pairs</Button>
        </span>
      </div>
      {sel && (
        <div className="sticky top-14 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-cb-deep bg-surface px-3 py-2 text-[13px] shadow-card lg:top-2">
          <span>Move <b>{name(sel)}</b> to a pair below, or</span>
          <Button size="sm" variant="secondary" onClick={() => move("alone")}><UserMinus />Work alone</Button>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={todayOnly} onChange={(e) => setTodayOnly(e.target.checked)} />Just for today</label>
          <button onClick={() => setSel(null)} className="ms-auto rounded p-1 text-muted hover:text-fg" aria-label="Cancel"><X className="size-4" /></button>
        </div>
      )}
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {pairs.map((p, i) => {
          const target = !!sel && !p.members.includes(sel);
          return (
            <li key={p.pair.id} onClick={target ? () => move(p.pair.id) : undefined} role={target ? "button" : undefined} tabIndex={target ? 0 : undefined} onKeyDown={target ? (e) => { if (e.key === "Enter") move(p.pair.id); } : undefined}
              className={cn("rounded-xl border p-2.5 transition", p.temp ? "border-amber-300 bg-amber-50/50" : "border-line bg-surface", target && "cursor-pointer hover:border-cb-impact hover:ring-2 hover:ring-cb-impact/30")}>
              <div className="mb-1.5 flex items-center gap-2 text-[12px] text-muted">
                <span className="font-mono font-semibold">Pair {i + 1}</span>
                {p.temp && <span className="rounded bg-amber-100 px-1.5 font-medium text-amber-900">Today only</span>}
                {p.members.some(absent) && <span className="text-amber-800">{p.members.every(absent) ? "All absent" : "Partner absent"}</span>}
                <span className="ms-auto flex gap-1">
                  <Link to={`${base}/pairs/${p.pair.id}`} onClick={(e) => e.stopPropagation()} className="rounded px-1.5 py-0.5 hover:bg-canvas hover:text-fg">Work</Link>
                  {(p.members.length > 1 || p.temp) && <button onClick={(e) => { e.stopPropagation(); if (window.confirm(p.temp ? "End this one-day arrangement?" : "Split this pair? Each student works alone; the pair's work is kept.")) { splitPair(p.pair.id, persona.name); notify(p.temp ? "Back to regular pairs" : "Pair split"); } }} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-canvas hover:text-fg"><Split className="size-3" />{p.temp ? "End" : "Split"}</button>}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>{p.members.map(chip)}</div>
            </li>
          );
        })}
      </ul>
      {loose.length > 0 && (
        <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/40 p-2.5">
          <p className="mb-1.5 text-[12.5px] font-medium text-amber-900"><AlertTriangle className="me-1 inline size-3.5" />Not in a pair ({loose.length})</p>
          <div className="flex flex-wrap gap-1.5">{loose.map(chip)}</div>
        </div>
      )}
      {ended.length > 0 && (
        <div>
          <button onClick={() => setHistory(!history)} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-fg"><History className="size-4" />Earlier pairs ({ended.length}){history ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5 rtl:rotate-180" />}</button>
          {history && <ul className="mt-2 space-y-1 text-[13px]">{ended.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2"><Link to={`${base}/pairs/${p.id}`} className="font-medium hover:underline">{joinNames(namesOf(d, p.studentIds))}</Link><span className="text-muted">{p.onlyOn ? `one day, ${fmtDate(p.onlyOn, "en")}` : `${fmtDate(p.from, "en")} – ${fmtDate(p.endedAt!, "en")}`}</span>{pairHasRecords(d, p.id) && <span className="text-[11.5px] text-subtle">work kept</span>}</li>
          ))}</ul>}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Pair profile: everything a pair did, across lessons. */

export function PairProfile({ base }: { base: "/teach" | "/trainer" }) {
  const { pairId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const pair = d.pairs.find((p) => p.id === pairId);
  const student = !isPairId(pairId) ? lk.student(pairId) : undefined;
  if (!pair && !student) return <Empty>Pair not found.</Empty>;
  const classId = pair?.classId ?? student!.classId;
  const k = lk.klass(classId)!;
  const members = pair?.studentIds ?? [pairId];
  // Lessons with work recorded, as the class receives them (published releases only).
  const lessonIds = [...new Set([...d.activityProgress.filter((p) => p.studentId === pairId).map((p) => p.lessonId), ...d.responses.filter((r) => r.learnerId === pairId).map((r) => r.lessonId)])].filter((lid) => !!classDelivery(d, classId, lid));
  const related = d.pairs.filter((p) => p.id !== pairId && p.classId === classId && p.studentIds.some((s) => members.includes(s)));
  const state = pair ? (pair.endedAt ? `Ended ${fmtDate(pair.endedAt, lang)}` : pair.onlyOn ? `One day only · ${fmtDate(pair.onlyOn, lang)}` : `Since ${fmtDate(pair.from, lang)}`) : "Working alone";
  return (
    <div>
      <Link to={`${base}/classes/${classId}`} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronRight className="size-4 rotate-180 rtl:rotate-0" />Grade {k.grade}{k.section}</Link>
      <PageTitle kicker={`Grade ${k.grade}${k.section} · ${state}`} title={joinNames(namesOf(d, members, true))} sub="Work done on a shared laptop belongs to the pair. The platform can't tell which of them answered." />
      <div className="mb-5 flex flex-wrap gap-2">
        {members.map((m) => base === "/teach"
          ? <Link key={m} to={`/teach/students/${m}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pe-3 ps-1 text-[13.5px] hover:border-cb-green"><Avatar name={lk.student(m)?.name ?? m} size={26} />{lk.student(m)?.name}</Link>
          : <span key={m} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pe-3 ps-1 text-[13.5px]"><Avatar name={lk.student(m)?.name ?? m} size={26} />{lk.student(m)?.name}</span>)}
      </div>
      {lessonIds.length === 0 && <Empty>No work recorded for this pair yet.</Empty>}
      <div className="space-y-4">
        {lessonIds.map((lid) => <PairLesson key={lid} learnerId={pairId} l={classDelivery(d, k.id, lid)!.lesson} base={base} />)}
      </div>
      {related.length > 0 && (
        <Panel title="Other pairs with these students" icon={<History />} className="mt-5">
          <ul className="space-y-1 text-[13.5px]">{related.map((p) => <li key={p.id}><Link to={`${base}/pairs/${p.id}`} className="font-medium hover:underline">{joinNames(namesOf(d, p.studentIds))}</Link> <span className="text-muted">· {p.endedAt ? `${fmtDate(p.from, lang)} – ${fmtDate(p.endedAt, lang)}` : p.onlyOn ? `one day, ${fmtDate(p.onlyOn, lang)}` : `current, since ${fmtDate(p.from, lang)}`}</span></li>)}</ul>
        </Panel>
      )}
    </div>
  );
}

/** `l`: the lesson as the class receives it (classDelivery). */
function PairLesson({ learnerId, l, base }: { learnerId: string; l: Lesson; base: string }) {
  const d = useUpData();
  const prog = d.activityProgress.filter((p) => p.studentId === learnerId && p.lessonId === l.id);
  const resp = d.responses.filter((r) => r.learnerId === learnerId && r.lessonId === l.id);
  const flow = (l.flow ?? []).filter((a) => a.kind !== "challenge");
  const done = flow.filter((a) => prog.some((p) => p.activityId === a.id && (p.status === "completed" || p.status === "skipped")));
  const items = lessonItems(l);
  const taps = resp.filter((r) => r.itemKey.startsWith(exitKey(0).slice(0, -1))).sort((a, b) => a.itemKey.localeCompare(b.itemKey));
  return (
    <Panel title={`L${l.number} · ${l.title}`} sub={`Version ${l.version} · ${done.length} of ${flow.length} activities done`} icon={<ClipboardCheck />}>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <ul className="space-y-1 text-[13px]">
          {flow.map((a) => {
            const p = prog.find((x) => x.activityId === a.id);
            const ok = p?.status === "completed" || p?.status === "skipped";
            return <li key={a.id} className="flex items-center gap-2">{ok ? <CheckCircle2 className="size-4 text-cb-impact" /> : p?.status === "needs_help" ? <Hand className="size-4 text-amber-600" /> : p ? <HelpCircle className="size-4 text-sky-600" /> : <span className="mx-[3px] size-2.5 rounded-full bg-line" />}<span className={cn(!p && "text-muted")}>{a.title}</span>{p?.status === "needs_help" && <span className="text-[11.5px] text-amber-800">needs help</span>}{p?.assisted && p.status !== "needs_help" && <span className="text-[11.5px] text-muted">used help</span>}</li>;
          })}
        </ul>
        <div className="space-y-2">
          <p className="kicker text-muted">Answers</p>
          {items.map((it) => {
            // The answer in the class's version; an answer given in an earlier version still shows, marked with it.
            const r = resp.find((x) => x.itemKey === it.key && x.version === l.version) ?? resp.find((x) => x.itemKey === it.key);
            return <div key={it.key} className="rounded-lg border border-line px-2.5 py-2">{r ? <ResponseRow r={r} base={base} showQuestion /> : <><p className="text-[12px] text-muted">{it.question}</p><p className="text-[13px] text-subtle">{prog.some((p) => p.activityId === it.activityId) ? "Unanswered" : "Not reached yet"}</p></>}</div>;
          })}
          {!items.length && <p className="text-[13px] text-muted">This lesson has no questions on student screens.</p>}
          {taps.length > 0 && <p className="text-[13px]"><span className="text-muted">How they felt:</span> {taps.map((r) => `${l.sessions > 1 ? `session ${r.itemKey.slice(exitKey(0).length - 1)}, ` : ""}${r.answer}`).join(" · ")}</p>}
        </div>
      </div>
    </Panel>
  );
}

/** For student profiles: the student's current pair. */
export function StudentPairLine({ studentId, base }: { studentId: string; base: string }) {
  const d = useUpData();
  const s = d.students.find((x) => x.id === studentId);
  if (!s) return null;
  const p = activePairs(d, s.classId).find((x) => x.members.includes(studentId));
  if (!p) return <p className="text-[13px] text-muted">Not in a pair at the moment.</p>;
  const partners = p.members.filter((m) => m !== studentId);
  return <p className="text-[13.5px]"><Users className="me-1 inline size-4 text-muted" />{partners.length ? <>Works with {joinNames(namesOf(d, partners, true))}</> : "Works alone"}{p.temp ? " today" : ""}. <Link to={`${base}/pairs/${p.pair.id}`} className="font-medium text-cb-impact hover:underline">See the pair's work</Link></p>;
}
