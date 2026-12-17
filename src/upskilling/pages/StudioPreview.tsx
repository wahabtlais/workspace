import * as React from "react";
import { Check, Eye, ListChecks, PartyPopper, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityProgress, FlowActivity, Lesson } from "../types";
import { ActivityView, leftToDo, lessonComplete, type AnswerApi } from "../learn/project/ProjectLesson";
import { BeatStrip, ExitTap, PlayerFooter, TapFooter } from "../learn/project/guide";
import { beatOf } from "../phases";
import { endsSession, exitItem } from "../wrapup";
import { Btn, Feedback } from "../learn/kit";
import { FORMAT_DEFS } from "../activityFormats";

/* Student preview in the Lesson Studio. It plays the working draft with the Student Portal's own activity
   renderer (ActivityView), so what the Curriculum Manager tries here is what students get: the same wording,
   screens, formats, feedback, hints and "done when" lines. Differences, on purpose: answers and progress stay
   in this preview (nothing is recorded for any class), the draft is shown rather than a published release, and
   "Call my teacher" only says what would happen. External tools (MakeCode, Scratch) open for real; the preview can
   no more see inside them than the Student Portal can. */

type Status = ActivityProgress["status"];

export function LessonPreview({ l, startAt, override, onClose }: {
  l: Lesson;
  /** Open at this activity (preview one activity, then carry on through the lesson if wanted). */
  startAt?: string;
  /** The activity being edited, with its unsaved changes. */
  override?: FlowActivity;
  onClose: (activityId?: string) => void;
}) {
  const flow = React.useMemo(() => (l.flow ?? []).map((a) => (override && a.id === override.id ? override : a)), [l.flow, override]);
  const c = l.student.en;
  const [at, setAt] = React.useState(() => flow.find((a) => a.id === startAt)?.id ?? flow[0]?.id);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [checked, setChecked] = React.useState<Record<string, string[]>>({});
  const [status, setStatus] = React.useState<Record<string, Status>>({});
  const [hand, setHand] = React.useState(false);
  const [parts, setParts] = React.useState(false);
  const [end, setEnd] = React.useState(false);
  const [tap, setTap] = React.useState(false);
  const [more, setMore] = React.useState(0);
  const ref = React.useRef<HTMLDivElement>(null);
  const main = React.useRef<HTMLDivElement>(null);
  const i = flow.findIndex((a) => a.id === at);
  const a = flow[i];

  React.useEffect(() => { ref.current?.focus(); }, []);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(at); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, at]);
  React.useEffect(() => { main.current?.scrollTo({ top: 0 }); setHand(false); }, [at, end, tap]);

  const api: AnswerApi = React.useMemo(() => ({ save: (item, answer) => setAnswers((x) => ({ ...x, [item.key]: answer })), saved: (key) => answers[key] }), [answers]);
  const prog = Object.fromEntries(Object.entries(status).map(([id, s]) => [id, { status: s } as ActivityProgress]));
  const finished = (id: string) => status[id] === "completed" || status[id] === "skipped";
  const restart = () => { setAnswers({}); setChecked({}); setStatus({}); setEnd(false); setTap(false); setAt(flow[0]?.id); };
  const go = (id: string) => { setEnd(false); setTap(false); setAt(id); setParts(false); };
  const leave = (s: Status) => {
    if (!a) return;
    setStatus((x) => ({ ...x, [a.id]: s }));
    if (endsSession(flow, i)) setTap(true); else setAt(flow[i + 1].id);
  };
  const tapItem = a && exitItem({ flow }, a.session ?? 1);
  const afterTap = () => { setTap(false); if (flow[i + 1]) setAt(flow[i + 1].id); else setEnd(true); };
  const story = l.sessions <= 1;
  const answered = flow.filter((x) => x.interaction && FORMAT_DEFS[x.interaction.type]?.item && answers[`int.${x.id}`] !== undefined).length;

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Student preview: ${l.title}`} className="fixed inset-0 z-[60] flex flex-col bg-[#f4fbf7] outline-none">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2 sm:px-5">
        <Eye className="size-4 text-cb-impact" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">Student preview · {l.title}</p>
          <p className="truncate text-[12px] text-muted">The working draft, as students will see it once published. Answers stay in this preview; nothing is recorded.</p>
        </div>
        <button onClick={() => setParts(!parts)} aria-expanded={parts} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium hover:bg-canvas lg:hidden"><ListChecks className="size-4" />All parts</button>
        <button onClick={restart} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium hover:bg-canvas"><RotateCcw className="size-4" />Start again</button>
        <button onClick={() => onClose(at)} className="inline-flex items-center gap-1.5 rounded-lg bg-cb-deep px-3 py-1.5 text-[13px] font-semibold text-white hover:opacity-90"><X className="size-4" />Back to editing</button>
      </header>
      {!c || !flow.length ? (
        <div className="m-auto max-w-md p-6 text-center text-[15px] text-muted">{!flow.length ? "This lesson has no activities yet. Add some in “Design the lesson”, then preview again." : "This lesson has no English student content, so the Student Portal can't show it."}</div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <nav aria-label="Lesson parts" className={cn("w-64 shrink-0 overflow-y-auto border-e border-line bg-surface p-3", parts ? "absolute inset-y-[57px] start-0 z-10 shadow-card" : "hidden lg:block")}>
            <p className="kicker mb-1 text-muted">{flow.length} parts</p>
            <ol className="space-y-0.5">
              {flow.map((x, k) => (
                <li key={x.id}>
                  <button onClick={() => go(x.id)} aria-current={x.id === at && !end ? "step" : undefined} className={cn("flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-start text-[13px]", x.id === at && !end ? "bg-cb-deep text-white" : "hover:bg-canvas")}>
                    <span className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold", finished(x.id) ? "bg-cb-mint text-cb-deep" : x.id === at && !end ? "bg-white/20" : "bg-canvas text-muted")}>{finished(x.id) ? <Check className="size-3" /> : k + 1}</span>
                    <span className="min-w-0"><span className="block truncate font-medium">{x.title || "Untitled activity"}</span><span className={cn("block truncate text-[11.5px]", x.id === at && !end ? "text-white/65" : "text-muted")}>{x.stage}{x.kind === "challenge" ? " · extra" : ""}</span></span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div ref={main} className="min-w-0 flex-1 overflow-y-auto">
            {end ? (
              <div className="mx-auto max-w-xl space-y-4 px-4 py-10 text-center">
                <PartyPopper className="mx-auto size-12 text-cb-impact" />
                <h2 className="text-[26px] font-bold">{lessonComplete(flow, prog) ? "Lesson complete" : "End of the lesson"}</h2>
                <p className="text-[15px] text-muted">{lessonComplete(flow, prog) ? "Every part is done (extra challenges can be skipped)." : `${flow.filter((x) => !finished(x.id) && x.kind !== "challenge").length} part(s) not marked done yet. Students see the same.`} {answered ? `${answered} answer${answered === 1 ? "" : "s"} given in this preview.` : ""}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Btn tone="line" size="sm" onClick={restart}><RotateCcw className="size-4" />Start again</Btn>
                  <Btn tone="primary" size="sm" onClick={() => onClose(at)}>Back to editing</Btn>
                </div>
              </div>
            ) : a && (
              <div className="mx-auto max-w-3xl space-y-5 px-4 pb-32 pt-5">
                {!story && <p className="text-[12.5px] text-muted">Session {a.session ?? 1} of {l.sessions}</p>}
                <BeatStrip items={story ? flow : flow.filter((x) => (x.session ?? 1) === (a.session ?? 1))} current={tap ? undefined : a.id} tap={{ now: tap, done: !!tapItem && answers[tapItem.key] !== undefined }} finished={finished} />
                {tap && tapItem ? <ExitTap about={story ? l.concepts.join(" · ") : l.sessionPlan.find((s) => s.n === (a.session ?? 1))?.title} saved={answers[tapItem.key]} onPick={(x) => api.save(tapItem, x)} /> : <>
                <ActivityView key={a.id} l={l} c={c} a={a} story={story} answers={api} preview onMore={setMore} checked={checked[a.id] ?? []}
                  onTick={(id) => setChecked((x) => { const cur = x[a.id] ?? []; return { ...x, [a.id]: cur.includes(id) ? cur.filter((y) => y !== id) : [...cur, id] }; })} />
                {hand && <Feedback tone="info" title="In class, the teacher would now see this pair's hand up.">The preview doesn't send it anywhere.</Feedback>}
                </>}
              </div>
            )}
          </div>
        </div>
      )}
      {a && !end && c && (
        <footer className="border-t border-line bg-white/95 backdrop-blur">
          {tap && tapItem ? <TapFooter label={flow[i + 1] ? `Finish Session ${a.session ?? 1}` : "Finish lesson"} answered={answers[tapItem.key] !== undefined} onBack={() => setTap(false)} onFinish={afterTap} /> : <PlayerFooter a={a} next={flow[i + 1]} left={{ ...leftToDo(l, a, checked[a.id] ?? [], api.saved), screens: more }} finished={finished(a.id)} finish={endsSession(flow, i) ? (beatOf(a, i) === "back" ? "One last thing" : "Next: Look back") : undefined}
            backDisabled={i === 0} onBack={() => go(flow[i - 1].id)} onNext={() => leave("completed")} onSkip={() => leave("skipped")} helpUp={hand} onHelp={() => setHand(!hand)} />}
        </footer>
      )}
    </div>
  );
}

/** One activity, as the Student Portal shows it, next to its editor. Same renderer and same in-preview answers as
    the full preview; it follows the editor's unsaved changes as they are typed. */
export function ActivityPreviewCard({ l, a }: { l: Lesson; a: FlowActivity }) {
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [checked, setChecked] = React.useState<string[]>([]);
  const api: AnswerApi = React.useMemo(() => ({ save: (item, answer) => setAnswers((x) => ({ ...x, [item.key]: answer })), saved: (key) => answers[key] }), [answers]);
  const c = l.student.en;
  if (!c) return <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">This lesson has no English student content, so the Student Portal can't show it.</p>;
  return (
    <div className="overflow-hidden rounded-[22px] border-[6px] border-[#2b2b33] bg-[#f4fbf7] shadow-card">
      <div className="max-h-[78vh] space-y-4 overflow-y-auto p-4">
        <ActivityView key={a.id} l={l} c={c} a={a} story={l.sessions <= 1} answers={api} preview checked={checked}
          onTick={(id) => setChecked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))} />
      </div>
      <p className="border-t border-line bg-surface px-3 py-1.5 text-[11.5px] text-muted">Try it here: answers stay in the preview.{Object.keys(answers).length ? <button onClick={() => { setAnswers({}); setChecked([]); }} className="ms-2 font-medium text-cb-impact hover:underline">Reset</button> : null}</p>
    </div>
  );
}
