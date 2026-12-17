import * as React from "react";
import { ArrowDown, ArrowRight, ArrowUp, Brain, Check, Eye, Keyboard, Lock, MousePointerClick, Play, Plus, Printer, RotateCcw, Trash2, Type, Users, Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import { Block, ICONS, Microbit, type Frame } from "../interactives";
import { BoardArt, LedThumb, StepArt } from "./art";
import { ICON_CHOICES, framesOf, planCheck, programItems } from "./badge";
import { FrameStrip, MAY_FRAMES } from "./moments-discover";
import { Btn, Choice, Feedback, Heading, HelpRow, Lead, OrderTask, Panel, Question, SummaryLine, useAdvance, type MomentEntry, type MomentProps } from "./kit";
import type { BadgeItem, Outputs } from "./model";
import { L, useLearn, useMomentData, useOut, useRec } from "./state";

/* ---------------- shared: play frames and know which block is running ---------------- */

export function usePlayer() {
  const [frame, setFrame] = React.useState<Frame>({ leds: ICONS.blank, ms: 0 });
  const [active, setActive] = React.useState(-1);
  const timers = React.useRef<number[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  React.useEffect(() => clear, []);
  const play = (frames: Frame[], onDone?: () => void, onStep?: (i: number) => void) => {
    clear();
    let t = 0;
    frames.forEach((f, i) => { timers.current.push(window.setTimeout(() => { setFrame(f); setActive(i); onStep?.(i); }, t)); t += f.ms; });
    timers.current.push(window.setTimeout(() => { setActive(-1); onStep?.(-1); onDone?.(); }, t));
    setActive(0);
  };
  return { frame, active, running: active >= 0, play };
}

const MAY_PROGRAM: Outputs["program"] = { order: ["intro", "name", "icon"], name: "May", icon: "happy" };
const blockLabel = (b: "intro" | "name" | "icon", p: Outputs["program"]) => (b === "intro" ? `show string "My name is"` : b === "name" ? `show string "${p.name}"` : `show icon ${p.icon}`);

/* ================= U1 Input, processor, output ================= */

type Slot = "input" | "processor" | "output";
const SLOTS: { id: Slot; term: string; meaning: string; micro: string }[] = [
  { id: "input", term: "Input", meaning: "information that goes in", micro: "Button A" },
  { id: "processor", term: "Processor", meaning: "the brain that follows instructions", micro: "The chip" },
  { id: "output", term: "Output", meaning: "what comes out", micro: "The LED lights" },
];
const IPO_CARDS: { id: Slot; label: string; Icon: typeof Keyboard; right: string }[] = [
  { id: "input", label: "Typing on a keyboard", Icon: Keyboard, right: "Yes! Typing is the input. It goes in." },
  { id: "processor", label: "The computer's brain follows the instructions", Icon: Brain, right: "Yes! The brain is the processor. It works on the information." },
  { id: "output", label: "The printer prints the words", Icon: Printer, right: "Yes! Printing is the output. It comes out." },
];

/** The diagram stays on screen for the whole scene (spec §3.0.5, U1). */
export function IpoFrame({ momentId, children }: { momentId: string; children: React.ReactNode }) {
  const placed = (useRec("u1.1").data?.placed ?? {}) as Partial<Record<Slot, Slot>>;
  const sel = useRec("u1.1").data?.sel as Slot | undefined;
  const phase = (useRec("u1.4").data?.phase ?? 0) as number;
  const micro = momentId === "u1.4" || momentId === "u1.5";
  const dropTo = (slot: Slot, card: Slot) => u11Place(slot, card);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-1.5 sm:gap-3" aria-label="Input, processor, output diagram">
        {SLOTS.map((s, i) => {
          const card = IPO_CARDS.find((c) => c.id === placed[s.id]);
          const lit = micro && phase === i + 1;
          return (
            <React.Fragment key={s.id}>
              {i > 0 && <ArrowRight className={cn("size-5 self-center text-subtle transition rtl:rotate-180", micro && phase > i && "text-cb-impact")} />}
              <button
                onClick={() => sel && momentId === "u1.1" && dropTo(s.id, sel)}
                onDragOver={(e) => momentId === "u1.1" && e.preventDefault()}
                onDrop={(e) => { const c = e.dataTransfer.getData("text/plain") as Slot; if (c && momentId === "u1.1") dropTo(s.id, c); }}
                disabled={momentId !== "u1.1" || !sel || !!card}
                className={cn("flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-center transition sm:min-h-32 sm:p-3",
                  card || micro ? "border-cb-green/60 bg-white" : sel ? "border-dashed border-cb-deep bg-cb-mint/30 hover:bg-cb-mint/60" : "border-dashed border-line-strong bg-white/60",
                  lit && "scale-[1.03] border-cb-green bg-cb-mint/60 shadow-pop")}>
                {card || micro ? (
                  <>
                    <span className="text-[16px] font-bold text-cb-deep sm:text-[18px]">{s.term}</span>
                    <span className="hidden text-[12.5px] leading-tight text-muted sm:block">{s.meaning}</span>
                    {micro ? <span className={cn("mt-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", phase > i ? "bg-cb-green text-cb-deep" : "bg-slate-100 text-slate-600")}>{s.micro}</span>
                      : card && <card.Icon className="mt-1 size-6 text-cb-impact" />}
                  </>
                ) : <span className="text-[13px] text-subtle">{sel ? "Put it here" : "?"}</span>}
              </button>
            </React.Fragment>
          );
        })}
      </div>
      {children}
    </div>
  );
}

function u11Place(slot: Slot, card: Slot) {
  const id = "u1.1";
  const st = useLearn.getState();
  const placed = { ...((st.rec[id]?.data?.placed ?? {}) as Partial<Record<Slot, Slot>>) };
  const ok = slot === card;
  if (ok) placed[slot] = card;
  st.setData(id, { placed, sel: null, msg: ok ? IPO_CARDS.find((c) => c.id === card)!.right : "wrong" });
  st.engage(id);
  if (Object.keys(placed).length === 3) st.complete(id);
}

function U1_1({ id }: MomentProps) {
  const rec = useRec(id);
  const placed = (rec.data?.placed ?? {}) as Partial<Record<Slot, Slot>>;
  const sel = rec.data?.sel as Slot | undefined;
  const msg = rec.data?.msg as string | undefined;
  const left = IPO_CARDS.filter((c) => !placed[c.id]);
  const showMe = () => { const c = left[0]; if (!c) return; L().help(id, "showMe"); u11Place(c.id, c.id); L().setData(id, { msg: `Here's one: ${c.label.toLowerCase()} is the ${c.id}.` }); };
  return (
    <div className="space-y-4">
      <Heading kicker="Every computer does three things">Drag each picture to the right box.</Heading>
      <p className="text-[14px] text-muted">Or tap a picture, then tap a box.</p>
      {left.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-3">
          {left.map((c) => (
            <button key={c.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", c.id); L().setData(id, { sel: c.id }); }}
              onClick={() => L().setData(id, { sel: sel === c.id ? null : c.id, msg: null })} aria-pressed={sel === c.id}
              className={cn("flex cursor-grab items-center gap-3 rounded-2xl border-2 bg-white p-3 text-start text-[15px] font-medium transition active:cursor-grabbing", sel === c.id ? "border-cb-deep shadow-pop" : "border-line hover:-translate-y-0.5 hover:border-cb-green")}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e0ecff] text-[#2c5cc5]"><c.Icon className="size-6" /></span>{c.label}
            </button>
          ))}
        </div>
      )}
      {msg === "wrong" && (
        <div className="space-y-3">
          <Feedback tone="wrong" title="Not quite.">Does this go in, get worked on, or come out?</Feedback>
          <HelpRow hint="Input goes in. Output comes out." onShowMe={showMe} />
        </div>
      )}
      {msg && msg !== "wrong" && <Feedback tone="right">{msg}</Feedback>}
    </div>
  );
}

const U1_3 = () => <Feedback tone="right" title="Input → processor → output.">Your Name Badge will work the same way!</Feedback>;

function U1_4({ id }: MomentProps) {
  const r = usePlayer();
  const [btn, setBtn] = React.useState<"A" | "B" | null>(null);
  const phase = (useRec(id).data?.phase ?? 0) as number;
  const timers = React.useRef<number[]>([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const press = (b: "A" | "B") => {
    setBtn(b);
    L().setData(id, { phase: 1 });
    r.play([{ leds: ICONS.blank, ms: 1300 }, { leds: b === "A" ? ICONS.happy : ICONS.heart, ms: 1600 }]);
    timers.current.push(window.setTimeout(() => L().setData(id, { phase: 2 }), 650), window.setTimeout(() => { L().setData(id, { phase: 3 }); L().complete(id); }, 1300));
  };
  return (
    <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
      <div className="flex justify-center rounded-[28px] bg-cb-mint/40 p-5">
        <Microbit frame={r.frame} onA={() => press("A")} onB={() => press("B")} highlight={phase === 1 ? btn ?? undefined : phase === 2 ? "chip" : phase === 3 ? "leds" : undefined} />
      </div>
      <div className="space-y-3">
        <Heading kicker="The micro:bit does it too">Press button A or B. Watch the three steps light up.</Heading>
        {phase === 3 && <Feedback tone="right">You pressed {btn} (input). The chip followed the program (processor). The lights showed a picture (output).</Feedback>}
      </div>
    </div>
  );
}

function U1_5({ id }: MomentProps) {
  const [pick, setPick] = useMomentData<string | null>(id, "pick", null);
  const rec = useRec(id);
  const why: Record<string, string> = { leds: "The lights are the output. They show things. What do you press?", chip: "That's the processor. What do you press to start?" };
  const tap = (k: string) => { setPick(k); L().attempt(id, k === "buttons"); };
  const showMe = () => { L().help(id, "showMe"); setPick("buttons"); L().complete(id, { help: true }); };
  const ok = pick === "buttons";
  return (
    <Panel className="space-y-4">
      <Heading>In your Name Badge, which part is the input? Tap it on the micro:bit.</Heading>
      <div className="grid items-center gap-4 sm:grid-cols-[1.4fr_1fr]">
        <div className="relative">
          <BoardArt side="front" />
          {[{ k: "buttons", x: 15, y: 46, w: 20, h: 26, label: "Button A" }, { k: "buttons", x: 85, y: 46, w: 20, h: 26, label: "Button B" }, { k: "leds", x: 50, y: 40, w: 34, h: 44, label: "The LED lights" }].map((z, i) => (
            <button key={i} onClick={() => tap(z.k)} aria-label={z.label}
              className={cn("absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border-[3px] transition", pick === z.k ? (ok ? "border-cb-green bg-cb-green/20" : "border-amber-400 bg-amber-300/20") : "border-white/0 hover:border-cb-green/70 hover:bg-white/10")}
              style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }} />
          ))}
        </div>
        <Choice state={pick === "chip" ? "wrong" : "idle"} onClick={() => tap("chip")}><span className="flex size-10 items-center justify-center rounded-xl bg-ink-800 text-[11px] font-bold text-white">CPU</span>The processor chip (on the back)</Choice>
      </div>
      {ok && <Feedback tone="right" title={rec.showMe ? "Here's the answer." : "Yes!"}>Pressing button A is the input. It starts your badge.</Feedback>}
      {pick && !ok && (
        <div className="space-y-3"><Feedback tone="wrong" title="Not quite.">{why[pick]}</Feedback><HelpRow onTryAgain={() => setPick(null)} onShowMe={showMe} /></div>
      )}
      {rec.movedOn && !ok && !pick && <Feedback tone="info" title="The answer">Pressing button A is the input.</Feedback>}
    </Panel>
  );
}

/* ================= U2 Watch your teacher ================= */

function U2_1({ id }: MomentProps) {
  const out = useOut();
  const opts = ["Yes", "No", "I'm not sure"];
  const pick = (o: string) => { L().setOut({ uPrediction: o }); L().complete(id); };
  return (
    <div className="space-y-4">
      <Heading kicker="Before the demo · Predict">If no one presses button A, will anything appear on the screen?</Heading>
      <div className="grid gap-2.5 sm:grid-cols-3">{opts.map((o) => <Choice key={o} onClick={() => pick(o)} state={out.uPrediction === o ? "picked" : "idle"} className="justify-center">{o}</Choice>)}</div>
      {out.uPrediction && <Feedback tone="info" title="Prediction saved.">Now watch your teacher.</Feedback>}
    </div>
  );
}

function U2_2({ id }: MomentProps) {
  const advance = useAdvance();
  const [fallback, setFallback] = useMomentData<boolean>(id, "fallback", false);
  const r = usePlayer();
  return (
    <div className="flex flex-col items-center gap-5 py-6 text-center sm:py-10">
      <span className="flex size-20 items-center justify-center rounded-full bg-cb-deep text-cb-green"><Eye className="size-10" /></span>
      <Heading>Eyes on your teacher</Heading>
      <Lead className="max-w-lg">Your teacher will show a finished Name Badge on a real micro:bit. Watch closely!</Lead>
      <Btn tone="go" size="lg" onClick={() => { L().complete(id); advance(); }}>I watched it</Btn>
      {!fallback ? (
        <button onClick={() => setFallback(true)} className="text-[14px] font-medium text-muted underline underline-offset-4 hover:text-fg">No teacher demo? Watch it here.</button>
      ) : (
        <Panel className="flex flex-col items-center gap-3 animate-pop-in">
          <p className="text-[15px] font-medium">The demo on a simulated micro:bit</p>
          <Microbit frame={r.frame} onA={r.running ? undefined : () => r.play(framesOf([{ kind: "text", value: "My name is" }, { kind: "text", value: "May" }, { kind: "icon", value: "happy" }]))} highlight={r.running ? undefined : "A"} />
          <p className="text-[13px] text-muted">Press A, like your teacher does.</p>
        </Panel>
      )}
    </div>
  );
}

function U2_3({ id }: MomentProps) {
  const r = usePlayer();
  const pick = useRec(id).data?.pick as number | null | undefined;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto]">
      <Question id={id} kicker="After the demo" prompt="What made the micro:bit start?" answer={0}
        options={[{ label: "Pressing button A" }, { label: "Plugging it in", why: "Let's look again. Plugging it in gives it power, but the badge still waits." }, { label: "The smiley", why: "Let's look again. The smiley came at the end. What happened at the start?" }]}
        right="Pressing button A is the input. It starts the badge." hint="Watch the demo again. What did your teacher press?" showMe="" />
      {pick !== undefined && pick !== null && pick !== 0 && (
        <div className="flex flex-col items-center gap-2 animate-fade-in">
          <Microbit frame={r.frame} size="sm" onA={r.running ? undefined : () => r.play([...MAY_FRAMES, { leds: ICONS.blank, ms: 10 }])} highlight={r.running ? undefined : "A"} />
          <span className="text-[12px] text-muted">Watch again: press A</span>
        </div>
      )}
    </div>
  );
}

const THUMBS = { intro: <LedThumb text="My name is" size={52} />, name: <LedThumb text="May" size={52} />, icon: <LedThumb leds={ICONS.happy} size={52} /> };

function OrderMoment({ id, heading, kicker, items, answer, right, wrong, hint }: { id: string; heading: string; kicker?: string; items: { id: string; label: string; art: React.ReactNode }[]; answer: string[]; right: string; wrong: string; hint: string }) {
  const rec = useRec(id);
  const result = rec.data?.result as "right" | "wrong" | undefined;
  const onCheck = (_o: string[], ok: boolean) => { L().attempt(id, ok); L().setData(id, { result: ok ? "right" : "wrong" }); };
  const showMe = () => { L().help(id, "showMe"); L().setData(id, { order: answer, checked: true, result: "right" }); L().complete(id, { help: true }); };
  return (
    <div className="space-y-4">
      <Heading kicker={kicker}>{heading}</Heading>
      <OrderTask id={id} items={items} answer={answer} onCheck={onCheck} locked={result === "right"} />
      {result === "right" && <Feedback tone="right" title={rec.showMe ? "Here's the order." : "That's it!"}>{right}</Feedback>}
      {result === "wrong" && (
        <div className="space-y-3"><Feedback tone="wrong" title="Not quite.">{wrong}</Feedback>
          <HelpRow hint={hint} onTryAgain={() => L().setData(id, { order: [], checked: false, result: undefined })} onShowMe={showMe} /></div>
      )}
      {rec.movedOn && result !== "right" && <Feedback tone="info" title="The answer">{right}</Feedback>}
    </div>
  );
}

const U2_4 = ({ id }: MomentProps) => (
  <OrderMoment id={id} kicker="After the demo" heading="What did it show first? Next? Last?" answer={["intro", "name", "icon"]}
    items={[{ id: "icon", label: "smiley", art: THUMBS.icon }, { id: "intro", label: "My name is", art: THUMBS.intro }, { id: "name", label: "May", art: THUMBS.name }]}
    right={`"My name is", then "May", then the smiley.`} wrong="That's not the order the badge showed." hint="The micro:bit follows the blocks from top to bottom." />
);

function U2_5() {
  const p = useOut().uPrediction;
  return (
    <Panel className="space-y-3">
      <Heading kicker="Back to your prediction">Will anything appear if no one presses button A?</Heading>
      <p className="text-[15px] text-muted">You predicted: <b className="text-fg">{p ?? "nothing yet"}</b></p>
      <Feedback tone={p === "No" ? "right" : "info"} title={p === "No" ? "You were right!" : "Now you know."}>No. The badge waits. It only starts when someone presses button A.</Feedback>
    </Panel>
  );
}

/* ================= U3 Order matters ================= */

const STEP_ITEMS = [
  { id: "shoes", label: "Put on your shoes", art: <StepArt id="shoes" className="w-20 sm:w-24" /> },
  { id: "laces", label: "Tie your laces", art: <StepArt id="laces" className="w-20 sm:w-24" /> },
  { id: "socks", label: "Put on your socks", art: <StepArt id="socks" className="w-20 sm:w-24" /> },
];
const U3_1 = ({ id }: MomentProps) => (
  <OrderMoment id={id} kicker="Some things only make sense in the right order" heading="Put these in order: what happens first, next and last?" answer={["socks", "shoes", "laces"]}
    items={STEP_ITEMS} right="Socks, then shoes, then laces." wrong="Hmm, shoes before socks? Try a different order!" hint="What goes on your feet first?" />
);

const U3_2 = () => (
  <div className="grid items-center gap-4 rounded-[26px] bg-cb-deep p-6 text-white sm:grid-cols-[auto_1fr] sm:p-8">
    <div className="flex gap-1.5">{(["socks", "shoes", "laces"] as const).map((s) => <StepArt key={s} id={s} className="w-14" />)}</div>
    <div>
      <p className="kicker text-cb-green">New word</p>
      <h2 data-moment-heading tabIndex={-1} className="mt-1 text-[26px] font-semibold outline-none">Sequencing</h2>
      <p className="mt-1 text-[17px] text-white/85">Putting instructions in a specific order. The micro:bit follows your blocks from top to bottom.</p>
    </div>
  </div>
);
const U3_2Summary = () => <SummaryLine title="Sequencing" detail="putting instructions in a specific order" />;

function CodeStack({ p, active, onTap, tapState, editable }: { p: Outputs["program"]; active?: number; onTap?: (i: number) => void; tapState?: Record<number, "right" | "wrong"> ; editable?: React.ReactNode[] }) {
  return (
    <div className="space-y-1.5" dir="ltr">
      <TapBlock i={-1} onTap={onTap} state={tapState?.[-1]}><Block tone="input">on button A pressed</Block></TapBlock>
      <div className="ms-4 space-y-1.5 border-s-4 border-[#d400d4]/40 ps-2">
        {p.order.map((b, i) => (
          <div key={b} className="flex items-center gap-1.5">
            <TapBlock i={i} onTap={onTap} state={tapState?.[i]} className="flex-1"><Block tone="basic" active={active === i}>{blockLabel(b, p)}</Block></TapBlock>
            {editable?.[i]}
          </div>
        ))}
      </div>
    </div>
  );
}
function TapBlock({ i, onTap, state, className, children }: { i: number; onTap?: (i: number) => void; state?: "right" | "wrong"; className?: string; children: React.ReactNode }) {
  if (!onTap) return <div className={className}>{children}</div>;
  return <button onClick={() => onTap(i)} className={cn("block w-full rounded-lg text-start ring-offset-2 transition hover:ring-2 hover:ring-cb-green", state === "right" && "ring-4 ring-cb-green", state === "wrong" && "ring-4 ring-amber-400", className)}>{children}</button>;
}

function U3_3({ id }: MomentProps) {
  const r = usePlayer();
  const rec = useRec(id);
  return (
    <div className="space-y-4">
      <Heading kicker="Blocks work the same way">Watch: the micro:bit follows the blocks from top to bottom.</Heading>
      <div className="grid items-center gap-6 rounded-3xl bg-white p-5 ring-1 ring-line md:grid-cols-[1fr_auto]">
        <CodeStack p={MAY_PROGRAM} active={r.active} />
        <div className="flex flex-col items-center gap-3">
          <Microbit frame={r.frame} />
          <Btn tone={rec.status ? "line" : "go"} onClick={() => r.play(MAY_FRAMES, () => L().complete(id))} disabled={r.running}>{rec.status ? <><RotateCcw className="size-4" />Replay</> : <><Play className="size-4" />Play</>}</Btn>
        </div>
      </div>
      {rec.status && <p className="text-[15px] text-muted">Remember the socks and shoes? Blocks work the same way.</p>}
    </div>
  );
}

/* ================= X1 PRIMM ================= */

const runKey = (p: Outputs["program"]) => `${p.order.join()}|${p.name}|${p.icon}`;

/** The code stays on the left for the whole scene (spec §4.4). */
export function CodeFrame({ momentId, children }: { momentId: string; children: React.ReactNode }) {
  const out = useOut();
  const modify = ["x1.6", "x1.7", "x1.8", "x1.9"].includes(momentId);
  const p = modify ? out.program : MAY_PROGRAM;
  const active = useRec(momentId).data?.active as number | undefined;
  const tap = useRec("x1.3").data?.tap as number | undefined;
  const editable = momentId === "x1.6" ? p.order.map((_, i) => (
    <span key={i} className="flex gap-1">
      <button onClick={() => moveBlock(i, -1)} disabled={i === 0} className="rounded-lg border border-line bg-white p-1.5 disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-4" /></button>
      <button onClick={() => moveBlock(i, 1)} disabled={i === p.order.length - 1} className="rounded-lg border border-line bg-white p-1.5 disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-4" /></button>
    </span>
  )) : undefined;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(280px,380px)_1fr] lg:gap-7">
      <aside className="h-fit rounded-3xl bg-[#f3f5fb] p-4 ring-1 ring-[#dfe4f2] lg:sticky lg:top-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="kicker text-[#3b4a7a]">{modify ? "Your code" : "The badge code"}</p>
          <span className="flex gap-0.5 font-mono text-[11px] font-bold" aria-label="PRIMM step">
            {(["P", "R", "I", "M", "M"] as const).map((l, i) => <span key={i} className={cn("flex size-5 items-center justify-center rounded", primmIndex(momentId) === i ? "bg-[#1e5fb3] text-white" : "bg-white text-[#9aa6c9]")}>{l}</span>)}
          </span>
        </div>
        <CodeStack p={p} active={active} onTap={momentId === "x1.3" ? x13Tap : undefined} tapState={tap !== undefined ? { [tap]: tap === 0 ? "right" : "wrong" } : undefined} editable={editable} />
        {momentId === "x1.7" && (
          <label className="mt-3 block text-[13px] font-medium text-[#3b4a7a]">Name in the second block
            <input value={p.name} maxLength={12} onChange={(e) => L().setOut({ program: { ...p, name: e.target.value.replace(/[^\x20-\x7E]/g, "") } })} className="mt-1 h-11 w-full rounded-xl border-2 border-[#c9d2ea] bg-white px-3 font-mono text-[16px] text-fg focus:border-[#1e5fb3] focus:outline-none" />
          </label>
        )}
        {momentId === "x1.8" && (
          <div className="mt-3">
            <p className="text-[13px] font-medium text-[#3b4a7a]">Icon in the last block</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {ICON_CHOICES.map((c) => (
                <button key={c.key} onClick={() => { L().setOut({ program: { ...p, icon: c.key } }); L().setData("x1.8", { picked: true }); }} aria-pressed={p.icon === c.key} aria-label={c.label}
                  className={cn("rounded-xl p-1 ring-2 transition", p.icon === c.key ? "ring-[#1e5fb3]" : "ring-transparent hover:ring-[#c9d2ea]")}>
                  <LedThumb leds={ICONS[c.key]} size={44} />
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
const primmIndex = (m: string) => (m === "x1.1" ? 0 : m === "x1.2" ? 1 : ["x1.3", "x1.4", "x1.5"].includes(m) ? 2 : 3);

function moveBlock(i: number, d: -1 | 1) {
  const p = useLearn.getState().out.program;
  const o = [...p.order];
  [o[i], o[i + d]] = [o[i + d], o[i]];
  L().setOut({ program: { ...p, order: o } });
}
function x13Tap(i: number) {
  L().setData("x1.3", { tap: i });
  L().attempt("x1.3", i === 0);
}

function X1_1({ id }: MomentProps) {
  const out = useOut();
  const locked = out.prediction.length === 3;
  return (
    <div className="space-y-4">
      <Heading kicker="P · Predict">Someone presses button A. What will the micro:bit show?</Heading>
      <Lead>Read the code. Put the pictures in order.</Lead>
      <OrderTask id={id} items={[{ id: "icon", label: "smiley", art: THUMBS.icon }, { id: "name", label: "May", art: THUMBS.name }, { id: "intro", label: "My name is", art: THUMBS.intro }]}
        checkLabel="Lock my prediction" locked={locked} onCheck={(o) => { L().setOut({ prediction: o }); L().complete(id); }} />
      {locked && <Feedback tone="info" title="Your prediction is saved.">Let's run it!</Feedback>}
      {locked && <p className="flex items-center gap-1.5 text-[13px] text-muted"><Lock className="size-3.5" />Locked predictions can't change. That's how scientists work too.</p>}
    </div>
  );
}

function RunPanel({ id, items, after }: { id: string; items: BadgeItem[]; after?: () => void }) {
  const r = usePlayer();
  return (
    <div className="flex flex-col items-center gap-2 rounded-[26px] bg-cb-mint/40 p-5">
      <Microbit frame={r.frame} onA={r.running ? undefined : () => r.play(framesOf(items), after, (i) => L().setData(id, { active: i >= 0 && i < items.length ? i : undefined }))} highlight={r.running ? undefined : "A"} />
      <p className="text-[13px] text-muted">Press button A to run the code</p>
    </div>
  );
}

function X1_2({ id }: MomentProps) {
  const out = useOut();
  const rec = useRec(id);
  const matched = out.prediction.join() === "intro,name,icon";
  const PRED: Record<string, { text?: string; leds?: string }> = { intro: { text: "My name is" }, name: { text: "May" }, icon: { leds: ICONS.happy } };
  return (
    <div className="space-y-4">
      <Heading kicker="R · Run">Press button A on the micro:bit to run the code.</Heading>
      <div className="grid items-start gap-5 sm:grid-cols-[auto_1fr]">
        <RunPanel id={id} items={programItems(MAY_PROGRAM)} after={() => L().complete(id)} />
        <div className="space-y-3">
          <div className="rounded-2xl bg-white p-3 ring-1 ring-line"><p className="kicker mb-2 text-muted">Your prediction</p><FrameStrip items={out.prediction.map((k) => PRED[k])} /></div>
          {rec.status && (matched
            ? <Feedback tone="right" title="Your prediction was right!">The micro:bit followed the blocks from top to bottom.</Feedback>
            : <Feedback tone="info" title="Different from your prediction. That's how we learn!">Run it again and watch the blocks light up as they run.</Feedback>)}
        </div>
      </div>
    </div>
  );
}

function X1_3({ id }: MomentProps) {
  const rec = useRec(id);
  const tap = rec.data?.tap as number | undefined;
  const showMe = () => { L().help(id, "showMe"); L().setData(id, { tap: 0 }); L().complete(id, { help: true }); };
  return (
    <div className="space-y-4">
      <p className="inline-flex items-center gap-2 rounded-full bg-[#e0ecff] px-3 py-1 text-[14px] font-semibold text-[#2c5cc5]"><Users className="size-4" />Talk with your partner, then answer.</p>
      <Heading kicker="I · Investigate">Which block runs first? Tap it in the code.</Heading>
      <p className="flex items-center gap-1.5 text-[14px] text-muted lg:hidden"><MousePointerClick className="size-4" />The code is above.</p>
      {tap === 0 && <Feedback tone="right" title={rec.showMe ? "Here it is." : "Yes, the top one!"}>show string "My name is" runs first.</Feedback>}
      {tap === -1 && <div className="space-y-3"><Feedback tone="wrong" title="That's the event block.">It waits for button A. Which block inside it runs first?</Feedback><HelpRow onShowMe={showMe} /></div>}
      {tap !== undefined && tap > 0 && <div className="space-y-3"><Feedback tone="wrong" title="Not quite.">Look at the order. The micro:bit starts at the top.</Feedback><HelpRow onShowMe={showMe} /></div>}
      {rec.movedOn && tap !== 0 && <Feedback tone="info" title="The answer">The top block, show string "My name is".</Feedback>}
    </div>
  );
}

const X1_4 = ({ id }: MomentProps) => (
  <Panel>
    <Question id={id} prompt="What would happen if the blocks were not inside 'on button A pressed'?" answer={0}
      options={[{ label: "They would not wait for button A" }, { label: "Nothing would change", why: "Look at the pink block. What is it waiting for?" }, { label: "The micro:bit would break", why: "Don't worry, it won't break! Think about what the pink block does." }]}
      right="'on button A pressed' is like a door. The blocks inside only run when you press A." hint="The pink block is an event. It waits for something." showMe="" />
  </Panel>
);

function X1_5({ id }: MomentProps) {
  const advance = useAdvance();
  return (
    <Panel className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="kicker text-cb-impact">Pair talk</p><p className="mt-1 text-[18px] font-semibold">Explain to your partner: why does the smiley appear last?</p></div>
      <Btn tone="go" onClick={() => { L().complete(id); advance(); }}><Users className="size-4" />We talked about it</Btn>
    </Panel>
  );
}

function ModifyTask({ id, kicker, title, condition, extra, showMe, hint, after }: { id: string; kicker: string; title: string; condition: (p: Outputs["program"], picked: boolean) => boolean; extra?: React.ReactNode; showMe: () => void; hint: string; after: string }) {
  const out = useOut();
  const rec = useRec(id);
  const ranWith = rec.data?.ranWith as string | undefined;
  const picked = !!rec.data?.picked;
  const ready = condition(out.program, picked);
  const ranNow = ranWith === runKey(out.program);
  const [tried, setTried] = useMomentData<boolean>(id, "tried", false);
  const afterRun = () => {
    const p = useLearn.getState().out.program;
    L().setData(id, { ranWith: runKey(p) });
    L().engage(id);
    if (condition(p, !!useLearn.getState().rec[id]?.data?.picked)) L().complete(id); else setTried(true);
  };
  return (
    <div className="space-y-4">
      <Heading kicker={kicker}>{title}</Heading>
      {extra}
      <div className="grid items-start gap-5 sm:grid-cols-[auto_1fr]">
        <RunPanel id={id} items={programItems(out.program)} after={afterRun} />
        <div className="space-y-3">
          <p className={cn("flex items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-medium", ready && ranNow ? "bg-cb-mint/60 text-cb-deep" : "bg-white ring-1 ring-line")}>
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", ready && ranNow ? "bg-cb-green text-cb-deep" : "bg-slate-100")}>{ready && ranNow && <Check className="size-4" />}</span>
            {ready ? (ranNow ? "Changed and run" : "Changed. Now run it!") : "Make the change in the code"}
          </p>
          {ready && ranNow && <Feedback tone="right">{after}</Feedback>}
          {tried && !ready && <HelpRow hint={hint} onShowMe={() => { L().help(id, "showMe"); showMe(); setTried(false); }} showMeLabel="Show me (then run it)" />}
          {!tried && !ready && <button onClick={() => setTried(true)} className="text-[14px] font-medium text-muted underline underline-offset-4">Stuck?</button>}
        </div>
      </div>
    </div>
  );
}

function X1_6({ id }: MomentProps) {
  const [pred, setPred] = useMomentData<string | null>(id, "pred", null);
  const out = useOut();
  return (
    <ModifyTask id={id} kicker="M · Modify, task 1" title="Move the smiley to the top." condition={(p) => p.order[0] === "icon"}
      hint="Use the arrows next to the blocks in the code." showMe={() => L().setOut({ program: { ...out.program, order: ["icon", ...out.program.order.filter((b) => b !== "icon")] } })}
      after={pred === "The smiley" ? "Yes! The order changed, so the result changed." : "The smiley came first because it's now the top block. The order changed, so the result changed."}
      extra={(
        <div className="space-y-2">
          <p className="text-[16px] font-medium">Predict: what will show first now?</p>
          <div className="flex flex-wrap gap-2">{["The smiley", "My name is"].map((o) => <Choice key={o} onClick={() => setPred(o)} state={pred === o ? "picked" : "idle"} className="min-h-11 py-2">{o}</Choice>)}</div>
        </div>
      )} />
  );
}

const X1_7 = ({ id }: MomentProps) => {
  const out = useOut();
  return (
    <ModifyTask id={id} kicker="M · Modify, task 2" title="Change 'May' to your name." condition={(p) => p.name.trim().length > 0 && p.name.trim() !== "May"}
      hint="Type in the name box under the code." showMe={() => L().setOut({ program: { ...out.program, name: "Lea" } })} after="Now the badge says your name!"
      extra={<p className="flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-2.5 text-[14.5px] text-sky-950"><Type className="mt-0.5 size-4 shrink-0" />Use English letters. The micro:bit can only show English letters.</p>} />
  );
};

const X1_8 = ({ id }: MomentProps) => {
  const out = useOut();
  return (
    <ModifyTask id={id} kicker="M · Modify, task 3" title="Pick an icon that shows how you feel today." condition={(_p, picked) => picked}
      hint="Tap a picture under the code." showMe={() => { L().setOut({ program: { ...out.program, icon: "heart" } }); L().setData(id, { picked: true }); }} after="Your badge shows how you feel."
      extra={<p className="flex items-center gap-2 text-[15px] text-muted"><Smile className="size-4" />Choose any icon. Happy is fine too!</p>} />
  );
};

const X1_9 = () => <Feedback tone="right" title="That's what programmers do!">You changed the program, and you saw what happened.</Feedback>;

/* ================= X2 Plan your badge ================= */

function X2_1({ id }: MomentProps) {
  const out = useOut();
  const pick = (o: "A" | "B") => {
    const st = useLearn.getState();
    const base = programItems(st.out.program);
    L().setOut({ option: o, plan: st.out.plan.length ? st.out.plan : base, planB: st.out.planB.length ? st.out.planB : [{ kind: "text", value: "My name is" }, { kind: "text", value: "Nour" }, { kind: "icon", value: "happy" }] });
    L().complete(id);
  };
  return (
    <div className="space-y-4">
      <Heading kicker="Make">You and your partner share one micro:bit. How will your badge work?</Heading>
      <div className="grid gap-3 sm:grid-cols-2">
        {([["A", "Both of us on button A", "One name after the other."], ["B", "One button each", "A for me, B for my partner."]] as const).map(([k, t, d]) => (
          <Choice key={k} onClick={() => pick(k)} state={out.option === k ? "picked" : "idle"} className="items-start">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink-900 font-mono text-[18px] font-bold text-white">{k === "A" ? "A" : "A·B"}</span>
            <span><span className="block text-[17px] font-semibold">Option {k}: {t}</span><span className="block text-[14px] text-muted">{d}</span></span>
          </Choice>
        ))}
      </div>
    </div>
  );
}

function PlanList({ items, onChange, label }: { items: BadgeItem[]; onChange: (i: BadgeItem[]) => void; label: string }) {
  const set = (i: number, it: BadgeItem) => onChange(items.map((x, j) => (j === i ? it : x)));
  const move = (i: number, d: -1 | 1) => { const o = [...items]; [o[i], o[i + d]] = [o[i + d], o[i]]; onChange(o); };
  return (
    <div className="space-y-2">
      <p className="kicker text-muted">{label}</p>
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2 rounded-2xl bg-white p-2 ring-1 ring-line">
            <span className="w-5 text-center font-mono text-[13px] font-bold text-subtle">{i + 1}</span>
            {it.kind === "text" ? (
              <input value={it.value} maxLength={14} aria-label={`Words, item ${i + 1}`} onChange={(e) => set(i, { kind: "text", value: e.target.value.replace(/[^\x20-\x7E]/g, "") })} placeholder="Type a word or your name (English letters)"
                className="h-10 min-w-0 flex-1 rounded-xl border-2 border-line px-3 font-mono text-[15px] focus:border-cb-green focus:outline-none" />
            ) : (
              <span className="flex flex-1 flex-wrap gap-1">
                {ICON_CHOICES.map((c) => <button key={c.key} onClick={() => set(i, { kind: "icon", value: c.key })} aria-label={c.label} aria-pressed={it.value === c.key} className={cn("rounded-lg p-0.5 ring-2", it.value === c.key ? "ring-cb-deep" : "ring-transparent")}><LedThumb leds={ICONS[c.key]} size={34} /></button>)}
              </span>
            )}
            <span className="flex shrink-0 gap-1">
              <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg border border-line p-1.5 disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-4" /></button>
              <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded-lg border border-line p-1.5 disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-4" /></button>
              <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg border border-line p-1.5 text-muted hover:text-red-600" aria-label="Remove"><Trash2 className="size-4" /></button>
            </span>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <Btn tone="line" size="sm" onClick={() => onChange([...items, { kind: "text", value: "" }])}><Plus className="size-4" />Words</Btn>
        <Btn tone="line" size="sm" onClick={() => onChange([...items, { kind: "icon", value: "happy" }])}><Plus className="size-4" />Icon</Btn>
      </div>
    </div>
  );
}

function X2_2({ id }: MomentProps) {
  const out = useOut();
  const rec = useRec(id);
  const r = usePlayer();
  const chk = planCheck(out.plan);
  const ok = chk.intro && chk.name && chk.icon;
  React.useEffect(() => { if (ok && !rec.status) L().complete(id); }, [ok, rec.status, id]);
  const showMe = () => {
    L().help(id, "showMe");
    const add: BadgeItem[] = [];
    if (!chk.intro) add.push({ kind: "text", value: "My name is" });
    if (!chk.name) add.push({ kind: "text", value: out.program.name || "Lea" });
    if (!chk.icon) add.push({ kind: "icon", value: out.program.icon });
    L().setOut({ plan: [...out.plan, ...add] });
  };
  return (
    <div className="space-y-4">
      <Heading kicker="Make">Plan your badge</Heading>
      <p className="text-[15px] text-muted">We started it with the program you made. Change anything you like.</p>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <PlanList label={out.option === "B" ? "Button A: you" : "Button A"} items={out.plan} onChange={(plan) => L().setOut({ plan })} />
          {out.option === "B" && <PlanList label="Button B: your partner" items={out.planB} onChange={(planB) => L().setOut({ planB })} />}
        </div>
        <div className="flex flex-col items-center gap-3 rounded-[26px] bg-cb-mint/40 p-5">
          <Microbit frame={r.frame} onA={r.running ? undefined : () => r.play(framesOf(out.plan))} onB={out.option === "B" && !r.running ? () => r.play(framesOf(out.planB)) : undefined} />
          <Btn tone="primary" size="sm" onClick={() => r.play(framesOf(out.plan))} disabled={r.running}><Play className="size-4" />Preview</Btn>
        </div>
      </div>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-[14px] font-semibold">Your badge says:</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {([["intro", "My name is"], ["name", "your name"], ["icon", "an icon that shows how you feel"]] as const).map(([k, t]) => (
            <li key={k} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-medium", chk[k] ? "bg-cb-mint/70 text-cb-deep" : "bg-slate-100 text-slate-500")}>{chk[k] ? "✓" : "○"} {t}</li>
          ))}
        </ul>
        {!chk.icon && <div className="mt-3 space-y-2"><Feedback tone="wrong">Your mission says the badge shows how you feel. Add an icon!</Feedback><HelpRow onShowMe={showMe} showMeLabel="Show me (add what's missing)" /></div>}
        {chk.icon && !ok && <div className="mt-3"><HelpRow hint="Your badge needs 'My name is', your name and an icon." onShowMe={showMe} showMeLabel="Show me (add what's missing)" /></div>}
      </div>
    </div>
  );
}

const X2_3 = () => <Feedback tone="right" title="Great plan!">Now let's build it for real in MakeCode. Your plan is saved in “My badge plan” at the top.</Feedback>;

export const UNDERSTAND_MOMENTS: Record<string, MomentEntry> = {
  "u1.1": { C: U1_1 }, "u1.3": { C: U1_3 }, "u1.4": { C: U1_4 }, "u1.5": { C: U1_5 },
  "u2.1": { C: U2_1 }, "u2.2": { C: U2_2 }, "u2.3": { C: U2_3 }, "u2.4": { C: U2_4 }, "u2.5": { C: U2_5 },
  "u3.1": { C: U3_1 }, "u3.2": { C: U3_2, Summary: U3_2Summary }, "u3.3": { C: U3_3 },
  "x1.1": { C: X1_1 }, "x1.2": { C: X1_2 }, "x1.3": { C: X1_3 }, "x1.4": { C: X1_4 }, "x1.5": { C: X1_5 },
  "x1.6": { C: X1_6 }, "x1.7": { C: X1_7 }, "x1.8": { C: X1_8 }, "x1.9": { C: X1_9 },
  "x2.1": { C: X2_1 }, "x2.2": { C: X2_2 }, "x2.3": { C: X2_3 },
};
