import * as React from "react";
import { ArrowUpRight, CalendarPlus, Check, FlaskConical, History, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fmtDate, useT } from "../i18n";
import { Input } from "@/components/ui/misc";
import { addDays } from "@/lib/utils";
import { gradesOf, isReleased, newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import { TODAY } from "../seed";
import { personaFor } from "../roles";
import { latestRelease } from "../versions";
import { pendingVersion, STATUS_LABEL } from "./Studio";
import { Empty, Field, PageTitle, Panel, Pill } from "../ui";
import type { Klass, Lesson, Stage } from "../types";

/* Assign lessons, for the Project Manager: which classes teach each released lesson, in which version, and pilots. The Curriculum Manager owns the content; this page decides where and when it is taught.
   Which curriculum version is taught where. A class stays on the version it started; moving it to a newer
   release is a deliberate decision made here, never a side effect of the Curriculum Manager publishing.
   Pilots: which classes take part in a pilot stage (Klass.extraStageIds), decided here by the Project Manager. */

export function ProgrammeCurriculum() {
  const d = useUpData();
  const lk = useUpLookup();
  const lessons = d.lessons.filter((l) => l.stageId === d.stage.id && isReleased(l)).sort((a, b) => a.number - b.number);
  const classes = [...d.classes].sort((a, b) => (lk.school(a.schoolId)?.name ?? "").localeCompare(lk.school(b.schoolId)?.name ?? "") || a.grade - b.grade || a.section.localeCompare(b.section));
  const behind = classes.flatMap((k) => lessons.filter((l) => { const v = k.lessonVersions?.[l.id]; const r = latestRelease(l); return v && r && v !== r.version; }).map((l) => ({ k, l })));
  const move = (classId: string, lessonId: string, version: string) => {
    if (!window.confirm(`Move this class to version ${version}? Pairs in the middle of the lesson will see the changed activities. Answers already given keep the version they were given in.`)) return;
    upUpdate((dd) => { const k = dd.classes.find((c) => c.id === classId)!; (k.lessonVersions ??= {})[lessonId] = version; });
    notify("Class moved to the new version", "The teacher and trainer see the new version from now on.");
  };
  return (
    <div>
      <PageTitle kicker="Curriculum Manager" title="Assign lessons" sub="Choose which classes teach each published lesson." />
      <AssignPanel lessons={lessons} classes={classes} />
      <h2 className="mb-1 text-[17px] font-semibold">What each class is taught</h2>
      <p className="mb-3 text-[13px] text-muted">A class keeps the version it started until you move it.</p>
      {behind.length > 0 && <p className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-[13px] text-sky-900"><History className="me-1 inline size-4" />{behind.length === 1 ? "1 class lesson has" : `${behind.length} class lessons have`} a newer version.</p>}
      <Panel bodyClass="p-0" className="mb-5">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">Class</th>{lessons.map((l) => { const p = pendingVersion(l); return <th key={l.id} className="min-w-28 px-3 py-2 text-start align-top font-medium"><span className="block text-fg">{l.title}</span>{p && <Pill tone={STATUS_LABEL[p.status].tone}>v{p.version.replace("-draft", "")} {STATUS_LABEL[p.status].label.toLowerCase()}</Pill>}</th>; })}</tr></thead>
            <tbody className="divide-y divide-line">
              {classes.map((k) => (
                <tr key={k.id}>
                  <td className="whitespace-nowrap px-3 py-2"><span className="font-medium">{lk.school(k.schoolId)?.name}</span> <span className="text-muted">· Grade {k.grade}{k.section}</span></td>
                  {lessons.map((l) => {
                    const v = k.lessonVersions?.[l.id];
                    const r = latestRelease(l);
                    const old = !!v && !!r && v !== r.version;
                    return (
                      <td key={l.id} className={cn("px-3 py-2", old && "bg-sky-50/60")}>
                        {v ? <span className="font-mono font-semibold">v{v}</span> : <span className="text-subtle" title={r ? `Not started. Will get v${r.version}.` : "Not started"}>–</span>}
                        {old && <Button size="sm" variant="ghost" className="ms-1 h-6 px-1.5 text-[12px]" onClick={() => move(k.id, l.id, r!.version)}><ArrowUpRight />v{r!.version}</Button>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {d.otherStages.filter((st) => st.pilot).map((st) => <PilotPanel key={st.id} st={st} classes={classes} move={move} />)}
    </div>
  );
}

/** Classes taking part in a pilot, and the version of each pilot lesson they are taught. */
function PilotPanel({ st, classes, move }: { st: Stage; classes: Klass[]; move: (classId: string, lessonId: string, version: string) => void }) {
  const d = useUpData();
  const lk = useUpLookup();
  const lessons = d.lessons.filter((l) => st.lessonIds.includes(l.id));
  const inPilot = (k: Klass) => !!k.extraStageIds?.includes(st.id);
  const setIn = (k: Klass, on: boolean) => {
    const name = `${lk.school(k.schoolId)?.name} · Grade ${k.grade}${k.section}`;
    if (!on && !window.confirm(`Take ${name} out of the pilot? Its students stop seeing the pilot lessons and its teacher stops seeing them in Class learning. Work already done is kept.`)) return;
    upUpdate((dd) => {
      const x = dd.classes.find((c) => c.id === k.id)!;
      x.extraStageIds = on ? [...new Set([...(x.extraStageIds ?? []), st.id])] : (x.extraStageIds ?? []).filter((id) => id !== st.id);
    });
    notify(on ? "Class added to the pilot" : "Class taken out of the pilot", on ? `${name} sees ${lessons.map((l) => l.title).join(", ")} in the Student Portal.` : undefined);
  };
  const count = classes.filter(inPilot).length;
  return (
    <Panel title={st.title} icon={<FlaskConical />} sub={`Pilot lessons tried out with selected classes, outside the stage schedule. ${count} class${count === 1 ? "" : "es"} taking part.`} bodyClass="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">Class</th><th className="px-3 py-2 text-start font-medium">In the pilot</th>{lessons.map((l) => <th key={l.id} className="px-3 py-2 text-start font-medium">{l.title}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {classes.map((k) => (
              <tr key={k.id} className={cn(!inPilot(k) && "text-muted")}>
                <td className="whitespace-nowrap px-3 py-2"><span className="font-medium">{lk.school(k.schoolId)?.name}</span> <span className="text-muted">· Grade {k.grade}{k.section}</span></td>
                <td className="px-3 py-2"><label className="inline-flex items-center gap-2"><input type="checkbox" checked={inPilot(k)} onChange={(e) => setIn(k, e.target.checked)} aria-label={`Grade ${k.grade}${k.section} in the pilot`} />{inPilot(k) ? "Taking part" : "Not taking part"}</label></td>
                {lessons.map((l) => <td key={l.id} className="px-3 py-2">{inPilot(k) ? <VersionCell k={k} l={l} move={move} /> : <span className="text-subtle">·</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function VersionCell({ k, l, move }: { k: Klass; l: Lesson; move: (classId: string, lessonId: string, version: string) => void }) {
  const v = k.lessonVersions?.[l.id];
  const r = latestRelease(l);
  const old = !!v && !!r && v !== r.version;
  return (
    <>
      {v ? <span className="font-mono font-semibold">v{v}</span> : <span className="text-muted">not started{r ? <span className="text-subtle"> · will get v{r.version}</span> : null}</span>}
      {old && <Button size="sm" variant="ghost" className="ms-1 h-6 px-1.5 text-[12px]" onClick={() => move(k.id, l.id, r!.version)}><ArrowUpRight />v{r!.version}</Button>}
    </>
  );
}

/* ---------------- Assigning a released lesson to classes ---------------- */

const fmtDay = (iso: string, lang: string) => fmtDate(iso, lang as "en");

/** Released lessons that are not yet scheduled in every class of their grade. Classes of that grade come first; the
    Project Manager can open the other grades and choose one of those instead. Assigning a lesson schedules its
    sessions in the chosen classes (the teacher's and trainer's calendars read them) and fixes the version the
    class is taught. Nothing reaches students until the teacher opens the lesson in class. */
function AssignPanel({ lessons, classes }: { lessons: Lesson[]; classes: Klass[] }) {
  const d = useUpData();
  const rows = lessons.map((l) => {
    const grades = gradesOf(l);
    const assigned = classes.filter((k) => d.sessions.some((s) => s.classId === k.id && s.lessonId === l.id));
    const open = classes.filter((k) => !assigned.includes(k));
    const fits = (k: Klass) => !grades.length || grades.includes(k.grade);
    return { l, grades, assigned, suggested: open.filter(fits), others: open.filter((k) => !fits(k)) };
  }).filter((x) => latestRelease(x.l) && (x.suggested.length || !x.assigned.length));
  return (
    <Panel title="Lessons to assign" icon={<CalendarPlus />} className="mb-5">
      {!rows.length ? <Empty>Nothing to assign. New lessons appear here when they are published.</Empty> : (
        <div className="space-y-4">{rows.map((x) => <AssignRow key={x.l.id} {...x} />)}</div>
      )}
    </Panel>
  );
}

function AssignRow({ l, grades, assigned, suggested, others }: { l: Lesson; grades: number[]; assigned: Klass[]; suggested: Klass[]; others: Klass[] }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const r = latestRelease(l)!;
  const [more, setMore] = React.useState(!suggested.length);
  const open = more ? [...suggested, ...others] : suggested;
  const [pick, setPick] = React.useState<string[]>([]);
  const [date, setDate] = React.useState(addDays(TODAY, 2));
  const name = (k: Klass) => `${lk.school(k.schoolId)?.name} · Grade ${k.grade}${k.section}`;
  const assign = () => {
    const by = personaFor("curriculum").name;
    upUpdate((dd) => {
      for (const id of pick) {
        const k = dd.classes.find((c) => c.id === id)!;
        for (let n = 1; n <= l.sessions; n++) dd.sessions.push({ id: newId("cs"), classId: k.id, date: addDays(date, 7 * (n - 1)), time: k.time, lessonId: l.id, sessionNo: n, status: "planned", enteredBy: by, approvedBySchool: true });
        (k.lessonVersions ??= {})[l.id] = r.version;
      }
    });
    notify(`${l.title} assigned`, `${pick.map((id) => name(d.classes.find((k) => k.id === id)!)).join(", ")} · from ${fmtDay(date, lang)}`);
    setPick([]);
  };
  const undo = (k: Klass) => {
    const ses = d.sessions.filter((s) => s.classId === k.id && s.lessonId === l.id);
    if (ses.some((s) => s.status !== "planned")) return;
    upUpdate((dd) => { dd.sessions = dd.sessions.filter((s) => !(s.classId === k.id && s.lessonId === l.id)); const x = dd.classes.find((c) => c.id === k.id)!; if (x.lessonVersions && !dd.responses.some((p) => p.classId === k.id && p.lessonId === l.id)) delete x.lessonVersions[l.id]; });
    notify("Assignment removed", name(k));
  };
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <p className="text-[15px] font-semibold">L{l.number} · {l.title}</p>
        <Pill tone="green">v{r.version}</Pill>
        <span className="text-[12.5px] text-muted">{grades.length ? `Grade ${grades.join(", ")}` : "All grades"} · {l.sessions} session{l.sessions > 1 ? "s" : ""}</span>
      </div>
      <p className="mt-0.5 text-[13px] text-muted">{l.focus}</p>
      {assigned.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">{assigned.map((k) => { const s = d.sessions.filter((x) => x.classId === k.id && x.lessonId === l.id).sort((a, b) => a.date.localeCompare(b.date))[0]; return (
          <li key={k.id} className="inline-flex items-center gap-1.5 rounded-full bg-cb-mint/50 px-2.5 py-1 text-[12.5px] text-cb-deep"><Check className="size-3.5" />{name(k)} · {fmtDay(s.date, lang)} · v{k.lessonVersions?.[l.id] ?? r.version}
            {s.status === "planned" && <button onClick={() => undo(k)} aria-label={`Remove the assignment for ${name(k)}`} className="rounded p-0.5 text-cb-deep/70 hover:text-cb-deep"><Undo2 className="size-3.5" /></button>}
          </li>
        ); })}</ul>
      )}
      <div className="mt-3 space-y-3">
        <div>
          <p className="mb-1 text-[12.5px] font-medium">Classes</p>
          <div className="flex flex-wrap gap-1.5">{open.map((k) => { const on = pick.includes(k.id); const t = lk.teacher(k.teacherId)?.name; return (
            <button key={k.id} onClick={() => setPick(on ? pick.filter((x) => x !== k.id) : [...pick, k.id])} aria-pressed={on}
              className={cn("rounded-full border px-2.5 py-1 text-start text-[12.5px] transition", on ? "border-cb-impact bg-cb-mint/40 font-medium" : "border-line hover:border-cb-green")}>
              {name(k)}{t ? <span className="text-muted"> · {t}</span> : null}
            </button>
          ); })}
            {others.length > 0 && suggested.length > 0 && <button onClick={() => { setMore(!more); if (more) setPick(pick.filter((id) => suggested.some((k) => k.id === id))); }} aria-expanded={more} className="rounded-full border border-dashed border-line px-2.5 py-1 text-[12.5px] font-medium text-cb-impact hover:border-cb-green">{more ? "Hide other grades" : "Show other grades"}</button>}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3"><Field label="First session"><Input type="date" value={date} min={TODAY} onChange={(e) => setDate(e.target.value || date)} className="w-40" /></Field>
        <Button disabled={!pick.length} onClick={assign}><CalendarPlus />Assign to {pick.length || ""} class{pick.length === 1 ? "" : "es"}</Button></div>
      </div>
      <p className="mt-2 text-[11.5px] text-subtle">{l.sessions === 1 ? "One session" : `${l.sessions} weekly sessions`} at the class's usual time. Students see it when the teacher opens it.</p>
    </div>
  );
}
