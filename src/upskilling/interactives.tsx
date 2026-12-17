import * as React from "react";
import { ArrowDown, ArrowUp, Check, CircleHelp, Play, RotateCcw, Sparkles, Vibrate, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT, type TKey } from "./i18n";
import type { InteractiveKey, Lang } from "./types";

/* Interactive explorations for the “Understand” stage: students predict, experiment and see
   the result, rather than read a definition. All run in the browser with a simulated micro:bit. */

type Tx = { en: string; ar: string; fr: string };
function useTx() {
  const { lang } = useT();
  return (o: Tx) => o[lang as Lang] ?? o.en;
}

/* ---------------- micro:bit simulator ---------------- */

const P = (s: string) => s.replace(/\s/g, "");
export const ICONS: Record<string, string> = {
  blank: ".........................",
  heart: P(".#.#. ##### ##### .###. ..#.."),
  happy: P("..... .#.#. ..... #...# .###."),
  sad: P("..... .#.#. ..... .###. #...#"),
  note: P("..#.. ..##. ..#.# ###.. ###.."),
  yes: P("..... ....# ...#. #.#.. .#..."),
  surprised: P(".#.#. ..... ..#.. .#.#. ..#.."),
  dot: P("..... ..... ..#.. ..... ....."),
  left: P("#.... #.... #.... #.... #...."),
  right: P("....# ....# ....# ....# ....#"),
  "0": P(".##.. #..#. #..#. #..#. .##.."), "1": P("..#.. .##.. ..#.. ..#.. .###."), "2": P(".###. ....# ..#.. .#... .####"),
  "3": P(".###. ....# ..##. ....# .###."), "4": P("..##. .#.#. #..#. ##### ...#."), "5": P("##### #.... ####. ....# ####."),
  "6": P("...#. ..#.. .###. #...# .###."), "7": P("##### ...#. ..#.. .#... #...."), "8": P(".###. #...# .###. #...# .###."), "9": P(".###. #...# .###. ..#.. .#..."),
};

export interface Frame { leds?: string; text?: string; ms: number }

/** Plays a list of frames like the micro:bit runs blocks: top to bottom. */
export function useRunner() {
  const [frame, setFrame] = React.useState<Frame>({ leds: ICONS.blank, ms: 0 });
  const [running, setRunning] = React.useState(false);
  const timers = React.useRef<number[]>([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  React.useEffect(() => stop, []);
  const run = (frames: Frame[], onDone?: () => void) => {
    stop(); setRunning(true);
    let t = 0;
    frames.forEach((f) => { timers.current.push(window.setTimeout(() => setFrame(f), t)); t += f.ms; });
    timers.current.push(window.setTimeout(() => { setRunning(false); onDone?.(); }, t));
  };
  const show = (f: Frame) => { stop(); setRunning(false); setFrame(f); };
  return { frame, running, run, show };
}

export const textMs = (s: string) => Math.max(1600, s.length * 260);
const digitFrames = (n: number): Frame[] => (n >= 0 && n <= 9 ? [{ leds: ICONS[String(n)], ms: 700 }] : [{ text: String(n), ms: textMs(String(n)) }]);

export function Microbit({ frame, onA, onB, onShake, tilt = 0, size = "md", highlight }: { frame: Frame; onA?: () => void; onB?: () => void; onShake?: () => void; tilt?: number; size?: "sm" | "md"; highlight?: "A" | "B" | "chip" | "leds" }) {
  const { t } = useT();
  const cell = size === "sm" ? 12 : 16;
  const leds = frame.leds ?? ICONS.blank;
  return (
    <div dir="ltr" className="flex flex-col items-center gap-2">
      <div className="relative flex items-center gap-3 rounded-2xl bg-ink-900 px-4 py-4 shadow-lg ring-1 ring-black/40 transition-transform duration-300" style={{ transform: `rotate(${tilt * 0.35}deg)` }}>
        <DeviceButton label="A" onClick={onA} active={highlight === "A"} />
        <div className={cn("relative grid grid-cols-5 gap-1.5 overflow-hidden rounded-md p-1", highlight === "leds" && "ring-2 ring-cb-green")} aria-label="LED display">
          {leds.split("").map((c, i) => (
            <span key={i} className={cn("rounded-[3px] transition-colors duration-150", !frame.text && c === "#" ? "led-on" : "bg-white/10")} style={{ width: cell, height: cell }} />
          ))}
          {frame.text && (
            <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden">
              <span key={frame.text + frame.ms} className="led-marquee whitespace-nowrap font-mono text-[22px] font-bold text-[#ff3b30]" style={{ ["--marquee-ms" as string]: `${frame.ms}ms`, textShadow: "0 0 6px rgb(255 59 48 / .8)" }}>{frame.text}</span>
            </div>
          )}
        </div>
        <DeviceButton label="B" onClick={onB} active={highlight === "B"} />
        <span className={cn("absolute -bottom-1.5 left-1/2 h-1.5 w-8 -translate-x-1/2 rounded-b bg-amber-300/80", highlight === "chip" && "bg-cb-green")} aria-hidden />
      </div>
      {onShake && (
        <button onClick={onShake} className="inline-flex items-center gap-1.5 rounded-full bg-cb-deep px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-brand-700"><Vibrate className="size-4" />{t("i_shake")}</button>
      )}
    </div>
  );
}

function DeviceButton({ label, onClick, active }: { label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button onClick={onClick} disabled={!onClick} aria-label={`Button ${label}`}
      className={cn("flex size-11 flex-col items-center justify-center rounded-full border-2 font-mono text-[13px] font-bold transition",
        onClick ? "cursor-pointer border-white/30 bg-ink-700 text-white hover:border-cb-green active:scale-95" : "border-white/10 bg-ink-800 text-white/30",
        active && "border-cb-green bg-cb-green text-cb-deep")}>
      {label}
    </button>
  );
}

/* ---------------- frame ---------------- */

function Frame({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  const { t } = useT();
  return (
    <section className="rounded-2xl border-2 border-cb-green/50 bg-gradient-to-b from-cb-mint/40 to-white p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cb-green text-cb-deep"><Sparkles className="size-4" /></span>
        <div>
          <p className="kicker text-cb-impact">{t("tryIt")}</p>
          <h3 className="text-[17px] font-semibold text-fg">{title}</h3>
          <p className="text-[14px] text-muted">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function Block({ children, tone = "event", active, className }: { children: React.ReactNode; tone?: "event" | "basic" | "loop" | "logic" | "var" | "input" | "pin"; active?: boolean; className?: string }) {
  const c = { event: "bg-[#1e90ff]", basic: "bg-[#1e5fb3]", loop: "bg-[#00a65a]", logic: "bg-[#00a4a6]", var: "bg-[#dc143c]", input: "bg-[#d400d4]", pin: "bg-[#b8336a]" }[tone];
  return <div dir="ltr" className={cn("rounded-md px-2.5 py-1.5 font-mono text-[12.5px] font-semibold text-white shadow-sm transition", c, active && "ring-4 ring-cb-green ring-offset-1", className)}>{children}</div>;
}

/* ---------------- 1. Computer or not? ---------------- */

const THINGS: { emoji: string; name: Tx; computer: boolean; why: Tx }[] = [
  { emoji: "📱", name: { en: "Phone", ar: "هاتف", fr: "Téléphone" }, computer: true, why: { en: "Input: touch. Processor: chip. Output: screen and sound.", ar: "المُدخل: اللمس. المعالج: الشريحة. المُخرج: الشاشة والصوت.", fr: "Entrée : le toucher. Processeur : la puce. Sortie : écran et son." } },
  { emoji: "📕", name: { en: "Book", ar: "كتاب", fr: "Livre" }, computer: false, why: { en: "A book can’t take input or process information.", ar: "الكتاب لا يأخذ مُدخلًا ولا يعالج المعلومات.", fr: "Un livre ne prend pas d’entrée et ne traite rien." } },
  { emoji: "🧺", name: { en: "Washing machine", ar: "غسالة", fr: "Machine à laver" }, computer: true, why: { en: "Input: the dial. Processor: decides the program. Output: spinning water.", ar: "المُدخل: الزر الدوّار. المعالج: يختار البرنامج. المُخرج: الدوران والماء.", fr: "Entrée : le bouton. Processeur : choisit le programme. Sortie : le tambour tourne." } },
  { emoji: "🪑", name: { en: "Chair", ar: "كرسي", fr: "Chaise" }, computer: false, why: { en: "No input, no processing, no output.", ar: "لا مُدخل، لا معالجة، لا مُخرج.", fr: "Pas d’entrée, pas de traitement, pas de sortie." } },
  { emoji: "🧮", name: { en: "Calculator", ar: "آلة حاسبة", fr: "Calculatrice" }, computer: true, why: { en: "Input: 7 + 5. Processor: adds. Output: 12.", ar: "المُدخل: ٧ + ٥. المعالج: يجمع. المُخرج: ١٢.", fr: "Entrée : 7 + 5. Processeur : additionne. Sortie : 12." } },
  { emoji: "⌚", name: { en: "Smart watch", ar: "ساعة ذكية", fr: "Montre connectée" }, computer: true, why: { en: "Input: your steps. Processor: counts. Output: the number on screen.", ar: "المُدخل: خطواتك. المعالج: يعدّ. المُخرج: الرقم على الشاشة.", fr: "Entrée : tes pas. Processeur : compte. Sortie : le nombre à l’écran." } },
  { emoji: "🚗", name: { en: "Car", ar: "سيارة", fr: "Voiture" }, computer: true, why: { en: "Modern cars have many small computers, for example for the brakes and the dashboard.", ar: "في السيارات الحديثة حواسيب صغيرة كثيرة، مثلًا للفرامل ولوحة القيادة.", fr: "Les voitures modernes ont plein de petits ordinateurs, par exemple pour les freins." } },
  { emoji: "🟩", name: { en: "micro:bit", ar: "مايكروبت", fr: "micro:bit" }, computer: true, why: { en: "Input: buttons and sensors. Processor: its chip. Output: the LED grid.", ar: "المُدخل: الأزرار والحسّاسات. المعالج: شريحته. المُخرج: شبكة الأضواء.", fr: "Entrée : boutons et capteurs. Processeur : sa puce. Sortie : la grille de LED." } },
];

function ComputerOrNot() {
  const { t } = useT();
  const tx = useTx();
  const [answers, setAnswers] = React.useState<Record<number, boolean>>({});
  const [open, setOpen] = React.useState<number | null>(null);
  return (
    <Frame title={t("i_computer_title")} hint={t("i_computer_hint")}>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {THINGS.map((th, i) => {
          const a = answers[i];
          const right = a !== undefined && a === th.computer;
          return (
            <div key={i} className={cn("rounded-xl border-2 bg-white p-3 text-center transition", a === undefined ? "border-line" : right ? "border-cb-green" : "border-amber-400")}>
              <div className="text-[34px] leading-none">{th.emoji}</div>
              <p className="mt-1.5 text-[14px] font-semibold">{tx(th.name)}</p>
              {a === undefined ? (
                <div className="mt-2 flex justify-center gap-1.5">
                  <button onClick={() => { setAnswers({ ...answers, [i]: true }); setOpen(i); }} className="rounded-md bg-cb-deep px-2 py-1 text-[12px] font-semibold text-white" aria-label={`${tx(th.name)}: computer`}><Check className="size-3.5" /></button>
                  <button onClick={() => { setAnswers({ ...answers, [i]: false }); setOpen(i); }} className="rounded-md bg-slate-200 px-2 py-1 text-[12px] font-semibold text-slate-700" aria-label={`${tx(th.name)}: not a computer`}><X className="size-3.5" /></button>
                </div>
              ) : (
                <button onClick={() => setOpen(open === i ? null : i)} className={cn("mt-2 text-[12px] font-semibold", right ? "text-cb-impact" : "text-amber-700")}>{th.computer ? t("i_isComputer") : t("i_notComputer")}</button>
              )}
              {open === i && a !== undefined && <p className="mt-1.5 text-start text-[12px] leading-snug text-muted">{tx(th.why)}</p>}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-muted">{Object.keys(answers).length}/{THINGS.length} · {Object.entries(answers).filter(([i, a]) => THINGS[+i].computer === a).length} ✓</p>
    </Frame>
  );
}

/* ---------------- 2. Input → Processor → Output ---------------- */

function IPO() {
  const { t } = useT();
  const tx = useTx();
  const r = useRunner();
  const [phase, setPhase] = React.useState<0 | 1 | 2 | 3>(0);
  const [btn, setBtn] = React.useState<"A" | "B" | null>(null);
  const press = (b: "A" | "B") => {
    setBtn(b); setPhase(1);
    window.setTimeout(() => setPhase(2), 600);
    window.setTimeout(() => { setPhase(3); r.show({ leds: b === "A" ? ICONS.happy : ICONS.heart, ms: 0 }); }, 1200);
  };
  const steps: { k: TKey; body: Tx }[] = [
    { k: "i_input", body: { en: `You pressed button ${btn ?? "A"}`, ar: `ضغطت على الزر ${btn ?? "A"}`, fr: `Tu as appuyé sur ${btn ?? "A"}` } },
    { k: "i_processor", body: { en: "The chip follows the program", ar: "الشريحة تتبع البرنامج", fr: "La puce suit le programme" } },
    { k: "i_output", body: { en: btn === "B" ? "A heart on the LEDs" : "A smiley on the LEDs", ar: btn === "B" ? "قلب على الأضواء" : "وجه مبتسم على الأضواء", fr: btn === "B" ? "Un cœur sur les LED" : "Un smiley sur les LED" } },
  ];
  return (
    <Frame title={t("i_ipo_title")} hint={t("i_ipo_hint")}>
      <div className="flex flex-col items-center gap-5 md:flex-row md:justify-center">
        <Microbit frame={r.frame} onA={() => press("A")} onB={() => press("B")} highlight={phase === 1 ? btn ?? undefined : phase === 2 ? "chip" : phase === 3 ? "leds" : undefined} />
        <ol className="grid w-full max-w-sm gap-2">
          {steps.map((s, i) => (
            <li key={s.k} className={cn("flex items-center gap-3 rounded-xl border-2 bg-white px-3 py-2.5 transition", phase === i + 1 ? "border-cb-green shadow-md" : phase > i + 1 ? "border-cb-green/40" : "border-line opacity-70")}>
              <span className={cn("flex size-7 items-center justify-center rounded-full font-mono text-[13px] font-bold", phase >= i + 1 ? "bg-cb-green text-cb-deep" : "bg-slate-100 text-slate-500")}>{i + 1}</span>
              <div><p className="text-[14px] font-semibold">{t(s.k)}</p>{phase >= i + 1 && <p className="text-[13px] text-muted">{tx(s.body)}</p>}</div>
            </li>
          ))}
        </ol>
      </div>
    </Frame>
  );
}

/* ---------------- 3. Sequencing ---------------- */

function Sequencing() {
  const { t } = useT();
  const tx = useTx();
  const r = useRunner();
  const [name, setName] = React.useState("May");
  const intro = tx({ en: "My name is", ar: "My name is", fr: "My name is" });
  type B = { id: "intro" | "name" | "icon" };
  const [order, setOrder] = React.useState<B[]>([{ id: "icon" }, { id: "name" }, { id: "intro" }]);
  const [result, setResult] = React.useState<string[] | null>(null);
  const label = (b: B) => (b.id === "intro" ? `show string "${intro}"` : b.id === "name" ? `show string "${name}"` : "show icon 🙂");
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= order.length) return; const o = [...order]; [o[i], o[j]] = [o[j], o[i]]; setOrder(o); setResult(null); };
  const runA = () => {
    const frames: Frame[] = order.map((b) => (b.id === "icon" ? { leds: ICONS.happy, ms: 1200 } : { text: b.id === "intro" ? intro : name, ms: textMs(b.id === "intro" ? intro : name) }));
    r.run([...frames, { leds: ICONS.blank, ms: 10 }], () => setResult(order.map((b) => b.id)));
  };
  const ok = result?.join() === "intro,name,icon";
  return (
    <Frame title={t("i_sequence_title")} hint={t("i_sequence_hint")}>
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <div className="flex-1 space-y-2">
          <label className="flex items-center gap-2 text-[13px] text-muted">{tx({ en: "Your name", ar: "اسمك", fr: "Ton prénom" })}
            <input value={name} maxLength={12} onChange={(e) => { setName(e.target.value || "May"); setResult(null); }} className="h-8 w-36 rounded-md border border-line-strong bg-white px-2 text-[14px] text-fg" />
          </label>
          <Block tone="input">on button A pressed</Block>
          <div className="ms-4 space-y-1.5 border-s-4 border-[#d400d4]/40 ps-2">
            {order.map((b, i) => (
              <div key={b.id} className="flex items-center gap-1.5">
                <Block tone="basic" className="flex-1">{label(b)}</Block>
                <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-md border border-line bg-white p-1.5 disabled:opacity-30" aria-label={t("i_up")}><ArrowUp className="size-4" /></button>
                <button onClick={() => move(i, 1)} disabled={i === order.length - 1} className="rounded-md border border-line bg-white p-1.5 disabled:opacity-30" aria-label={t("i_down")}><ArrowDown className="size-4" /></button>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Microbit frame={r.frame} onA={r.running ? undefined : runA} />
          <p className="text-[12px] text-muted">{t("i_pressA")} ▶</p>
        </div>
      </div>
      {result && (
        <div className={cn("mt-4 rounded-xl px-4 py-3 text-[14px]", ok ? "bg-cb-mint/70 text-cb-deep" : "bg-amber-50 text-amber-900")}>
          {ok
            ? tx({ en: `It introduces you: “${intro}” → “${name}” → 🙂. The order is right!`, ar: `البطاقة تقدّمك: «${intro}» ← «${name}» ← 🙂. الترتيب صحيح!`, fr: `Ton badge te présente : « ${intro} » → « ${name} » → 🙂. Bon ordre !` })
            : tx({ en: "The micro:bit followed your blocks from top to bottom, but the badge doesn’t make sense yet. Change the order and try again.", ar: "اتّبع المايكروبت كتلك من الأعلى إلى الأسفل، لكن البطاقة لا تبدو منطقية بعد. غيّر الترتيب وحاول مجددًا.", fr: "Le micro:bit a suivi tes blocs de haut en bas, mais le badge n’a pas encore de sens. Change l’ordre et réessaie." })}
        </div>
      )}
    </Frame>
  );
}

/* ---------------- 4. Events ---------------- */

function Events() {
  const { t } = useT();
  const tx = useTx();
  const r = useRunner();
  const [active, setActive] = React.useState<"A" | "B" | "shake" | null>(null);
  const [log, setLog] = React.useState<string[]>([]);
  const fire = (e: "A" | "B" | "shake") => {
    setActive(e);
    const frames: Frame[] = e === "A" ? [{ leds: ICONS.note, ms: 600 }, { leds: ICONS.blank, ms: 250 }, { leds: ICONS.note, ms: 600 }] : e === "B" ? [{ leds: ICONS.heart, ms: 1000 }] : [{ leds: ICONS.surprised, ms: 1000 }];
    r.run(frames, () => setActive(null));
    setLog((l) => [`${e === "shake" ? "on shake" : `on button ${e} pressed`} → ${tx({ en: "ran its blocks", ar: "نفّذ كتله", fr: "a exécuté ses blocs" })}`, ...l].slice(0, 4));
  };
  return (
    <Frame title={t("i_events_title")} hint={t("i_events_hint")}>
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <div className="flex-1 space-y-3">
          {([["A", "on button A pressed", "show icon 🎵 ×2"], ["B", "on button B pressed", "show icon ❤️"], ["shake", "on shake", "show icon 😮"]] as const).map(([k, ev, body]) => (
            <div key={k}>
              <Block tone="input" active={active === k}>{ev}</Block>
              <div className="ms-4 mt-1 border-s-4 border-[#d400d4]/40 ps-2"><Block tone="basic">{body}</Block></div>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center gap-3">
          <Microbit frame={r.frame} onA={() => fire("A")} onB={() => fire("B")} onShake={() => fire("shake")} highlight={active === "A" || active === "B" ? active : undefined} />
          <ul className="w-56 space-y-1 text-[12px] text-muted" dir="ltr">{log.map((l, i) => <li key={i} className={cn(i === 0 && "font-semibold text-fg")}>{l}</li>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- 5. Loops ---------------- */

function Loops() {
  const { t } = useT();
  const tx = useTx();
  const r = useRunner();
  const [n, setN] = React.useState(4);
  const copy = n * 3;
  const loop = 4;
  const play = () => {
    const flashes: Frame[] = [];
    for (let i = 0; i < Math.min(n, 12); i++) flashes.push({ leds: ICONS.note, ms: n > 12 ? 160 : 450 }, { leds: ICONS.blank, ms: n > 12 ? 90 : 200 });
    const msg = tx({ en: "I like music!", ar: "I like music!", fr: "I like music!" });
    r.run([...flashes, { leds: ICONS["3"], ms: 600 }, { leds: ICONS["2"], ms: 600 }, { leds: ICONS["1"], ms: 600 }, { text: msg, ms: textMs(msg) }, { leds: ICONS.blank, ms: 10 }]);
  };
  return (
    <Frame title={t("i_loops_title")} hint={t("i_loops_hint")}>
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <div className="flex-1 space-y-4">
          <label className="block">
            <span className="text-[14px] font-semibold">repeat <span className="rounded bg-white px-1.5 font-mono">{n}</span> {t("i_times")}</span>
            <input type="range" min={1} max={100} value={n} onChange={(e) => setN(+e.target.value)} className="mt-2 w-full accent-[#1e6b4a]" />
          </label>
          <div className="space-y-2">
            {[{ k: "i_copyBlocks" as TKey, v: copy, c: "bg-amber-400" }, { k: "i_loopBlocks" as TKey, v: loop, c: "bg-cb-green" }].map((row) => (
              <div key={row.k}>
                <div className="flex justify-between text-[13px]"><span>{t(row.k)}</span><span className="font-mono font-semibold">{row.v} {t("i_blocks")}</span></div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-white"><div className={cn("h-full rounded-full transition-all", row.c)} style={{ width: `${Math.min(100, (row.v / 300) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <Block tone="input">on button A pressed</Block>
            <div className="ms-4 space-y-1 border-s-4 border-[#d400d4]/40 ps-2">
              <Block tone="loop">repeat {n} times</Block>
              <div className="ms-4 space-y-1 border-s-4 border-[#00a65a]/40 ps-2"><Block tone="basic">show icon 🎵</Block><Block tone="basic">pause (ms) 500</Block><Block tone="basic">clear screen</Block></div>
            </div>
          </div>
          <p className="text-[13px] text-muted">{tx({ en: `Without a loop you would copy the same 3 blocks ${n} times.`, ar: `من دون حلقة ستنسخ الكتل الثلاث نفسها ${n} مرة.`, fr: `Sans boucle, tu copierais les 3 mêmes blocs ${n} fois.` })}</p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <Microbit frame={r.frame} onA={r.running ? undefined : play} />
          <p className="text-[12px] text-muted">{t("i_pressA")} ▶</p>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- 6. Accelerometer ---------------- */

function Accelerometer() {
  const { t } = useT();
  const tx = useTx();
  const [tilt, setTilt] = React.useState(0);
  const [shook, setShook] = React.useState(false);
  const x = Math.round(Math.sin((tilt * Math.PI) / 180) * 1024);
  const frame: Frame = { leds: shook ? ICONS.surprised : tilt < -20 ? ICONS.left : tilt > 20 ? ICONS.right : ICONS.dot, ms: 0 };
  return (
    <Frame title={t("i_accel_title")} hint={t("i_accel_hint")}>
      <div className="flex flex-col items-center gap-5 md:flex-row md:justify-center">
        <Microbit frame={frame} tilt={tilt} onShake={() => { setShook(true); window.setTimeout(() => setShook(false), 900); }} />
        <div className="w-full max-w-xs space-y-3">
          <input type="range" min={-90} max={90} value={tilt} onChange={(e) => setTilt(+e.target.value)} className="w-full accent-[#1e6b4a]" aria-label="tilt" />
          <div className="flex justify-between text-[12px] text-muted" dir="ltr"><span>← left</span><span>flat</span><span>right →</span></div>
          <div dir="ltr" className="rounded-xl bg-ink-900 px-4 py-3 font-mono text-[14px] text-cb-green">acceleration (mg) x = {x}<br />gesture = {shook ? "shake" : tilt < -20 ? "tilt left" : tilt > 20 ? "tilt right" : "screen up"}</div>
          <p className="text-[13px] text-muted">{tx({ en: "A step makes the micro:bit shake a little. The “on shake” event can count it!", ar: "كل خطوة تهزّ المايكروبت قليلًا. حدث “on shake” يستطيع عدّها!", fr: "Chaque pas secoue un peu le micro:bit. L’événement “on shake” peut le compter !" })}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- 7. Variables ---------------- */

function Variables() {
  const { t } = useT();
  const tx = useTx();
  const r = useRunner();
  const [steps, setSteps] = React.useState(0);
  const [len, setLen] = React.useState(65);
  const [flash, setFlash] = React.useState(false);
  const shake = () => { const v = steps + 1; setSteps(v); setFlash(true); window.setTimeout(() => setFlash(false), 300); r.run(digitFrames(v)); };
  const reset = () => { setSteps(0); r.run(digitFrames(0)); };
  const meters = ((steps * len) / 100).toFixed(2);
  const showDistance = () => r.run([{ text: `${meters} m`, ms: textMs(`${meters} m`) }, { leds: ICONS.blank, ms: 10 }]);
  return (
    <Frame title={t("i_var_title")} hint={t("i_var_hint")}>
      <div className="flex flex-col items-center gap-6 md:flex-row md:justify-center">
        <Microbit frame={r.frame} onShake={shake} onB={reset} onA={showDistance} />
        <div className="w-full max-w-sm space-y-4">
          <div className="flex items-end gap-3" dir="ltr">
            <div className={cn("relative rounded-xl border-4 border-[#dc143c] bg-white px-5 pb-3 pt-5 text-center transition", flash && "scale-105")}>
              <span className="absolute -top-3 left-3 rounded-md bg-[#dc143c] px-2 py-0.5 font-mono text-[12px] font-bold text-white">steps</span>
              <span className="font-mono text-[36px] font-bold tabular">{steps}</span>
            </div>
            <div className="text-[12px] text-muted"><p>{t("i_name")}: <b className="font-mono text-fg">steps</b></p><p>{t("i_value")}: <b className="font-mono text-fg">{steps}</b></p></div>
          </div>
          <div className="space-y-1" dir="ltr">
            <Block tone="input">on shake</Block>
            <div className="ms-4 space-y-1 border-s-4 border-[#d400d4]/40 ps-2"><Block tone="var">change steps by 1</Block><Block tone="basic">show number steps</Block></div>
            <Block tone="input">on button B pressed</Block>
            <div className="ms-4 border-s-4 border-[#d400d4]/40 ps-2"><Block tone="var">set steps to 0</Block></div>
          </div>
          <label className="block text-[13px]">
            {t("i_stepLength")}: <b className="font-mono">{len} cm</b>
            <input type="range" min={40} max={90} value={len} onChange={(e) => setLen(+e.target.value)} className="mt-1 w-full accent-[#1e6b4a]" />
          </label>
          <p className="rounded-lg bg-white px-3 py-2 font-mono text-[13px]" dir="ltr">distance = {steps} × {len} cm = <b>{meters} m</b></p>
          <p className="text-[12px] text-muted">{tx({ en: "Shake = one step · B = reset to 0 · A = show the distance", ar: "هزّ = خطوة · B = إعادة إلى ٠ · A = عرض المسافة", fr: "Secouer = un pas · B = remise à 0 · A = afficher la distance" })}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- 8. Sensors: input or output? ---------------- */

const PARTS: { name: string; kind: "input" | "output" | "processor"; why: Tx }[] = [
  { name: "DHT11", kind: "input", why: { en: "It senses the temperature and brings the data in.", ar: "يستشعر الحرارة ويُدخل البيانات.", fr: "Il mesure la température et fait entrer les données." } },
  { name: "micro:bit", kind: "processor", why: { en: "It runs your code and decides what to do.", ar: "يشغّل برنامجك ويقرّر ماذا يفعل.", fr: "Il exécute ton code et décide quoi faire." } },
  { name: "OLED", kind: "output", why: { en: "It shows text and numbers.", ar: "يعرض النصوص والأرقام.", fr: "Il affiche du texte et des nombres." } },
  { name: "Rainbow LED", kind: "output", why: { en: "It shows coloured light.", ar: "يُظهر ضوءًا ملوّنًا.", fr: "Il montre de la lumière colorée." } },
  { name: "Servo", kind: "output", why: { en: "It creates movement: it moves the fan.", ar: "ينتج حركة: يحرّك المروحة.", fr: "Il crée un mouvement : il fait bouger le ventilateur." } },
];

function SensorsIO() {
  const { t } = useT();
  const tx = useTx();
  const [ans, setAns] = React.useState<Record<string, string>>({});
  const opts: { k: "input" | "processor" | "output"; l: TKey }[] = [{ k: "input", l: "i_input" }, { k: "processor", l: "i_processor" }, { k: "output", l: "i_output" }];
  return (
    <Frame title={t("i_io_title")} hint={t("i_io_hint")}>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {PARTS.map((p) => {
          const a = ans[p.name];
          return (
            <div key={p.name} className={cn("rounded-xl border-2 bg-white p-3", !a ? "border-line" : a === p.kind ? "border-cb-green" : "border-amber-400")}>
              <p className="font-mono text-[14px] font-bold" dir="ltr">{p.name}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {opts.map((o) => (
                  <button key={o.k} onClick={() => setAns({ ...ans, [p.name]: o.k })}
                    className={cn("rounded-md px-2 py-1 text-[12px] font-semibold", a === o.k ? (o.k === p.kind ? "bg-cb-green text-cb-deep" : "bg-amber-300 text-amber-950") : "bg-slate-100 text-slate-700 hover:bg-slate-200")}>
                    {t(o.l)}
                  </button>
                ))}
              </div>
              {a && <p className="mt-2 text-[12px] text-muted">{a === p.kind ? "✓ " : "↺ "}{tx(p.why)}</p>}
            </div>
          );
        })}
      </div>
    </Frame>
  );
}

/* ---------------- 9. Conditional: Room Buddy ---------------- */

function Conditional() {
  const { t } = useT();
  const tx = useTx();
  const [temp, setTemp] = React.useState(24);
  const [thr, setThr] = React.useState(20);
  const hot = temp > thr;
  return (
    <Frame title={t("i_cond_title")} hint={t("i_cond_hint")}>
      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <label className="block text-[14px]">🌡️ {t("i_temp")}: <b className="font-mono">{temp}°C</b>
            <input type="range" min={10} max={40} value={temp} onChange={(e) => setTemp(+e.target.value)} className="mt-1 w-full accent-[#dc143c]" />
          </label>
          <label className="block text-[14px]">{t("i_threshold")}: <b className="font-mono">{thr}°C</b>
            <input type="range" min={15} max={30} value={thr} onChange={(e) => setThr(+e.target.value)} className="mt-1 w-full accent-[#1e6b4a]" />
          </label>
          <div className="space-y-1" dir="ltr">
            <Block tone="loop">forever</Block>
            <div className="ms-4 space-y-1 border-s-4 border-[#00a65a]/40 ps-2">
              <Block tone="var">set temp to DHT11 temperature (P1)</Block>
              <Block tone="logic" active={hot}>if temp &gt; {thr} then</Block>
              <div className={cn("ms-4 space-y-1 border-s-4 ps-2 transition", hot ? "border-cb-green" : "border-slate-200 opacity-50")}>
                <Block tone="basic">show icon 🙁</Block><Block tone="basic">rainbow LED red</Block><Block tone="loop">repeat: servo 0° · pause · servo 90° · pause</Block>
              </div>
              <Block tone="logic" active={!hot}>else</Block>
              <div className={cn("ms-4 space-y-1 border-s-4 ps-2 transition", !hot ? "border-cb-green" : "border-slate-200 opacity-50")}>
                <Block tone="basic">show icon 🙂</Block><Block tone="basic">rainbow LED blue</Block><Block tone="basic">servo 0°</Block>
              </div>
              <Block tone="basic">pause (ms) 2000</Block>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4">
          <Microbit frame={{ leds: hot ? ICONS.sad : ICONS.happy, ms: 0 }} size="sm" />
          <div dir="ltr" className="w-44 rounded-md border-4 border-ink-800 bg-ink-950 px-3 py-2 font-mono text-[13px] text-sky-200">Temp: {temp} C</div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-center gap-1">
              <span className={cn("size-10 rounded-full ring-4 ring-white transition-colors", hot ? "bg-red-500 shadow-[0_0_18px_4px_rgb(239_68_68/.6)]" : "bg-blue-500 shadow-[0_0_18px_4px_rgb(59_130_246/.55)]")} />
              <span className="text-[11px] text-muted">Rainbow LED</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 40 40" className={cn("size-12", hot && "fan-swing")} aria-hidden>
                <rect x="17" y="30" width="6" height="9" rx="1" fill="#2b302d" />
                <path d="M20 31 L8 10 Q20 2 32 10 Z" fill={hot ? "#36e29d" : "#cbd5e1"} stroke="#0c3b28" strokeWidth="1.2" />
              </svg>
              <span className="text-[11px] text-muted">{hot ? t("i_fanOn") : t("i_fanOff")}</span>
            </div>
          </div>
          <p className={cn("max-w-52 rounded-lg px-3 py-2 text-center text-[13px]", hot ? "bg-red-50 text-red-800" : "bg-cb-mint/60 text-cb-deep")}>
            {hot ? tx({ en: `${temp} > ${thr} is TRUE → the “then” branch runs.`, ar: `${temp} > ${thr} صحيح ← يعمل فرع «فـ».`, fr: `${temp} > ${thr} est VRAI → la branche « alors » s’exécute.` }) : tx({ en: `${temp} > ${thr} is FALSE → the “else” branch runs.`, ar: `${temp} > ${thr} خطأ ← يعمل فرع «وإلا».`, fr: `${temp} > ${thr} est FAUX → la branche « sinon » s’exécute.` })}
          </p>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- registry ---------------- */

export const INTERACTIVES: Record<InteractiveKey, { component: () => React.ReactElement; label: string }> = {
  "computer-or-not": { component: ComputerOrNot, label: "Computer or not? (sorting)" },
  ipo: { component: IPO, label: "Input → Processor → Output (simulation)" },
  sequence: { component: Sequencing, label: "Sequencing blocks (simulation)" },
  events: { component: Events, label: "Events explorer (simulation)" },
  loops: { component: Loops, label: "Loop vs copy (experiment)" },
  accelerometer: { component: Accelerometer, label: "Accelerometer tilt (simulation)" },
  variables: { component: Variables, label: "Steps variable (simulation)" },
  "sensors-io": { component: SensorsIO, label: "Input or output? (sorting)" },
  conditional: { component: Conditional, label: "Room Buddy conditional (experiment)" },
};

export function Interactive({ id }: { id: InteractiveKey }) {
  const C = INTERACTIVES[id]?.component;
  return C ? <C /> : <p className="flex items-center gap-2 text-muted"><CircleHelp className="size-4" />{id}</p>;
}

export { Play, RotateCcw };
