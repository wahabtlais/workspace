import * as React from "react";
import { Link } from "react-router";
import { BookOpen, Check, ChevronDown, Clock, MonitorPlay, Pencil, Plus, RotateCcw, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Input, Textarea } from "@/components/ui/misc";
import { usePersona } from "@/store/hooks";
import { addDays, cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { newId, notify, trainingHours, useUpData, useUpLookup } from "../store";
import { TODAY } from "../seed";
import type { TrainingGroup, TrainingSessionPlan } from "../types";
import { Field, Seg } from "../ui";

/* A training group's sessions as an outline: twelve one-hour sessions, each with a status the trainer changes by
   logging it, content the trainer can open and edit, and a register. Teachers who miss a session and do it later are
   marked "caught up"; that counts towards their hours. */

type Upd = (fn: (g: TrainingGroup) => void) => void;
type Mark = "present" | "absent" | "caught";
type Stage = "done" | "next" | "late" | "planned";

const markOf = (s: TrainingSessionPlan, t: string): Mark | undefined =>
  s.status !== "delivered" || !s.attendance ? undefined : s.attendance[t] ? "present" : s.caughtUp?.includes(t) ? "caught" : "absent";
function setMark(s: TrainingSessionPlan, t: string, m: Mark) {
  s.attendance = { ...(s.attendance ?? {}), [t]: m === "present" };
  s.caughtUp = (s.caughtUp ?? []).filter((x) => x !== t);
  if (m === "caught") s.caughtUp.push(t);
  if (!s.caughtUp.length) delete s.caughtUp;
}
function stageOf(g: TrainingGroup, s: TrainingSessionPlan): Stage {
  if (s.status === "delivered") return "done";
  if (s.date < TODAY) return "late";
  return g.plan.find((x) => x.status === "planned" && x.date >= TODAY)?.id === s.id ? "next" : "planned";
}
const STAGE: Record<Stage, { label: string; dot: string; chip: string; row: string }> = {
  done: { get label() { return tt("Done"); }, dot: "bg-emerald-600 text-white", chip: "bg-emerald-100 text-emerald-900", row: "" },
  next: { get label() { return tt("Next"); }, dot: "bg-violet-600 text-white", chip: "bg-violet-100 text-violet-900", row: "bg-violet-50/60" },
  late: { get label() { return tt("Not logged"); }, dot: "bg-amber-400 text-amber-950", chip: "bg-amber-100 text-amber-950", row: "bg-amber-50/50" },
  planned: { get label() { return tt("Planned"); }, dot: "bg-slate-200 text-slate-700", chip: "bg-slate-100 text-slate-700", row: "" },
};
const MARK: Record<Mark, { label: string; cell: string; icon: React.ReactNode }> = {
  present: { get label() { return tt("Present"); }, cell: "bg-emerald-500 text-white", icon: <Check /> },
  absent: { get label() { return tt("Absent"); }, cell: "bg-rose-500 text-white", icon: <X /> },
  caught: { get label() { return tt("Caught up"); }, cell: "bg-sky-500 text-white", icon: <RotateCcw /> },
};
const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

export function TrainingOutline({ g, upd }: { g: TrainingGroup; upd: Upd }) {
  const { lang } = useT();
  const [open, setOpen] = React.useState<string | null>(() => g.plan.find((s) => stageOf(g, s) === "late" || stageOf(g, s) === "next")?.id ?? null);
  const done = g.plan.filter((s) => s.status === "delivered");
  return (
    <section aria-label={tt("Training sessions")}>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="me-auto"><h2 className="text-[18px] font-bold">{tt("Sessions")}</h2><p className="text-[13px] text-muted">{tt("{n} of {total} done · {h} of {hours} hours.", { n: done.length, total: g.plan.length, h: done.reduce((a, s) => a + s.hours, 0), hours: g.plan.reduce((a, s) => a + s.hours, 0) })} {tt("Open a session to see or change its content and register.")}</p></div>
        <div className="flex gap-0.5" aria-hidden>{g.plan.map((s) => <span key={s.id} className={cn("h-2.5 w-5 rounded-full first:rounded-s-full", s.status === "delivered" ? "bg-emerald-500" : stageOf(g, s) === "late" ? "bg-amber-400" : stageOf(g, s) === "next" ? "bg-violet-500" : "bg-slate-200")} />)}</div>
      </div>
      <ol className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        {g.plan.map((s, n) => {
          const st = STAGE[stageOf(g, s)];
          const present = s.attendance ? g.teacherIds.filter((t) => s.attendance![t]).length : 0;
          const away = s.attendance ? g.teacherIds.filter((t) => markOf(s, t) === "absent").length : 0;
          const isOpen = open === s.id;
          return (
            <li key={s.id} className={cn("border-b border-line last:border-b-0", st.row)}>
              <button onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3.5 px-4 py-3 text-start transition hover:bg-black/[0.02]">
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-[14px] font-bold [&_svg]:size-4", st.dot)}>{s.status === "delivered" ? <Check /> : n + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-semibold leading-tight">{n + 1}. {s.title}</span>
                  <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-muted">
                    <span>{fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })} · {s.hours} {tt("h")} · {tt(s.mode)}</span>
                    {s.attendance ? <span><b className="text-fg">{present}/{g.teacherIds.length}</b> {tt("present")}{away ? <span className="font-medium text-rose-700"> · {tt("{n} absent", { n: away })}</span> : null}</span> : null}
                  </span>
                </span>
                <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", st.chip)}>{st.label}</span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted transition", isOpen && "rotate-180")} />
              </button>
              {isOpen && <SessionDetail key={s.id} g={g} s={s} n={n} upd={upd} />}
            </li>
          );
        })}
      </ol>
      <Button variant="secondary" className="mt-3" onClick={() => upd((gg) => { gg.plan.push({ id: newId("ts"), title: tt("Extra session"), goal: "", hours: 1, date: addDays(TODAY, 7), mode: "In person", topics: [], lessonIds: [], slides: "", status: "planned" }); })}><Plus />{tt("Add a session")}</Button>
    </section>
  );
}

function SessionDetail({ g, s, n, upd }: { g: TrainingGroup; s: TrainingSessionPlan; n: number; upd: Upd }) {
  const lk = useUpLookup();
  const { lang } = useT();
  const persona = usePersona();
  const [tab, setTab] = React.useState<"content" | "register">(s.status === "delivered" || s.date <= TODAY ? "register" : "content");
  const [edit, setEdit] = React.useState(false);
  const [marks, setMarks] = React.useState<Record<string, Mark>>(() => Object.fromEntries(g.teacherIds.map((t) => [t, markOf(s, t) ?? "present"])));
  const change = (fn: (x: TrainingSessionPlan) => void) => upd((gg) => fn(gg.plan[n]));
  const log = () => {
    change((x) => { x.status = "delivered"; g.teacherIds.forEach((t) => setMark(x, t, marks[t])); x.logged = { at: TODAY, by: persona.name }; });
    notify(tt("Session {n} logged as done", { n: n + 1 }), tt("Teachers' training hours are updated."));
  };
  const saveRegister = () => { change((x) => g.teacherIds.forEach((t) => setMark(x, t, marks[t]))); notify(tt("Register saved")); };
  const unlog = () => {
    if (!window.confirm(tt("Mark this session as not done? Its register is cleared."))) return;
    change((x) => { x.status = "planned"; delete x.attendance; delete x.caughtUp; delete x.logged; });
    notify(tt("Session back to planned"));
  };
  return (
    <div className="border-t border-line bg-canvas/40 px-4 pb-4 pt-3 sm:ps-[68px]">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Seg value={tab} onChange={setTab} options={[{ value: "content", label: <span className="inline-flex items-center gap-1.5"><BookOpen className="size-4" />{tt("Content")}</span> }, { value: "register", label: <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{tt("Register")}</span> }]} />
        <span className="ms-auto flex flex-wrap items-center gap-2">
          {s.logged && <span className="text-[12px] text-muted">{tt("Logged {date} by {name}", { date: fmtDate(s.logged.at, lang), name: s.logged.by })}</span>}
          {s.status === "delivered" ? <Button size="sm" variant="ghost" onClick={unlog}><RotateCcw />{tt("Mark as not done")}</Button> : <Button size="sm" variant="success" onClick={log}><Check />{tt("Log as done")}</Button>}
        </span>
      </div>

      {tab === "register" && (
        <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
          <p className="mb-3 text-[13px] text-muted">{s.status === "delivered" ? tt("Change anybody's mark and save.") : tt("Mark who came, then log the session as done.")} {tt("“Caught up” means the teacher missed it and did it later: it counts towards their hours.")}</p>
          <ul className="space-y-2">
            {g.teacherIds.map((t) => (
              <li key={t} className="flex flex-wrap items-center gap-3">
                <Avatar name={lk.teacher(t)?.name ?? t} size={30} /><span className="min-w-[140px] flex-1 text-[14px] font-medium">{lk.teacher(t)?.name}</span>
                <span className="inline-flex overflow-hidden rounded-xl ring-1 ring-line" role="radiogroup" aria-label={tt("{name}: attendance", { name: lk.teacher(t)?.name ?? "" })}>
                  {(Object.keys(MARK) as Mark[]).map((m) => (
                    <button key={m} role="radio" aria-checked={marks[t] === m} onClick={() => setMarks({ ...marks, [t]: m })}
                      className={cn("inline-flex items-center gap-1 px-3 py-1.5 text-[13px] font-medium transition [&_svg]:size-3.5", marks[t] === m ? MARK[m].cell : "bg-surface text-muted hover:bg-canvas")}>{MARK[m].icon}{MARK[m].label}</button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => setMarks(Object.fromEntries(g.teacherIds.map((t) => [t, "present"])))}>{tt("Everybody present")}</Button>
            {s.status === "delivered" ? <Button size="sm" onClick={saveRegister}><Check />{tt("Save register")}</Button> : <Button size="sm" variant="success" onClick={log}><Check />{tt("Log as done with this register")}</Button>}
          </div>
        </div>
      )}

      {tab === "content" && (edit ? <ContentForm s={s} onSave={(fn) => { change(fn); setEdit(false); notify(tt("Session content saved")); }} onCancel={() => setEdit(false)} onDelete={s.status === "planned" ? () => { if (window.confirm(tt("Remove this session from the plan?"))) upd((gg) => { gg.plan.splice(n, 1); }); } : undefined} /> : (
        <div className="space-y-3">
          {s.goal && <p className="rounded-xl bg-violet-50 px-4 py-3 text-[14.5px] text-violet-950 ring-1 ring-violet-200"><b>{tt("After this session,")} </b>{s.goal.charAt(0).toLowerCase() + s.goal.slice(1)}</p>}
          {s.topics.length > 0 && <ul className="flex flex-wrap gap-1.5">{s.topics.map((x) => <li key={x} className="rounded-full bg-surface px-2.5 py-1 text-[12.5px] font-medium ring-1 ring-line">{x}</li>)}</ul>}
          <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
              <p className="mb-2 flex items-center gap-1.5 text-[14px] font-bold"><Clock className="size-4 text-violet-600" />{tt("Agenda")}</p>
              {s.outline?.length ? <ol className="space-y-1.5">{s.outline.map((o, k) => <li key={k} className="flex items-start gap-3 text-[13.5px]"><span className="w-12 shrink-0 rounded-md bg-violet-100 px-1.5 py-0.5 text-center font-mono text-[12px] font-semibold text-violet-900">{o.minutes}′</span><span>{o.what}</span></li>)}</ol> : <p className="text-[13px] text-muted">{tt("No agenda yet.")}</p>}
            </div>
            <div className="space-y-2 rounded-2xl bg-surface p-4 text-[13.5px] ring-1 ring-line">
              {([[tt("Activities"), s.activities], [tt("Demonstrations"), s.demos], [tt("Resources"), s.resources]] as const).map(([k, v]) => v?.length ? <div key={k}><p className="text-[12.5px] font-semibold text-muted">{k}</p><ul className="mt-0.5 list-disc space-y-0.5 ps-4">{v.map((x) => <li key={x}>{x}</li>)}</ul></div> : null)}
              {s.slides && <p className="flex items-center gap-1.5"><MonitorPlay className="size-4 text-muted" />{s.slides}</p>}
              {s.lessonIds.length > 0 && <p className="flex flex-wrap gap-x-2"><span className="text-[12.5px] font-semibold text-muted">{tt("Lessons:")}</span>{s.lessonIds.map((l) => <Link key={l} to={`/trainer/lessons/${l}`} className="text-cb-impact hover:underline">{lk.lesson(l)?.title ?? l}</Link>)}</p>}
            </div>
          </div>
          {s.notes && <p className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-950">{s.notes}</p>}
          <Button size="sm" variant="secondary" onClick={() => setEdit(true)}><Pencil />{tt("Edit this session")}</Button>
        </div>
      ))}
    </div>
  );
}

function ContentForm({ s, onSave, onCancel, onDelete }: { s: TrainingSessionPlan; onSave: (fn: (x: TrainingSessionPlan) => void) => void; onCancel: () => void; onDelete?: () => void }) {
  const [f, setF] = React.useState({
    title: s.title, goal: s.goal ?? "", date: s.date, hours: s.hours, mode: s.mode, slides: s.slides, notes: s.notes ?? "",
    topics: s.topics.join("\n"), outline: (s.outline ?? []).map((o) => `${o.minutes} | ${o.what}`).join("\n"),
    activities: (s.activities ?? []).join("\n"), demos: (s.demos ?? []).join("\n"), resources: (s.resources ?? []).join("\n"),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const save = () => onSave((x) => {
    Object.assign(x, { title: f.title.trim() || x.title, goal: f.goal.trim() || undefined, date: f.date, hours: Number(f.hours) || 1, mode: f.mode, slides: f.slides.trim(), notes: f.notes.trim() || undefined });
    x.topics = lines(f.topics);
    x.outline = lines(f.outline).map((l) => { const [m, ...rest] = l.split("|"); return rest.length ? { minutes: Number(m.trim()) || 0, what: rest.join("|").trim() } : { minutes: 0, what: l }; });
    x.activities = lines(f.activities); x.demos = lines(f.demos); x.resources = lines(f.resources);
  });
  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_0.6fr_0.8fr]">
        <Field label={tt("Title")}><Input value={f.title} onChange={set("title")} /></Field>
        <Field label={tt("Date")}><Input type="date" value={f.date} onChange={set("date")} /></Field>
        <Field label={tt("Hours")}><Input type="number" step="0.5" min="0.5" value={f.hours} onChange={set("hours")} /></Field>
        <Field label={tt("Where")}><select value={f.mode} onChange={set("mode")} className="h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-[14px]"><option value="In person">{tt("In person")}</option><option value="Online">{tt("Online")}</option></select></Field>
      </div>
      <Field label={tt("After this session, teachers can…")}><Input value={f.goal} onChange={set("goal")} /></Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={tt("Agenda (minutes | what, one per line)")}><Textarea rows={5} value={f.outline} onChange={set("outline")} /></Field>
        <Field label={tt("Topics (one per line)")}><Textarea rows={5} value={f.topics} onChange={set("topics")} /></Field>
        <Field label={tt("Activities (one per line)")}><Textarea rows={3} value={f.activities} onChange={set("activities")} /></Field>
        <Field label={tt("Demonstrations (one per line)")}><Textarea rows={3} value={f.demos} onChange={set("demos")} /></Field>
        <Field label={tt("Resources (one per line)")}><Textarea rows={3} value={f.resources} onChange={set("resources")} /></Field>
        <div className="space-y-3"><Field label={tt("Slides")}><Input value={f.slides} onChange={set("slides")} /></Field><Field label={tt("Notes")}><Input value={f.notes} onChange={set("notes")} /></Field></div>
      </div>
      <div className="flex flex-wrap gap-2"><Button size="sm" onClick={save}><Check />{tt("Save")}</Button><Button size="sm" variant="ghost" onClick={onCancel}>{tt("Cancel")}</Button>{onDelete && <Button size="sm" variant="ghost" className="ms-auto text-red-700" onClick={onDelete}><Trash2 />{tt("Remove session")}</Button>}</div>
    </div>
  );
}

/** Everybody's attendance across the sessions, one row per teacher. A mark on a done session changes with a click. */
export function AttendanceGrid({ g, upd }: { g: TrainingGroup; upd: Upd }) {
  const d = useUpData();
  const lk = useUpLookup();
  const cycle: Record<Mark, Mark> = { present: "absent", absent: "caught", caught: "present" };
  return (
    <section aria-label={tt("Training attendance")}>
      <div className="mb-3"><h2 className="text-[18px] font-bold">{tt("Attendance")}</h2><p className="text-[13px] text-muted">{tt("Click a mark to change it: present, then absent, then caught up.")}</p></div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
        <table className="w-full text-[13px]">
          <thead className="bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">{tt("Teacher")}</th>{g.plan.map((s, i) => <th key={s.id} title={s.title} className="px-1 py-2 text-center font-mono font-medium">{i + 1}</th>)}<th className="px-3 py-2 text-end font-medium">{tt("Hours")}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {g.teacherIds.map((t) => { const h = trainingHours(d, t); return (
              <tr key={t}>
                <td className="whitespace-nowrap px-3 py-2 font-medium"><Link to={`/trainer/teachers/${t}`} className="hover:underline">{lk.teacher(t)?.name}</Link></td>
                {g.plan.map((s, n) => { const m = markOf(s, t); return (
                  <td key={s.id} className="px-1 py-2 text-center">
                    {m ? <button onClick={() => upd((gg) => setMark(gg.plan[n], t, cycle[m]))} title={`${s.title}: ${MARK[m].label}`} aria-label={`${lk.teacher(t)?.name}, ${tt("Session {n}", { n: n + 1 })}: ${MARK[m].label}`} className={cn("mx-auto flex size-6 items-center justify-center rounded-md transition hover:scale-110 [&_svg]:size-3.5", MARK[m].cell)}>{MARK[m].icon}</button>
                      : <span className="mx-auto block size-6 rounded-md bg-slate-100" title={`${s.title}: ${tt("not done yet")}`} />}
                  </td>
                ); })}
                <td className={cn("whitespace-nowrap px-3 py-2 text-end font-mono", h.missed > 0 && "font-semibold text-rose-700")}>{h.done}/{h.required} h</td>
              </tr>
            ); })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex flex-wrap gap-3 text-[12px] text-muted">{(Object.keys(MARK) as Mark[]).map((m) => <span key={m} className="inline-flex items-center gap-1.5"><span className={cn("flex size-4 items-center justify-center rounded [&_svg]:size-3", MARK[m].cell)}>{MARK[m].icon}</span>{MARK[m].label}</span>)}<span className="inline-flex items-center gap-1.5"><span className="size-4 rounded bg-slate-100" />{tt("Not done yet")}</span></p>
    </section>
  );
}

/** The twelve sessions as a strip, for cards. */
export function SessionStrip({ g, className }: { g: TrainingGroup; className?: string }) {
  return <span className={cn("flex gap-1", className)} aria-label={tt("{n} of {total} sessions done", { n: g.plan.filter((s) => s.status === "delivered").length, total: g.plan.length })}>{g.plan.map((s, i) => <span key={s.id} title={`${i + 1}. ${s.title}`} className={cn("h-2 flex-1 rounded-full", s.status === "delivered" ? "bg-emerald-500" : stageOf(g, s) === "late" ? "bg-amber-400" : stageOf(g, s) === "next" ? "bg-violet-500" : "bg-slate-200")} />)}</span>;
}
