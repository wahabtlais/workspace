import * as React from "react";
import { Link } from "react-router";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ArrowRight, Check, FileSearch, Hand, HeartHandshake, Lightbulb, MessageSquarePlus, NotebookPen, Repeat2, Rocket, Send, Sparkles, ThumbsUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { CHAT_STARTERS, PREP_ACTIONS, prepAsk, prepAssist, prepContextChips, teacherChat, type ChatAnswer, type PrepContext } from "../assist";
import { classAdvice, currentLesson, pairAdvice, type ClassAdvice, type PairNeed } from "../recommend";
import { TODAY } from "../seed";
import { newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import type { Klass } from "../types";
import { Empty, PageTitle } from "../ui";
import { tt, useT } from "../i18n";

/* Everything the assistant does for teachers: recommendations per class and per pair, a helper beside the lesson plan,
   and a page to ask anything. It is simulated: answers are put together from the platform's records with fixed rules
   (recommend.ts, assist.ts), they show what they are based on, and nothing is saved or sent unless the teacher does it. */

const SIMULATED = () => tt("Simulated AI: answers come from your lessons and class records by fixed rules.");

/* ---------------- per class ---------------- */

const ADVICE_LOOK: Record<ClassAdvice["tone"], { icon: React.ReactNode; tile: string; card: string }> = {
  now: { icon: <Hand />, tile: "bg-rose-600 text-white", card: "bg-rose-50 ring-rose-200" },
  repeat: { icon: <Repeat2 />, tile: "bg-orange-500 text-white", card: "bg-orange-50 ring-orange-200" },
  plan: { icon: <Lightbulb />, tile: "bg-sky-600 text-white", card: "bg-sky-50 ring-sky-200" },
  good: { icon: <ThumbsUp />, tile: "bg-emerald-600 text-white", card: "bg-emerald-50 ring-emerald-200" },
};

export function ClassAdviceCards({ k, base = "/teach", max }: { k: Klass; base?: "/teach" | "/trainer"; max?: number }) {
  const d = useUpData();
  const list = React.useMemo(() => classAdvice(d, k, base), [d, k, base]);
  if (!list.length) return <Empty>{tt("Recommendations appear when the class starts its first lesson.")}</Empty>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.slice(0, max).map((a) => { const s = ADVICE_LOOK[a.tone]; return (
        <li key={a.key} className={cn("flex flex-col rounded-2xl p-4 ring-1", s.card)}>
          <div className="flex items-start gap-3">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl [&_svg]:size-[18px]", s.tile)}>{s.icon}</span>
            <p className="pt-1 text-[15.5px] font-bold leading-tight">{a.title}</p>
          </div>
          <p className="mt-2.5 text-[14px] leading-snug">{a.todo}</p>
          <p className="mt-auto flex items-center gap-1 pt-3 text-[12px] text-fg/60"><FileSearch className="size-3.5 shrink-0" />{a.because}</p>
          {a.to && <Link to={a.to} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-cb-impact hover:underline">{a.link}<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>}
        </li>
      ); })}
    </ul>
  );
}

/* ---------------- per pair ---------------- */

const NEED: Record<PairNeed, { label: string; icon: React.ReactNode; chip: string; card: string }> = {
  check: { get label() { return tt("Check on them"); }, icon: <HeartHandshake />, chip: "bg-amber-200 text-amber-950", card: "border-s-amber-400" },
  stretch: { get label() { return tt("Ready for more"); }, icon: <Rocket />, chip: "bg-violet-200 text-violet-950", card: "border-s-violet-500" },
  fine: { get label() { return tt("Going well"); }, icon: <ThumbsUp />, chip: "bg-emerald-200 text-emerald-950", card: "border-s-emerald-500" },
};

/** One card per pair: what to do, and why. Grouped by what to do, not ranked. */
export function PairAdviceList({ k, base = "/teach" }: { k: Klass; base?: "/teach" | "/trainer" }) {
  const d = useUpData();
  const [show, setShow] = React.useState<PairNeed | "all">("all");
  const lessonId = currentLesson(d, k);
  const list = React.useMemo(() => pairAdvice(d, k, lessonId), [d, k, lessonId]);
  const lesson = d.lessons.find((l) => l.id === lessonId);
  if (!list.length || !lesson) return <Empty>{tt("Recommendations for each pair appear when the class starts a lesson.")}</Empty>;
  const shown = list.filter((p) => show === "all" || p.need === show);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="me-auto flex items-center gap-2 text-[16px] font-bold"><Sparkles className="size-5 text-ai-600" />{tt("What each pair needs")} <span className="text-[13px] font-normal text-muted">in {lesson.title}</span></p>
        {(["all", "check", "stretch", "fine"] as const).map((n) => { const c = n === "all" ? list.length : list.filter((p) => p.need === n).length; return c ? (
          <button key={n} onClick={() => setShow(n)} aria-pressed={show === n} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold transition [&_svg]:size-3.5", show === n ? "bg-cb-deep text-white" : n === "all" ? "bg-slate-100 text-slate-800" : NEED[n].chip)}>{n !== "all" && NEED[n].icon}{n === "all" ? tt("All pairs") : NEED[n].label} {c}</button>
        ) : null; })}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((p) => { const s = NEED[p.need]; return (
          <li key={p.learnerId}>
            <Link to={`${base}/pairs/${p.learnerId}`} className={cn("block h-full rounded-2xl border border-s-[6px] border-line bg-surface p-4 transition hover:shadow-card", s.card)}>
              <span className="flex items-center gap-2"><b className="min-w-0 flex-1 truncate text-[16px]">{p.name}</b><span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold [&_svg]:size-3.5", s.chip)}>{s.icon}{s.label}</span></span>
              <span className="mt-1.5 block text-[14px] leading-snug">{p.todo}</span>
              {p.total > 0 && <span className="mt-3 flex gap-0.5" aria-hidden>{Array.from({ length: p.total }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < p.done ? "bg-cb-green" : "bg-black/10")} />)}</span>}
              {p.because.length > 0 && <span className="mt-2 block text-[12px] text-muted">{p.because.join(" · ")}</span>}
            </Link>
          </li>
        ); })}
      </ul>
      <p className="mt-2 text-[12px] text-muted">{tt("About the pair's work in this lesson, not about either student.")} {SIMULATED()}</p>
    </section>
  );
}

/* ---------------- chat ---------------- */

interface Msg { id: string; q?: string; a?: ChatAnswer }
interface Chats { threads: Record<string, Msg[]>; add: (k: string, m: Msg) => void; clear: (k: string) => void }
/** Conversations stay in this browser tab; they are not sent or shared. */
const useChats = create<Chats>()(persist((set) => ({
  threads: {},
  add: (k, m) => set((s) => ({ threads: { ...s.threads, [k]: [...(s.threads[k] ?? []), m].slice(-40) } })),
  clear: (k) => set((s) => ({ threads: { ...s.threads, [k]: [] } })),
}), { name: "codebrave-teacher-chat-v1", storage: createJSONStorage(() => sessionStorage) }));

function Answer({ a, onSave }: { a: ChatAnswer; onSave?: (a: ChatAnswer) => void }) {
  const [saved, setSaved] = React.useState(false);
  return (
    <div className="flex gap-2.5 animate-fade-in">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ai-600 text-white"><Sparkles className="size-4" /></span>
      <div className="min-w-0 flex-1 rounded-2xl rounded-ss-md bg-ai-50 px-4 py-3 ring-1 ring-ai-200">
        <p className="text-[14.5px] font-bold text-ai-700">{a.title}</p>
        <ul className="mt-1.5 space-y-1.5">{a.items.map((x, i) => <li key={i} className="flex gap-2 text-[14px] leading-snug"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ai-500" />{x}</li>)}</ul>
        {a.note && <p className="mt-2 text-[12.5px] text-muted">{a.note}</p>}
        {!!a.evidence?.length && <p className="mt-2.5 flex gap-1.5 text-[12px] text-muted"><FileSearch className="mt-0.5 size-3.5 shrink-0" /><span>{a.evidence.slice(0, 3).join(" · ")}</span></p>}
        {(a.links?.length || onSave) && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {a.links?.map((l) => <Link key={l.to + l.label} to={l.to} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[13px] font-semibold text-cb-impact ring-1 ring-line hover:ring-cb-green">{l.label}<ArrowRight className="size-3.5 rtl:rotate-180" /></Link>)}
            {onSave && <button disabled={saved} onClick={() => { onSave(a); setSaved(true); }} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[13px] font-semibold text-ai-700 ring-1 ring-ai-200 hover:bg-ai-100">{saved ? <><Check className="size-3.5" />{tt("In my notes")}</> : <><NotebookPen className="size-3.5" />{tt("Save to my notes")}</>}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

function Chat({ id, answer, starters, hello, onSave, className, placeholder }: {
  id: string; answer: (q: string) => ChatAnswer; starters: { label: string; run?: () => ChatAnswer }[]; hello: React.ReactNode; onSave?: (a: ChatAnswer) => void; className?: string; placeholder: string;
}) {
  const msgs = useChats((s) => s.threads[id]) ?? [];
  const { add, clear } = useChats.getState();
  const [q, setQ] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [msgs.length, busy]);
  const send = (text: string, run?: () => ChatAnswer) => {
    if (!text.trim() || busy) return;
    add(id, { id: newId("m"), q: text.trim() });
    setQ(""); setBusy(true);
    window.setTimeout(() => { add(id, { id: newId("m"), a: (run ?? (() => answer(text)))() }); setBusy(false); }, 600);
  };
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-2xl border border-ai-200 bg-surface shadow-card", className)}>
      <div ref={box} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!msgs.length && <div className="rounded-2xl bg-ai-50 p-4 text-[14px] text-ai-900">{hello}</div>}
        {msgs.map((m) => m.q ? <p key={m.id} className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md bg-cb-deep px-4 py-2 text-[14px] text-white">{m.q}</p> : m.a ? <Answer key={m.id} a={m.a} onSave={onSave} /> : null)}
        {busy && <p className="flex items-center gap-1.5 ps-11 text-[13px] text-ai-700" role="status"><span className="flex gap-1" aria-hidden>{[0, 150, 300].map((x) => <span key={x} className="size-1.5 animate-bounce rounded-full bg-ai-500" style={{ animationDelay: `${x}ms` }} />)}</span>{tt("Looking at your records")}</p>}
      </div>
      <div className="border-t border-ai-200/70 bg-ai-50/40 p-3">
        <div className="-mx-1 mb-2.5 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-thin">
          {starters.map((s) => <button key={s.label} disabled={busy} onClick={() => send(s.label, s.run)} className="shrink-0 whitespace-nowrap rounded-full border border-ai-200 bg-white px-2.5 py-1 text-[12.5px] font-medium text-ai-700 transition hover:bg-ai-100 disabled:opacity-60">{s.label}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(q); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-10 min-w-0 flex-1 rounded-xl border border-line-strong bg-surface px-3 text-[14px] focus:border-ai-300 focus:outline-none focus:ring-2 focus:ring-ai-100" />
          <Button type="submit" disabled={busy || !q.trim()} aria-label={tt("Send")}><Send /></Button>
          {msgs.length > 0 && <Button type="button" variant="ghost" aria-label={tt("Clear this chat")} title={tt("Clear this chat")} onClick={() => clear(id)}><Trash2 /></Button>}
        </form>
      </div>
    </div>
  );
}

/** The assistant that sits beside a lesson plan. It knows the lesson, the class and the session. */
export function LessonAssistant({ ctx, className }: { ctx: PrepContext; className?: string }) {
  const { lesson, klass } = ctx;
  const save = (a: ChatAnswer) => {
    upUpdate((dd) => { dd.prepNotes.unshift({ id: newId("pn"), teacherId: ctx.teacherId, lessonId: lesson.id, classId: klass.id, title: a.title, items: a.items, date: TODAY }); });
    notify(tt("Saved to your prep notes"));
  };
  const main = new Set(["checklist", "simplify", "questions", "timing", "differentiate", ...lesson.strategies.filter((x) => x !== "explore")]);
  return (
    <section aria-label={tt("Lesson assistant")} className={className}>
      <div className="mb-2"><p className="flex items-center gap-1.5 text-[15px] font-bold text-ai-700"><Sparkles className="size-4" />{tt("Prepare with the assistant")}</p><p className="text-[12px] text-muted">{tt("It knows: {what}", { what: prepContextChips(ctx).slice(1).join(" · ") })}</p></div>
      <Chat id={`lesson-${klass.id}-${lesson.id}`} className="h-[500px]" onSave={save} placeholder={tt("Ask about this lesson")} answer={(q) => prepAsk(q, ctx)}
        starters={PREP_ACTIONS.filter((a) => main.has(a.key)).map((a) => ({ label: tt(a.label), run: () => prepAssist(a.key, ctx) }))}
        hello={<><b>{tt("Hi! Let's prepare {lesson}.", { lesson: lesson.title })}</b><br />{tt("Tap a button below or ask me. Save what you like and it stays with this lesson.")}<EnglishNote /></>} />
      <p className="mt-1.5 text-[11.5px] text-muted">{SIMULATED()}</p>
    </section>
  );
}

/** The answers are written in English for now: said once, in the other languages. */
function EnglishNote() {
  const { lang } = useT();
  return lang === "en" ? null : <span className="mt-1.5 block text-[12px] text-ai-700/80">{tt("The assistant answers in English for now.")}</span>;
}

/** A page to ask anything, about any class. */
export function TeacherAssistant() {
  const d = useUpData();
  const lk = useUpLookup();
  const persona = usePersona();
  const teacherId = persona.scope.teacherId ?? "t-rima";
  const teacher = lk.teacher(teacherId);
  const classes = d.classes.filter((c) => c.teacherId === teacherId);
  // A starter shows in the chosen language; the question is matched in English (the rules are written in English).
  const ask = (label: string) => ({ label: tt(label), run: () => teacherChat(label, d, teacherId) });
  return (
    <div>
      <PageTitle title={tt("Assistant")} sub={tt("Ask about your classes, your next lesson, or anything that happens in the room.")} />
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <Chat id={`general-${teacherId}`} className="h-[calc(100vh-230px)] min-h-[460px]" placeholder={tt("Ask me anything about your classes")} answer={(q) => teacherChat(q, d, teacherId)} starters={CHAT_STARTERS.map(ask)}
          hello={<><b>{tt("Hi {name}! What do you need?", { name: teacher?.name.split(" ")[0] ?? "" })}</b><br />{tt("I can look at your classes and pairs, explain an idea in easy words, or help you get ready for the next lesson.")}<EnglishNote /></>} />
        <aside className="space-y-3">
          <p className="text-[15px] font-bold">{tt("Ask about a class")}</p>
          {classes.map((c) => <AskClass key={c.id} c={c} teacherId={teacherId} />)}
          <div className="rounded-2xl bg-ai-50 p-4 text-[13px] text-ai-900 ring-1 ring-ai-200"><p className="font-semibold">{tt("Preparing a lesson?")}</p><p className="mt-1">{tt("Open it: the assistant sits beside the plan and knows the lesson.")}</p><Link to="/teach/prep" className="mt-2 inline-flex items-center gap-1 font-semibold text-ai-700 hover:underline">{tt("My next lesson")}<ArrowRight className="size-3.5 rtl:rotate-180" /></Link></div>
          <p className="text-[11.5px] text-muted">{SIMULATED()} {tt("The chat stays in this browser tab.")}</p>
        </aside>
      </div>
    </div>
  );
}

function AskClass({ c, teacherId }: { c: Klass; teacherId: string }) {
  const d = useUpData();
  const n = React.useMemo(() => pairAdvice(d, c).filter((p) => p.need === "check").length, [d, c]);
  const id = `general-${teacherId}`;
  const ask = (label: string, q: string) => { const { add } = useChats.getState(); add(id, { id: newId("m"), q: label }); add(id, { id: newId("m"), a: teacherChat(q, d, teacherId) }); };
  return (
    <div className="rounded-2xl border border-line bg-surface p-3.5">
      <p className="text-[15px] font-bold">{tt("Grade {k}", { k: `${c.grade}${c.section}` })}</p>
      <p className="text-[12.5px] text-muted">{n > 1 ? tt("{n} pairs to check on", { n }) : n ? tt("1 pair to check on") : tt("All pairs going well")}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[[tt("How is it going?"), `How is ${c.grade}${c.section} doing?`], [tt("Who needs help?"), `Who needs help in ${c.grade}${c.section}?`]].map(([l, q]) => <button key={l} onClick={() => ask(`${l} (${c.grade}${c.section})`, q)} className="inline-flex items-center gap-1 rounded-lg bg-ai-50 px-2 py-1 text-[12.5px] font-medium text-ai-700 ring-1 ring-ai-200 hover:bg-ai-100"><MessageSquarePlus className="size-3.5" />{l}</button>)}
      </div>
    </div>
  );
}
