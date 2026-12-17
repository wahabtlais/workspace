import * as React from "react";
import { Link, useParams } from "react-router";
import { AlertTriangle, BookOpen, CalendarCheck, CalendarDays, Check, ChevronLeft, ClipboardCheck, Eye, FileText, GraduationCap, Package, MessagesSquare, Plus, School as SchoolIcon, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { useDemo } from "@/store/demoStore";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { attendanceRate, classProgress, stage1Lessons, lessonLabel, newId, notify, trainingHours, upUpdate, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import type { ClassSession, UpData } from "../types";
import { AIChip, AIDraftCard, AttentionList, AttentionRow, Empty, Field, Meter, PageTitle, Panel, Pill, Seg, selectCls, useAIRun, type AIResult } from "../ui";
import { SESSION_TONE, SessionRow } from "./Shared";
import { Band, MoreLink, Part, Ring, Stat, Stats } from "../dash";
import { assignmentOfClass, equipmentProblem, equipmentReady } from "../programme";
import { submissionsOf } from "../assessments";
import { SchoolProgressCard } from "./Logistics";

/** Page title, or a compact sub-line + actions when the page is shown inside another page’s tab. */
function SectionTitle({ embedded, ...p }: React.ComponentProps<typeof PageTitle> & { embedded?: boolean }) {
  if (!embedded) return <PageTitle {...p} />;
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-3xl text-[13px] text-muted">{p.sub}</p>{p.actions}</div>;
}

/* ---------------- shared derivations: planned vs happened vs needs attention ---------------- */

const OBS_TARGET = 2; // assumption: at least two observations per teacher this stage (intake requirement)

function useProgramme() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  return React.useMemo(() => {
    const past = d.sessions.filter((s) => s.date <= TODAY && s.status !== "rescheduled");
    const plannedToDate = past.length;
    const delivered = past.filter((s) => s.status === "delivered").length;
    const missed = d.sessions.filter((s) => s.status === "missed");
    const noAttendance = d.sessions.filter((s) => s.status === "delivered" && !s.attendance);
    const pendingPast = d.sessions.filter((s) => s.date < TODAY && s.status === "planned");
    const unapproved = d.schools.filter((s) => !s.scheduleApproved);
    const openRequests = d.scheduleRequests.filter((r) => r.status === "open");
    const hours = d.teachers.map((t) => ({ t, h: trainingHours(d, t.id) }));
    const behindHours = hours.filter(({ h }) => h.missed > 0);
    const obsBy = (tid: string) => d.observations.filter((o) => o.teacherId === tid);
    const noObs = d.teachers.filter((t) => !obsBy(t.id).some((o) => o.status !== "scheduled"));
    const unackObs = d.observations.filter((o) => o.status === "shared" && !o.acknowledgedAt);
    const missedCheckIns = d.checkIns.filter((c) => c.status === "missed");
    // Classes nobody teaches a curriculum to yet, and equipment that is missing, late or not working.
    const noCurriculum = d.classes.filter((c) => !assignmentOfClass(d, c.id));
    const kit = d.equipment.filter((e) => equipmentProblem(e) || e.status === "needed");
    const attention: { key: string; tone: "red" | "amber"; title: string; sub: string; to: string; icon: React.ReactNode }[] = [
      ...noCurriculum.map((c) => ({ key: `ca-${c.id}`, tone: "amber" as const, title: tt("{k} has no curriculum yet", { k: lk.classLabel(c.id) }), sub: tt("Assign it to a teacher; their trainer gets it too."), to: "/programme/assign", icon: <BookOpen /> })),
      ...kit.map((e) => ({ key: e.id, tone: (equipmentProblem(e) === tt("Late") ? "red" : "amber") as "red" | "amber", title: `${lk.school(e.schoolId)?.name}: ${tt(e.item)} ${equipmentProblem(e) ? `(${equipmentProblem(e)!.toLowerCase()})` : tt("not ordered yet")}`, sub: `${tt("{n}/{total} arrived", { n: e.delivered, total: e.needed })}${e.due ? ` · ${tt("Expected {date}", { date: fmtDate(e.due, lang) })}` : ""}${e.note ? ` · ${e.note}` : ""}`, to: "/programme/equipment", icon: <Package /> })),
      ...unapproved.map((s) => ({ key: s.id, tone: "red" as const, title: tt("{school}: schedule waiting for school approval", { school: s.name }), sub: tt("{n} sessions are planned but not confirmed. First session {date}.", { n: d.sessions.filter((x) => lk.klass(x.classId)?.schoolId === s.id).length, date: fmtDate(d.sessions.filter((x) => lk.klass(x.classId)?.schoolId === s.id).map((x) => x.date).sort()[0] ?? TODAY, lang) }), to: "/programme/delivery?tab=schedule", icon: <CalendarDays /> })),
      ...noAttendance.map((s) => ({ key: s.id, tone: "amber" as const, title: tt("Attendance missing: {k}", { k: lk.classLabel(s.classId) }), sub: `${fmtDate(s.date, lang)} · ${lessonLabel(lk.lesson(s.lessonId), s.sessionNo)} · ${lk.teacher(lk.klass(s.classId)!.teacherId)?.name}`, to: "/programme/delivery", icon: <ClipboardCheck /> })),
      ...missed.map((s) => ({ key: s.id, tone: "amber" as const, title: tt("Session missed: {k}", { k: lk.classLabel(s.classId) }), sub: `${fmtDate(s.date, lang)} · ${s.teacherNote ?? tt("No reason recorded")} · ${tt("needs a make-up date")}`, to: "/programme/delivery?tab=schedule", icon: <AlertTriangle /> })),
      ...openRequests.map((r) => ({ key: r.id, tone: "amber" as const, title: tt("Schedule change request from {name}", { name: lk.teacher(r.from)?.name ?? "" }), sub: `${lk.classLabel(r.classId)} · ${r.reason}`, to: "/programme/delivery?tab=schedule", icon: <CalendarDays /> })),
      ...behindHours.map(({ t, h }) => ({ key: t.id, tone: "amber" as const, title: tt("{name} missed {n} h of training", { name: t.name, n: h.missed }), sub: tt("{n} of {total} hours done. The trainer plans a catch-up.", { n: h.done, total: h.required }), to: "/programme/delivery?tab=training", icon: <GraduationCap /> })),
      ...(noObs.length ? [{ key: "noobs", tone: "amber" as const, title: noObs.length > 1 ? tt("{n} teachers not yet observed", { n: noObs.length }) : tt("1 teacher not yet observed"), sub: noObs.map((t) => t.name).join(", "), to: "/programme/delivery?tab=support", icon: <Eye /> }] : []),
    ];
    return { d, lk, plannedToDate, delivered, missed, noAttendance, pendingPast, unapproved, openRequests, hours, noObs, unackObs, missedCheckIns, attention, obsBy };
  }, [d, lk]);
}

/* ---------------- Overview ---------------- */

export function ProgrammeHome() {
  const p = useProgramme();
  const { d } = p;
  const { lang } = useT();
  const week = d.sessions.filter((s) => s.date >= "2026-11-16" && s.date <= "2026-11-20").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const hoursDone = p.hours.filter(({ h }) => h.done >= h.required).length;
  const trainDone = p.hours.reduce((a, { h }) => a + h.done, 0), trainReq = p.hours.reduce((a, { h }) => a + h.required, 0);
  const att = attendanceRate(d.sessions);
  const ready = d.equipment.filter(equipmentReady).length;
  const pre = d.classes.filter((c) => d.sessions.some((s) => s.classId === c.id && s.status === "delivered")).map((c) => submissionsOf(d, c, "pre"));
  const preDone = pre.reduce((a, x) => a + x.done, 0), preTotal = pre.reduce((a, x) => a + x.total, 0);
  return (
    <div>
      <Band kicker={`${tt("School Upskilling")} · ${d.stage.title.split(":")[0]} · ${tt("week of {date}", { date: fmtDate("2026-11-16", lang) })}`} title={tt("Programme overview")}
        sub={`${tt("{s} schools · {c} classes · {t} teachers.", { s: d.schools.length, c: d.classes.length, t: d.teachers.length })} ${p.attention.length > 1 ? tt("{n} things need you.", { n: p.attention.length }) : p.attention.length ? tt("1 thing needs you.") : tt("Nothing needs you right now.")}`}
        side={<div className="flex gap-5">
          {[{ part: p.plannedToDate ? p.delivered / p.plannedToDate : 0, v: `${p.delivered}/${p.plannedToDate}`, l: tt("Sessions given") }, { part: d.equipment.length ? ready / d.equipment.length : 0, v: `${ready}/${d.equipment.length}`, l: tt("Equipment ready") }].map((x) => (
            <div key={x.l} className="flex flex-col items-center gap-1.5 text-center"><Ring part={x.part} onDark size={76}><span className="text-[14px] text-white">{x.v}</span></Ring><span className="text-[12px] text-white/75">{x.l}</span></div>
          ))}
        </div>}>
        <Button asChild className="bg-cb-green text-cb-deep hover:bg-cb-green/90"><Link to="/programme/progress"><SchoolIcon />{tt("School progress")}</Link></Button>
        <Button asChild variant="secondary"><Link to="/programme/equipment"><Package />{tt("Equipment")}</Link></Button>
        <Button asChild variant="secondary"><Link to="/programme/assign"><BookOpen />{tt("Curriculum & teachers")}</Link></Button>
      </Band>
      <Stats>
        <Stat icon={<CalendarCheck />} tone="green" label={tt("Sessions given")} value={`${p.delivered}/${p.plannedToDate}`} part={p.plannedToDate ? p.delivered / p.plannedToDate : 0} sub={att !== null ? tt("{p}% student attendance", { p: att }) : tt("planned to date")} to="/programme/delivery" />
        <Stat icon={<GraduationCap />} tone="violet" label={tt("Teacher training")} value={`${trainDone}/${trainReq} h`} part={trainReq ? trainDone / trainReq : 0} sub={tt("{n} of {total} teachers finished 12 h", { n: hoursDone, total: d.teachers.length })} to="/programme/delivery?tab=training" />
        <Stat icon={<ClipboardCheck />} tone="sky" label={tt("Pre-assessment")} value={`${preDone}/${preTotal}`} part={preTotal ? preDone / preTotal : 0} sub={tt("students in classes that started")} to="/programme/assessments" />
        <Stat icon={<Package />} tone="orange" label={tt("Equipment ready")} value={`${ready}/${d.equipment.length}`} part={d.equipment.length ? ready / d.equipment.length : 0} sub={tt("{n} with a problem", { n: d.equipment.filter((e) => equipmentProblem(e)).length })} to="/programme/equipment" />
      </Stats>
      <Part title={tt("Schools")} action={<MoreLink to="/programme/progress">{tt("Tasks per school")}</MoreLink>}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{d.schools.map((s) => <SchoolProgressCard key={s.id} schoolId={s.id} />)}</div>
      </Part>
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Part title={tt("Needs attention")}>
          <div className="rounded-2xl border border-line bg-surface p-2"><AttentionList>{p.attention.map((a) => <AttentionRow key={a.key} tone={a.tone} icon={a.icon} title={a.title} sub={a.sub} to={a.to} />)}</AttentionList></div>
        </Part>
        <Part title={tt("This week")} sub={tt("{n} class sessions", { n: week.length })}>
          <div className="max-h-96 overflow-y-auto rounded-2xl border border-line bg-surface"><ul className="divide-y divide-line">{week.map((s) => <li key={s.id}><SessionRow s={s} /></li>)}</ul></div>
        </Part>
      </div>
    </div>
  );
}

/* ---------------- Schools ---------------- */

export function ProgrammeSchools() {
  const d = useUpData();
  const lk = useUpLookup();
  return (
    <div>
      <PageTitle title="Schools" sub="Schools, classes, grades, teachers and students in the programme." />
      <div className="grid gap-4 md:grid-cols-2">
        {d.schools.map((s) => {
          const cls = d.classes.filter((c) => c.schoolId === s.id);
          const teachers = d.teachers.filter((t) => t.schoolId === s.id);
          const students = cls.reduce((a, c) => a + c.studentIds.length, 0);
          return (
            <Link key={s.id} to={`/programme/schools/${s.id}`} className="rounded-xl border border-line bg-surface p-5 transition hover:border-cb-impact">
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-[17px] font-semibold">{s.name}</p><p className="text-[13px] text-muted" dir="rtl" lang="ar">{s.nameAr}</p></div>
                {s.scheduleApproved ? <Pill tone="green" dot>Schedule approved</Pill> : <Pill tone="red" dot>Awaiting approval</Pill>}
              </div>
              <p className="mt-2 text-[13px] text-muted">{s.area} · Principal {s.principal} · Trainer {lk.staffName(s.trainerId)}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[["Classes", cls.length], ["Teachers", teachers.length], ["Students", students]].map(([k, v]) => <div key={k} className="rounded-lg bg-canvas py-2"><p className="text-[18px] font-semibold">{v}</p><p className="text-[11px] text-muted">{k}</p></div>)}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ProgrammeSchool() {
  const { schoolId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const s = lk.school(schoolId);
  if (!s) return <Empty>School not found.</Empty>;
  const cls = d.classes.filter((c) => c.schoolId === s.id);
  return (
    <div>
      <Link to="/programme/schools" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Schools</Link>
      <PageTitle kicker={s.area} title={s.name} sub={`Principal ${s.principal} · Trainer ${lk.staffName(s.trainerId)}`}
        actions={s.scheduleApproved ? <Pill tone="green" dot>Schedule approved by the school</Pill> : <Button onClick={() => approveSchool(s.id, s.name)}><Check />Record school approval</Button>} />
      <Panel title="Classes" bodyClass="p-0">
        <table className="w-full text-[14px]">
          <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Class</th><th className="px-4 py-2 text-start font-medium">Teacher</th><th className="px-4 py-2 text-start font-medium">Slot</th><th className="px-4 py-2 text-start font-medium">Students</th><th className="px-4 py-2 text-start font-medium">Progress</th><th className="px-4 py-2 text-start font-medium">Attendance</th></tr></thead>
          <tbody className="divide-y divide-line">
            {cls.map((c) => {
              const pr = classProgress(d, c.id);
              const att = attendanceRate(d.sessions.filter((x) => x.classId === c.id));
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">Grade {c.grade}{c.section}</td>
                  <td className="px-4 py-3">{lk.teacher(c.teacherId)?.name}</td>
                  <td className="px-4 py-3 text-muted">{c.day} {c.time} · {c.room}</td>
                  <td className="px-4 py-3">{c.studentIds.length}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><Meter value={pr.delivered} max={pr.total} className="w-24" /><span className="text-[12px] text-muted">{pr.delivered}/{pr.total}{pr.missed ? ` · ${pr.missed} missed` : ""}</span></div></td>
                  <td className="px-4 py-3">{att !== null ? `${att}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

export function approveSchool(id: string, name: string) {
  upUpdate((d) => { d.schools.find((s) => s.id === id)!.scheduleApproved = true; d.sessions.forEach((x) => { const c = d.classes.find((k) => k.id === x.classId); if (c?.schoolId === id) x.approvedBySchool = true; }); });
  notify(`${name} schedule is now official`, "Teachers see the sessions in their schedule.");
}

/* ---------------- Official schedule (PM and Trainer) ---------------- */

export function ScheduleManager({ embedded }: { embedded?: boolean } = {}) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const persona = useDemo((s) => s.personaId);
  const enteredBy = persona === "p-up-trainer" ? STAFF_IDS.trainer : STAFF_IDS.pm;
  const [school, setSchool] = React.useState<string>("all");
  const [show, setShow] = React.useState<"upcoming" | "past" | "all">("upcoming");
  const [edit, setEdit] = React.useState<ClassSession | null>(null);
  const [adding, setAdding] = React.useState(false);
  const sessions = d.sessions
    .filter((s) => school === "all" || lk.klass(s.classId)?.schoolId === school)
    .filter((s) => show === "all" || (show === "upcoming" ? s.date >= TODAY : s.date < TODAY))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const requests = d.scheduleRequests.filter((r) => r.status === "open");
  const unapproved = d.schools.filter((s) => !s.scheduleApproved);
  return (
    <div>
      <SectionTitle embedded={embedded} title="Official schedule" sub="Entered by the Project Manager or Trainer once the school approves it. Teachers can see it and request changes, but cannot edit it."
        actions={<Button onClick={() => setAdding(true)}><Plus />Add session</Button>} />
      {(unapproved.length > 0 || requests.length > 0) && (
        <div className="mb-5 grid gap-3 lg:grid-cols-2">
          {unapproved.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50/60 p-4">
              <AlertTriangle className="size-5 text-red-600" />
              <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{s.name}: draft schedule</p><p className="text-[12px] text-muted">Waiting for the school to approve. Teachers see these sessions as “pending”.</p></div>
              <Button size="sm" onClick={() => approveSchool(s.id, s.name)}><Check />School approved</Button>
            </div>
          ))}
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-[14px] font-medium">Change request · {lk.teacher(r.from)?.name}</p>
              <p className="text-[13px] text-muted">{lk.classLabel(r.classId)} · {r.reason}</p>
              <p className="text-[13px]">Proposed: <b>{r.proposed}</b></p>
              <div className="mt-2 flex gap-2">
                <Button size="sm" onClick={() => { const s = d.sessions.find((x) => x.id === r.sessionId); if (s) setEdit(s); upUpdate((dd) => { dd.scheduleRequests.find((x) => x.id === r.id)!.status = "approved"; }); notify("Request accepted", s ? "Now set the new date for the session." : undefined); }}><Check />Accept & reschedule</Button>
                <Button size="sm" variant="ghost" onClick={() => { upUpdate((dd) => { dd.scheduleRequests.find((x) => x.id === r.id)!.status = "declined"; }); notify("Request declined", "The teacher is notified.", "info"); }}><X />Decline</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className={cn(selectCls, "w-auto")} value={school} onChange={(e) => setSchool(e.target.value)}><option value="all">All schools</option>{d.schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <Seg value={show} onChange={setShow} options={[{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }, { value: "all", label: "All" }]} />
        <span className="ms-auto text-[12px] text-muted">{sessions.length} sessions</span>
      </div>
      <Panel bodyClass="p-0">
        {sessions.length ? (
          <ul className="divide-y divide-line">
            {sessions.slice(0, 80).map((s) => (
              <li key={s.id}><SessionRow s={s} right={<span className="flex items-center gap-2">{!s.approvedBySchool && <Pill tone="amber">Pending school</Pill>}<Button size="sm" variant="ghost" onClick={() => setEdit(s)}>Edit</Button></span>} /></li>
            ))}
          </ul>
        ) : <div className="p-5"><Empty>No sessions.</Empty></div>}
      </Panel>
      <SessionDialog key={edit?.id ?? (adding ? "new" : "none")} session={edit} open={!!edit || adding} onClose={() => { setEdit(null); setAdding(false); }} enteredBy={enteredBy} d={d} lang={lang} />
    </div>
  );
}

function SessionDialog({ session, open, onClose, enteredBy, d }: { session: ClassSession | null; open: boolean; onClose: () => void; enteredBy: string; d: UpData; lang: string }) {
  const lk = useUpLookup();
  const [classId, setClassId] = React.useState(session?.classId ?? d.classes[0].id);
  const [date, setDate] = React.useState(session?.date ?? TODAY);
  const [time, setTime] = React.useState(session?.time ?? "09:00");
  const [lessonKey, setLessonKey] = React.useState(session ? `${session.lessonId}|${session.sessionNo}` : `${stage1Lessons(d)[0].id}|1`);
  const [status, setStatus] = React.useState<ClassSession["status"]>(session?.status ?? "planned");
  const opts = stage1Lessons(d).flatMap((l) => Array.from({ length: l.sessions }, (_, i) => ({ v: `${l.id}|${i + 1}`, label: lessonLabel(l, i + 1) })));
  const save = () => {
    const [lessonId, no] = lessonKey.split("|");
    upUpdate((dd) => {
      if (session) {
        const s = dd.sessions.find((x) => x.id === session.id)!;
        Object.assign(s, { classId, date, time, lessonId, sessionNo: Number(no), status, enteredBy });
      } else {
        const c = dd.classes.find((k) => k.id === classId)!;
        const approved = dd.schools.find((x) => x.id === c.schoolId)!.scheduleApproved;
        dd.sessions.push({ id: newId("cs"), classId, date, time, lessonId, sessionNo: Number(no), status: "planned", enteredBy, approvedBySchool: approved });
      }
    });
    notify(session ? "Session updated" : "Session added", `${lk.classLabel(classId)} · ${date} ${time}. The teacher sees it in their schedule.`);
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={session ? "Edit official session" : "Add official session"} description="Changes are recorded with your name and shown to the teacher."
        footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><Button onClick={save}><Check />Save</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Class"><select className={selectCls} value={classId} onChange={(e) => setClassId(e.target.value)}>{d.classes.map((c) => <option key={c.id} value={c.id}>{lk.classLabel(c.id)}</option>)}</select></Field></div>
          <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Time"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <div className="sm:col-span-2"><Field label="Lesson"><select className={selectCls} value={lessonKey} onChange={(e) => setLessonKey(e.target.value)}>{opts.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</select></Field></div>
          {session && <div className="sm:col-span-2"><Field label="Status"><Seg value={status} onChange={setStatus} options={(["planned", "delivered", "missed", "rescheduled"] as const).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} /></Field></div>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Implementation progress + attendance ---------------- */

export function ProgrammeImplementation({ embedded }: { embedded?: boolean } = {}) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [view, setView] = React.useState<"progress" | "attendance">("progress");
  const slots = stage1Lessons(d).flatMap((l) => Array.from({ length: l.sessions }, (_, i) => ({ l, no: i + 1 })));
  return (
    <div>
      <SectionTitle embedded={embedded} title="Implementation" sub={d.stage.title} actions={<Seg value={view} onChange={setView} options={[{ value: "progress", label: "Session progress" }, { value: "attendance", label: "Attendance" }]} />} />
      {view === "progress" ? (
        <Panel bodyClass="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead className="bg-canvas text-[11px] text-muted">
              <tr><th className="px-4 py-2 text-start font-medium">Class</th>{slots.map((x) => <th key={x.l.id + x.no} className="px-1 py-2 text-center font-medium" title={lessonLabel(x.l, x.no)}>L{x.l.number}{x.l.sessions > 1 ? `.${x.no}` : ""}</th>)}<th className="px-4 py-2 text-start font-medium">Done</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {d.classes.map((c) => {
                const pr = classProgress(d, c.id);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5"><span className="font-medium">{lk.school(c.schoolId)?.name}</span> <span className="text-muted">· {c.grade}{c.section} · {lk.teacher(c.teacherId)?.name.split(" ")[0]}</span></td>
                    {slots.map((x) => {
                      const ss = d.sessions.filter((s) => s.classId === c.id && s.lessonId === x.l.id && s.sessionNo === x.no);
                      const s = ss.find((y) => y.status === "delivered") ?? ss.find((y) => y.status === "missed") ?? ss.find((y) => y.status === "planned");
                      const tone = !s ? "bg-slate-100" : s.status === "delivered" ? (s.attendance ? "bg-cb-green" : "bg-cb-green/40 ring-2 ring-amber-400") : s.status === "missed" ? "bg-red-400" : s.date < TODAY ? "bg-amber-300" : s.approvedBySchool ? "bg-white ring-1 ring-line-strong" : "bg-white ring-1 ring-dashed ring-amber-400";
                      return <td key={x.l.id + x.no} className="px-1 py-2.5 text-center"><span title={s ? `${fmtDate(s.date, lang)} · ${s.status}${s.status === "delivered" && !s.attendance ? " · attendance missing" : ""}` : "Not scheduled"} className={cn("inline-block size-5 rounded", tone)} /></td>;
                    })}
                    <td className="px-4 py-2.5 tabular">{pr.delivered}/{pr.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-4 border-t border-line px-4 py-3 text-[12px] text-muted">
            {[["bg-cb-green", "Delivered"], ["bg-cb-green/40 ring-2 ring-amber-400", "Delivered, attendance missing"], ["bg-red-400", "Missed"], ["bg-white ring-1 ring-line-strong", "Planned"], ["bg-white ring-1 ring-dashed ring-amber-400", "Pending school approval"]].map(([c, t]) => <span key={t} className="flex items-center gap-1.5"><span className={cn("inline-block size-3.5 rounded", c)} />{t}</span>)}
          </div>
        </Panel>
      ) : (
        <Panel bodyClass="p-0">
          <table className="w-full text-[14px]">
            <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Class</th><th className="px-4 py-2 text-start font-medium">Sessions recorded</th><th className="px-4 py-2 text-start font-medium">Attendance</th><th className="px-4 py-2 text-start font-medium">Missing records</th></tr></thead>
            <tbody className="divide-y divide-line">
              {d.classes.map((c) => {
                const del = d.sessions.filter((s) => s.classId === c.id && s.status === "delivered");
                const rate = attendanceRate(del);
                const missing = del.filter((s) => !s.attendance);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3">{lk.classLabel(c.id)}</td>
                    <td className="px-4 py-3">{del.length - missing.length}/{del.length}</td>
                    <td className="px-4 py-3">{rate !== null ? <div className="flex items-center gap-2"><Meter value={rate} tone={rate < 80 ? "amber" : "green"} className="w-24" />{rate}%</div> : "—"}</td>
                    <td className="px-4 py-3">{missing.length ? missing.map((s) => <Pill key={s.id} tone="amber">{fmtDate(s.date, lang)}</Pill>) : <span className="text-muted">None</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}

/* ---------------- Training progress ---------------- */

export function ProgrammeTraining({ embedded }: { embedded?: boolean } = {}) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  return (
    <div>
      <SectionTitle embedded={embedded} title="Teacher training" sub={`Every teacher needs ${d.groups[0]?.requiredHours ?? 12} hours. One plan per group, run by the Trainer.`} />
      <div className="space-y-5">
        {d.groups.map((g) => {
          const planned = g.plan.reduce((a, s) => a + s.hours, 0);
          const delivered = g.plan.filter((s) => s.status === "delivered").reduce((a, s) => a + s.hours, 0);
          return (
            <Panel key={g.id} title={g.name} sub={`${g.profile} · Trainer ${lk.staffName(g.trainerId)} · plan ${g.planStatus}`} icon={<GraduationCap />}
              action={<span className="text-[13px] text-muted">{delivered}/{planned} h delivered</span>}>
              <div className="mb-4 flex flex-wrap gap-1.5">{g.plan.map((s) => <Pill key={s.id} tone={s.status === "delivered" ? "green" : "grey"}>{fmtDate(s.date, lang)} · {s.hours} h · {s.title}</Pill>)}</div>
              <ul className="space-y-2.5">
                {g.teacherIds.map((tid) => {
                  const h = trainingHours(d, tid);
                  const t = lk.teacher(tid)!;
                  return (
                    <li key={tid} className="grid items-center gap-2 sm:grid-cols-[200px_1fr_90px]">
                      <span className="text-[14px]">{t.name} <span className="text-[12px] text-muted">· {lk.school(t.schoolId)?.name}</span></span>
                      <Meter value={h.done} max={h.required} tone={h.done >= h.required ? "green" : h.missed > 0 ? "amber" : "dark"} />
                      <span className={cn("text-[13px] tabular", h.missed > 0 && "font-medium text-amber-800")}>{h.done}/{h.required} h</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Observation & support progress ---------------- */

export function ProgrammeSupport({ embedded }: { embedded?: boolean } = {}) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  return (
    <div>
      <SectionTitle embedded={embedded} title="Teacher support" sub={`Weekly check-ins and classroom observations against plan (assumed target: ${OBS_TARGET} observations per teacher this stage). Details stay with the Trainer and teacher.`} />
      <Panel bodyClass="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-[14px]">
          <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Teacher</th><th className="px-4 py-2 text-start font-medium">Check-ins</th><th className="px-4 py-2 text-start font-medium">Observations</th><th className="px-4 py-2 text-start font-medium">Next observation</th><th className="px-4 py-2 text-start font-medium">Open follow-ups</th></tr></thead>
          <tbody className="divide-y divide-line">
            {d.teachers.map((t) => {
              const ci = d.checkIns.filter((c) => c.teacherId === t.id);
              const done = ci.filter((c) => c.status === "done").length;
              const missed = ci.filter((c) => c.status === "missed").length;
              const obs = d.observations.filter((o) => o.teacherId === t.id);
              const shared = obs.filter((o) => o.status === "shared").length;
              const next = obs.filter((o) => o.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date))[0];
              const fu = obs.flatMap((o) => o.followUps).filter((f) => !f.done).length;
              return (
                <tr key={t.id}>
                  <td className="px-4 py-3"><span className="font-medium">{t.name}</span> <span className="text-[12px] text-muted">· {lk.school(t.schoolId)?.name}</span></td>
                  <td className="px-4 py-3"><span className="flex items-center gap-1.5"><MessagesSquare className="size-4 text-muted" />{done} done{missed ? <Pill tone="amber">{missed} missed</Pill> : null}</span></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><Meter value={shared} max={OBS_TARGET} className="w-20" tone={shared ? "green" : "amber"} /><span className="text-[13px]">{shared}/{OBS_TARGET}</span>{obs.some((o) => o.status === "draft") && <Pill tone="grey">draft</Pill>}</div></td>
                  <td className="px-4 py-3 text-[13px]">{next ? fmtDate(next.date, lang) : <span className="text-amber-800">Not scheduled</span>}</td>
                  <td className="px-4 py-3">{fu || <span className="text-muted">0</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

/* ---------------- Reports ---------------- */

export function ProgrammeReports({ embedded }: { embedded?: boolean } = {}) {
  const p = useProgramme();
  const { d, lk } = p;
  const ai = useAIRun();
  const [draft, setDraft] = React.useState<AIResult | null>(null);
  const [saved, setSaved] = React.useState<string[] | null>(null);
  const hoursDone = p.hours.filter(({ h }) => h.done >= h.required).length;
  const shared = d.observations.filter((o) => o.status === "shared").length;
  const rows: { area: string; planned: string; happened: string; attention: string }[] = [
    { area: "Class sessions", planned: `${p.plannedToDate} to date (${d.sessions.length} total)`, happened: `${p.delivered} delivered, ${p.missed.length} missed`, attention: p.missed.length ? `${p.missed.length} make-up sessions to schedule` : "—" },
    { area: "Attendance records", planned: `${p.delivered} sessions`, happened: `${p.delivered - p.noAttendance.length} recorded · ${attendanceRate(d.sessions) ?? "—"}% present`, attention: p.noAttendance.length ? `${p.noAttendance.length} sessions without attendance` : "—" },
    { area: "School schedules", planned: `${d.schools.length} schools`, happened: `${d.schools.length - p.unapproved.length} approved`, attention: p.unapproved.map((s) => s.name).join(", ") || "—" },
    { area: "Teacher training (12 h)", planned: `${d.teachers.length} teachers`, happened: `${hoursDone} completed`, attention: p.hours.filter(({ h }) => h.missed > 0).map(({ t }) => t.name).join(", ") || "—" },
    { area: "Classroom observations", planned: `${d.teachers.length * OBS_TARGET} (${OBS_TARGET} per teacher)`, happened: `${shared} shared with teachers`, attention: p.noObs.length ? `${p.noObs.length} teachers not observed yet` : "—" },
    { area: "Weekly check-ins", planned: `${d.checkIns.length} scheduled`, happened: `${d.checkIns.filter((c) => c.status === "done").length} held`, attention: p.missedCheckIns.length ? `${p.missedCheckIns.length} missed` : "—" },
  ];
  const summary = (): AIResult => ({
    title: "Programme update · week of 16 Nov 2026",
    items: [
      `Delivery: ${p.delivered} of ${p.plannedToDate} class sessions planned to date were delivered across ${d.schools.length - p.unapproved.length} schools. ${p.missed.length} sessions were missed (${p.missed.map((s) => lk.classLabel(s.classId)).join("; ")}) and need make-up dates.`,
      `Attendance is ${attendanceRate(d.sessions)}% where recorded; ${p.noAttendance.length} delivered sessions still have no attendance.`,
      `Training: ${hoursDone}/${d.teachers.length} teachers have completed the 12 h requirement. ${p.hours.filter(({ h }) => h.missed > 0).map(({ t, h }) => `${t.name} (missed ${h.missed} h)`).join(", ") || "Nobody"} needs a catch-up.`,
      `Support: ${shared} observations shared; ${p.noObs.length} teachers are still to be observed. ${p.unackObs.length} shared observation(s) not yet acknowledged.`,
      p.unapproved.length ? `Next: ${p.unapproved.map((s) => s.name).join(", ")} schedule awaits school approval before sessions begin on 24 Nov.` : "Next: all school schedules are approved.",
    ],
    note: "Drafted from the figures on this page. Edit before sharing with partners.",
  });
  return (
    <div>
      <SectionTitle embedded={embedded} title="Reports" sub="Planned vs. happened vs. needs attention, ready to share with partners." actions={<AIChip busy={ai.busy === "sum"} onClick={() => ai.run("sum", summary, setDraft)}>Draft a programme update</AIChip>} />
      {draft && <AIDraftCard className="mb-5" result={draft} acceptLabel="Reviewed, save update" onDiscard={() => setDraft(null)} onAccept={(items) => { setSaved(items); setDraft(null); notify("Programme update saved", "Ready to share with UNICEF and partners."); }} />}
      {saved && <Panel className="mb-5" title="Programme update · week of 16 Nov" icon={<FileText />} action={<Pill tone="green">Reviewed</Pill>}><div className="space-y-2 text-[14px]">{saved.map((s, i) => <p key={i}>{s}</p>)}</div></Panel>}
      <Panel bodyClass="overflow-x-auto p-0">
        <table className="w-full min-w-[680px] text-[14px]">
          <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Area</th><th className="px-4 py-2 text-start font-medium">Planned</th><th className="px-4 py-2 text-start font-medium">Happened</th><th className="px-4 py-2 text-start font-medium">Needs attention</th></tr></thead>
          <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.area}><td className="px-4 py-3 font-medium">{r.area}</td><td className="px-4 py-3">{r.planned}</td><td className="px-4 py-3">{r.happened}</td><td className={cn("px-4 py-3", r.attention !== "—" && "text-amber-800")}>{r.attention}</td></tr>)}</tbody>
        </table>
      </Panel>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <Panel title="By school" icon={<SchoolIcon />} bodyClass="p-0">
          <ul className="divide-y divide-line">{d.schools.map((s) => { const cls = d.classes.filter((c) => c.schoolId === s.id); const del = cls.reduce((a, c) => a + classProgress(d, c.id).delivered, 0); return <li key={s.id} className="flex items-center justify-between px-5 py-3 text-[14px]"><span>{s.name}</span><span className="text-muted">{cls.length} classes · {del} sessions delivered</span></li>; })}</ul>
        </Panel>
        <Panel title="By status" icon={<Users />} bodyClass="p-4">
          <div className="flex flex-wrap gap-2">{(["delivered", "planned", "missed", "rescheduled"] as const).map((st) => <Pill key={st} tone={SESSION_TONE[st]}>{st}: {d.sessions.filter((s) => s.status === st).length}</Pill>)}</div>
        </Panel>
      </div>
    </div>
  );
}
