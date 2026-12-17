import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AlertTriangle, BookOpen, CalendarClock, Check, CheckCircle2, ChevronLeft, ClipboardList, Clock, Eye, FileText, GraduationCap, Inbox, MessagesSquare, Plus, Send, Share2, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { addDays } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { lessonLabel, newId, notify, trainerScope, trainingHours, upUpdate, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import type { CheckIn, Observation, ObservedStrategy, StrategyUse, TrainingGroup } from "../types";
import { AIChip, AIDraftCard, AttentionList, AttentionRow, CalendarView, count, Empty, Field, FilterSelect, Kicker, matches, Meter, PageTitle, Panel, Pill, SearchInput, Seg, selectCls, TabStrip, UpcomingList, useAIRun, type AIResult, type CalEvent, type CalTone } from "../ui";
import { STRATEGY_INFO } from "../content/strategies";
import { LessonDetail, LessonsIndex, ObservationRecord, TeacherProfile } from "./Shared";
import { ScheduleManager } from "./Programme";
import { Band, Part, Ring, Stat, Stats, TaskList } from "../dash";
import { trainerTasks } from "../programme";
import { SubmissionsList } from "./Submissions";
import { AttendanceGrid, SessionStrip, TrainingOutline } from "./TrainingOutline";

const WEEK_END = addDays(TODAY, 4);
export const FOCUS_AREAS = ["Lesson preparation", "Explaining concepts", "Student engagement", "Classroom management", "Hardware & MakeCode"];

/** What this trainer is responsible for: own schools, groups, teachers, check-ins and observations. */
function useScope() {
  const d = useUpData();
  return React.useMemo(() => trainerScope(d, STAFF_IDS.trainer), [d]);
}
const toLines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

/* ------------------------------------------------------------------ */

export function TrainerHome() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const sc = useScope();
  const weekCheckIns = sc.checkIns.filter((c) => c.date >= addDays(TODAY, -1) && c.date <= WEEK_END).sort((a, b) => a.date.localeCompare(b.date));
  const weekObs = sc.observations.filter((o) => o.status === "scheduled" && o.date <= addDays(TODAY, 8));
  const nextTraining = sc.groups.flatMap((g) => g.plan.filter((s) => s.status === "planned").map((s) => ({ g, s })));
  const short = sc.teachers.map((t) => ({ t, h: trainingHours(d, t.id) })).filter((x) => x.h.missed > 0);
  const unlogged = sc.groups.flatMap((g) => g.plan.filter((s) => s.status === "planned" && s.date < TODAY).map((s) => ({ g, s })));
  const drafts = sc.observations.filter((o) => o.status === "draft");
  const noObs = sc.teachers.filter((t) => !sc.observations.some((o) => o.teacherId === t.id) && d.sessions.some((s) => s.status === "delivered" && d.classes.find((c) => c.id === s.classId)?.teacherId === t.id));
  const missed = sc.checkIns.filter((c) => c.status === "missed");
  const unack = sc.observations.filter((o) => o.status === "shared" && !o.acknowledgedAt);
  const returned = sc.groups.filter((g) => g.planStatus === "draft" && g.reviewNote);
  const next = [...nextTraining].sort((a, b) => a.s.date.localeCompare(b.s.date))[0];
  const shared = sc.observations.filter((o) => o.status === "shared").length;
  const hours = sc.teachers.map((t) => trainingHours(d, t.id));
  const hDone = hours.reduce((a, h) => a + h.done, 0), hReq = hours.reduce((a, h) => a + h.required, 0);
  const started = sc.classes.filter((c) => d.sessions.some((s) => s.classId === c.id && s.status === "delivered"));

  return (
    <div>
      <Band kicker={`${tt("Teacher Trainer")} · ${fmtDate(TODAY, lang, { weekday: "long", day: "numeric", month: "long" })}`} title={tt("Good morning, Hiba")}
        sub={`${tt("{t} teachers in {s} schools.", { t: sc.teachers.length, s: sc.schoolIds.length })}${next ? ` ${tt("Next training: “{title}”, {date}.", { title: next.s.title, date: fmtDate(next.s.date, lang, { weekday: "long", day: "numeric", month: "short" }) })}` : ""}`}
        side={<div className="flex gap-5">{sc.groups.map((g) => { const n = g.plan.filter((s) => s.status === "delivered").length; return (
          <Link key={g.id} to={`/trainer/training/${g.id}`} className="flex flex-col items-center gap-1.5 rounded-2xl p-1 text-center hover:bg-white/5">
            <Ring part={g.plan.length ? n / g.plan.length : 0} onDark size={76} label={`${g.name}: ${tt("{n} of {total} sessions", { n, total: g.plan.length })}`}><span className="text-[15px] text-white">{n}/{g.plan.length}</span></Ring>
            <span className="max-w-[110px] text-[12px] leading-tight text-white/75">{g.name.split("·")[0].trim()}</span>
          </Link>
        ); })}</div>}>
        {next && <Button asChild className="bg-cb-green text-cb-deep hover:bg-cb-green/90"><Link to={`/trainer/training/${next.g.id}`}><GraduationCap />{tt("Open the next training")}</Link></Button>}
        <Button asChild variant="secondary"><Link to="/trainer/observations"><Eye />{tt("Observations")}</Link></Button>
      </Band>

      <Stats>
        <Stat icon={<Users />} tone="green" label={tt("Teachers")} value={sc.teachers.length} sub={`in ${count(sc.schoolIds.length, "school")}`} to="/trainer/teachers" />
        <Stat icon={<GraduationCap />} tone="violet" label={tt("Training hours")} value={`${hDone}/${hReq}`} part={hReq ? hDone / hReq : 0} sub={short.length > 1 ? tt("{n} teachers missed a session", { n: short.length }) : short.length ? tt("1 teacher missed a session") : tt("Nobody has missed a session")} to="/trainer/training" />
        <Stat icon={<MessagesSquare />} tone="sky" label={tt("Check-ins this week")} value={`${weekCheckIns.filter((c) => c.status === "done").length}/${weekCheckIns.length}`} part={weekCheckIns.length ? weekCheckIns.filter((c) => c.status === "done").length / weekCheckIns.length : 0} sub={missed.length ? `${missed.length} missed` : tt("None missed")} to="/trainer/checkins" />
        <Stat icon={<Eye />} tone="orange" label={tt("Observations shared")} value={shared} sub={tt("{d} draft · {p} planned", { d: drafts.length, p: sc.observations.filter((o) => o.status === "scheduled").length })} to="/trainer/observations" />
      </Stats>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <Part title={tt("This week")}>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
              {[...weekCheckIns.map((c) => ({ date: c.date, el: <CheckInRow key={c.id} c={c} /> })), ...weekObs.map((o) => ({ date: o.date, el: (
                <li key={o.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0"><span className="w-20 font-mono text-[12px] text-muted">{fmtDate(o.date, lang, { weekday: "short", day: "numeric" })}</span><span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[12px] font-semibold text-orange-900"><Eye className="size-3.5" />{tt("Observation")}</span><span className="flex-1 text-[14px]">{lk.teacher(o.teacherId)?.name} · {lk.className(o.classId)} · {lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}</span><Button size="sm" variant="secondary" asChild><Link to={`/trainer/observations/${o.id}`}>{tt("Open")}</Link></Button></li>
              ) })), ...nextTraining.filter(({ s }) => s.date <= addDays(TODAY, 8)).map(({ g, s }) => ({ date: s.date, el: (
                <li key={s.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0"><span className="w-20 font-mono text-[12px] text-muted">{fmtDate(s.date, lang, { weekday: "short", day: "numeric" })}</span><span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[12px] font-semibold text-violet-900"><GraduationCap className="size-3.5" />{tt("Training")}</span><span className="flex-1 text-[14px]">{s.title} · {g.name.split("·")[0]}</span><Button size="sm" variant="ghost" asChild><Link to={`/trainer/training/${g.id}`}>{tt("Open")}</Link></Button></li>
              ) }))].sort((a, b) => a.date.localeCompare(b.date)).map((x) => x.el)}
            </ul>
          </Part>
          <div className="mb-6"><UpcomingLessons /></div>
          {started.length > 0 && (
            <Part title={tt("Pre-assessment in your schools")} sub={tt("Who has submitted, class by class")}>
              <div className="rounded-2xl border border-line bg-surface p-2"><SubmissionsList classes={started} to={(k) => `/trainer/classes/${k.id}?view=assessments`} /></div>
            </Part>
          )}
        </div>
        <div className="min-w-0">
          <Part title={tt("Needs attention")}>
            <div className="rounded-2xl border border-line bg-surface px-3 py-2">
              <AttentionList>
              {returned.map((g) => <AttentionRow key={g.id} tone="red" icon={<ClipboardList />} title={tt("Training plan returned: {name}", { name: g.name })} sub={g.reviewNote ?? ""} to={`/trainer/training/${g.id}`} />)}
              {unlogged.map(({ g, s }) => <AttentionRow key={s.id} icon={<GraduationCap />} title={tt("Log the training: {title}", { title: s.title })} sub={`${g.name.split("·")[0]} · ${fmtDate(s.date, lang)}`} to={`/trainer/training/${g.id}`} />)}
              {short.map(({ t, h }) => <AttentionRow key={t.id} tone="red" icon={<Clock />} title={tt("{name}: missed {n} h of training", { name: t.name, n: h.missed })} sub={tt("Plan a catch-up, then mark it as caught up.")} to={`/trainer/training/${t.groupId}`} />)}
              {drafts.map((o) => <AttentionRow key={o.id} icon={<FileText />} title={tt("Finish observation: {name}", { name: lk.teacher(o.teacherId)?.name ?? "" })} sub={tt("Draft from {date}", { date: fmtDate(o.date, lang) })} to={`/trainer/observations/${o.id}`} />)}
              {noObs.map((t) => <AttentionRow key={t.id} icon={<Eye />} title={tt("No observation yet: {name}", { name: t.name })} sub={tt("Plan a first visit")} to={`/trainer/teachers/${t.id}`} />)}
              {missed.map((c) => <AttentionRow key={c.id} icon={<MessagesSquare />} title={tt("Missed check-in: {name}", { name: lk.teacher(c.teacherId)?.name ?? "" })} sub={`${tt("Week {n}", { n: c.week })} · ${fmtDate(c.date, lang)}`} to="/trainer/checkins" />)}
              {unack.map((o) => <AttentionRow key={o.id} tone="grey" icon={<Inbox />} title={tt("Feedback not yet read: {name}", { name: lk.teacher(o.teacherId)?.name ?? "" })} sub={tt("Shared {date}", { date: fmtDate(o.date, lang) })} to={`/trainer/observations/${o.id}`} />)}
              </AttentionList>
            </div>
          </Part>
          <Part title={tt("My progress")} sub={tt("Training, check-ins and observations")}>
            <TaskList tasks={trainerTasks(d, STAFF_IDS.trainer)} className="sm:grid-cols-1" />
          </Part>
          <Part title={tt("Training groups")}>
            <div className="space-y-2">{sc.groups.map((g) => (
              <Link key={g.id} to={`/trainer/training/${g.id}`} className="block rounded-2xl bg-violet-50 p-3.5 ring-1 ring-violet-200 transition hover:ring-violet-400">
                <span className="flex items-center justify-between gap-2"><b className="text-[14px]">{g.name}</b><span className="text-[12px] font-semibold text-violet-900">{g.plan.filter((s) => s.status === "delivered").length}/{g.plan.length}</span></span>
                <SessionStrip g={g} className="mt-2" />
              </Link>
            ))}</div>
          </Part>
          <FromSUM />
        </div>
      </div>
    </div>
  );
}

/** The lessons the trainer's teachers teach in the next two weeks, first sessions of a lesson only. A lesson no
    class has taught yet is flagged as new: that is where teachers need preparing. The trainer can send the teacher
    a prep note, which the teacher finds in the lesson's preparation in the Teacher Portal. */
function UpcomingLessons() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const sc = useScope();
  const [writing, setWriting] = React.useState<string | null>(null);
  const mine = new Set(sc.teachers.map((t) => t.id));
  const firsts = d.sessions
    .filter((s) => s.status === "planned" && s.date >= TODAY && s.date <= addDays(TODAY, 14) && s.sessionNo === 1)
    .map((s) => ({ s, k: d.classes.find((c) => c.id === s.classId)! }))
    .filter(({ k }) => k && mine.has(k.teacherId))
    .sort((a, b) => a.s.date.localeCompare(b.s.date) || a.s.time.localeCompare(b.s.time));
  const isNew = (lessonId: string) => !d.sessions.some((s) => s.lessonId === lessonId && s.status === "delivered");
  const rows = [...firsts.filter((x) => isNew(x.s.lessonId)), ...firsts.filter((x) => !isNew(x.s.lessonId))].slice(0, 5);
  return (
    <Panel title={tt("Lessons coming up for your teachers")} icon={<BookOpen />} bodyClass="p-0">
      {!rows.length ? <div className="p-4"><Empty>{tt("No new lessons start in the next two weeks.")}</Empty></div> : (
        <ul className="divide-y divide-line">{rows.map(({ s, k }) => {
          const l = lk.lesson(s.lessonId);
          const t = lk.teacher(k.teacherId);
          const sent = d.prepNotes.find((p) => p.lessonId === l.id && p.teacherId === k.teacherId && p.title.startsWith("From your trainer"));
          const key = `${s.id}`;
          return (
            <li key={s.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 font-mono text-[12px] text-muted">{fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold">{l.title} {isNew(l.id) && <Pill tone="ai">{tt("New lesson")}</Pill>}</span>
                  <span className="block text-[12.5px] text-muted">{t?.name} · {lk.school(k.schoolId)?.name} · {tt("Grade {k}", { k: `${k.grade}${k.section}` })}</span>
                </span>
                <Button size="sm" variant="ghost" asChild><Link to={`/trainer/lessons/${l.id}`}>{tt("See the lesson")}</Link></Button>
                {sent ? <Pill tone="green"><Check />{tt("Prep note sent")}</Pill> : <Button size="sm" variant="secondary" onClick={() => setWriting(writing === key ? null : key)}><Send />{tt("Prepare {name}", { name: t?.name.split(" ")[0] ?? "" })}</Button>}
              </div>
              {writing === key && !sent && <PrepNoteForm lessonId={l.id} teacherId={k.teacherId} classId={k.id} onDone={() => setWriting(null)} />}
            </li>
          );
        })}</ul>
      )}
    </Panel>
  );
}

/** A prep note drafted from the lesson itself: its focus, the activity that needs most care, and what to get ready. */
function PrepNoteForm({ lessonId, teacherId, classId, onDone }: { lessonId: string; teacherId: string; classId: string; onDone: () => void }) {
  const lk = useUpLookup();
  const l = lk.lesson(lessonId);
  const t = lk.teacher(teacherId);
  const flow = l.flow ?? [];
  const longest = [...flow].filter((a) => a.mode !== "teacher").sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0))[0];
  const demo = flow.find((a) => a.kind === "demo");
  const mats = l.plan.materials.slice(0, 2).map((m) => (typeof m === "string" ? m : m.label));
  const draft = [
    `The big idea: ${l.focus.charAt(0).toLowerCase()}${l.focus.slice(1).replace(/\.$/, "")}.`,
    demo ? `Rehearse the demo (“${demo.title}”) once before class, in the same MakeCode version the students use.` : "",
    longest ? `“${longest.title}” takes longest (${longest.minutes} min). Set a visible timer and swap driver and navigator halfway.` : "",
    mats.length ? `Have ready: ${mats.join("; ")}.` : "",
    "Message me after the lesson: what worked, and where pairs got stuck.",
  ].filter(Boolean).join("\n");
  const [text, setText] = React.useState(draft);
  const send = () => {
    upUpdate((dd) => { dd.prepNotes.unshift({ id: newId("pn"), teacherId, lessonId, classId, title: `From your trainer, Hiba Sleiman: preparing ${l.title}`, items: toLines(text), date: TODAY }); });
    notify(tt("Prep note sent to {name}", { name: t?.name ?? "" }), tt("It is in the lesson's preparation in the Teacher Portal."));
    onDone();
  };
  return (
    <div className="mt-3 rounded-xl border border-line bg-canvas/60 p-3">
      <p className="mb-1 text-[12.5px] font-medium">Prep note for {t?.name} (one point per line)</p>
      <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} className="text-[13px]" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={!text.trim()} onClick={send}><Send />Send to {t?.name.split(" ")[0]}</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
        <span className="text-[11.5px] text-subtle">Drafted from the lesson. Edit before sending.</span>
      </div>
    </div>
  );
}

/** Supervision actions, assigned support and good practice shared by the School Upskilling Manager. */
function FromSUM() {
  const d = useUpData();
  const { lang } = useT();
  const mine = d.supervision.filter((s) => s.trainerId === STAFF_IDS.trainer);
  const next = mine.filter((s) => s.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date))[0];
  const last = mine.filter((s) => s.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
  const support = d.supportAssignments.filter((a) => a.trainerIds.includes(STAFF_IDS.trainer) && a.status === "planned");
  const practice = d.practices.filter((p) => p.sharedWith.includes("trainers")).slice(0, 2);
  if (!next && !last && !support.length && !practice.length) return null;
  return (
    <Panel title="From your School Upskilling Manager" icon={<MessagesSquare />}>
      <div className="space-y-3 text-[13px]">
        <div className="space-y-2">
          {next && <p><span className="kicker text-muted">Next supervision</span><br /><span className="font-medium">{fmtDate(next.date, lang, { weekday: "short", day: "numeric", month: "short" })}</span> </p>}
          {last?.actions?.length ? <div><p className="kicker text-muted">Agreed last time</p><ul className="mt-0.5 list-disc ps-4">{last.actions.map((a) => <li key={a}>{a}</li>)}</ul></div> : null}
          {support.map((a) => <p key={a.id} className="rounded-lg bg-canvas px-2 py-1.5"><Pill tone="blue">{a.kind}</Pill> {a.title} · {fmtDate(a.date, lang)}</p>)}
        </div>
        {practice.length > 0 && <div><p className="kicker text-muted">Good practice to share</p><ul className="mt-1 space-y-1.5">{practice.map((p) => <li key={p.id}><details><summary className="cursor-pointer font-medium">{p.title}</summary><p className="mt-0.5 text-muted">{p.text}</p></details></li>)}</ul></div>}
      </div>
    </Panel>
  );
}

function TeacherTable({ filters }: { filters?: boolean }) {
  const d = useUpData();
  const lk = useUpLookup();
  const sc = useScope();
  const [q, setQ] = React.useState("");
  const [school, setSchool] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const list = sc.teachers.filter((t) => {
    const h = trainingHours(d, t.id);
    const noObs = !sc.observations.some((o) => o.teacherId === t.id && o.status === "shared");
    return (school === "all" || t.schoolId === school) && matches(q, t.name, lk.school(t.schoolId)?.name)
      && (status === "all" || (status === "training" ? h.missed > 0 : status === "noobs" ? noObs : sc.observations.some((o) => o.teacherId === t.id && o.followUps.some((f) => !f.done))));
  });
  return (
    <div className="overflow-x-auto">
      {filters && <div className="flex flex-wrap items-center gap-2 border-b border-line p-3"><SearchInput value={q} onChange={setQ} placeholder="Search teachers" className="w-56" /><FilterSelect label="School" value={school} onChange={setSchool} options={[{ value: "all", label: "All my schools" }, ...sc.schoolIds.map((id) => ({ value: id, label: lk.school(id)?.name ?? id }))]} /><FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "training", label: "Training hours missing" }, { value: "noobs", label: "Not yet observed" }, { value: "followups", label: "Open follow-ups" }]} /><span className="ms-auto text-[12px] text-muted">{list.length} teachers</span></div>}
      <table className="w-full text-[13px]">
        <thead className="bg-canvas text-muted"><tr><th className="px-4 py-2 text-start font-medium">Teacher</th><th className="px-3 py-2 text-start font-medium">Training</th><th className="px-3 py-2 text-start font-medium">Check-ins</th><th className="px-3 py-2 text-start font-medium">Observations</th><th className="px-3 py-2 text-start font-medium">Open follow-ups</th></tr></thead>
        <tbody className="divide-y divide-line">
          {list.map((t) => {
            const h = trainingHours(d, t.id);
            const ci = d.checkIns.filter((c) => c.teacherId === t.id);
            const ob = d.observations.filter((o) => o.teacherId === t.id);
            const fu = ob.flatMap((o) => o.followUps).filter((f) => !f.done).length;
            return (
              <tr key={t.id} className="hover:bg-canvas/60">
                <td className="px-4 py-2.5"><Link to={`/trainer/teachers/${t.id}`} className="flex items-center gap-2 font-medium hover:underline"><Avatar name={t.name} size={26} /><span>{t.name}<span className="block text-[11px] font-normal text-muted">{lk.school(t.schoolId)?.name}</span></span></Link></td>
                <td className="w-32 px-3 py-2.5"><span className={cn("font-mono", h.missed > 0 && "font-semibold text-red-700")}>{h.done}/{h.required} h</span><Meter value={h.done} max={h.required} tone={h.missed > 0 ? "red" : "green"} className="mt-1 h-1.5" /></td>
                <td className="px-3 py-2.5 font-mono">{ci.filter((c) => c.status === "done").length}<span className="text-muted">/{ci.filter((c) => c.date < TODAY).length}</span></td>
                <td className="px-3 py-2.5">{ob.filter((o) => o.status === "shared").length} shared{ob.some((o) => o.status === "draft") && <Pill tone="amber" className="ms-1">draft</Pill>}</td>
                <td className="px-3 py-2.5">{fu || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Training: intake → plan per group → delivery */

export function TrainerTraining() {
  const d = useUpData();
  const { lang } = useT();
  const i = d.intake;
  const sc = useScope();
  return (
    <div>
      <PageTitle kicker="Training" title="Teacher training" sub="1 · Receive the curriculum and requirements  →  2 · Prepare a plan per training group  →  3 · Deliver and track progress" />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <Panel title="1 · Intake" sub={`Received ${fmtDate(i.receivedAt, lang)} from ${i.from}`} icon={<Inbox />}>
          <dl className="space-y-3 text-[14px]">
            <div><dt className="kicker text-muted">Curriculum</dt><dd className="mt-0.5 font-medium">{i.curriculum}</dd></div>
            <div><dt className="kicker text-muted">Grades</dt><dd className="mt-0.5">{i.grades.map((g) => `Grade ${g}`).join(", ")}</dd></div>
            <div><dt className="kicker text-muted">Materials</dt><dd className="mt-1 space-y-1">{i.materials.map((m) => <p key={m.label} className="flex items-center gap-2"><Pill tone={m.kind === "kit" ? "blue" : m.kind === "slides" ? "mint" : "grey"}>{m.kind}</Pill>{m.label}</p>)}</dd></div>
            <div>
              <dt className="kicker text-muted">Implementation requirements</dt>
              <dd className="mt-1 space-y-1">{i.requirements.map((r, n) => (
                <button key={n} onClick={() => upUpdate((dd) => { dd.intake.requirements[n].done = !dd.intake.requirements[n].done; })} className="flex w-full items-start gap-2 rounded-md px-1 py-0.5 text-start hover:bg-canvas">
                  <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", r.done ? "text-cb-impact" : "text-line-strong")} /><span className={cn(r.done && "text-muted")}>{r.text}</span>
                </button>
              ))}</dd>
            </div>
          </dl>
        </Panel>
        <div className="space-y-4">
          <h2 className="text-[16px] font-semibold">2 · Training plans <span className="text-[13px] font-normal text-muted">One plan per group. All teachers in a group follow the same plan.</span></h2>
          {sc.groups.map((g) => <GroupCard key={g.id} g={g} />)}
        </div>
      </div>
    </div>
  );
}

function GroupCard({ g }: { g: TrainingGroup }) {
  const d = useUpData();
  const lk = useUpLookup();
  const planned = g.plan.reduce((a, s) => a + s.hours, 0);
  const delivered = g.plan.filter((s) => s.status === "delivered").reduce((a, s) => a + s.hours, 0);
  return (
    <Link to={`/trainer/training/${g.id}`} className="block rounded-xl border border-line bg-surface p-5 shadow-card transition hover:border-cb-green">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-[16px] font-semibold">{g.name}</h3><p className="text-[13px] text-muted">{g.profile}</p></div><PlanStatusPill g={g} /></div>
      <div className="mt-3 flex -space-x-2 rtl:space-x-reverse">{g.teacherIds.map((id) => <span key={id} title={lk.teacher(id)?.name} className="rounded-full ring-2 ring-white"><Avatar name={lk.teacher(id)?.name ?? ""} size={28} /></span>)}</div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
        <div><p className="text-muted">{tt("Sessions")}</p><p className="font-semibold">{g.plan.length}</p></div>
        <div><p className="text-muted">{tt("Planned")}</p><p className="font-semibold">{planned} {tt("h")} <span className="font-normal text-muted">/ {tt("{n} h required", { n: g.requiredHours })}</span></p></div>
        <div><p className="text-muted">{tt("Delivered")}</p><p className="font-semibold">{delivered} h</p></div>
      </div>
      <SessionStrip g={g} className="mt-2" />
      {g.teacherIds.some((t) => trainingHours(d, t).missed > 0) && <p className="mt-2 text-[12px] font-medium text-red-700"><AlertTriangle className="me-1 inline size-3.5" />{tt("Some teachers missed a session and need a catch-up")}</p>}
    </Link>
  );
}

function PlanStatusPill({ g }: { g: TrainingGroup }) {
  if (g.planStatus === "approved") return <Pill tone="green" dot>{tt("Approved by SUM")}</Pill>;
  if (g.planStatus === "submitted") return <Pill tone="blue" dot>{tt("Awaiting SUM review")}</Pill>;
  return <Pill tone={g.reviewNote ? "red" : "amber"} dot>{g.reviewNote ? tt("Returned for changes") : tt("Draft plan")}</Pill>;
}

/** Plans go to the School Upskilling Manager for review before training starts. */
function PlanActions({ g, upd }: { g: TrainingGroup; upd: (fn: (gg: TrainingGroup) => void) => void }) {
  if (g.planStatus === "submitted") return <><PlanStatusPill g={g} /><Button variant="ghost" onClick={() => { upd((gg) => { gg.planStatus = "draft"; }); notify(tt("Submission withdrawn")); }}>{tt("Withdraw")}</Button></>;
  if (g.planStatus === "approved") return <><PlanStatusPill g={g} /><Button variant="secondary" onClick={() => { upd((gg) => { gg.planStatus = "draft"; delete gg.reviewNote; }); notify(tt("Plan reopened"), tt("Submit it again for review when your changes are done.")); }}>{tt("Reopen to change")}</Button></>;
  return <><PlanStatusPill g={g} /><Button onClick={() => { upd((gg) => { gg.planStatus = "submitted"; delete gg.reviewNote; }); notify(tt("Plan submitted for review"), tt("The School Upskilling Manager reviews it before training starts.")); }}><Send />{tt("Submit for review")}</Button></>;
}

export function TrainerGroup() {
  const { groupId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const ai = useAIRun();
  const [draft, setDraft] = React.useState<AIResult | null>(null);
  const [newC, setNewC] = React.useState("");
  const g = d.groups.find((x) => x.id === groupId);
  if (!g) return <Empty>{tt("Group not found.")}</Empty>;
  const planned = g.plan.reduce((a, s) => a + s.hours, 0);
  const upd = (fn: (gg: TrainingGroup) => void) => upUpdate((dd) => fn(dd.groups.find((x) => x.id === g.id)!));
  const short = g.teacherIds.filter((t) => trainingHours(d, t).missed > 0);
  const missedBy = (t: string) => g.plan.filter((s) => s.status === "delivered" && s.attendance?.[t] === false && !s.caughtUp?.includes(t));

  const adapt = (kind: string): AIResult => {
    if (kind === "catchup") return { title: `Catch-up plan for ${short.map((t) => lk.teacher(t)?.name).join(", ") || tt("absent teachers")}`, items: [
      ...short.map((t) => `${lk.teacher(t)?.name}: ${missedBy(t).map((s) => `session ${g.plan.indexOf(s) + 1} “${s.title}”`).join(", ")} (${missedBy(t).reduce((a, s) => a + s.hours, 0)} h). Same slides and agenda, proposed ${fmtDate(addDays(TODAY, 4), lang)}.`),
      "Pair each of them with a teacher from the same school who attended, for the practice part.",
      "When it is done, open the session and mark them “Caught up”: their hours update.",
    ], note: tt("Based on the group's register. Nothing changes until you add it to the plan.") };
    if (kind === "beginners") return { title: tt("Adjustments for complete beginners"), items: [
      "Start each session with 10 minutes of practice on the previous one before new content.",
      "Give “The Agritech kit” (session 8) a second hour: wiring first, then finding faults.",
      "Add a 1 h online refresher before teachers start Classroom Buddy in class.",
    ], note: tt("Keeps the twelve sessions. Total becomes 14 h.") };
    return { title: tt("The same twelve sessions on six afternoons"), items: [
      "Afternoon 1: sessions 1–2 (welcome, meet the micro:bit)",
      "Afternoon 2: sessions 3–4 (Name Badge with PRIMM, pair programming)",
      "Afternoon 3: sessions 5–6 (Emoji Story, live coding)",
      "Afternoon 4: sessions 7–8 (Step Counter, the Agritech kit)",
      "Afternoon 5: sessions 9–10 (Classroom Buddy, assessments)",
      "Afternoon 6: sessions 11–12 (every student can take part, teach-back)",
    ], note: tt("Still 12 h. Recommended only for teachers with some coding experience.") };
  };
  const acceptDraft = (items: string[]) => {
    if (draft?.title.startsWith("Catch-up")) upd((gg) => { gg.plan.push({ id: newId("ts"), title: tt("Catch-up session"), goal: tt("Absent teachers do the sessions they missed."), hours: Math.max(1, ...short.map((t) => missedBy(t).length)), date: addDays(TODAY, 4), mode: "In person", topics: items, lessonIds: [], slides: tt("Slides of the missed sessions"), status: "planned" }); });
    else upd((gg) => { gg.constraints.push(`Plan note: ${items[0]}`); });
    setDraft(null); notify(tt("Training plan updated"));
  };

  return (
    <div>
      <Link to="/trainer/training" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />{tt("Training")}</Link>
      <PageTitle kicker={tt("Training plan")} title={g.name} sub={g.profile}
        actions={<PlanActions g={g} upd={upd} />} />
      {g.reviewNote && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900"><b>{tt("Note from the School Upskilling Manager:")}</b> {g.reviewNote}</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex-1"><p className="text-[13px] text-muted">{tt("Planned hours vs requirement")}</p><p className="text-[20px] font-semibold">{planned} {tt("h")} <span className="text-[14px] font-normal text-muted">/ {tt("{n} h required", { n: g.requiredHours })}</span></p><Meter value={planned} max={g.requiredHours} tone={planned >= g.requiredHours ? "green" : "amber"} className="mt-1.5" /></div>
            <div className="flex flex-wrap gap-2">
              <AIChip busy={ai.busy === "compress"} onClick={() => ai.run("compress", () => adapt("compress"), setDraft)}>{tt("Fit into fewer days")}</AIChip>
              <AIChip busy={ai.busy === "beginners"} onClick={() => ai.run("beginners", () => adapt("beginners"), setDraft)}>{tt("Adapt for beginners")}</AIChip>
              {short.length > 0 && <AIChip busy={ai.busy === "catchup"} onClick={() => ai.run("catchup", () => adapt("catchup"), setDraft)}>{tt("Plan a catch-up")}</AIChip>}
            </div>
          </div>
          {draft && <AIDraftCard result={draft} onAccept={acceptDraft} onDiscard={() => setDraft(null)} acceptLabel={draft.title.startsWith("Catch-up") ? tt("Add to plan") : tt("Add as plan note")} />}
          <TrainingOutline g={g} upd={upd} />
          <AttendanceGrid g={g} upd={upd} />
        </div>
        <div className="space-y-4">
          <Panel title={tt("Group profile")} sub={tt("Each group gets its own plan, shaped by experience, available time and start date.")} icon={<Users />}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Field label={tt("Experience & needs")}><Input value={g.profile} onChange={(e) => upd((gg) => { gg.profile = e.target.value; })} /></Field></div>
              <Field label={tt("Required hours")}><Input type="number" value={g.requiredHours} onChange={(e) => upd((gg) => { gg.requiredHours = Number(e.target.value) || 0; })} /></Field>
              <Field label={tt("Hours available")}><Input type="number" value={g.availableHours} onChange={(e) => upd((gg) => { gg.availableHours = Number(e.target.value) || 0; })} /></Field>
              <Field label={tt("Training starts")}><Input type="date" value={[...g.plan].sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? ""} readOnly /></Field>
              <Field label={tt("Classes start")}><Input type="date" value={g.implementationStart} onChange={(e) => upd((gg) => { gg.implementationStart = e.target.value; })} /></Field>
            </div>
            {planned > g.availableHours && <p className="mt-2 text-[12px] text-amber-800">{tt("The plan uses {n} h but the group has {m} h available.", { n: planned, m: g.availableHours })}</p>}
          </Panel>
          <Panel title={tt("3 · Progress per teacher")} icon={<GraduationCap />}>
            <ul className="space-y-3">{g.teacherIds.map((id) => { const h = trainingHours(d, id); return <li key={id}><Link to={`/trainer/teachers/${id}`} className="flex justify-between text-[14px] hover:underline"><span>{lk.teacher(id)?.name}</span><span className={cn("font-mono text-[13px]", h.missed > 0 && "font-semibold text-red-700")}>{h.done}/{h.required} {tt("h")}{h.missed > 0 ? ` · ${tt("missed {n} h", { n: h.missed })}` : ""}</span></Link><Meter value={h.done} max={h.required} tone={h.missed > 0 ? "red" : "green"} className="mt-1" /></li>; })}</ul>
          </Panel>
          <Panel title={tt("Constraints & circumstances")} icon={<ClipboardList />}>
            <ul className="space-y-1.5">{g.constraints.map((c, n) => <li key={n} className="flex items-start gap-2 text-[13px]"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cb-green" /><span className="flex-1">{c}</span><button onClick={() => upd((gg) => { gg.constraints.splice(n, 1); })} className="text-subtle hover:text-red-600" aria-label={tt("Remove")}><Trash2 className="size-3.5" /></button></li>)}</ul>
            <div className="mt-3 flex gap-2"><Input value={newC} onChange={(e) => setNewC(e.target.value)} placeholder={tt("e.g. Ramadan timetable from…")} className="h-8 text-[13px]" /><Button size="sm" variant="secondary" disabled={!newC.trim()} onClick={() => { upd((gg) => { gg.constraints.push(newC.trim()); }); setNewC(""); }}><Plus /></Button></div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TrainerTeachers() {
  return (
    <div>
      <PageTitle title="Teachers" sub="Every teacher you support. Open a profile to see training, check-ins, observations and follow-ups over time." />
      <Panel bodyClass="p-0"><TeacherTable filters /></Panel>
    </div>
  );
}

export function TrainerTeacherProfile() {
  const { teacherId = "" } = useParams();
  const navigate = useNavigate();
  const sc = useScope();
  if (!sc.teachers.some((t) => t.id === teacherId)) return <Empty>This teacher is supported by another trainer. <Link to="/trainer/teachers" className="font-semibold underline">Back to your teachers</Link></Empty>;
  return <TeacherProfile teacherId={teacherId} backTo="/trainer/teachers" obsBase="/trainer/observations" actions={<div className="flex gap-2"><Button variant="secondary" asChild><Link to="/trainer/checkins"><MessagesSquare />Check-ins</Link></Button><Button onClick={() => navigate(`/trainer/observations/new?teacher=${teacherId}`)}><Eye />Plan observation</Button></div>} />;
}

/* ------------------------------------------------------------------ */
/* Weekly individual check-ins */

function CheckInRow({ c }: { c: CheckIn }) {
  const lk = useUpLookup();
  const { lang } = useT();
  const [open, setOpen] = React.useState(false);
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <span className="w-20 font-mono text-[12px] text-muted">{fmtDate(c.date, lang, { weekday: "short", day: "numeric" })}</span>
      <Pill tone="blue"><MessagesSquare />Check-in</Pill>
      <span className="flex flex-1 items-center gap-2 text-[14px]"><Avatar name={lk.teacher(c.teacherId)?.name ?? ""} size={24} />{lk.teacher(c.teacherId)?.name}<span className="text-[12px] text-muted">· week {c.week} · {c.mode}</span></span>
      {c.status === "done" ? <Pill tone="green"><Check />Done</Pill> : c.status === "missed" ? <Pill tone="red">Missed</Pill> : <><Button size="sm" onClick={() => setOpen(true)}>Log check-in</Button>{c.date <= TODAY && <Button size="sm" variant="ghost" onClick={() => { upUpdate((dd) => { dd.checkIns.find((x) => x.id === c.id)!.status = "missed"; }); notify("Marked as missed", "Reschedule it from Check-ins."); }}>Missed</Button>}</>}
      <CheckInDialog c={c} open={open} onOpenChange={setOpen} />
    </li>
  );
}

function CheckInDialog({ c, open, onOpenChange }: { c: CheckIn; open: boolean; onOpenChange: (o: boolean) => void }) {
  const d = useUpData();
  const lk = useUpLookup();
  const ai = useAIRun();
  const [agenda, setAgenda] = React.useState<AIResult | null>(null);
  const [notes, setNotes] = React.useState("");
  const [wb, setWb] = React.useState<CheckIn["wellbeing"]>("good");
  const [actions, setActions] = React.useState("");
  const [concerns, setConcerns] = React.useState("");
  const buildAgenda = (): AIResult => {
    const prev = d.checkIns.filter((x) => x.teacherId === c.teacherId && x.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
    const fus = d.observations.filter((o) => o.teacherId === c.teacherId).flatMap((o) => o.followUps.filter((f) => !f.done));
    const cls = d.classes.filter((k) => k.teacherId === c.teacherId);
    const next = d.sessions.filter((s) => cls.some((k) => k.id === s.classId) && s.date >= TODAY && s.status === "planned")[0];
    return { title: `Suggested agenda for ${lk.teacher(c.teacherId)?.name}`, items: [
      prev ? `Follow up last week’s actions: ${prev.actions?.join("; ")}` : "First check-in: how is the start of implementation going?",
      ...fus.map((f) => `Open observation follow-up: ${f.text}`),
      next ? `Prepare next class: ${lessonLabel(lk.lesson(next.lessonId), next.sessionNo)} on ${next.date}` : "No upcoming classes this week",
      "How are you feeling about the workload? Anything you need from CodeBrave?",
    ] };
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide title={`Check-in with ${lk.teacher(c.teacherId)?.name}`} description={`Week ${c.week} · ${c.date} · ${c.mode} · one-to-one meeting`}
        footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><Button disabled={!notes.trim()} onClick={() => { upUpdate((dd) => { const x = dd.checkIns.find((y) => y.id === c.id)!; x.status = "done"; x.notes = notes.trim(); x.wellbeing = wb; x.actions = toLines(actions); x.concerns = toLines(concerns); }); onOpenChange(false); notify("Check-in saved", "Added to the teacher’s development history."); }}><Check />Save check-in</Button></>}>
        <div className="space-y-4">
          {!agenda ? <AIChip busy={ai.busy === "agenda"} onClick={() => ai.run("agenda", buildAgenda, setAgenda)}>Suggest an agenda from their history</AIChip>
            : <AIDraftCard result={agenda} acceptLabel="Copy into notes" onAccept={(items) => { setNotes((n) => (n ? n + "\n" : "") + items.map((i) => `• ${i}`).join("\n")); setAgenda(null); }} onDiscard={() => setAgenda(null)} />}
          <Field label="Meeting notes"><Textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What went well this week? What was hard? What does the teacher need?" /></Field>
          <Field label="How is the teacher doing?"><div className="flex gap-2">{(["good", "ok", "stretched"] as const).map((w) => <button key={w} onClick={() => setWb(w)} className={cn("rounded-lg border px-3 py-1.5 text-[13px] font-medium capitalize", wb === w ? "border-cb-deep bg-cb-deep text-white" : "border-line text-muted")}>{w}</button>)}</div></Field>
          <Field label="Concerns raised (one per line, optional)" hint="Shared with the School Upskilling Manager as themes only, never as notes."><Textarea rows={2} value={concerns} onChange={(e) => setConcerns(e.target.value)} placeholder="e.g. Not enough time for the Make step" /></Field>
          <Field label="Agreed actions (one per line)"><Textarea rows={3} value={actions} onChange={(e) => setActions(e.target.value)} /></Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TrainerCheckIns() {
  const lk = useUpLookup();
  const { lang } = useT();
  const sc = useScope();
  const [teacherId, setTeacherId] = React.useState("");
  const [date, setDate] = React.useState(addDays(TODAY, 1));
  const [q, setQ] = React.useState("");
  const [who, setWho] = React.useState("all");
  const [kind, setKind] = React.useState("all");
  const [limit, setLimit] = React.useState(12);
  const upcoming = sc.checkIns.filter((c) => c.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date));
  const past = sc.checkIns
    .filter((c) => c.status !== "scheduled" && (who === "all" || c.teacherId === who)
      && (kind === "all" || (kind === "concerns" ? !!c.concerns?.length : kind === "missed" ? c.status === "missed" : c.wellbeing === kind))
      && matches(q, lk.teacher(c.teacherId)?.name, c.notes, ...(c.concerns ?? []), ...(c.actions ?? [])))
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      <PageTitle title="Weekly check-ins" sub="One-to-one meetings between you and each teacher, separate from classroom observations." />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Panel title="Upcoming" sub={upcoming.length > 6 ? `Next 6 of ${upcoming.length}. All of them are in the calendar.` : undefined} icon={<CalendarClock />} bodyClass="p-0" action={<Button size="sm" variant="ghost" asChild><Link to="/trainer/schedule">Calendar</Link></Button>}><ul className="divide-y divide-line">{upcoming.slice(0, 6).map((c) => <CheckInRow key={c.id} c={c} />)}</ul></Panel>
          <Panel title="History" sub="Notes, concerns and agreed actions for each teacher over time" bodyClass="p-0">
            <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
              <SearchInput value={q} onChange={setQ} placeholder="Search notes, concerns, actions" className="w-60" />
              <FilterSelect label="Teacher" value={who} onChange={setWho} options={[{ value: "all", label: "All teachers" }, ...sc.teachers.map((t) => ({ value: t.id, label: t.name }))]} />
              <FilterSelect label="Show" value={kind} onChange={setKind} options={[{ value: "all", label: "All check-ins" }, { value: "concerns", label: "With concerns" }, { value: "stretched", label: "Teacher stretched" }, { value: "missed", label: "Missed" }]} />
              <span className="ms-auto text-[12px] text-muted">{past.length}</span>
            </div>
            <ul className="divide-y divide-line">
              {past.slice(0, limit).map((c) => (
                <li key={c.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[12px] text-muted">{fmtDate(c.date, lang)}</span><span className="text-[14px] font-medium">{lk.teacher(c.teacherId)?.name}</span><span className="text-[12px] text-muted">week {c.week}</span>{c.status === "missed" ? <Pill tone="red">Missed</Pill> : c.wellbeing && <Pill tone={c.wellbeing === "good" ? "green" : c.wellbeing === "ok" ? "blue" : "amber"}>{c.wellbeing}</Pill>}</div>
                  {c.notes && <p className="mt-1 text-[13px] text-fg/85">{c.notes}</p>}
                  {c.concerns?.length ? <p className="mt-1 flex flex-wrap gap-1">{c.concerns.map((x) => <Pill key={x} tone="amber">{x}</Pill>)}</p> : null}
                  {c.actions?.length ? <p className="mt-0.5 text-[12px] text-muted">→ {c.actions.join(" · ")}</p> : null}
                </li>
              ))}
              {!past.length && <li className="p-4"><Empty>No check-ins match.</Empty></li>}
            </ul>
            {past.length > limit && <div className="border-t border-line p-2 text-center"><Button size="sm" variant="ghost" onClick={() => setLimit((l) => l + 20)}>Show older ({past.length - limit})</Button></div>}
          </Panel>
        </div>
        <Panel title="Schedule a check-in" icon={<Plus />} className="self-start">
          <div className="space-y-3">
            <Field label="Teacher"><select className={selectCls} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}><option value="">Choose…</option>{sc.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
            <Field label="Date"><input type="date" className={selectCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Button disabled={!teacherId} onClick={() => { upUpdate((dd) => { const week = dd.checkIns.filter((c) => c.teacherId === teacherId).length + 1; dd.checkIns.push({ id: newId("ci"), teacherId, trainerId: STAFF_IDS.trainer, date, week, status: "scheduled", mode: "In person" }); }); notify("Check-in scheduled"); setTeacherId(""); }}><Check />Schedule</Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Classroom observations: one teacher, one class session */

export function TrainerObservations() {
  const lk = useUpLookup();
  const { lang } = useT();
  const sc = useScope();
  const [q, setQ] = React.useState("");
  const [who, setWho] = React.useState("all");
  const groups: { k: Observation["status"]; title: string }[] = [{ k: "scheduled", title: "Planned" }, { k: "draft", title: "Drafts" }, { k: "shared", title: "Shared with teachers" }];
  return (
    <div>
      <PageTitle title="Classroom observations" sub="An individual observation of one teacher during a class. Each record belongs to that teacher’s profile."
        actions={<Button asChild><Link to="/trainer/observations/new"><Plus />New observation</Link></Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search teacher, class or lesson" className="w-64" />
        <FilterSelect label="Teacher" value={who} onChange={setWho} options={[{ value: "all", label: "All teachers" }, ...sc.teachers.map((t) => ({ value: t.id, label: t.name }))]} />
      </div>
      <div className="space-y-5">
        {groups.map((g) => {
          const list = sc.observations.filter((o) => o.status === g.k && (who === "all" || o.teacherId === who) && matches(q, lk.teacher(o.teacherId)?.name, lk.classLabel(o.classId), lk.lesson(o.lessonId).title)).sort((a, b) => b.date.localeCompare(a.date));
          return (
            <Panel key={g.k} title={`${g.title} (${list.length})`} bodyClass="p-0">
              {list.length ? <ul className="divide-y divide-line">{list.map((o) => (
                <li key={o.id}><Link to={`/trainer/observations/${o.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                  <span className="w-24 font-mono text-[12px] text-muted">{fmtDate(o.date, lang, { weekday: "short", day: "numeric", month: "short" })}</span>
                  <Avatar name={lk.teacher(o.teacherId)?.name ?? ""} size={28} />
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{lk.teacher(o.teacherId)?.name}</span><span className="block text-[12px] text-muted">{lk.classLabel(o.classId)} · {lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}</span></span>
                  {o.status === "shared" && (o.acknowledgedAt ? <Pill tone="green"><Check />Acknowledged</Pill> : <Pill tone="amber">Not yet read</Pill>)}
                  {o.followUps.some((f) => !f.done) && <Pill>{o.followUps.filter((f) => !f.done).length} open follow-up</Pill>}
                </Link></li>
              ))}</ul> : <div className="p-4"><Empty>None.</Empty></div>}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

export function TrainerObservation() {
  const { obsId = "" } = useParams();
  const navigate = useNavigate();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const ai = useAIRun();
  const [aiRes, setAiRes] = React.useState<{ kind: "feedback" | "followups"; r: AIResult } | null>(null);
  const isNew = obsId === "new";
  const sc = useScope();
  const qTeacher = new URLSearchParams(window.location.search).get("teacher") ?? "";
  const existing = d.observations.find((o) => o.id === obsId);
  const [o, setO] = React.useState<Observation>(() => existing ? structuredClone(existing) : (() => {
    const t = qTeacher || sc.teachers[0].id;
    const c = d.classes.find((k) => k.teacherId === t)!;
    const s = d.sessions.find((x) => x.classId === c.id && x.date >= TODAY) ?? d.sessions.find((x) => x.classId === c.id)!;
    return { id: newId("obs"), teacherId: t, trainerId: STAFF_IDS.trainer, classId: c.id, date: s.date, lessonId: s.lessonId, sessionNo: s.sessionNo, status: "scheduled", ratings: {}, strengths: [], improvements: [], feedback: "", recommendations: [], followUps: [] };
  })());
  if (!isNew && !existing) return <Empty>Observation not found.</Empty>;

  const save = (status: Observation["status"]) => {
    const next = { ...o, status };
    upUpdate((dd) => { const i = dd.observations.findIndex((x) => x.id === o.id); if (i >= 0) dd.observations[i] = next; else dd.observations.push(next); });
    notify(status === "shared" ? "Observation shared with the teacher" : status === "draft" ? "Draft saved" : "Observation planned", status === "shared" ? `${lk.teacher(o.teacherId)?.name} will see it in “My feedback”.` : undefined);
    navigate("/trainer/observations");
  };

  if (existing?.status === "shared") {
    return (
      <div className="mx-auto max-w-3xl">
        <Link to="/trainer/observations" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Observations</Link>
        <PageTitle kicker="Shared observation" title={lk.teacher(o.teacherId)?.name} actions={<Button variant="secondary" asChild><Link to={`/trainer/teachers/${o.teacherId}`}>Teacher profile</Link></Button>} />
        <Panel><ObservationRecord o={existing} /></Panel>
        <Panel title="Follow-up actions" className="mt-4">
          <ul className="space-y-1.5">{existing.followUps.map((f) => <li key={f.id}><button onClick={() => upUpdate((dd) => { const fu = dd.observations.find((x) => x.id === existing.id)!.followUps.find((y) => y.id === f.id)!; fu.done = !fu.done; })} className="flex items-center gap-2 text-[14px]"><CheckCircle2 className={cn("size-4", f.done ? "text-cb-impact" : "text-line-strong")} /><span className={cn(f.done && "text-muted line-through")}>{f.text}</span><span className="text-[12px] text-subtle">({f.owner})</span></button></li>)}</ul>
        </Panel>
      </div>
    );
  }

  const teacherClasses = d.classes.filter((c) => c.teacherId === o.teacherId);
  const classSessions = d.sessions.filter((s) => s.classId === o.classId);
  const list = (k: "strengths" | "improvements" | "recommendations", label: string, ph: string) => (
    <Field label={label}>
      <Textarea rows={3} value={o[k].join("\n")} onChange={(e) => setO({ ...o, [k]: e.target.value.split("\n") })} placeholder={ph} />
    </Field>
  );
  const clean = (arr: string[]) => arr.map((x) => x.trim()).filter(Boolean);
  const draftFeedback = (): AIResult => ({ title: "Draft feedback for the teacher", items: [
    `${clean(o.strengths)[0] ? `${clean(o.strengths)[0]}. This is exactly what helps students understand.` : "Well-prepared session with a positive classroom climate."} ${clean(o.strengths).length > 1 ? `I also noticed: ${clean(o.strengths).slice(1).join("; ").toLowerCase()}.` : ""}`.trim(),
    clean(o.improvements)[0] ? `One thing to work on: ${clean(o.improvements)[0].toLowerCase()}. ${lk.lesson(o.lessonId).plan.activities.flatMap((a) => a.notes ?? [])[0] ?? "The lesson plan’s activity timing can help here."}` : "Keep protecting the time for students to code themselves.",
  ], note: "Written from your strengths and improvement notes, in a supportive tone. Edit before sharing." });
  const suggestFollowUps = (): AIResult => ({ title: "Suggested follow-up actions", items: clean(o.improvements).length ? clean(o.improvements).map((i) => `Try a concrete change for: ${i.toLowerCase()} (next session)`) : ["Agree one small change to try in the next session"] });

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/trainer/observations" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Observations</Link>
      <PageTitle kicker={isNew ? "New observation" : o.status === "draft" ? "Draft observation" : "Planned observation"} title="Classroom observation" sub="Structure is a starting point and can be adapted to CodeBrave’s observation process." />
      <div className="space-y-4">
        <Panel title="Who and what" icon={<Users />}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Teacher"><select className={selectCls} value={o.teacherId} onChange={(e) => { const t = e.target.value; const c = d.classes.find((k) => k.teacherId === t)!; const s = d.sessions.find((x) => x.classId === c.id && x.date >= TODAY) ?? d.sessions.find((x) => x.classId === c.id)!; setO({ ...o, teacherId: t, classId: c.id, date: s.date, lessonId: s.lessonId, sessionNo: s.sessionNo }); }}>{sc.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
            <Field label="Class"><select className={selectCls} value={o.classId} onChange={(e) => setO({ ...o, classId: e.target.value })}>{teacherClasses.map((c) => <option key={c.id} value={c.id}>Grade {c.grade}{c.section}</option>)}</select></Field>
            <Field label="Session observed"><select className={selectCls} value={`${o.date}`} onChange={(e) => { const s = classSessions.find((x) => x.date === e.target.value)!; setO({ ...o, date: s.date, lessonId: s.lessonId, sessionNo: s.sessionNo }); }}>{classSessions.map((s) => <option key={s.id} value={s.date}>{fmtDate(s.date, lang)} · L{lk.lesson(s.lessonId).number}{lk.lesson(s.lessonId).sessions > 1 ? ` s${s.sessionNo}` : ""}</option>)}</select></Field>
            <div><p className="mb-1 text-[13px] font-medium">Lesson</p><p className="rounded-lg bg-canvas px-2.5 py-2 text-[13px]">{lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}</p></div>
          </div>
        </Panel>
        <Panel title="Focus areas" sub="Optional ratings · 1 = beginning, 4 = strong" icon={<Eye />}>
          <div className="grid gap-3 md:grid-cols-2">
            {FOCUS_AREAS.map((f) => (
              <div key={f} className="flex items-center justify-between gap-3">
                <span className="text-[14px]">{f}</span>
                <div className="flex gap-1">{[1, 2, 3, 4].map((v) => <button key={v} onClick={() => setO({ ...o, ratings: { ...o.ratings, [f]: o.ratings?.[f] === v ? 0 : v } })} className={cn("size-8 rounded-md border font-mono text-[13px] font-semibold", o.ratings?.[f] === v ? "border-cb-deep bg-cb-deep text-white" : "border-line text-muted hover:bg-canvas")}>{v}</button>)}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Teaching strategies" sub="How the lesson’s strategies were facilitated. Leave blank if not seen in this session." icon={<GraduationCap />}>
          {lk.lesson(o.lessonId).strategies.some((k) => k !== "explore") ? (
            <div className="space-y-2">
              {(lk.lesson(o.lessonId).strategies.filter((k) => k !== "explore") as ObservedStrategy[]).map((k) => (
                <div key={k} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px]">{STRATEGY_INFO[k].label} <span className="text-[12px] text-muted">· {STRATEGY_INFO[k].short}</span></span>
                  <Seg<StrategyUse | ""> value={o.strategyUse?.[k] ?? ""} onChange={(v) => setO({ ...o, strategyUse: { ...o.strategyUse, [k]: v || undefined } })} options={[{ value: "strong", label: "Strong" }, { value: "developing", label: "Developing" }, { value: "not_observed", label: "Not observed" }]} />
                </div>
              ))}
            </div>
          ) : <Empty>This lesson has no PRIMM, pair programming or live coding activity.</Empty>}
        </Panel>
        <Panel title="Observation notes" icon={<FileText />}>
          <div className="grid gap-4 md:grid-cols-2">
            {list("strengths", "Strengths & positive practice (one per line)", "e.g. Clear explanation of a variable")}
            {list("improvements", "Areas to improve (one per line)", "e.g. Transition to coding took 12 minutes")}
          </div>
        </Panel>
        <Panel title="Feedback to the teacher" icon={<Send />} action={<div className="flex gap-2"><AIChip busy={ai.busy === "fb"} onClick={() => ai.run("fb", draftFeedback, (r) => setAiRes({ kind: "feedback", r }))}>Draft from my notes</AIChip><AIChip busy={ai.busy === "fu"} onClick={() => ai.run("fu", suggestFollowUps, (r) => setAiRes({ kind: "followups", r }))}>Suggest follow-ups</AIChip></div>}>
          {aiRes && <AIDraftCard className="mb-4" result={aiRes.r} acceptLabel={aiRes.kind === "feedback" ? "Use as feedback" : "Add follow-ups"} onDiscard={() => setAiRes(null)}
            onAccept={(items) => { if (aiRes.kind === "feedback") setO({ ...o, feedback: items.join(" ") }); else setO({ ...o, followUps: [...o.followUps, ...items.map((t) => ({ id: newId("fu"), text: t, due: addDays(o.date, 7), done: false, owner: "teacher" as const }))] }); setAiRes(null); }} />}
          <div className="space-y-4">
            <Field label="Feedback"><Textarea rows={4} value={o.feedback} onChange={(e) => setO({ ...o, feedback: e.target.value })} /></Field>
            {list("recommendations", "Recommendations (one per line)", "e.g. Use driver/navigator swaps every 5 minutes")}
            <div>
              <p className="mb-1 text-[13px] font-medium">Follow-up actions</p>
              <ul className="space-y-2">{o.followUps.map((f, n) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2">
                  <Input value={f.text} onChange={(e) => setO({ ...o, followUps: o.followUps.map((x, j) => (j === n ? { ...x, text: e.target.value } : x)) })} className="min-w-48 flex-1" />
                  <select className="h-9 rounded-lg border border-line-strong px-2 text-[13px]" value={f.owner} onChange={(e) => setO({ ...o, followUps: o.followUps.map((x, j) => (j === n ? { ...x, owner: e.target.value as "teacher" | "trainer" } : x)) })}><option value="teacher">Teacher</option><option value="trainer">Trainer</option></select>
                  <input type="date" className="h-9 rounded-lg border border-line-strong px-2 text-[13px]" value={f.due} onChange={(e) => setO({ ...o, followUps: o.followUps.map((x, j) => (j === n ? { ...x, due: e.target.value } : x)) })} />
                  <button onClick={() => setO({ ...o, followUps: o.followUps.filter((_, j) => j !== n) })} className="p-1 text-subtle hover:text-red-600" aria-label="Remove"><Trash2 className="size-4" /></button>
                </li>
              ))}</ul>
              <Button size="sm" variant="ghost" className="mt-1" onClick={() => setO({ ...o, followUps: [...o.followUps, { id: newId("fu"), text: "", due: addDays(o.date, 7), done: false, owner: "teacher" }] })}><Plus />Add follow-up</Button>
            </div>
          </div>
        </Panel>
        <div className="flex flex-wrap justify-end gap-2">
          {(isNew || o.status === "scheduled") && <Button variant="secondary" onClick={() => save("scheduled")}><CalendarClock />Save as planned</Button>}
          <Button variant="secondary" onClick={() => save("draft")}>Save draft</Button>
          <Button disabled={!o.feedback.trim() || !clean(o.strengths).length} onClick={() => save("shared")}><Share2 />Share with teacher</Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Calendar: classes, training, check-ins and observations in one place */

export function TrainerSchedule() {
  const d = useUpData();
  const lk = useUpLookup();
  const sc = useScope();
  const [tab, setTab] = React.useState<"calendar" | "official">("calendar");
  const events: CalEvent[] = [
    ...d.sessions.filter((s) => sc.classes.some((c) => c.id === s.classId)).map((s) => ({ id: s.id, date: s.date, time: s.time, title: `${lk.className(s.classId)} · ${lk.teacher(lk.klass(s.classId)!.teacherId)?.name}`, sub: `${lk.school(lk.klass(s.classId)!.schoolId)?.name} · ${lessonLabel(lk.lesson(s.lessonId), s.sessionNo)}`, tone: (s.status === "delivered" ? "green" : s.status === "missed" ? "red" : "grey") as CalTone })),
    ...sc.groups.flatMap((g) => g.plan.map((p) => ({ id: p.id, date: p.date, title: `Training: ${p.title}`, sub: `${g.name.split("·")[0].trim()} · ${p.hours} h · ${p.mode}`, tone: "blue" as CalTone, to: `/trainer/training/${g.id}` }))),
    ...sc.checkIns.map((c) => ({ id: c.id, date: c.date, title: `Check-in: ${lk.teacher(c.teacherId)?.name}`, sub: `Week ${c.week} · ${c.mode} · ${c.status}`, tone: (c.status === "missed" ? "amber" : "ai") as CalTone, to: "/trainer/checkins" })),
    ...sc.observations.map((o) => ({ id: o.id, date: o.date, title: `Observation: ${lk.teacher(o.teacherId)?.name}`, sub: `${lk.className(o.classId)} · ${lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}`, tone: "dark" as CalTone, to: `/trainer/observations/${o.id}` })),
  ];
  const upcoming = events.filter((e) => e.date >= TODAY).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  return (
    <div>
      <PageTitle title="Calendar" sub="Class sessions, training, check-ins and observations for your schools." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "calendar", label: "My calendar" }, { value: "official", label: "Official class schedule" }]} />
      {tab === "calendar" ? (
        <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
          <CalendarView events={events} today={TODAY} initialView="week" legend={[{ tone: "grey", label: "Class session" }, { tone: "green", label: "Delivered" }, { tone: "blue", label: "Training" }, { tone: "ai", label: "Check-in" }, { tone: "dark", label: "Observation" }]} />
          <Panel title="Coming up" icon={<CalendarClock />} className="self-start"><UpcomingList events={upcoming} limit={8} /></Panel>
        </div>
      ) : <ScheduleManager embedded />}
    </div>
  );
}

export function TrainerLessons() { return <LessonsIndex base="/trainer/lessons" title="Lesson plans" sub="The curriculum your teachers deliver. Use it to prepare training and observations." />; }
export function TrainerLessonDetail() { return <LessonDetail base="/trainer/lessons" />; }

export { Kicker };
