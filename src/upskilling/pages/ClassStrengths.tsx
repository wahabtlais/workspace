import * as React from "react";
import { Link } from "react-router";
import { Check, ChevronRight, NotebookPen, Repeat2, Sparkles, ThumbsDown, ThumbsUp, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fmtDate, tt, useT } from "../i18n";
import { learnerName } from "../pairs";
import { TODAY } from "../seed";
import { newId, notify, upUpdate, useUpData } from "../store";
import { classStrengths, nextSession, repeatNote, type ClassStrengthsData, type Feeling, type StrengthRow } from "../strengths";
import type { Klass } from "../types";
import { Empty, Panel } from "../ui";

/* One look at a class: what it is strong in, what needs more work, and what to repeat next lesson. Every claim shows
   the answers behind it. Meaning is carried by words and pictures, not by colour alone. */

const rows = (s: ClassStrengthsData) => s.strong.length + s.nearly.length + s.weak.length;

function IdeaRow({ r }: { r: StrengthRow }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[16px] font-semibold">{tt(r.concept)}</span>
        <span className="shrink-0 text-[12.5px] text-muted tabular">{tt("{n} of {total} right first time", { n: r.right, total: r.total })}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden><div className={cn("h-full rounded-full", r.level === "strong" ? "bg-cb-green" : "bg-[#ff7a45]")} style={{ width: `${(r.right / r.total) * 100}%` }} /></div>
    </li>
  );
}

function Column({ title, icon, items, empty, className }: { title: string; icon: React.ReactNode; items: StrengthRow[]; empty: string; className: string }) {
  return (
    <section className={cn("rounded-2xl p-4", className)}>
      <h3 className="flex items-center gap-2 text-[15px] font-bold [&_svg]:size-5">{icon}{title}</h3>
      {items.length ? <ul className="mt-3 space-y-3">{items.map((r) => <IdeaRow key={r.concept} r={r} />)}</ul> : <p className="mt-2 text-[13.5px] text-muted">{empty}</p>}
    </section>
  );
}

function Felt({ f }: { f: Feeling }) {
  const d = useUpData();
  const total = f.got.length + f.nearly.length + f.notYet.length;
  const cells: [string, string[], React.ReactNode][] = [[tt("Got it"), f.got, <ThumbsUp key="g" />], [tt("Nearly"), f.nearly, <ThumbsUp key="n" className="-rotate-90" />], [tt("Not yet"), f.notYet, <ThumbsDown key="y" />]];
  return (
    <section className="rounded-2xl border border-line p-4">
      <h3 className="text-[15px] font-bold">{tt("How pairs felt last time")}</h3>
      <p className="text-[12.5px] text-muted">{f.lesson.title}{f.lesson.sessions > 1 ? `, ${tt("session {n}", { n: f.session })}` : ""} · {total === 1 ? tt("1 pair") : tt("{n} pairs", { n: total })}</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
        {cells.map(([label, who, icon]) => <li key={label} className="rounded-xl bg-canvas py-2 [&_svg]:mx-auto [&_svg]:size-5"><span aria-hidden>{icon}</span><b className="mt-1 block text-[20px] leading-none tabular">{who.length}</b><span className="text-[12px] text-muted">{label}</span></li>)}
      </ul>
      {f.notYet.length > 0 && <p className="mt-3 text-[13px]"><b>{tt("Not yet:")}</b> {f.notYet.map((id) => learnerName(d, id)).join(", ")}</p>}
    </section>
  );
}

/** The class page: the full view. */
export function ClassStrengths({ k, base }: { k: Klass; base: "/teach" | "/trainer" }) {
  const { lang } = useT();
  const d = useUpData();
  const s = React.useMemo(() => classStrengths(d, k), [d, k]);
  const next = nextSession(d, k, s.repeat?.concept);
  if (!rows(s) && !s.feeling) return <Panel title={tt("What is this class good at?")} icon={<Sparkles />}><Empty>{s.few.length ? tt("Only one or two pairs have answered so far. This fills in as more pairs answer.") : tt("This fills in when pairs answer the questions at the end of a lesson.")}</Empty></Panel>;
  const note = s.repeat && repeatNote(d, k, s.repeat);
  const lessonId = next?.lesson.id ?? s.repeat?.lesson.id;
  const saved = !!note && d.prepNotes.some((p) => p.classId === k.id && p.lessonId === lessonId && p.title === note.title);
  const save = () => {
    if (!note || !lessonId || saved) return;
    upUpdate((dd) => { dd.prepNotes.unshift({ id: newId("prep"), teacherId: k.teacherId, lessonId, classId: k.id, ...note, date: TODAY }); });
    notify(tt("Added to your lesson prep"), next ? tt("You'll see it when you prepare “{lesson}”.", { lesson: next.lesson.title }) : undefined);
  };
  return (
    <Panel title={tt("What is this class good at?")} icon={<Sparkles />} sub={tt("From pairs' first answers in every lesson so far. About the class, not a mark for anyone.")}>
      <div className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Column title={tt("Strong in")} icon={<ThumbsUp />} items={s.strong} empty={tt("Nothing stands out yet.")} className="bg-cb-mint/40" />
          <Column title={tt("Needs more work")} icon={<TriangleAlert />} items={s.weak} empty={rows(s) ? tt("Nothing stands out.") : tt("Not enough answers yet.")} className="bg-[#fff1ea]" />
          {s.feeling ? <Felt f={s.feeling} /> : <section className="rounded-2xl border border-dashed border-line p-4"><h3 className="text-[15px] font-bold">{tt("How pairs felt last time")}</h3><p className="mt-2 text-[13.5px] text-muted">{tt("Pairs tap Got it, Nearly or Not yet at the end of each session.")}</p></section>}
        </div>
        {s.nearly.length > 0 && <p className="text-[13.5px]"><b>{tt("Nearly there:")}</b> {s.nearly.map((r) => `${tt(r.concept)} (${r.right}/${r.total})`).join(", ")}</p>}
        {s.repeat && (
          <section className="rounded-2xl bg-cb-deep p-4 text-white sm:p-5">
            <div className="flex flex-wrap items-start gap-4">
              <Repeat2 className="mt-1 size-7 shrink-0 text-cb-green" />
              <div className="min-w-[220px] flex-1">
                <h3 className="text-[18px] font-bold">{tt("Start next lesson with {idea}", { idea: tt(s.repeat.concept) })}</h3>
                {next && <p className="text-[13.5px] text-white/70">{tt("Next: {lesson}, {when}.", { lesson: next.lesson.title, when: next.session.date === TODAY ? tt("today") : fmtDate(next.session.date, lang) })}{next.usesIdea ? ` ${tt("It uses this idea again.")}` : ""}</p>}
                <p className="mt-3 text-[16px] font-semibold">{tt("Ask again: “{question}”", { question: s.repeat.question })}</p>
                <p className="mt-1 text-[14px] text-white/85"><b>{tt("Answer:")}</b> {s.repeat.answer}</p>
                {s.repeat.mixUp && <p className="text-[14px] text-white/85"><b>{tt("Common mix-up:")}</b> {s.repeat.mixUp}</p>}
              </div>
              {base === "/teach" && <Button variant="secondary" onClick={save} disabled={saved}>{saved ? <><Check />{tt("In your lesson prep")}</> : <><NotebookPen />{tt("Add to my lesson prep")}</>}</Button>}
            </div>
          </section>
        )}
        {s.few.length > 0 && <p className="text-[12.5px] text-muted">{tt("Too few answers to say yet: {ideas}.", { ideas: s.few.map((r) => tt(r.concept)).join(", ") })}</p>}
      </div>
    </Panel>
  );
}

function Chips({ items, tone }: { items: StrengthRow[]; tone: string }) {
  return items.length ? <span className="flex flex-wrap gap-1">{items.map((r) => <span key={r.concept} title={tt("{n} of {total} right first time", { n: r.right, total: r.total })} className={cn("rounded-full px-2.5 py-0.5 text-[13px] font-semibold", tone)}>{tt(r.concept)}</span>)}</span> : <span className="text-[13px] text-subtle">{tt("Nothing stands out")}</span>;
}

/** The teacher's home: one card per class, opening its full view. */
export function ClassStrengthsList({ classes }: { classes: Klass[] }) {
  const d = useUpData();
  const list = React.useMemo(() => classes.map((k) => ({ k, s: classStrengths(d, k) })), [d, classes]);
  return (
    <Panel title={tt("How your classes are doing")} icon={<Sparkles />} sub={tt("What each class is strong in, and what to go over again.")}>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map(({ k, s }) => (
          <li key={k.id}>
            <Link to={`/teach/classes/${k.id}`} className="block h-full rounded-2xl border border-line p-4 transition hover:border-cb-green">
              <span className="flex items-center justify-between text-[17px] font-bold">{tt("Grade {k}", { k: `${k.grade}${k.section}` })}<ChevronRight className="size-4 text-muted rtl:rotate-180" /></span>
              {rows(s) ? (
                <span className="mt-3 block space-y-3">
                  <span className="block"><span className="mb-1 flex items-center gap-1.5 text-[12.5px] text-muted"><ThumbsUp className="size-3.5" />{tt("Strong in")}</span><Chips items={s.strong} tone="bg-cb-mint text-cb-deep" /></span>
                  <span className="block"><span className="mb-1 flex items-center gap-1.5 text-[12.5px] text-muted"><TriangleAlert className="size-3.5" />{tt("Needs more work")}</span><Chips items={s.weak} tone="bg-[#ffe3d6] text-[#8a2f0c]" /></span>
                </span>
              ) : <span className="mt-2 block text-[13.5px] text-muted">{tt("Fills in when pairs answer the questions at the end of a lesson.")}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
