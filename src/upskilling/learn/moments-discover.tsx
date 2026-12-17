import * as React from "react";
import { ArrowRight, Check, Monitor, RotateCcw, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ICONS, Microbit, textMs, useRunner, type Frame } from "../interactives";
import { BoardArt, DeviceArt, LedThumb, PART_POS, PART_SIDE, StoryArt, type DeviceId, type PartId } from "./art";
import { Btn, Choice, Feedback, Heading, HelpRow, Lead, Panel, SummaryLine, useAdvance, type MomentEntry, type MomentProps } from "./kit";
import { L, useMomentData, useOut, useRec } from "./state";

/* ---------------- D1 The story ---------------- */

function Story({ frame, lines, speech }: { frame: 1 | 2 | 3; lines: string[]; speech?: string }) {
  return (
    <div className="grid items-center gap-5 md:grid-cols-[1.35fr_1fr] md:gap-8">
      <StoryArt frame={frame} className="animate-pop-in rounded-[22px] shadow-card" />
      <div className="space-y-3">
        <h2 data-moment-heading tabIndex={-1} className="sr-only">Story, part {frame}</h2>
        {lines.map((l) => <p key={l} className="text-[20px] font-medium leading-snug sm:text-[22px]">{l}</p>)}
        {speech && (
          <p className="relative inline-block rounded-2xl rounded-tl-sm bg-cb-deep px-4 py-3 text-[18px] font-semibold text-white">
            <span className="kicker block text-cb-green">Teacher</span>“{speech}”
          </p>
        )}
      </div>
    </div>
  );
}

const D1_1 = () => <Story frame={1} lines={["It's the first day of coding club.", "The room is full of new faces."]} />;
const D1_2 = () => <Story frame={2} lines={["May wants to say hello. But she doesn't know anyone's name.", "Jad wears a paper badge. It only says JAD. How does he feel today? May can't tell."]} />;
const D1_3 = () => <Story frame={3} lines={["The teacher holds up something small, with tiny lights and two buttons."]} speech="This is a micro:bit. It's a tiny computer!" />;

/* ---------------- D2 Computers all around us ---------------- */

const D2_1 = () => (
  <div className="relative overflow-hidden rounded-[28px] bg-cb-deep px-6 py-12 text-center text-white sm:px-12 sm:py-16">
    <span className="absolute -start-6 top-6 size-20 rounded-full bg-cb-green/25" aria-hidden />
    <span className="absolute end-10 -top-6 size-16 rotate-12 rounded-2xl bg-[#ffd166]/30" aria-hidden />
    <span className="absolute bottom-6 end-6 size-12 rounded-md bg-[#9ad1ff]/30" aria-hidden />
    <span className="absolute -bottom-8 start-1/3 size-24 rounded-[40%] bg-[#c3a6ff]/20" aria-hidden />
    <p className="kicker text-cb-green">Think about it</p>
    <h2 data-moment-heading tabIndex={-1} className="relative mx-auto mt-3 max-w-2xl text-[28px] font-semibold leading-tight outline-none sm:text-[36px]">Did you know that computers come in different forms, shapes, and sizes?</h2>
  </div>
);

const DEVICES: { id: DeviceId; name: string; caption: string }[] = [
  { id: "phone", name: "Phone", caption: "You tap the screen. It opens a game." },
  { id: "calculator", name: "Calculator", caption: "You press 7 + 5. It shows 12." },
  { id: "washer", name: "Washing machine", caption: "You choose a program. It washes, then stops by itself." },
  { id: "car", name: "Car", caption: "You press start. The lights and screens on the dashboard turn on." },
];

function D2_2({ id }: MomentProps) {
  const [opened, setOpened] = useMomentData<string[]>(id, "opened", []);
  const [cur, setCur] = useMomentData<number>(id, "cur", 0);
  const d = DEVICES[cur];
  const isOpen = opened.includes(d.id);
  const open = () => {
    if (isOpen) return;
    const next = [...opened, d.id];
    setOpened(next);
    if (next.length === DEVICES.length) L().complete(id);
  };
  const allSeen = opened.length === DEVICES.length;
  return (
    <div className="space-y-5">
      <Heading kicker="Computers all around us">Tap it to see what it does.</Heading>
      {opened.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Devices you've seen">
          <span className="kicker text-muted">Seen</span>
          {DEVICES.filter((x) => opened.includes(x.id)).map((x) => (
            <button key={x.id} onClick={() => setCur(DEVICES.indexOf(x))} className={cn("rounded-2xl p-0.5 ring-2 transition", DEVICES[cur].id === x.id ? "ring-cb-deep" : "ring-transparent hover:ring-cb-green")} aria-label={x.name}>
              <DeviceArt id={x.id} size={40} />
            </button>
          ))}
        </div>
      )}
      <div key={d.id} className="mx-auto flex max-w-xl flex-col items-center gap-4 animate-pop-in">
        <button onClick={open} className={cn("group flex flex-col items-center gap-3 rounded-[28px] border-2 bg-white p-6 transition sm:p-8", isOpen ? "border-cb-green/50" : "border-line hover:-translate-y-1 hover:border-cb-green hover:shadow-pop")} aria-expanded={isOpen}>
          <DeviceArt id={d.id} size={150} className={cn("transition", !isOpen && "group-hover:scale-105")} />
          <span className="text-[22px] font-semibold">{d.name}</span>
          {!isOpen && <span className="rounded-full bg-cb-mint/60 px-3 py-1 text-[14px] font-semibold text-cb-deep">Tap to see what it does</span>}
        </button>
        {isOpen && <p className="max-w-md text-center text-[19px] font-medium leading-snug animate-fade-in">{d.caption}</p>}
        {isOpen && !allSeen && cur < DEVICES.length - 1 && <Btn tone="primary" onClick={() => setCur(cur + 1)}>Next device<ArrowRight className="size-4 rtl:rotate-180" /></Btn>}
        {allSeen && <p className="text-[15px] font-medium text-cb-impact">You've seen all four. Press Continue.</p>}
      </div>
    </div>
  );
}

function D2_3({ id }: MomentProps) {
  const out = useOut();
  const pick = out.computerGuess;
  const toggle = (k: string) => {
    const next = k === "unsure" ? (pick.includes("unsure") ? [] : ["unsure"]) : pick.includes(k) ? pick.filter((x) => x !== k) : [...pick.filter((x) => x !== "unsure"), k];
    L().setOut({ computerGuess: next });
    if (next.length) L().complete(id);
  };
  return (
    <Panel className="space-y-4">
      <Heading>Which of these do you think is a computer? Why?</Heading>
      <p className="text-[15px] text-muted">Choose as many as you like. There's no wrong answer yet.</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {DEVICES.map((d) => (
          <Choice key={d.id} onClick={() => toggle(d.id)} state={pick.includes(d.id) ? "picked" : "idle"} className="flex-col justify-center text-center">
            <DeviceArt id={d.id} size={52} /><span className="text-[14px]">{d.name}</span>
          </Choice>
        ))}
        <Choice onClick={() => toggle("unsure")} state={pick.includes("unsure") ? "picked" : "idle"} className="col-span-2 justify-center text-center sm:col-span-1">I'm not sure</Choice>
      </div>
      {pick.length > 0 && <Feedback tone="info" title="Tell your partner why.">Then let's find out!</Feedback>}
    </Panel>
  );
}

const CARDS: { id: DeviceId; name: string; computer: boolean; why: string }[] = [
  { id: "phone", name: "Phone", computer: true, why: "Input: touch. Processor: chip. Output: screen and sound." },
  { id: "calculator", name: "Calculator", computer: true, why: "Input: 7 + 5. Processor: adds. Output: 12." },
  { id: "washer", name: "Washing machine", computer: true, why: "Input: the dial. Processor: decides the program. Output: spinning water." },
  { id: "car", name: "Car", computer: true, why: "Modern cars have many small computers, for example for the brakes and the dashboard." },
  { id: "microbit", name: "micro:bit", computer: true, why: "Input: buttons and sensors. Processor: its chip. Output: the LED grid." },
  { id: "book", name: "Book", computer: false, why: "A book can't take input or process information." },
  { id: "chair", name: "Chair", computer: false, why: "No input, no processing, no output." },
  { id: "watch", name: "Smart watch", computer: true, why: "Input: your steps. Processor: counts. Output: the number on screen." },
];
type CardResult = { first: boolean; final: "right" | "shown" | "moved" };

function D2_4({ id }: MomentProps) {
  const [cur, setCur] = useMomentData<number>(id, "cur", 0);
  const [res, setRes] = useMomentData<Record<string, CardResult>>(id, "res", {});
  const [last, setLast] = useMomentData<boolean | null>(id, "last", null);
  const [wrongOnce, setWrongOnce] = useMomentData<string[]>(id, "wrongOnce", []);
  const card = CARDS[Math.min(cur, CARDS.length - 1)];
  const r = res[card.id];
  const settle = (final: CardResult["final"], first: boolean) => {
    const next = { ...res, [card.id]: { first, final } };
    setRes(next);
    if (final !== "right") L().help(id, "showMe");
    if (Object.keys(next).length === CARDS.length) L().complete(id);
  };
  const answer = (yes: boolean) => {
    L().engage(id);
    setLast(yes);
    const ok = yes === card.computer;
    if (ok) settle("right", !wrongOnce.includes(card.id));
    else if (!wrongOnce.includes(card.id)) setWrongOnce([...wrongOnce, card.id]);
  };
  const wrongNow = last !== null && last !== card.computer && !r;
  const next = () => {
    if (!res[card.id]) settle("moved", false);
    setLast(null);
    if (cur < CARDS.length - 1) setCur(cur + 1);
  };
  const piles = (computer: boolean) => CARDS.filter((c) => res[c.id] && c.computer === computer);
  const left = CARDS.filter((c) => !res[c.id] && c.id !== card.id).length;
  return (
    <div className="space-y-5">
      <Heading kicker="Try it">Is it a computer? Tap Yes or No.</Heading>
      <div key={card.id} className="mx-auto flex max-w-lg flex-col items-center gap-4 animate-pop-in">
          <div className="flex w-full flex-col items-center gap-2 rounded-[28px] border-2 border-line bg-white p-6">
            <DeviceArt id={card.id} size={120} />
            <p className="text-[22px] font-semibold">{card.name}</p>
          </div>
          {!r && !wrongNow && (
            <div className="grid w-full grid-cols-2 gap-3">
              <Btn tone="go" size="lg" onClick={() => answer(true)}><Check className="size-5" />Yes</Btn>
              <Btn tone="line" size="lg" onClick={() => answer(false)}>No</Btn>
            </div>
          )}
          {wrongNow && (
            <div className="w-full space-y-3">
              <Feedback tone="wrong" title={`You said ${last ? "Yes" : "No"}. Look again.`}>Does it take in information and give something back?</Feedback>
              <HelpRow hint="Can you tell it to do something? Does it do something back?" onTryAgain={() => setLast(null)} onShowMe={() => { settle("shown", false); setLast(card.computer); }} />
            </div>
          )}
          {r && (
            <div className="w-full space-y-3">
              <Feedback tone={r.final === "right" ? "right" : "info"} title={r.final === "right" ? (card.computer ? "Yes!" : "That's right, it isn't.") : card.computer ? "It is a computer." : "It isn't a computer."}>{card.why}</Feedback>
              {cur < CARDS.length - 1 && <div className="flex justify-center"><Btn onClick={next}>Next card<ArrowRight className="size-4 rtl:rotate-180" /></Btn></div>}
            </div>
          )}
          {wrongNow && cur < CARDS.length - 1 && <button onClick={next} className="text-[14px] font-medium text-muted underline-offset-2 hover:underline">Next card</button>}
        </div>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2.5 sm:gap-4">
        {[true, false].map((c) => (
          <div key={String(c)} className="min-h-24 rounded-2xl border-2 border-dashed border-line bg-white/60 p-3">
            <p className="kicker text-muted">{c ? "Computer" : "Not a computer"}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{piles(c).map((x) => <span key={x.id} title={x.name} className="animate-pop-in"><DeviceArt id={x.id} size={34} /></span>)}</div>
          </div>
        ))}
        <div className="flex flex-col items-center justify-center gap-1 px-1" aria-label={left ? "Cards still to sort" : "No cards left"}>
          <span className="relative h-12 w-10">
            {left > 0 && [0, 1, 2].slice(0, Math.min(3, left)).map((i) => <span key={i} className="absolute inset-0 rounded-lg border-2 border-line bg-white shadow-sm" style={{ transform: `translate(${i * 3}px, ${-i * 3}px)` }} />)}
          </span>
          <span className="text-[11px] text-subtle">{left ? "To sort" : "All sorted"}</span>
        </div>
      </div>
    </div>
  );
}

function D2_5() {
  const out = useOut();
  const guess = out.computerGuess;
  return (
    <Panel className="space-y-4">
      <Heading kicker="What we found">Computers are in many devices, not just laptops and phones.</Heading>
      <Lead>A computer takes in information, works on it, and gives something back.</Lead>
      <div className="rounded-2xl bg-cb-mint/40 p-4">
        <p className="text-[17px] font-semibold text-cb-deep">All four devices are computers!</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {DEVICES.map((d) => (
            <span key={d.id} className="flex flex-col items-center gap-1">
              <span className="relative"><DeviceArt id={d.id} size={56} /><span className="absolute -end-1 -top-1 flex size-5 items-center justify-center rounded-full bg-cb-green text-cb-deep ring-2 ring-white"><Check className="size-3" /></span></span>
              <span className="text-[12px] font-medium">{d.name}</span>
              <span className={cn("rounded-full px-2 text-[11px] font-semibold", guess.includes(d.id) ? "bg-cb-deep text-white" : "bg-white text-muted")}>{guess.includes(d.id) ? "You chose it" : "Not chosen"}</span>
            </span>
          ))}
        </div>
        {guess.includes("unsure") && <p className="mt-3 text-[14px] text-cb-deep">You weren't sure before. Now you know!</p>}
      </div>
    </Panel>
  );
}

/* ---------------- D3 Your mission ---------------- */

export const MAY_FRAMES: Frame[] = [{ text: "My name is", ms: textMs("My name is") }, { text: "May", ms: textMs("May") }, { leds: ICONS.happy, ms: 1400 }];

export function FrameStrip({ items }: { items: { text?: string; leds?: string; label?: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ArrowRight className="size-4 text-subtle rtl:rotate-180" />}
          <LedThumb text={it.text} leds={it.leds} label={it.label} />
        </React.Fragment>
      ))}
    </div>
  );
}

function D3_1({ id }: MomentProps) {
  const r = useRunner();
  const rec = useRec(id);
  const [bMsg, setBMsg] = React.useState(false);
  const run = () => { setBMsg(false); r.run([...MAY_FRAMES, { leds: ICONS.blank, ms: 10 }], () => L().complete(id)); };
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        <Heading kicker="Your mission">The tiny computer can be a Name Badge.</Heading>
        <Lead>Press button A to see May's badge.</Lead>
        {bMsg && <Feedback tone="info" title="Nothing happened!">This badge only listens to button A.</Feedback>}
        {rec.status && (
          <div className="space-y-3 animate-fade-in">
            <FrameStrip items={[{ text: "My name is" }, { text: "May" }, { leds: ICONS.happy }]} />
            <Btn tone="line" size="sm" onClick={run} disabled={r.running}><RotateCcw className="size-4" />Replay</Btn>
          </div>
        )}
      </div>
      <div className="flex justify-center">
        <div className="rounded-[28px] bg-cb-mint/40 p-6">
          <Microbit frame={r.frame} onA={r.running ? undefined : run} onB={r.running ? undefined : () => setBMsg(true)} highlight={!rec.status && !r.running ? "A" : undefined} />
        </div>
      </div>
    </div>
  );
}
const D3_1Summary = () => <SummaryLine title="May's badge" detail={<span className="inline-flex align-middle"><FrameStrip items={[{ text: "My name is" }, { text: "May" }, { leds: ICONS.happy }]} /></span>} />;

export function MissionCard({ compact }: { compact?: boolean }) {
  const parts = [{ n: 1, t: "My name is", text: "My name is" }, { n: 2, t: "your name", text: "Lea" }, { n: 3, t: "an icon that shows how you feel", leds: ICONS.happy }];
  return (
    <div className={cn("rounded-[26px] bg-gradient-to-br from-[#fff6d8] to-[#ffe7b3] p-5 ring-1 ring-amber-200", !compact && "sm:p-7")}>
      {!compact && <p className="kicker text-amber-800">Your mission</p>}
      <p className={cn("font-semibold text-amber-950", compact ? "text-[15px]" : "mt-1 text-[20px] sm:text-[22px]")}>Make your own Name Badge. When someone presses button A, it shows:</p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {parts.map((p) => (
          <li key={p.n} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3">
            <LedThumb text={p.text} leds={p.leds} size={compact ? 40 : 50} />
            <span className="text-[15px] font-medium leading-tight"><b className="me-1 font-mono text-amber-700">{p.n}</b>{p.t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function D3_2({ id }: MomentProps) {
  const advance = useAdvance();
  return (
    <div className="space-y-4">
      <h2 data-moment-heading tabIndex={-1} className="sr-only">Your mission</h2>
      <MissionCard />
      <div className="flex justify-end"><Btn tone="go" size="lg" onClick={() => { L().complete(id); advance(); }}>I accept the mission<ArrowRight className="size-5 rtl:rotate-180" /></Btn></div>
    </div>
  );
}

/* ---------------- E1 Meet the micro:bit ---------------- */

function E1_1({ id }: MomentProps) {
  const advance = useAdvance();
  const [mode, setMode] = useMomentData<string>(id, "mode", "");
  const pick = (m: string) => { setMode(m); L().complete(id); advance(); };
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        <Heading kicker="With your partner">Find each part on your real micro:bit.</Heading>
        <Lead>Take turns: one points, one guesses.</Lead>
        <div className="flex flex-wrap gap-2.5">
          <Btn tone="go" size="lg" onClick={() => pick("real")}><Users className="size-5" />We have our micro:bit</Btn>
          <Btn tone="line" size="lg" onClick={() => pick("screen")}><Monitor className="size-5" />No micro:bit? Explore on screen</Btn>
        </div>
        {mode && <p className="text-[14px] text-muted">You chose: {mode === "real" ? "we have our micro:bit" : "explore on screen"}.</p>}
      </div>
      <BoardArt side="front" className="mx-auto max-w-[260px]" />
    </div>
  );
}

const PARTS: { id: PartId; name: string; choices: string[]; answer: number; reveal: string }[] = [
  { id: "leds", name: "LED grid", choices: ["It makes sounds", "It shows pictures and words", "It charges the battery"], answer: 1, reveal: "25 tiny lights, 5 across and 5 down. They can show pictures and words." },
  { id: "buttons", name: "Buttons A and B", choices: ["You press them to tell the micro:bit something", "They show the time", "They turn on the room lights"], answer: 0, reveal: "You press them to tell the micro:bit something." },
  { id: "chip", name: "Processor chip", choices: ["It holds the batteries", "It is a speaker", "It follows the instructions in your program"], answer: 2, reveal: "The micro:bit's brain. It follows the instructions in your program." },
  { id: "usb", name: "USB port", choices: ["It connects a cable for programs and power", "It is a secret button", "It shows pictures"], answer: 0, reveal: "Connect a cable here to send your program from the computer and to give the micro:bit power." },
  { id: "sensors", name: "Sensors", choices: ["They print on paper", "They notice things around it, like movement", "They make it waterproof"], answer: 1, reveal: "They notice things around the micro:bit, like movement. You'll use them in later lessons." },
];

function E1_2({ id }: MomentProps) {
  const [side, setSide] = useMomentData<"front" | "back">(id, "side", "front");
  const [guesses, setGuesses] = useMomentData<Record<string, number>>(id, "guesses", {});
  const [open, setOpen] = useMomentData<PartId | null>(id, "open", null);
  const part = PARTS.find((p) => p.id === open);
  const guess = (i: number) => {
    if (!part || guesses[part.id] !== undefined) return;
    const next = { ...guesses, [part.id]: i };
    setGuesses(next);
    if (Object.keys(next).length === PARTS.length) L().complete(id);
  };
  const frontDone = PARTS.filter((p) => PART_SIDE[p.id] === "front").every((p) => guesses[p.id] !== undefined);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Heading kicker="Explore">Tap a glowing dot. What do you think that part does?</Heading>
        <div className="inline-flex rounded-2xl bg-white p-1 ring-1 ring-line" role="group" aria-label="Side of the micro:bit">
          {(["front", "back"] as const).map((s) => (
            <button key={s} onClick={() => { setSide(s); setOpen(null); }} aria-pressed={side === s} className={cn("rounded-xl px-4 py-2 text-[15px] font-semibold capitalize transition", side === s ? "bg-cb-deep text-white" : "text-muted hover:text-fg")}>{s}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative mx-auto w-full max-w-[520px]">
          <BoardArt side={side} />
          {PARTS.filter((p) => PART_SIDE[p.id] === side).map((p) => {
            const done = guesses[p.id] !== undefined;
            return (
              <button key={p.id} onClick={() => setOpen(p.id)} aria-label={done ? `${p.name}, explored` : "A part to explore"}
                className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${PART_POS[p.id].x}%`, top: `${PART_POS[p.id].y}%` }}>
                {done
                  ? <span className={cn("flex size-9 items-center justify-center rounded-full bg-cb-green text-cb-deep shadow-lg ring-4", open === p.id ? "ring-white" : "ring-cb-green/30")}><Check className="size-5" /></span>
                  : <span className="relative flex size-9 items-center justify-center"><span className="absolute inset-0 animate-ping rounded-full bg-cb-green/60" /><span className={cn("relative size-6 rounded-full bg-cb-green ring-4", open === p.id ? "ring-white" : "ring-cb-green/40")} /></span>}
              </button>
            );
          })}
        </div>
        <div className="min-h-48">
          {part ? (
            <Panel className="space-y-3 animate-pop-in">
              {guesses[part.id] === undefined ? (
                <>
                  <p className="text-[18px] font-semibold">What do you think this part does?</p>
                  <div className="grid gap-2">{part.choices.map((c, i) => <Choice key={c} onClick={() => guess(i)}>{c}</Choice>)}</div>
                </>
              ) : (
                <>
                  <p className="kicker text-cb-impact">{part.name}</p>
                  <p className="text-[15px] text-muted">You guessed: {part.choices[guesses[part.id]]}</p>
                  <Feedback tone={guesses[part.id] === part.answer ? "right" : "info"} title={guesses[part.id] === part.answer ? "Good guess!" : "Interesting idea! Here's what it really does:"}>{part.reveal}</Feedback>
                </>
              )}
            </Panel>
          ) : (
            <div className="flex h-full items-center rounded-3xl border-2 border-dashed border-line p-5 text-[16px] text-muted">
              {frontDone && side === "front" ? "Now turn it over: tap Back to find the rest." : "Tap a glowing dot on the micro:bit."}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {PARTS.map((p) => guesses[p.id] !== undefined && <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-cb-mint/60 px-3 py-1 text-[13px] font-semibold text-cb-deep"><Check className="size-3.5" />{p.name}</span>)}
      </div>
    </div>
  );
}

const E1_3 = () => <Feedback tone="right" title="You found all five parts!">LED grid, buttons, processor chip, USB port and sensors.</Feedback>;

export const DISCOVER_MOMENTS: Record<string, MomentEntry> = {
  "d1.1": { C: D1_1 }, "d1.2": { C: D1_2 }, "d1.3": { C: D1_3 },
  "d2.1": { C: D2_1 }, "d2.2": { C: D2_2 }, "d2.3": { C: D2_3 }, "d2.4": { C: D2_4 }, "d2.5": { C: D2_5 },
  "d3.1": { C: D3_1, Summary: D3_1Summary }, "d3.2": { C: D3_2 },
  "e1.1": { C: E1_1 }, "e1.2": { C: E1_2 }, "e1.3": { C: E1_3 },
};

export { HelpRow };
