/* The learner experience for “How the web works”: goals → learn → explore → practise → check → feedback.
   Used by the Student Portal (saves the attempt) and as a read-only preview for staff. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowDown, ArrowUp, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Clock, Compass, GripVertical, Lightbulb, ListChecks, RotateCcw, Sparkles, Target, Trophy, XCircle } from "lucide-react";
import type { LessonAttempt } from "@/data/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { saveAttempt } from "@/store/lmsActions";
import { nowIso } from "@/store/demoStore";
import { cn } from "@/lib/utils";
import { CONCEPT_LABEL, EXPLAIN, OBJECTIVES, QUESTIONS, SCENARIOS, STEPS, WEB_LESSON_KEY, understanding, type Concept, type ScenarioId } from "@/lib/webLesson";
import { ExploreSim, JourneyDiagram } from "./JourneySim";

const SECTIONS = [
  { id: "goals", label: "Goals", icon: Target },
  { id: "learn", label: "Learn", icon: BookOpen },
  { id: "explore", label: "Explore", icon: Compass },
  { id: "practise", label: "Practise", icon: ListChecks },
  { id: "check", label: "Check", icon: Lightbulb },
  { id: "feedback", label: "Your feedback", icon: Trophy },
] as const;

const REVIEW_SECTION: Record<Concept, number> = { url: 2, dns: 1, http: 2, render: 1 };

export function WebLesson({ learnerId, preview, assignmentDue, onExit, resume }: { learnerId?: string; preview?: boolean; assignmentDue?: string; onExit?: () => void; resume?: LessonAttempt }) {
  const finished = !!resume?.completedAt;
  const startAt = finished ? 5 : resume?.section ?? 0;
  const savedOrder = resume?.orderIds?.map((id) => STEPS.find((s) => s.id === id)!).filter(Boolean);
  const [sec, setSec] = useState(startAt);
  const [visited, setVisited] = useState(startAt);
  const [scenarios, setScenarios] = useState<ScenarioId[]>((resume?.scenarios ?? []) as ScenarioId[]);
  const [steps, setSteps] = useState(resume?.exploredSteps ?? 0);
  const [order, setOrder] = useState(() => (savedOrder?.length === 5 ? savedOrder : [STEPS[3], STEPS[0], STEPS[4], STEPS[1], STEPS[2]]));
  const [checked, setChecked] = useState(!!savedOrder && savedOrder.every((s, i) => s.id === STEPS[i].id) && (resume?.orderTries ?? 0) > 0);
  const [orderTries, setOrderTries] = useState(resume?.orderTries ?? 0);
  const [orderFirst, setOrderFirst] = useState<boolean | undefined>(resume?.orderCorrectFirstTry);
  const [answers, setAnswers] = useState<LessonAttempt["answers"]>(resume?.answers ?? {});
  const [qi, setQi] = useState(finished ? 0 : Math.min(resume?.questionIndex ?? 0, QUESTIONS.length - 1));
  const [completedAt, setCompletedAt] = useState(resume?.completedAt);
  const [welcome, setWelcome] = useState(!!resume && !preview);
  /** First-completion results are what teachers see; retaking the checks afterwards is practice only. */
  const firstResults = useRef(finished ? resume!.answers : undefined);
  const [picked, setPicked] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [hints, setHints] = useState(resume?.hintsUsed ?? 0);
  const [learnFocus, setLearnFocus] = useState(0);
  const [startedAt] = useState(() => resume?.startedAt ?? nowIso());

  // Progress is saved as the learner goes, so they can close the page and resume where they stopped.
  useEffect(() => {
    if (preview || !learnerId || (visited === 0 && !resume)) return;
    saveAttempt({ learnerId, lessonKey: WEB_LESSON_KEY, startedAt, completedAt, exploredSteps: steps, orderTries, orderCorrectFirstTry: orderFirst, answers: firstResults.current ?? answers, hintsUsed: hints, section: sec, scenarios, orderIds: order.map((s) => s.id), questionIndex: qi });
  }, [preview, learnerId, resume, startedAt, completedAt, steps, orderTries, orderFirst, answers, hints, sec, visited, scenarios, order, qi]);

  const goto = (i: number) => { setSec(i); setVisited((v) => Math.max(v, i)); setWelcome(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const startOver = () => { setSec(0); setVisited(0); setScenarios([]); setSteps(0); setOrder([STEPS[3], STEPS[0], STEPS[4], STEPS[1], STEPS[2]]); setChecked(false); setOrderTries(0); setOrderFirst(undefined); setAnswers({}); setQi(0); setPicked(null); setTries(0); setHint(null); setHints(0); setWelcome(false); };
  const onScenario = useCallback((s: ScenarioId) => setScenarios((x) => (x.includes(s) ? x : [...x, s])), []);
  const onStep = useCallback((n: number) => setSteps((x) => Math.max(x, n)), []);
  const pct = Math.round((visited / (SECTIONS.length - 1)) * 100);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge tone="fb">Web Development · Module 1</Badge><Badge tone="outline"><Clock className="size-3" /> 60 min with your class · about 20 min on your own</Badge>
        {preview ? <Badge tone="warning">Preview: answers are not saved</Badge> : learnerId && <Badge tone="success" dot>Progress saved automatically</Badge>}
        <span className="ml-auto flex items-center gap-2 text-[12px] text-muted">{pct}% through<Progress value={pct} className="w-28" tone="success" /></span>
      </div>
      {welcome && resume && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-[13.5px]">
          <span className="flex-1">{finished ? "You completed this lesson. Your results are saved: review any step, or retake the checks for practice." : `Welcome back. You stopped at “${SECTIONS[startAt].label}”, and everything you did so far is saved.`}</span>
          {!finished && <Button size="sm" variant="ghost" onClick={startOver}><RotateCcw /> Start over</Button>}
          <Button size="sm" variant="secondary" onClick={() => setWelcome(false)}>{finished ? "OK" : "Continue"}</Button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-[210px_1fr]">
        <nav aria-label="Lesson steps" className="lg:sticky lg:top-20 lg:self-start">
          <ol className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1">
            {SECTIONS.map((s, i) => {
              const done = i < visited || (i === 5 && visited === 5);
              const can = i <= visited;
              return (
                <li key={s.id} className="shrink-0">
                  <button disabled={!can} onClick={() => goto(i)} aria-current={sec === i ? "step" : undefined}
                    className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition", sec === i ? "bg-fb-50 text-fb" : can ? "text-fg hover:bg-canvas" : "text-subtle")}>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px]", sec === i ? "bg-fb text-white" : done ? "bg-emerald-100 text-emerald-700" : "bg-canvas text-muted")}>{done && sec !== i ? <Check className="size-3.5" /> : i + 1}</span>
                    {s.label}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 hidden rounded-xl border border-ai-200 bg-ai-50/60 p-3 text-[12px] lg:block">
            <p className="flex items-center gap-1.5 font-semibold text-ai-700"><Sparkles className="size-3.5" /> Learning Assistant</p>
            <p className="mt-1 text-muted">Stuck? Use “Give me a hint” in the checks. It nudges you; it never gives the answer. (Simulated AI)</p>
          </div>
        </nav>

        <Card className="min-w-0 p-5 sm:p-6">
          {sec === 0 && (
            <section className="space-y-5">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wide text-fb">Interactive lesson</p>
                <h2 className="mt-1 text-[26px] font-semibold leading-tight">What happens when you open a website?</h2>
                <p className="mt-2 max-w-2xl text-[14.5px] text-muted">It takes about one second. In that second, at least three computers have a short conversation. Today you’ll follow that conversation step by step, break it on purpose, and fix your own mental model.</p>
              </div>
              <div>
                <p className="text-[13px] font-semibold">By the end, you can…</p>
                <ul className="mt-2 grid gap-2 md:grid-cols-3">{OBJECTIVES.map((o, i) => <li key={o} className="flex gap-2.5 rounded-xl border border-line p-3 text-[13.5px]"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-fb-50 text-[12px] font-semibold text-fb">{i + 1}</span>{o}</li>)}</ul>
              </div>
              <div className="rounded-xl bg-canvas p-4 text-[13.5px]"><p className="font-medium">Think first</p><p className="mt-1 text-muted">Remember the last website you opened. Where do you think the page came from? Keep your guess in mind; you’ll check it in a few minutes.</p></div>
              <div className="flex flex-wrap gap-2"><Button size="lg" className="bg-fb hover:bg-fb/90" onClick={() => goto(1)}>Start the lesson <ChevronRight /></Button>{onExit && <Button size="lg" variant="ghost" onClick={onExit}>Back to my course</Button>}</div>
            </section>
          )}

          {sec === 1 && (
            <section className="space-y-5">
              <Header n={2} title="Meet the three helpers" sub="Every web page you open needs these three. Select a card to see where it sits in the diagram." />
              <div className="grid gap-3 md:grid-cols-3">
                {EXPLAIN.map((e, i) => (
                  <button key={e.actor} onClick={() => setLearnFocus(i)} className={cn("rounded-xl border p-4 text-left transition", learnFocus === i ? "border-fb/40 bg-fb-50/60 ring-1 ring-fb/20" : "border-line hover:border-line-strong")}>
                    <p className="font-semibold">{e.title}</p>
                    <p className="mt-1 text-[13.5px] text-muted">{e.body}</p>
                    <p className="mt-2 text-[12.5px] text-fg"><span className="font-medium">Think of it… </span>{e.analogy.toLowerCase()}</p>
                  </button>
                ))}
              </div>
              <JourneyDiagram active={EXPLAIN[learnFocus].actor} />
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900"><b>Watch out:</b> many people think DNS stores websites. It doesn’t: it only knows which number belongs to which name.</div>
              <Nav back={() => goto(0)} next={() => goto(2)} nextLabel="Explore it yourself" />
            </section>
          )}

          {sec === 2 && (
            <section className="space-y-5">
              <Header n={3} title="Send a real request (simulated)" sub="Follow the journey step by step. Then break it on purpose: what happens with a removed page, or a typo in the name?" />
              <ExploreSim onScenarioDone={onScenario} onStep={onStep} />
              <div className="rounded-xl border border-line p-3">
                <p className="text-[13px] font-semibold">Your exploration goals</p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-3">{SCENARIOS.map((s) => { const ok = scenarios.includes(s.id); return <li key={s.id} className={cn("flex items-start gap-2 rounded-lg px-2.5 py-2 text-[12.5px]", ok ? "bg-emerald-50 text-emerald-900" : "bg-canvas text-muted")}>{ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 size-4 shrink-0" />}<span><b className="font-medium">{s.label}</b><span className="block">{ok ? s.outcome : "Not tried yet"}</span></span></li>; })}</ul>
              </div>
              <Nav back={() => goto(1)} next={() => goto(3)} nextLabel="Practise the order" disabled={!scenarios.includes("ok")} note={!scenarios.includes("ok") ? "Complete one full journey to continue." : scenarios.length < 3 ? "Tip: try all three before moving on." : undefined} />
            </section>
          )}

          {sec === 3 && (
            <section className="space-y-5">
              <Header n={4} title="Put the journey in order" sub="Drag the steps into the right order (or use the arrows), then check. You can try as many times as you like." />
              <OrderActivity order={order} setOrder={(o) => { setOrder(o); setChecked(false); }} checked={checked} />
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => { const ok = order.every((s, i) => s.id === STEPS[i].id); setChecked(true); setOrderTries((t) => t + 1); if (orderFirst === undefined) setOrderFirst(ok); }}><Check /> Check my order</Button>
                <Button variant="ghost" onClick={() => { setOrder([STEPS[3], STEPS[0], STEPS[4], STEPS[1], STEPS[2]]); setChecked(false); }}><RotateCcw /> Shuffle back</Button>
                {checked && (order.every((s, i) => s.id === STEPS[i].id)
                  ? <Badge tone="success" dot>All correct{orderTries === 1 ? " on your first try" : ""}: you traced a full web request</Badge>
                  : <Badge tone="warning" dot>{order.filter((s, i) => s.id === STEPS[i].id).length} of 5 in place. Hint: a name must become a number before anything is sent.</Badge>)}
              </div>
              <Nav back={() => goto(2)} next={() => goto(4)} nextLabel="Check your understanding" disabled={!(checked && order.every((s, i) => s.id === STEPS[i].id))} />
            </section>
          )}

          {sec === 4 && (() => {
            const q = QUESTIONS[qi];
            const opt = picked !== null ? q.options[picked] : undefined;
            const done = !!answers[q.id] && (opt?.correct || tries >= 2);
            const choose = (i: number) => {
              if (done) return;
              setPicked(i);
              const t = tries + 1; setTries(t);
              const correct = !!q.options[i].correct;
              if (t === 1) setAnswers((a) => ({ ...a, [q.id]: { correct, tries: 1 } }));
              else setAnswers((a) => ({ ...a, [q.id]: { correct: a[q.id]?.correct ?? false, tries: t } }));
            };
            const nextQ = () => { setPicked(null); setTries(0); setHint(null); if (qi < QUESTIONS.length - 1) setQi(qi + 1); else { if (!completedAt) { firstResults.current = answers; setCompletedAt(nowIso()); } goto(5); } };
            return (
              <section className="space-y-5">
                <Header n={5} title={`Question ${qi + 1} of ${QUESTIONS.length}`} sub="Read the explanation after each answer, even when you’re right. You get a second try." />
                <div className="flex gap-1.5">{QUESTIONS.map((x, i) => <span key={x.id} className={cn("h-1.5 flex-1 rounded-full", i < qi ? (answers[x.id]?.correct ? "bg-emerald-500" : "bg-amber-400") : i === qi ? "bg-fb" : "bg-line")} />)}</div>
                <p className="text-[17px] font-semibold">{q.text}</p>
                <div className="space-y-2">
                  {q.options.map((o, i) => {
                    const sel = picked === i;
                    return (
                      <button key={o.text} onClick={() => choose(i)} disabled={done || (sel && !o.correct)}
                        className={cn("flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-[14px] transition", sel ? (o.correct ? "border-emerald-300 bg-emerald-50" : "border-red-200 bg-red-50") : done && o.correct ? "border-emerald-300 bg-emerald-50/60" : "border-line hover:border-fb/40 hover:bg-fb-50/40")}>
                        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold", sel ? (o.correct ? "border-emerald-500 bg-emerald-500 text-white" : "border-red-400 bg-red-400 text-white") : "border-line-strong text-muted")}>{sel ? (o.correct ? <Check className="size-3.5" /> : <XCircle className="size-3.5" />) : String.fromCharCode(65 + i)}</span>
                        <span className="flex-1">{o.text}{(sel || (done && o.correct)) && <span className={cn("mt-1 block text-[13px]", o.correct ? "text-emerald-800" : "text-red-800")}>{o.why}</span>}</span>
                      </button>
                    );
                  })}
                </div>
                {hint && <div className="flex gap-2 rounded-xl border border-ai-200 bg-ai-50 p-3 text-[13px]"><Sparkles className="mt-0.5 size-4 shrink-0 text-ai-600" /><span><b className="text-ai-700">Hint (Learning Assistant, simulated): </b>{hint}</span></div>}
                <div className="flex flex-wrap items-center gap-2">
                  {!done && !hint && <Button variant="ai" size="sm" onClick={() => { setHint(q.hint); setHints((h) => h + 1); }}><Sparkles /> Give me a hint</Button>}
                  {picked !== null && !q.options[picked].correct && !done && <span className="text-[13px] text-muted">Not quite. Read why, then try another answer.</span>}
                  {done && <Button className="ml-auto" onClick={nextQ}>{qi < QUESTIONS.length - 1 ? "Next question" : "See my feedback"} <ChevronRight /></Button>}
                </div>
              </section>
            );
          })()}

          {sec === 5 && <Feedback answers={answers} orderFirst={orderFirst} scenarios={scenarios} hints={hints} preview={preview} assignmentDue={assignmentDue} review={(i) => goto(i)} restart={() => { setAnswers({}); setQi(0); setPicked(null); setTries(0); setHint(null); goto(4); }} />}
        </Card>
      </div>
    </div>
  );
}

function Header({ n, title, sub }: { n: number; title: string; sub: string }) {
  return <div><p className="text-[12px] font-semibold uppercase tracking-wide text-fb">Step {n} of 6</p><h2 className="mt-1 text-[21px] font-semibold leading-tight">{title}</h2><p className="mt-1 text-[14px] text-muted">{sub}</p></div>;
}

function Nav({ back, next, nextLabel, disabled, note }: { back: () => void; next: () => void; nextLabel: string; disabled?: boolean; note?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <Button variant="ghost" onClick={back}><ChevronLeft /> Back</Button>
      {note && <span className="text-[12.5px] text-muted">{note}</span>}
      <Button className="ml-auto bg-fb hover:bg-fb/90" disabled={disabled} onClick={next}>{nextLabel} <ChevronRight /></Button>
    </div>
  );
}

function OrderActivity({ order, setOrder, checked }: { order: typeof STEPS; setOrder: (o: typeof STEPS) => void; checked: boolean }) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const move = (from: number, to: number) => { if (to < 0 || to >= order.length || from === to) return; const o = [...order]; const [x] = o.splice(from, 1); o.splice(to, 0, x); setOrder(o); };
  const allRight = checked && order.every((s, i) => s.id === STEPS[i].id);
  return (
    <ol className="space-y-2">
      {order.map((s, i) => {
        const ok = checked && s.id === STEPS[i].id;
        return (
          <li key={s.id} draggable onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setDrag(null); setOver(null); }}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); setOver(null); }}
            className={cn("flex cursor-grab items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 text-[14px] shadow-card transition active:cursor-grabbing", checked ? (ok ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50") : "border-line", drag === i && "opacity-40", over === i && drag !== null && drag !== i && "border-fb ring-2 ring-fb/20")}>
            <GripVertical className="size-4 shrink-0 text-subtle" aria-hidden />
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-canvas text-[12px] font-semibold">{i + 1}</span>
            <span className="flex-1">{s.short}{allRight && <span className="block text-[12.5px] text-emerald-800">{s.detail}</span>}</span>
            <span className="flex flex-col sm:flex-row">
              <button aria-label={`Move “${s.short}” up`} onClick={() => move(i, i - 1)} disabled={i === 0} className="rounded p-1.5 text-muted hover:bg-canvas disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button aria-label={`Move “${s.short}” down`} onClick={() => move(i, i + 1)} disabled={i === order.length - 1} className="rounded p-1.5 text-muted hover:bg-canvas disabled:opacity-30"><ArrowDown className="size-4" /></button>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Feedback({ answers, orderFirst, scenarios, hints, preview, assignmentDue, review, restart }: { answers: LessonAttempt["answers"]; orderFirst?: boolean; scenarios: ScenarioId[]; hints: number; preview?: boolean; assignmentDue?: string; review: (i: number) => void; restart: () => void }) {
  const u = useMemo(() => understanding(answers, orderFirst), [answers, orderFirst]);
  const firstTry = Object.values(answers).filter((a) => a.correct).length;
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start gap-4">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Trophy className="size-6" /></span>
        <div className="flex-1"><h2 className="text-[22px] font-semibold">Lesson complete</h2><p className="text-[14px] text-muted">{firstTry} of {QUESTIONS.length} checks right first time · {scenarios.length} of 3 scenarios explored · {hints} hint{hints === 1 ? "" : "s"} used. This is feedback, not a grade.</p></div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-800"><CheckCircle2 className="size-4" /> What you understood</p>
          {u.understood.length ? <ul className="mt-2 space-y-1.5 text-[13.5px]">{u.understood.map((c) => <li key={c}>{CONCEPT_LABEL[c]}</li>)}</ul> : <p className="mt-2 text-[13px] text-muted">Keep going: every idea is still in progress.</p>}
          {orderFirst && <p className="mt-2 text-[13px]">You ordered the full journey correctly on your first try.</p>}
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-amber-900"><Lightbulb className="size-4" /> Needs a bit more practice</p>
          {u.practice.length || u.orderNeedsPractice ? (
            <ul className="mt-2 space-y-2 text-[13.5px]">
              {u.practice.map((c) => <li key={c} className="flex flex-wrap items-center gap-2"><span className="flex-1">{CONCEPT_LABEL[c]}</span><Button size="sm" variant="secondary" onClick={() => review(REVIEW_SECTION[c])}>Review</Button></li>)}
              {u.orderNeedsPractice && <li className="flex flex-wrap items-center gap-2"><span className="flex-1">The order of the steps (it took more than one try)</span><Button size="sm" variant="secondary" onClick={() => review(2)}>Replay the journey</Button></li>}
            </ul>
          ) : <p className="mt-2 text-[13px] text-muted">Nothing flagged. Try the challenge below.</p>}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-line p-4"><p className="text-[13px] font-semibold">Next: assignment</p><p className="mt-1 text-[13.5px]">“Trace a web request”: open any website, then write the five steps for that site in your own words.{assignmentDue ? ` Due ${assignmentDue}.` : ""}</p>{!preview && <Button asChild size="sm" className="mt-3"><Link to="/student/assignments">Open the assignment</Link></Button>}</div>
        <div className="rounded-xl border border-line p-4"><p className="text-[13px] font-semibold">Challenge (optional)</p><p className="mt-1 text-[13.5px] text-muted">Open your browser’s developer tools, choose the Network tab and reload a page. Find a request with status 200, and see if any have a different code.</p></div>
      </div>
      <p className="text-[12.5px] text-muted">Your trainer sees that you completed the lesson and which ideas need more practice, so they can help in the next session. {preview ? "(Preview: nothing was saved.)" : ""}</p>
      <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={restart}><RotateCcw /> Retake the checks</Button></div>
    </section>
  );
}
