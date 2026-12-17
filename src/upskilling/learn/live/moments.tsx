import * as React from "react";
import { ArrowRight, Check, Eye, Hand, Lightbulb, Plus, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Btn, Choice, Feedback, Heading, HelpRow, Lead } from "../kit";
import { DEMO_HL, IDEA_TESTS, changesOf, sandboxScript, type Blk, type Sandbox } from "./model";
import { BACKDROPS, BlockChip, CodeArea, PaletteHint, ScratchStage, ScriptView, type BlockEdit } from "./scratch";
import { liveDone, useLV, useLiveData, useLiveRec, useLiveSave, useLiveSession, useSandbox } from "./state";
import { momentContent, type BlockKey, type LiveQuestion as LiveQuestionContent, type LiveStep } from "./content";

/* The moments of the Dancing Ballerina lesson. Each one is short: one idea or one task.
   Text stays brief because the teacher explains out loud; the page supports, it doesn't replace.
   The words and questions are the lesson's curriculum content (content.ts) for the version the class is
   taught; answers are saved for the pair at the laptop. */

export interface LiveMomentProps { id: string }

const B = {
  flag: { op: "flag" } as Blk,
  move10: { op: "move", n: 10 } as Blk,
  move50: { op: "move", n: 50 } as Blk,
  next: { op: "next" } as Blk,
  wait: { op: "wait", s: 1 } as Blk,
  wait05: { op: "wait", s: 0.5 } as Blk,
  forever: { op: "forever", body: [] } as Blk,
  bounce: { op: "bounce" } as Blk,
};
const STEP_BLOCK: Record<BlockKey, Blk> = { flag: B.flag, move: B.move10, next: B.next, wait: B.wait, forever: B.forever };

/** Curriculum text: **bold** marks emphasis. */
export function Rich({ text }: { text?: string }) {
  if (!text) return null;
  return <>{text.split("**").map((t, i) => (i % 2 ? <b key={i}>{t}</b> : <React.Fragment key={i}>{t}</React.Fragment>))}</>;
}

/** The moment's curriculum content. */
function useMoment(id: string) {
  return momentContent(useLiveSession().content, id);
}

/* ================================================================== */
/* Building blocks                                                     */

/** Teacher-led explanation: the student steps through the teacher's points at their own pace, and can replay them. */
function DemoWalk({ id, points, outro }: { id: string; points: { text: React.ReactNode; hl?: number }[]; outro?: React.ReactNode }) {
  const lv = useLV();
  const [step] = useLiveData<number>(id, "step", 0);
  const show = (n: number) => lv.setData(id, { step: n, hl: points[n]?.hl ?? null });
  React.useEffect(() => { if (step === 0) lv.setData(id, { hl: points[0]?.hl ?? null }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = step >= points.length - 1;
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {points.slice(0, step + 1).map((p, i) => (
          <li key={i} className={cn("flex items-start gap-3 rounded-2xl px-4 py-3 text-[16.5px] leading-snug animate-pop-in", i === step ? "bg-white shadow-card ring-1 ring-line" : "bg-white/60 text-fg/75")}>
            <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold", i === step ? "bg-[#ff7a59] text-white" : "bg-[#ffe1d6] text-[#a63a1c]")}>{i + 1}</span>
            <span>{p.text}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        {!all && <Btn tone="line" size="sm" onClick={() => show(step + 1)}>Next point<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
        {all && step > 0 && <Btn tone="ghost" size="sm" onClick={() => show(0)}><RotateCcw className="size-4" />See it again</Btn>}
        <span className="text-[13px] text-muted">{step + 1} of {points.length}</span>
      </div>
      {all && outro && <div className="animate-fade-in">{outro}</div>}
    </div>
  );
}

export interface QOpt { label: React.ReactNode; art?: React.ReactNode; why?: string }

/** One-answer question: answer → feedback → hint → Try again / Show me. Never blocks moving on.
    Each answer before the question is solved is saved for the pair; Show me is help, not an answer. */
function LiveQuestion({ id, itemKey, prompt, options, answer, right, hint, after, cols = 1 }: {
  id: string; itemKey: string; prompt: React.ReactNode; options: QOpt[]; answer: number; right: React.ReactNode; hint?: string; after?: React.ReactNode; cols?: 1 | 3;
}) {
  const lv = useLV();
  const save = useLiveSave();
  const rec = useLiveRec(id);
  const [pick, setPick] = useLiveData<number | null>(id, "pick", null);
  const [shown, setShown] = useLiveData<boolean>(id, "shown", false);
  const solved = pick === answer || shown;
  const wrong = pick !== null && pick !== answer;
  const choose = (i: number) => {
    setPick(i);
    if (liveDone(rec) && solved) return;
    lv.attempt(id, i === answer);
    const label = options[i].label;
    save(itemKey, typeof label === "string" ? label.replace(/\*\*/g, "") : String(i + 1), { correct: i === answer });
  };
  const showMe = () => { lv.help(id, "showMe"); setShown(true); setPick(answer); lv.complete(id); };
  return (
    <div className="space-y-4">
      {typeof prompt === "string" ? <Heading><Rich text={prompt} /></Heading> : prompt}
      <div className={cn("grid gap-2.5", cols === 3 && "sm:grid-cols-3")}>
        {options.map((o, i) => (
          <Choice key={i} onClick={() => choose(i)} className={cn(o.art && "flex-wrap")}
            state={pick === i ? (i === answer ? "right" : "wrong") : wrong ? "idle" : solved && i !== answer ? "dim" : "idle"}>
            {o.art}{o.label && <span>{typeof o.label === "string" ? <Rich text={o.label} /> : o.label}</span>}
          </Choice>
        ))}
      </div>
      {pick === answer && <Feedback tone="right" title={shown ? "Here's the answer." : "Yes!"}>{right}</Feedback>}
      {wrong && (
        <div className="space-y-3">
          <Feedback tone="wrong" title="Not quite.">{options[pick!].why}</Feedback>
          <HelpRow hint={hint} onTryAgain={() => setPick(null)} onShowMe={showMe} />
        </div>
      )}
      {solved && after && <div className="animate-fade-in">{after}</div>}
    </div>
  );
}

/** A question from the curriculum content. */
function ContentQuestion({ id, q, prompt }: { id: string; q: LiveQuestionContent; prompt?: React.ReactNode }) {
  return (
    <LiveQuestion id={id} itemKey={`live.${id}`} prompt={prompt ?? q.prompt} options={q.options} answer={q.answer} hint={q.hint}
      right={<Rich text={q.explain} />} after={q.after ? <p className="text-[15px] text-muted"><Rich text={q.after} /></p> : undefined} />
  );
}

/** Code-along steps: tick each one when it's done in Scratch. Show me points to the block in Scratch's palette. */
function Steps({ id, steps }: { id: string; steps: LiveStep[] }) {
  const lv = useLV();
  const [ticks, setTicks] = useLiveData<number[]>(id, "ticks", []);
  const [showFor, setShowFor] = useLiveData<number | null>(id, "showFor", null);
  const cur = steps.findIndex((_, i) => !ticks.includes(i));
  const toggle = (i: number) => setTicks(ticks.includes(i) ? ticks.filter((x) => x !== i) : [...ticks, i]);
  const showMe = (i: number) => { lv.help(id, "showMe"); setShowFor(showFor === i ? null : i); };
  return (
    <div className="space-y-2.5">
      <ol className="space-y-2">
        {steps.map((s, i) => {
          const done = ticks.includes(i);
          const now = i === cur;
          const block = s.block ? STEP_BLOCK[s.block] : undefined;
          return (
            <li key={i} className={cn("rounded-2xl ring-1 transition", done ? "bg-cb-mint/35 ring-cb-green/40" : now ? "bg-white shadow-card ring-2 ring-cb-green" : "bg-white/70 ring-line")}>
              <div className="flex items-start gap-3 px-3.5 py-3">
                <button onClick={() => toggle(i)} aria-pressed={done} aria-label={done ? `Step ${i + 1} done. Untick` : `Tick step ${i + 1} when it's done`}
                  className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border-2 transition", done ? "border-cb-green bg-cb-green text-cb-deep" : "border-line-strong bg-white hover:border-cb-green")}>
                  {done ? <Check className="size-5" /> : <span className="text-[13px] font-bold text-muted">{i + 1}</span>}
                </button>
                <div className="min-w-0 flex-1 pt-1">
                  <p className={cn("text-[16px] leading-snug", done && "text-fg/70")}><Rich text={s.text} /></p>
                  {block && now && (
                    <button onClick={() => showMe(i)} className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-[13.5px] font-semibold text-cb-impact hover:bg-cb-mint/40">
                      <Eye className="size-4" />{showFor === i ? "Hide" : "Show me"}
                    </button>
                  )}
                </div>
              </div>
              {showFor === i && block && <div className="px-3.5 pb-3"><PaletteHint b={block} /></div>}
            </li>
          );
        })}
      </ol>
      {cur === -1 && <Feedback tone="right" title="All steps done!">Press <b>I've finished coding</b> when you're ready.</Feedback>}
    </div>
  );
}

const B_ = (b: Blk) => <BlockChip b={b} className="scale-[.92] origin-left" />;

/* ================================================================== */
/* Scene 1 · Meet the challenge                                         */

function TodayProject({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const learn = useLiveSession().content.learn;
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      <Lead><Rich text={c.lead} /></Lead>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="kicker mb-2 text-muted">Today you'll learn to</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {learn.map((l) => <li key={l} className="flex items-start gap-2 text-[15.5px]"><Sparkles className="mt-0.5 size-4 shrink-0 text-[#ff7a59]" />{l}</li>)}
        </ul>
      </div>
    </div>
  );
}

/** A question with no right answer: the choice is saved, never marked. */
function HowDance({ id }: LiveMomentProps) {
  const poll = useMoment(id).poll;
  const lv = useLV();
  const save = useLiveSave();
  const [pick, setPick] = useLiveData<number | null>(id, "pick", null);
  if (!poll) return null;
  return (
    <div className="space-y-4">
      <Heading><Rich text={poll.prompt} /></Heading>
      {poll.note && <p className="text-[15px] text-muted">{poll.note}</p>}
      <div className="grid gap-2.5">
        {poll.options.map((o, i) => <Choice key={i} state={pick === i ? "picked" : "idle"} onClick={() => { setPick(i); lv.complete(id); save(`live.${id}`, o.label); }}>{o.label}</Choice>)}
      </div>
      {pick !== null && poll.options[pick] && <Feedback tone="info" title="Nice thinking.">{poll.options[pick].reply}</Feedback>}
    </div>
  );
}

/** Heading, optional lead and code-along steps. */
function StepsMoment({ id }: LiveMomentProps) {
  const c = useMoment(id);
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      {c.lead && <Lead><Rich text={c.lead} /></Lead>}
      <Steps id={id} steps={c.steps ?? []} />
    </div>
  );
}

/* ================================================================== */
/* Scenes 2 and 3 · Start the dance, Make her move                      */

/** The teacher's demonstration, point by point. */
function DemoMoment({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const hl = DEMO_HL[id] ?? [];
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      <DemoWalk id={id} points={(c.points ?? []).map((t, i) => ({ text: <Rich text={t} />, hl: hl[i] }))}
        outro={c.outro ? <p className="text-[15px] text-muted"><Rich text={c.outro} /></p> : undefined} />
    </div>
  );
}

/** A prediction or check question. */
function QuestionMoment({ id }: LiveMomentProps) {
  const c = useMoment(id);
  if (!c.question) return null;
  return <ContentQuestion id={id} q={c.question}
    prompt={c.heading ? <div className="space-y-2"><Heading><Rich text={c.heading} /></Heading><p className="text-[16px] text-fg/85"><Rich text={c.question.prompt} /></p></div> : undefined} />;
}

/* ================================================================== */
/* Scene 4 · Create the animation                                       */

function Costumes({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const [costume] = useLiveData<number>(id, "costume", 0);
  const [flips] = useLiveData<number>(id, "flips", 0);
  const lv = useLV();
  const flip = () => lv.setData(id, { costume: (costume + 1) % 4, flips: flips + 1 });
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      <Lead><Rich text={c.lead} /></Lead>
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={flip} className="rounded-2xl bg-white p-2 ring-2 ring-line transition hover:-translate-y-0.5 hover:ring-[#9966FF] active:scale-[.98]">{B_(B.next)}<span className="sr-only">Show the next costume</span></button>
        <span className="text-[14.5px] text-muted">Tap the block to show the next costume.</span>
      </div>
      {flips >= 4 && c.done && <Feedback tone="right" title={c.done.title}>{c.done.text}</Feedback>}
    </div>
  );
}

/* ================================================================== */
/* Scene 5 · Keep dancing                                               */

function SpotPattern({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const lv = useLV();
  const rec = useLiveRec(id);
  const [reveal, setReveal] = useLiveData<boolean>(id, "reveal", false);
  const answered = rec.attempts > 0;
  if (!c.question) return null;
  const idea = c.reveal && (
    <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="flex items-center gap-2 text-[15px] font-bold"><Lightbulb className="size-5 text-amber-500" />{c.reveal.title}</p>
      <p className="text-[15.5px] leading-snug"><Rich text={c.reveal.text} /></p>
      <BlockChip b={{ op: "forever", body: [B.next, B.wait05] }} />
    </div>
  );
  return (
    <div className="space-y-4">
      <LiveQuestion id={id} itemKey={`live.${id}`} prompt={c.question.prompt} options={c.question.options} answer={c.question.answer} hint={c.question.hint}
        right={<Rich text={c.question.explain} />} after={idea} />
      {!answered && !reveal && idea && <Btn tone="ghost" size="sm" onClick={() => { setReveal(true); lv.help(id, "showMe"); }}><Eye className="size-4" />Show me the teacher's idea</Btn>}
      {!answered && reveal && idea}
    </div>
  );
}

/* ================================================================== */
/* Scene 6 · Your dance challenge                                       */

/** What the pair changed and tried, as saved for the teacher to read. */
function danceSummary(sb: Sandbox, tried: string[], own: string) {
  const parts: string[] = [];
  if (tried.length) parts.push(`Tried: ${tried.join("; ")}.`);
  const ch = changesOf(sb);
  if (ch.length) parts.push(`Changes: ${ch.join(", ")}.`);
  if (own.trim()) parts.push(`Own idea: ${own.trim()}`);
  return parts.join(" ");
}

function OwnDance({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const lv = useLV();
  const save = useLiveSave();
  const sb = useSandbox();
  const [hints, setHints] = useLiveData<string[]>(id, "hints", []);
  const [savedOwn, setSavedOwn] = useLiveData<string>(id, "own", "");
  const [own, setOwn] = React.useState(savedOwn);
  const ideas = (c.ideas ?? []).filter((i) => !i.off);
  const triedIdeas = ideas.filter((i) => IDEA_TESTS[i.id]?.(sb));
  const summary = danceSummary(sb, triedIdeas.map((i) => i.title), savedOwn);
  // The dance as the teacher reads it: saved whenever it changes.
  React.useEffect(() => { if (summary) save(`live.${id}`, summary); }, [summary]); // eslint-disable-line react-hooks/exhaustive-deps
  const commitOwn = () => { if (own !== savedOwn) setSavedOwn(own); };
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      <Lead><Rich text={c.lead} /></Lead>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {ideas.map((idea) => {
          const ok = !!IDEA_TESTS[idea.id]?.(sb);
          const open = hints.includes(idea.id);
          return (
            <li key={idea.id} className={cn("rounded-2xl p-3.5 ring-1 transition", ok ? "bg-[#ecf0ff] ring-[#9fb4f5]" : "bg-white ring-line")}>
              <p className="flex items-start gap-2 text-[15.5px] font-semibold">
                <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", ok ? "bg-[#5b7cfa] text-white" : "bg-black/[0.06]")}>{ok ? <Check className="size-3.5" /> : <Sparkles className="size-3 text-[#5b7cfa]" />}</span>
                <span className="flex-1">{idea.title}</span>
              </p>
              {ok && <p className="mt-1 ps-7 text-[13.5px] font-semibold text-[#2846a8]">You tried it!</p>}
              {!ok && !open && <button onClick={() => { setHints([...hints, idea.id]); lv.help(id, "hint"); }} className="mt-1 ms-7 inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-fg"><Lightbulb className="size-3.5" />Hint</button>}
              {!ok && open && <p className="mt-1.5 ps-7 text-[14px] leading-snug text-amber-950/90 animate-fade-in">{idea.hint}</p>}
            </li>
          );
        })}
      </ul>
      <label className="block">
        <span className="mb-1 block text-[14.5px] font-semibold">My own idea <span className="font-normal text-muted">(optional)</span></span>
        <input value={own} onChange={(e) => setOwn(e.target.value)} onBlur={commitOwn} onKeyDown={(e) => e.key === "Enter" && commitOwn()} placeholder="What else did you try in Scratch?" className="h-11 w-full rounded-xl border-2 border-line bg-white px-3 text-[15px] focus:border-[#5b7cfa] focus:outline-none" />
      </label>
      {triedIdeas.length > 0 && <p className="text-[14.5px] text-muted">You've tried {triedIdeas.length} {triedIdeas.length === 1 ? "idea" : "ideas"}. Keep going, or press <b>I've finished</b>.</p>}
    </div>
  );
}

function ShowDance({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const sb = useSandbox();
  const [share, setShare] = useLiveData<boolean>(id, "share", false);
  const [likes, setLikes] = useLiveData<string[]>(id, "likes", []);
  const [own] = useLiveData<string>("s6.1", "own", "");
  const changes = changesOf(sb);
  return (
    <div className="space-y-4">
      <Heading><Rich text={c.heading} /></Heading>
      <Lead><Rich text={c.lead} /></Lead>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="kicker mb-2 text-muted">What you changed</p>
        {changes.length || own ? (
          <ul className="space-y-1">{changes.map((ch) => <li key={ch} className="flex items-center gap-2 text-[15.5px]"><Check className="size-4 text-[#5b7cfa]" />{ch}</li>)}{own && <li className="flex items-center gap-2 text-[15.5px]"><Check className="size-4 text-[#5b7cfa]" />{own}</li>}</ul>
        ) : <p className="text-[15px] text-muted">You kept the class dance. That's fine too!</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Btn tone={share ? "soft" : "line"} onClick={() => setShare(!share)} aria-pressed={share}><Hand className="size-4" />{share ? "You'd like to show yours" : "I'd like to show mine"}</Btn>
        {share && <p className="text-[14px] text-muted animate-fade-in">Your teacher picks who shares. Put your hand up too!</p>}
      </div>
      <div>
        <p className="mb-2 text-[15px] font-semibold">What did you like in a friend's dance?</p>
        <div className="flex flex-wrap gap-2">
          {(c.likes ?? []).map((l) => { const on = likes.includes(l); return <button key={l} aria-pressed={on} onClick={() => setLikes(on ? likes.filter((x) => x !== l) : [...likes, l])} className={cn("rounded-full px-3.5 py-1.5 text-[14.5px] font-semibold ring-2 transition", on ? "bg-cb-deep text-white ring-cb-deep" : "bg-white ring-line hover:ring-cb-green")}>{l}</button>; })}
        </div>
      </div>
    </div>
  );
}

/** The blocks of the reflection question, in the order of its options. */
const REFLECT_BLOCKS: Blk[] = [B.flag, { op: "forever", body: [] }, B.next];

/** Self-ratings (kept for the teacher to read, never scored) and one check question. */
function Reflect({ id }: LiveMomentProps) {
  const c = useMoment(id);
  const save = useLiveSave();
  const r = c.reflect;
  const [rates, setRates] = useLiveData<Record<string, number>>(id, "rates", {});
  const [pick, setPick] = useLiveData<number | null>(id, "pick", null);
  if (!r) return null;
  const q = r.block;
  const rate = (statement: string, i: number) => {
    const next = { ...rates, [statement]: i };
    setRates(next);
    const given = r.can.filter((x) => next[x] !== undefined);
    save(`live.${id}.can`, given.map((x) => `${x}: ${r.scale[next[x]] ?? next[x]}`).join(" · "), { partial: given.length < r.can.length });
  };
  const choose = (i: number) => {
    const first = pick === null || pick !== q.answer;
    setPick(i);
    if (first) save(`live.${id}.block`, q.options[i]?.label ?? String(i + 1), { correct: i === q.answer });
  };
  return (
    <div className="space-y-5">
      <Heading><Rich text={c.heading} /></Heading>
      <ul className="space-y-2.5">
        {r.can.map((st) => (
          <li key={st} className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
            <p className="text-[15.5px] font-semibold">I can… {st.charAt(0).toLowerCase() + st.slice(1)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {r.scale.map((label, i) => <button key={i} aria-pressed={rates[st] === i} onClick={() => rate(st, i)} className={cn("rounded-full px-3.5 py-1.5 text-[14px] font-semibold ring-2 transition", rates[st] === i ? "bg-cb-deep text-white ring-cb-deep" : "bg-white ring-line hover:ring-cb-green")}>{label}</button>)}
            </div>
          </li>
        ))}
      </ul>
      <div className="space-y-2.5">
        <p className="text-[16px] font-semibold"><Rich text={q.prompt} /></p>
        <div className="flex flex-wrap gap-2.5">
          {REFLECT_BLOCKS.map((b, i) => (
            <button key={i} onClick={() => choose(i)} aria-pressed={pick === i} aria-label={q.options[i]?.label} className={cn("rounded-2xl bg-white p-2.5 ring-2 transition", pick === i ? (i === q.answer ? "ring-cb-green" : "ring-amber-400") : "ring-line hover:ring-cb-green")}>{B_(b)}</button>
          ))}
        </div>
        {pick === q.answer && <Feedback tone="right" title="Yes!"><Rich text={q.explain} /></Feedback>}
        {pick !== null && pick !== q.answer && <Feedback tone="wrong" title="Not quite.">{q.options[pick]?.why}</Feedback>}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Sandbox: the student's own dance                                     */

const ADDABLE: { key: keyof Sandbox; block: Blk; add: Partial<Sandbox> }[] = [
  { key: "move", block: { op: "move", n: 10 }, add: { move: 10 } },
  { key: "bounce", block: { op: "bounce" }, add: { bounce: true } },
  { key: "color", block: { op: "color", n: 25 }, add: { color: 25 } },
];

export function SandboxPanel({ readOnly }: { readOnly?: boolean }) {
  const sb = useSandbox();
  const lv = useLV();
  const set = (p: Partial<Sandbox>) => lv.setSandbox(p);
  const script = sandboxScript(sb);
  const edit: BlockEdit = {
    onNum: (b, v) => { if (b.op === "wait") set({ wait: v }); else if (b.op === "move") set({ move: v }); else if (b.op === "color") set({ color: v }); },
    onRemove: (b) => { if (b.op === "move") set({ move: null }); else if (b.op === "bounce") set({ bounce: false }); else if (b.op === "color") set({ color: null }); },
    removable: (b) => b.op === "move" || b.op === "bounce" || b.op === "color",
  };
  const missing = ADDABLE.filter((a) => (a.key === "bounce" ? !sb.bounce : sb[a.key] === null));
  return (
    <div className="space-y-3">
      <CodeArea role="experiment" sub={readOnly ? "Your dance so far." : undefined} aside={!readOnly && <button onClick={() => set({ wait: 0.5, move: null, bounce: false, color: null, backdrop: "plain" })} className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[12.5px] font-semibold text-muted hover:bg-white hover:text-fg"><RotateCcw className="size-3.5" />Undo all</button>}>
        <ScriptView script={script} edit={readOnly ? undefined : edit} showFresh={false} />
      </CodeArea>
      {!readOnly && (
        <div className="space-y-2.5 rounded-2xl bg-white p-3 ring-1 ring-line">
          {missing.length > 0 && (
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-muted">Add a block into the loop</p>
              <div className="flex flex-wrap gap-2">
                {missing.map((a) => (
                  <button key={a.key} onClick={() => set(a.add)} className="group inline-flex items-center gap-1 rounded-xl p-1 ring-1 ring-line transition hover:ring-[#5b7cfa]" aria-label={`Add block`}>
                    <Plus className="size-4 text-muted group-hover:text-[#5b7cfa]" />{B_(a.block)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-muted">Backdrop</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(BACKDROPS) as (keyof typeof BACKDROPS)[]).map((k) => (
                <button key={k} onClick={() => set({ backdrop: k })} aria-pressed={sb.backdrop === k} className={cn("flex items-center gap-2 rounded-xl py-1 pe-3 ps-1 text-[13.5px] font-semibold ring-2 transition", sb.backdrop === k ? "ring-[#5b7cfa]" : "ring-line hover:ring-[#9fb4f5]")}>
                  <span className="h-7 w-9 rounded-lg ring-1 ring-black/10" style={{ background: BACKDROPS[k].swatch }} />{BACKDROPS[k].name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The stage for the sandbox (separate, so the panel can sit above or beside it). */
export function SandboxStage({ onRun }: { onRun?: () => void }) {
  const sb = useSandbox();
  return <ScratchStage script={sandboxScript(sb)} backdrop={sb.backdrop} onRun={onRun} />;
}

export const LIVE_MOMENTS: Record<string, React.ComponentType<LiveMomentProps>> = {
  "s1.1": TodayProject, "s1.2": HowDance, "s1.3": StepsMoment,
  "s2.1": DemoMoment, "s2.2": QuestionMoment, "s2.3": StepsMoment,
  "s3.1": DemoMoment, "s3.2": QuestionMoment, "s3.3": StepsMoment,
  "s4.1": Costumes, "s4.2": QuestionMoment, "s4.3": StepsMoment,
  "s5.1": SpotPattern, "s5.2": StepsMoment, "s5.3": QuestionMoment,
  "s6.1": OwnDance, "s6.2": ShowDance, "s6.3": Reflect,
};
