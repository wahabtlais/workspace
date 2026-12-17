import * as React from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { AlertTriangle, CalendarClock, Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, Eye, FileText, HeartHandshake, Lock, MessageSquare, MessagesSquare, NotebookPen, Presentation, Send, ShieldAlert, Sparkles, Trash2, Unlock, UserCheck, Users, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { classAttendance, classProgress, FOLLOWUP_LABEL, lessonLabel, newId, notify, saveAttendance, stage1Lessons, studentAttendance, upUpdate, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import type { ClassSession, FeedbackCategory, FollowUpStatus, Klass, Lesson, StudentNote, UpData } from "../types";
import { AttentionList, AttentionRow, CalendarView, Empty, Field, Kicker, Masked, matches, Meter, PageTitle, Panel, Pill, SearchInput, Seg, selectCls, TabStrip, type CalEvent, type PillTone } from "../ui";
import type { PrepContext } from "../assist";
import { LessonsIndex, ObservationRecord, ResourcesList, SESSION_TONE, SessionRow, SessionsView, SlideDeck, StrategiesView, StudentPreview, TeachingPlanView } from "./Shared";
import { classDelivery, releasedLesson, releaseFor } from "../versions";
import { LessonFlowView } from "../flowui";
import { activePairs } from "../pairs";
import { ClassLearning, PairBoard, StudentPairLine } from "./ClassHub";
import { ClassStrengthsList } from "./ClassStrengths";
import { Band, MoreLink, Part, Ring, Stat, Stats, TaskList } from "../dash";
import { MethodBadges } from "../methods";
import { pairAdvice } from "../recommend";
import { submissionsOf } from "../assessments";
import { teacherTasks } from "../programme";
import { ClassAdviceCards, LessonAssistant, PairAdviceList } from "./TeacherAI";
import { ClassAssessments } from "./Submissions";

/** The lesson a session is about, as its class receives it (classDelivery): the published release, so titles and
    session plans never come from the curriculum team's working draft. A lesson never published falls back to its
    record, for its name only (every page that shows its content checks classDelivery itself). */
function taughtLesson(d: UpData, lk: ReturnType<typeof useUpLookup>, s: { classId: string; lessonId: string }) {
  return classDelivery(d, s.classId, s.lessonId)?.lesson ?? lk.lesson(s.lessonId);
}

function useTeacher() {
  const persona = usePersona();
  const d = useUpData();
  const teacherId = persona.scope.teacherId ?? "t-rima";
  const teacher = d.teachers.find((t) => t.id === teacherId)!;
  const classes = d.classes.filter((c) => c.teacherId === teacherId);
  const sessions = d.sessions.filter((s) => classes.some((c) => c.id === s.classId)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const followUps = d.attendanceFollowUps.filter((f) => classes.some((c) => c.id === f.classId));
  return { d, teacher, classes, sessions, followUps };
}

export const FOLLOWUP_TONE: Record<FollowUpStatus, PillTone> = { pending_teacher: "amber", teacher_responded: "blue", under_review: "ai", resolved: "green", further_follow_up: "red" };

function OpenToggle({ classId, lessonId, main }: { classId: string; lessonId: string; main?: boolean }) {
  const d = useUpData();
  const open = d.classes.find((c) => c.id === classId)?.openLessonId === lessonId;
  // Students can only be given a published release (see classDelivery); nothing to open before that.
  if (!classDelivery(d, classId, lessonId)) return null;
  return (
    <Button size="sm" variant={open ? "subtle" : main ? "primary" : "secondary"} title={open ? tt("Close it for students") : undefined} onClick={() => { upUpdate((dd) => { const c = dd.classes.find((x) => x.id === classId)!; c.openLessonId = open ? undefined : lessonId; }); notify(open ? tt("Lesson closed for students") : tt("Lesson opened for students"), open ? undefined : tt("They can start it on their laptops now.")); }}>
      {open ? <Unlock /> : <Lock />}{open ? tt("Students can see it") : tt("Open for students")}
    </Button>
  );
}

/* ------------------------------------------------------------------ */

export function TeacherToday() {
  const { t, lang } = useT();
  const { d, teacher, classes, sessions, followUps } = useTeacher();
  const lk = useUpLookup();
  const today = sessions.filter((s) => s.date === TODAY);
  const upcoming = sessions.filter((s) => s.date > TODAY).slice(0, 4);
  const obs = d.observations.filter((o) => o.teacherId === teacher.id);
  const openFollowUps = obs.flatMap((o) => o.followUps.filter((f) => !f.done && f.owner === "teacher").map((f) => ({ f, o })));
  const newFeedback = obs.filter((o) => o.status === "shared" && !o.acknowledgedAt);
  const nextCheckIn = d.checkIns.filter((c) => c.teacherId === teacher.id && c.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date))[0];
  const group = d.groups.find((g) => g.id === teacher.groupId)!;
  const nextTraining = group.plan.find((s) => s.status === "planned");
  const missingAttendance = sessions.filter((s) => s.status === "delivered" && !s.attendance);
  const attRequests = followUps.filter((f) => f.status === "pending_teacher" || f.status === "further_follow_up");
  // Notes the trainer sent for lessons still to come: the hand-off from training to the classroom.
  const trainerNotes = d.prepNotes.filter((p) => p.teacherId === teacher.id && p.title.startsWith("From your trainer") && sessions.some((x) => x.lessonId === p.lessonId && x.date >= TODAY && x.status === "planned"));
  const [focusId, setFocus] = React.useState(classes[0]?.id);
  const focus = classes.find((c) => c.id === focusId) ?? classes[0];
  const checks = React.useMemo(() => classes.map((c) => ({ c, n: pairAdvice(d, c).filter((p) => p.need === "check").length })), [d, classes]);
  const toCheck = checks.reduce((a, x) => a + x.n, 0);
  const pre = classes.map((c) => ({ c, s: submissionsOf(d, c, "pre") }));
  const preDone = pre.reduce((a, x) => a + x.s.done, 0), preTotal = pre.reduce((a, x) => a + x.s.total, 0);
  const rates = classes.map((c) => classAttendance(d, c.id).rate).filter((r): r is number => r !== null);
  const rate = rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
  const nextSes = sessions.find((s) => s.date >= TODAY && s.status === "planned");
  const name = (c: Klass) => `${c.grade}${c.section}`;

  return (
    <div>
      <Band kicker={`${lk.school(teacher.schoolId)?.name} · ${fmtDate(TODAY, lang, { weekday: "long", day: "numeric", month: "long" })}`} title={`${t("hi")} ${teacher.name.split(" ")[0]}`}
        sub={`${today.length > 1 ? tt("You teach {n} classes today.", { n: today.length }) : today.length ? tt("You teach 1 class today.") : tt("No classes today.")}${toCheck > 1 ? ` ${tt("{n} pairs could use a visit.", { n: toCheck })}` : toCheck ? ` ${tt("1 pair could use a visit.")}` : ""}`}
        side={<div className="flex gap-5">{classes.map((c) => { const p = classProgress(d, c.id); return (
          <Link key={c.id} to={`/teach/classes/${c.id}`} className="flex flex-col items-center gap-1.5 rounded-2xl p-1 text-center hover:bg-white/5">
            <Ring part={p.total ? p.delivered / p.total : 0} onDark size={76} label={`${tt("Grade {k}", { k: name(c) })}: ${tt("{n} of {total} sessions", { n: p.delivered, total: p.total })}`}><span className="text-[17px] text-white">{name(c)}</span></Ring>
            <span className="text-[12px] text-white/75">{tt("{n}/{total} sessions", { n: p.delivered, total: p.total })}</span>
          </Link>
        ); })}</div>}>
        {nextSes && <Button asChild className="bg-cb-green text-cb-deep hover:bg-cb-green/90"><Link to={`/teach/prep?session=${nextSes.id}`}><Sparkles />{nextSes.date === TODAY ? tt("Prepare today's lesson") : tt("Prepare the next lesson")}</Link></Button>}
        <Button asChild variant="secondary"><Link to="/teach/assistant"><MessagesSquare />{tt("Ask the assistant")}</Link></Button>
      </Band>

      <Stats>
        <Stat icon={<CalendarClock />} tone="green" label={tt("Classes today")} value={today.length} to="/teach/schedule" sub={today.length ? today.map((s) => `${s.time} · ${name(lk.klass(s.classId)!)}`).join("  ·  ") : tt("Nothing scheduled")} />
        <Stat icon={<HeartHandshake />} tone="amber" label={tt("Pairs to check on")} value={toCheck} to={`/teach/classes/${(checks.find((x) => x.n) ?? checks[0])?.c.id}?view=pairs`} sub={checks.map((x) => `${name(x.c)}: ${x.n}`).join("  ·  ")} />
        <Stat icon={<ClipboardCheck />} tone="sky" label={tt("Pre-assessment")} value={`${preDone}/${preTotal}`} part={preTotal ? preDone / preTotal : 0} to={`/teach/classes/${(pre.find((x) => x.s.waiting.length) ?? pre[0])?.c.id}?view=assessments`} sub={preTotal - preDone ? tt("{n} still to submit", { n: preTotal - preDone }) : tt("Everybody submitted")} />
        <Stat icon={<UserCheck />} tone="violet" label={tt("Attendance")} value={rate === null ? "–" : `${rate}%`} part={rate === null ? undefined : rate / 100} to="/teach/attendance" sub={missingAttendance.length > 1 ? tt("{n} registers missing", { n: missingAttendance.length }) : missingAttendance.length ? tt("1 register missing") : tt("All registers taken")} />
      </Stats>

      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="min-w-0">
          <Part title={tt("Today's classes")}>
            {today.length === 0 && <Empty>{tt("No classes today.")}</Empty>}
            <div className="space-y-4">
            {today.map((s) => {
              const c = lk.klass(s.classId)!;
              const l = classDelivery(d, s.classId, s.lessonId)?.lesson;
              if (!l) return (
                <div key={s.id} role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
                  <p className="kicker">{s.time} · {tt("Grade {k}", { k: `${c.grade}${c.section}` })}</p>
                  <p className="mt-1 flex items-center gap-2 text-[16px] font-semibold"><Lock className="size-4" />{lessonLabel(taughtLesson(d, lk, s), s.sessionNo)}: {tt("not published yet")}</p>
                  <p className="mt-1 text-[13.5px]">{tt("The curriculum team is still working on this lesson, so there is nothing to teach from or open for students yet.")}</p>
                </div>
              );
              const sp = l.sessionPlan.find((x) => x.n === s.sessionNo);
              const prep = d.prepNotes.filter((p) => p.lessonId === l.id && p.teacherId === teacher.id).length;
              return (
                <div key={s.id} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                  <div className="flex flex-wrap items-start gap-4 bg-cb-deep p-5 text-white">
                    <div className="font-mono"><p className="text-[22px] font-bold text-cb-green">{s.time}</p><p className="text-[12px] text-white/60">{c.room}</p></div>
                    <div className="min-w-0 flex-1">
                      <p className="kicker text-cb-green">{tt("Grade {k}", { k: `${c.grade}${c.section}` })} · {tt("{n} students", { n: c.studentIds.length })}</p>
                      <h3 className="mt-1 text-[20px] font-semibold">{lessonLabel(l, s.sessionNo)}</h3>
                      {sp && <p className="mt-1 text-[13px] text-white/70">{sp.covers.join(" · ")}</p>}
                      <MethodBadges l={l} main size="sm" className="mt-2.5" />
                    </div>
                    <Pill tone={s.attendance ? "green" : "mint"}>{s.attendance ? tt("Attendance taken") : tt("Attendance due")}</Pill>
                  </div>
                  <div className="flex flex-wrap gap-2 p-4">
                    <Button asChild><Link to={`/teach/prep?session=${s.id}`}><Sparkles />{tt("Prepare")}{prep ? ` (${tt("{n} saved", { n: prep })})` : ""}</Link></Button>
                    <Button variant="secondary" asChild><Link to={`/teach/lessons/${l.id}`} state={{ tab: "slides" }}><Presentation />{tt("Present slides")}</Link></Button>
                    <Button variant="secondary" asChild><Link to={`/teach/attendance/${s.id}`}><ClipboardCheck />{s.attendance ? tt("Edit attendance") : tt("Take attendance")}</Link></Button>
                    <OpenToggle classId={c.id} lessonId={l.id} />
                  </div>
                  {l.hardware.length > 1 && <p className="border-t border-line bg-amber-50 px-4 py-2 text-[13px] text-amber-900"><AlertTriangle className="me-1 inline size-3.5" />{tt("Check the kit first: {things}", { things: l.hardware.join(", ") })}</p>}
                </div>
              );
            })}
            </div>
          </Part>

          {focus && (
            <Part title={<span className="inline-flex items-center gap-2"><Sparkles className="size-5 text-ai-600" />{tt("Suggestions for your classes")}</span>} sub={tt("Simulated AI: built from pairs' answers, progress and submissions by fixed rules.")}
              action={classes.length > 1 ? <Seg value={focus.id} onChange={setFocus} options={classes.map((c) => ({ value: c.id, label: tt("Grade {k}", { k: name(c) }) }))} /> : undefined}>
              <ClassAdviceCards k={focus} max={3} />
              <div className="mt-2.5"><MoreLink to={`/teach/classes/${focus.id}`}>{tt("All suggestions for {k}, pair by pair", { k: name(focus) })}</MoreLink></div>
            </Part>
          )}

          <div className="mb-6"><ClassStrengthsList classes={classes} /></div>

          <Part title={tt("Coming up")} action={<MoreLink to="/teach/schedule">{tt("Calendar")}</MoreLink>}>
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">{upcoming.map((s) => <SessionRow key={s.id} s={s} showSchool={false} />)}</div>
          </Part>
        </div>

        <div className="min-w-0">
          <Part title={tt("Needs your attention")}>
            <div className="rounded-2xl border border-line bg-surface px-3 py-2">
              <AttentionList empty={tt("You are all caught up.")}>
              {missingAttendance.map((s) => <AttentionRow key={s.id} icon={<ClipboardCheck />} title={tt("Attendance missing: {k}", { k: lk.className(s.classId) })} sub={`${fmtDate(s.date, lang)} · ${lessonLabel(taughtLesson(d, lk, s), s.sessionNo)}`} to={`/teach/attendance/${s.id}`} />)}
              {pre.filter((x) => x.s.waiting.length && x.s.done).map((x) => <AttentionRow key={x.c.id} tone="green" icon={<ClipboardCheck />} title={tt("Pre-assessment: {n} in {k} still to submit", { n: x.s.waiting.length, k: name(x.c) })} sub={x.s.waiting.map((id) => lk.student(id)?.name).join(", ")} to={`/teach/classes/${x.c.id}?view=assessments`} />)}
              {trainerNotes.map((p) => <AttentionRow key={p.id} tone="green" icon={<NotebookPen />} title={tt("Prep note for {lesson}", { lesson: lk.lesson(p.lessonId)?.title ?? tt("a lesson") })} sub={`${p.title.replace(/^From your trainer, /, `${tt("From")} `).replace(/: preparing .*/, "")} · ${fmtDate(p.date, lang)}`} to={`/teach/lessons/${p.lessonId}?view=prep`} />)}
              {attRequests.length > 0 && <AttentionRow icon={<UserCheck />} title={attRequests.length > 1 ? tt("{n} attendance follow-up requests from the Project Manager", { n: attRequests.length }) : tt("1 attendance follow-up request from the Project Manager")} to="/teach/attendance" />}
              {newFeedback.map((o) => <AttentionRow key={o.id} tone="green" icon={<Eye />} title={tt("New observation feedback")} sub={`From ${lk.staffName(o.trainerId)} · ${fmtDate(o.date, lang)}`} to="/teach/feedback" />)}
              {openFollowUps.map(({ f }) => (
                <AttentionRow key={f.id} icon={<CheckCircle2 />} title={f.text} sub={tt("From your observation · due {date}", { date: fmtDate(f.due, lang) })}
                  action={<Button size="sm" variant="secondary" onClick={() => { upUpdate((dd) => { dd.observations.forEach((o) => o.followUps.forEach((x) => { if (x.id === f.id) x.done = true; })); }); notify(tt("Follow-up marked done"), tt("Your trainer can see it.")); }}><Check />{tt("Done")}</Button>} />
              ))}
              </AttentionList>
            </div>
          </Part>
          <Part title={tt("My progress")} sub={tt("Training, assessments, teaching hours and registers")}>
            <TaskList tasks={teacherTasks(d, teacher.id)} className="sm:grid-cols-1" />
          </Part>
          <Part title={tt("Support from your trainer")}>
            <div className="space-y-3 rounded-2xl bg-violet-50 p-4 text-[14px] ring-1 ring-violet-200">
              {nextCheckIn && <div className="flex items-center gap-3"><Avatar name={lk.staffName(nextCheckIn.trainerId)} size={34} /><div><p className="font-semibold">{tt("Weekly check-in")} · {fmtDate(nextCheckIn.date, lang, { weekday: "short", day: "numeric", month: "short" })}</p><p className="text-[13px] text-violet-900/70">{lk.staffName(nextCheckIn.trainerId)} · {tt(nextCheckIn.mode)}</p></div></div>}
              {nextTraining && <div className="rounded-xl bg-white p-3"><p className="text-[12px] font-semibold text-violet-700">{tt("Next training")}</p><p className="mt-0.5 font-medium">{nextTraining.title}</p><p className="text-[13px] text-muted">{fmtDate(nextTraining.date, lang)} · {nextTraining.hours} {tt("h")} · {tt(nextTraining.mode)}</p></div>}
              <MoreLink to="/teach/feedback">{tt("See all feedback")}</MoreLink>
            </div>
          </Part>
          {d.practices.some((p) => p.sharedWith.includes("teachers")) && (
            <Part title={tt("Ideas from other classrooms")}>
              <ul className="space-y-2 text-[13px]">{d.practices.filter((p) => p.sharedWith.includes("teachers")).slice(0, 3).map((p) => <li key={p.id} className="rounded-xl bg-canvas px-3 py-2"><details><summary className="cursor-pointer font-medium">{p.title}</summary><p className="mt-1 text-muted">{p.text}</p></details></li>)}</ul>
            </Part>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* School → Grade → Section → Curriculum → Lessons → Sessions */

export function TeacherClasses() {
  const { d, classes } = useTeacher();
  const lk = useUpLookup();
  const schools = [...new Set(classes.map((c) => c.schoolId))];
  return (
    <div>
      <PageTitle kicker={d.stage.title} title="My classes" sub="School → grade → section. Open a section to see its curriculum, lessons and sessions, students and attendance." />
      {schools.map((sid) => (
        <section key={sid} className="mb-6">
          <div className="mb-3 flex items-baseline gap-2"><h2 className="text-[17px] font-semibold">{lk.school(sid)?.name}</h2><span className="text-[13px] text-muted">{lk.school(sid)?.area}</span></div>
          {[...new Set(classes.filter((c) => c.schoolId === sid).map((c) => c.grade))].sort().map((g) => (
            <div key={g} className="mb-4 rounded-2xl border border-line bg-canvas/50 p-3">
              <p className="kicker mb-2 px-1 text-muted">Grade {g}</p>
              <div className="grid gap-3 md:grid-cols-2">
                {classes.filter((c) => c.schoolId === sid && c.grade === g).map((c) => {
                  const p = classProgress(d, c.id);
                  const a = classAttendance(d, c.id);
                  const next = d.sessions.filter((s) => s.classId === c.id && s.date >= TODAY && s.status === "planned").sort((x, y) => x.date.localeCompare(y.date))[0];
                  return (
                    <Link key={c.id} to={`/teach/classes/${c.id}`} className="rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-cb-green">
                      <div className="flex items-start justify-between gap-2">
                        <div><h3 className="text-[18px] font-semibold">Section {c.section}</h3><p className="text-[13px] text-muted">{c.studentIds.length} students · {c.day}s {c.time} · {c.room}</p></div>
                        <Pill tone="mint">{a.rate ?? "—"}% attendance</Pill>
                      </div>
                      <div className="mt-3"><div className="flex justify-between text-[13px]"><span>{d.stage.title.split(":")[0]}</span><span className="font-mono">{p.delivered}/{p.total} sessions</span></div><Meter value={p.delivered} max={p.total} className="mt-1.5" /></div>
                      {next && <p className="mt-2 text-[13px] text-muted">Next: <b className="text-fg">{lessonLabel(taughtLesson(d, lk, next), next.sessionNo)}</b> · {next.date === TODAY ? "today" : fmtDate(next.date, "en")}</p>}
                      {p.missed > 0 && <p className="mt-1 text-[12px] text-amber-800">{p.missed} session missed, rescheduled at the end of the stage</p>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export function TeacherClassDetail() {
  const { classId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [tab, setTab] = React.useState<"learning" | "pairs" | "assessments" | "lessons" | "students" | "attendance" | "access">(() => (new URLSearchParams(window.location.search).get("view") as "pairs" | null) ?? "learning");
  const [q, setQ] = React.useState("");
  const c = lk.klass(classId);
  if (!c) return <Empty>{tt("Class not found.")}</Empty>;
  const ses = d.sessions.filter((s) => s.classId === c.id).sort((a, b) => a.date.localeCompare(b.date));
  const lessons = stage1Lessons(d);
  const att = classAttendance(d, c.id);
  const school = lk.school(c.schoolId)!;
  const pairNow = activePairs(d, c.id);
  return (
    <div>
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[13px] text-muted" aria-label={tt("Breadcrumb")}>
        <Link to="/teach/classes" className="hover:text-fg">{school.name}</Link><ChevronRight className="size-3.5 rtl:rotate-180" />
        <span>{tt("Grade {k}", { k: c.grade })}</span><ChevronRight className="size-3.5 rtl:rotate-180" />
        <span>{tt("Section {s}", { s: c.section })}</span><ChevronRight className="size-3.5 rtl:rotate-180" />
        <span className="text-fg">{d.stage.title.split(":")[0]}</span>
      </nav>
      <PageTitle title={tt("Grade {k}", { k: `${c.grade}${c.section}` })} sub={`${d.stage.title} · ${tt("{n} students", { n: c.studentIds.length })} · ${tt(c.day)} ${c.time} · ${c.room}`}
        actions={<><Pill tone="mint">{tt("{p}% attendance", { p: att.rate ?? "—" })}</Pill><Pill tone="blue">{tt("{n}/{total} sessions", { n: classProgress(d, c.id).delivered, total: classProgress(d, c.id).total })}</Pill></>} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Seg value={["learning", "pairs", "assessments"].includes(tab) ? tab : "records"} onChange={(v) => setTab(v === "records" ? "lessons" : v)}
          options={[{ value: "learning", label: <span className="inline-flex items-center gap-1.5"><Sparkles className="size-4" />{tt("Learning")}</span> }, { value: "pairs", label: <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{tt("Pairs")}</span> }, { value: "assessments", label: <span className="inline-flex items-center gap-1.5"><ClipboardCheck className="size-4" />{tt("Assessments")}</span> }, { value: "records", label: <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-4" />{tt("Sessions & attendance")}</span> }]} />
        {!["learning", "pairs", "assessments"].includes(tab) && <TabStrip className="mb-0" value={tab as "lessons"} onChange={setTab} tabs={[{ value: "lessons", label: tt("Sessions"), count: ses.length }, { value: "students", label: tt("Students"), count: c.studentIds.length }, { value: "attendance", label: tt("Attendance") }, { value: "access", label: tt("Lesson access") }]} />}
      </div>
      {tab === "learning" && (
        <>
          <Part title={<span className="inline-flex items-center gap-2"><Sparkles className="size-5 text-ai-600" />{tt("Suggestions for {k}", { k: `${c.grade}${c.section}` })}</span>} sub={tt("Simulated AI: built from pairs' answers, progress and submissions by fixed rules. Each one says what it is based on.")}>
            <ClassAdviceCards k={c} />
          </Part>
          <ClassLearning k={c} base="/teach" />
        </>
      )}
      {tab === "pairs" && (
        <div className="space-y-5">
          <PairAdviceList k={c} />
          <Panel title={tt("Who sits with whom")} sub={tt("Students who share a laptop. Changes never move work that was already done.")} icon={<Users />}><PairBoard k={c} /></Panel>
        </div>
      )}
      {tab === "assessments" && <ClassAssessments k={c} canRun />}

      {tab === "lessons" && (
        <Panel bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="bg-canvas text-muted"><tr>{[tt("Lesson"), tt("Session"), tt("Planned date"), tt("Status"), tt("Attendance"), tt("Resources"), tt("Feedback")].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {ses.map((s) => {
                  const l = taughtLesson(d, lk, s);
                  const fb = d.lessonFeedback.filter((f) => f.lessonId === l.id);
                  const present = s.attendance ? Object.values(s.attendance).filter((v) => v === "P").length : null;
                  return (
                    <tr key={s.id} className={cn(s.date === TODAY && "bg-cb-mint/25")}>
                      <td className="px-3 py-2"><Link to={`/teach/lessons/${l.id}`} className="font-medium hover:underline">L{l.number} · {l.title}</Link></td>
                      <td className="px-3 py-2 font-mono">{s.sessionNo}/{l.sessions}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })} <span className="text-muted">{s.time}</span></td>
                      <td className="px-3 py-2"><Pill tone={SESSION_TONE[s.status]} dot>{tt(s.status)}</Pill>{s.teacherNote && <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-amber-800" title={s.teacherNote}>{s.teacherNote}</p>}</td>
                      <td className="px-3 py-2">{s.status === "delivered" || s.date === TODAY ? <Link to={`/teach/attendance/${s.id}`} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium", present === null ? "bg-amber-50 text-amber-800" : "text-cb-impact hover:bg-canvas")}><ClipboardCheck className="size-3.5" />{present === null ? tt("Take") : `${present}/${c.studentIds.length}`}</Link> : <span className="text-subtle">—</span>}</td>
                      <td className="px-3 py-2"><span className="flex gap-2"><Link to={`/teach/lessons/${l.id}`} className="text-cb-impact hover:underline">{tt("Plan")}</Link><Link to={`/teach/lessons/${l.id}`} state={{ tab: "slides" }} className="text-cb-impact hover:underline">{tt("Slides")}</Link><Link to={`/teach/prep?session=${s.id}`} className="text-ai-700 hover:underline">{tt("Prep")}</Link></span></td>
                      <td className="px-3 py-2">{fb.length ? <Link to={`/teach/lessons/${l.id}`} state={{ tab: "feedback" }} className="text-muted hover:underline">{fb.length > 1 ? tt("{n} notes", { n: fb.length }) : tt("1 note")}</Link> : <span className="text-subtle">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === "students" && (
        <>
          <SearchInput value={q} onChange={setQ} placeholder={tt("Search by name or ID")} className="mb-3 max-w-xs" />
          <Panel bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">{tt("ID")}</th><th className="px-3 py-2 text-start font-medium">{tt("Student")}</th><th className="px-3 py-2 text-start font-medium">{tt("Attendance")}</th><th className="px-3 py-2 text-start font-medium">{tt("Pair")}</th><th className="px-3 py-2 text-start font-medium">{tt("Latest note")}</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {c.studentIds.map((sid) => lk.student(sid)!).filter((s) => matches(q, s.name, s.code)).map((s) => {
                    const note = d.notes.filter((n) => n.studentId === s.id).at(-1);
                    const a = studentAttendance(d, s.id);
                    return (
                      <tr key={s.id}>
                        <td className="px-3 py-2 font-mono text-[12px] text-muted">{s.code}</td>
                        <td className="px-3 py-2"><Link to={`/teach/students/${s.id}`} className="flex items-center gap-2 hover:underline"><Avatar name={s.name} size={24} />{s.name}<span className="rounded bg-canvas px-1 text-[10px] uppercase text-muted">{s.lang}</span>{s.accommodation && <span className="rounded bg-sky-50 px-1 text-[10px] text-sky-800" title={tt("Documented accommodation")}>acc.</span>}</Link></td>
                        <td className="px-3 py-2 tabular">{a.attended}/{a.total}{a.missed > 0 && <span className="ms-1 text-[11px] text-muted">({tt("{n} absent", { n: a.missed })})</span>}</td>
                        <td className="px-3 py-2">{(() => { const p = pairNow.find((x) => x.members.includes(s.id)); return p ? <Link to={`/teach/pairs/${p.pair.id}`} className="text-cb-impact hover:underline">{p.members.length > 1 ? tt("with {names}", { names: p.members.filter((m) => m !== s.id).map((m) => lk.student(m)?.name.split(" ")[0]).join(" & ") }) : tt("alone")}</Link> : <span className="text-subtle">—</span>; })()}</td>
                        <td className="max-w-xs truncate px-3 py-2 text-muted">{note ? `${note.kind}: ${note.text}` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          <p className="mt-2 text-[12px] text-muted">{tt("Students work in pairs on shared laptops, so lesson progress and answers are recorded per pair: see Learning and Pairs.")}</p>
        </>
      )}

      {tab === "attendance" && <ClassAttendancePanel c={c} />}

      {tab === "access" && (
        <>
          <div className="space-y-2">{lessons.map((l) => <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3"><span className="font-mono font-bold text-cb-impact">L{l.number}</span><span className="flex-1 font-medium">{l.title}</span>{ses.some((s) => s.lessonId === l.id && s.status === "delivered") && <Pill tone="green">{tt("Taught")}</Pill>}<OpenToggle classId={c.id} lessonId={l.id} /></div>)}</div>
          <p className="mt-2 text-[12px] text-muted">{tt("Students can always revisit lessons already taught. Open the next lesson when you start it in class.")}</p>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Attendance: Present / Absent only. Everyone starts present; tap a student to mark absent. */

export function TeacherAttendance() {
  const { sessionId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const navigate = useNavigate();
  const { lang } = useT();
  const s = d.sessions.find((x) => x.id === sessionId);
  const c = s ? lk.klass(s.classId) : undefined;
  const [marks, setMarks] = React.useState<Record<string, "P" | "A">>(() => s?.attendance ? { ...s.attendance } : Object.fromEntries((c?.studentIds ?? []).map((id) => [id, "P" as const])));
  const [note, setNote] = React.useState(s?.teacherNote ?? "");
  if (!s || !c) return <Empty>Session not found.</Empty>;
  const absent = c.studentIds.filter((id) => marks[id] === "A").length;
  const submit = () => {
    const raised = saveAttendance(s.id, marks);
    if (note.trim()) upUpdate((dd) => { dd.sessions.find((y) => y.id === s.id)!.teacherNote = note.trim(); });
    notify("Attendance saved", `${c.studentIds.length - absent} present · ${absent} absent.${raised ? ` ${raised} follow-up request${raised > 1 ? "s" : ""} raised (absence threshold reached): see Attendance.` : ""}`);
    navigate(-1);
  };
  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => navigate(-1)} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Back</button>
      <PageTitle kicker={`${lk.classLabel(c.id)} · ${fmtDate(s.date, lang, { weekday: "long", day: "numeric", month: "long" })}`} title="Attendance" sub={`${lessonLabel(taughtLesson(d, lk, s), s.sessionNo)} · Everyone starts as present. Tap a student to mark them absent.`} />
      <div className="sticky top-14 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface/95 px-3 py-2 text-[13px] backdrop-blur lg:top-0">
        <Pill tone="green">{c.studentIds.length - absent} present</Pill><Pill tone="red">{absent} absent</Pill>
        <span className="ms-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setMarks(Object.fromEntries(c.studentIds.map((id) => [id, "P" as const])))}>Reset to all present</Button>
          <Button size="sm" onClick={submit}><Check />Save</Button>
        </span>
      </div>
      <Panel bodyClass="p-2">
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {c.studentIds.map((id) => {
            const st = lk.student(id)!;
            const isA = marks[id] === "A";
            return (
              <li key={id}>
                <button onClick={() => setMarks({ ...marks, [id]: isA ? "P" : "A" })} aria-pressed={isA} aria-label={`${st.name}: ${isA ? "absent" : "present"}`}
                  className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-start transition", isA ? "border-red-300 bg-red-50" : "border-line hover:border-cb-green")}>
                  <Avatar name={st.name} size={28} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{st.name}</span><span className="block font-mono text-[11px] text-muted">{st.code}</span></span>
                  {isA ? <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-[12px] font-semibold text-white"><UserX className="size-3.5" />Absent</span> : <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-[12px] font-semibold text-cb-impact"><Check className="size-3.5" />Present</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
      <div className="mt-4"><Field label="Session note (optional)" hint="Visible to your trainer and the programme team."><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Wi-Fi was down, we used the offline editor." /></Field></div>
      <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button><Button onClick={submit}><Check />Save attendance</Button></div>
    </div>
  );
}

function ClassAttendancePanel({ c }: { c: Klass }) {
  const d = useUpData();
  const lk = useUpLookup();
  const [q, setQ] = React.useState("");
  const a = classAttendance(d, c.id);
  const rows = c.studentIds.map((id) => ({ s: lk.student(id)!, a: studentAttendance(d, id) })).filter((r) => matches(q, r.s.name, r.s.code));
  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-3">
        <Panel title="Class attendance">
          <p className="text-[30px] font-semibold tabular">{a.rate ?? "—"}%</p>
          <p className="text-[12px] text-muted">{a.sessions} recorded sessions</p>
          <div className="mt-3 space-y-2">{a.byMonth.map((m) => <div key={m.month}><div className="flex justify-between text-[12px]"><span>{new Date(m.month + "-01").toLocaleDateString("en-GB", { month: "long" })}</span><span className="tabular">{m.rate}%</span></div><Meter value={m.rate} className="mt-1" /></div>)}</div>
        </Panel>
        <p className="text-[12px] text-muted">Absence counts do not say why a student was absent. When absences reach {d.settings.absenceThreshold}, the Project Manager asks you for context.</p>
      </div>
      <div>
        <SearchInput value={q} onChange={setQ} placeholder="Search by name or ID" className="mb-3 max-w-xs" />
        <Panel bodyClass="p-0">
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">ID</th><th className="px-3 py-2 text-start font-medium">Student</th><th className="px-3 py-2 text-start font-medium">Total</th>{a.byMonth.map((m) => <th key={m.month} className="px-3 py-2 text-start font-medium">{new Date(m.month + "-01").toLocaleDateString("en-GB", { month: "short" })}</th>)}<th className="px-3 py-2 text-start font-medium">Absences</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ s, a: sa }) => (
                  <tr key={s.id}>
                    <td className="px-3 py-1.5 font-mono text-[12px] text-muted">{s.code}</td>
                    <td className="px-3 py-1.5"><Link to={`/teach/students/${s.id}`} className="hover:underline">{s.name}</Link></td>
                    <td className="px-3 py-1.5 tabular">{sa.attended}/{sa.total} <span className="text-muted">({sa.rate ?? "—"}%)</span></td>
                    {a.byMonth.map((m) => { const x = sa.byMonth.find((y) => y.month === m.month); return <td key={m.month} className="px-3 py-1.5 tabular">{x ? `${x.attended}/${x.total}` : "—"}</td>; })}
                    <td className="px-3 py-1.5">{sa.missed ? <span className="rounded bg-slate-100 px-1.5 py-0.5 tabular">{sa.missed}</span> : <span className="text-subtle">0</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function TeacherAttendanceOverview() {
  const { d, classes, sessions, followUps } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const persona = usePersona();
  const [cls, setCls] = React.useState(classes[0]?.id ?? "");
  const [replies, setReplies] = React.useState<Record<string, string>>({});
  const toRecord = sessions.filter((s) => (s.status === "delivered" && !s.attendance) || (s.date === TODAY && !s.attendance));
  const open = followUps.filter((f) => f.status === "pending_teacher" || f.status === "further_follow_up");
  const rest = followUps.filter((f) => !open.includes(f));
  const klass = lk.klass(cls);
  const respond = (id: string) => {
    const text = replies[id]?.trim();
    if (!text) return;
    upUpdate((d) => { const f = d.attendanceFollowUps.find((x) => x.id === id)!; f.status = "teacher_responded"; f.teacherResponse = text; f.respondedAt = TODAY; f.history.push({ at: TODAY, by: persona.name, text, status: "teacher_responded" }); });
    setReplies((r) => ({ ...r, [id]: "" }));
    notify("Response sent", "The Project Manager will review it. The student’s record is not changed automatically.");
  };
  return (
    <div>
      <PageTitle title="Attendance" sub="Take attendance in seconds, see class and individual attendance, and answer follow-up requests." />
      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel title="To record" icon={<ClipboardCheck />} bodyClass="px-3 py-2">
          {toRecord.length ? toRecord.map((s) => <AttentionRow key={s.id} icon={<ClipboardCheck />} title={`${lk.className(s.classId)} · ${fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })}`} sub={lessonLabel(taughtLesson(d, lk, s), s.sessionNo)} to={`/teach/attendance/${s.id}`} />) : <p className="px-2 py-3 text-[13px] text-muted">All attendance is recorded.</p>}
        </Panel>
        <Panel title="Follow-up requests" sub={`Raised when a student reaches ${useUpData().settings.absenceThreshold} absences. Share what you know; nothing is decided automatically.`} icon={<UserCheck />} bodyClass="p-0">
          {open.length ? (
            <ul className="divide-y divide-line">
              {open.map((f) => {
                const st = lk.student(f.studentId)!;
                const last = f.history.at(-1)!;
                return (
                  <li key={f.id} className="space-y-2 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2"><Link to={`/teach/students/${st.id}`} className="text-[14px] font-medium hover:underline">{st.name}</Link><span className="font-mono text-[11px] text-muted">{st.code}</span><span className="text-[12px] text-muted">{lk.className(f.classId)} · {f.absences} absences</span><Pill tone={FOLLOWUP_TONE[f.status]} className="ms-auto">{FOLLOWUP_LABEL[f.status]}</Pill></div>
                    {f.status === "further_follow_up" && <p className="rounded-md bg-canvas px-2 py-1 text-[12px] text-muted">{last.by}: {last.text}</p>}
                    <div className="flex gap-2"><input value={replies[f.id] ?? ""} onChange={(e) => setReplies({ ...replies, [f.id]: e.target.value })} placeholder="What you know (e.g. reason given by the family)" className={cn(selectCls, "flex-1")} /><Button size="sm" disabled={!replies[f.id]?.trim()} onClick={() => respond(f.id)}><Send />Send</Button></div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="px-4 py-3 text-[13px] text-muted">No requests waiting for you.</p>}
          {rest.length > 0 && <details className="border-t border-line px-4 py-2 text-[13px]"><summary className="cursor-pointer text-muted">Earlier requests ({rest.length})</summary><ul className="mt-2 space-y-1">{rest.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-2"><span>{lk.student(f.studentId)?.name}</span><Pill tone={FOLLOWUP_TONE[f.status]}>{FOLLOWUP_LABEL[f.status]}</Pill>{f.teacherResponse && <span className="text-muted">“{f.teacherResponse}”</span>}</li>)}</ul></details>}
        </Panel>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2"><Seg value={cls} onChange={setCls} options={classes.map((c) => ({ value: c.id, label: tt("Grade {k}", { k: `${c.grade}${c.section}` }) }))} /></div>
      {klass && <ClassAttendancePanel key={klass.id} c={klass} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Student (teacher view): learning, attendance, notes, documented accommodation. No family contact details. */

export function TeacherStudent() {
  const { studentId = "" } = useParams();
  const { d, teacher, classes } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const [text, setText] = React.useState("");
  const [kind, setKind] = React.useState<StudentNote["kind"]>("progress");
  const s = lk.student(studentId);
  if (!s || !classes.some((c) => c.id === s.classId)) return <Empty>This student is not in your classes.</Empty>;
  const c = lk.klass(s.classId)!;
  const a = studentAttendance(d, s.id);
  const notes = d.notes.filter((n) => n.studentId === s.id).sort((x, y) => y.date.localeCompare(x.date));
  return (
    <div>
      <Link to={`/teach/classes/${c.id}`} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Grade {c.grade}{c.section}</Link>
      <div className="mb-5 flex items-center gap-4"><Avatar name={s.name} size={52} /><div><Kicker>{s.code} · {lk.school(c.schoolId)?.name} · Grade {c.grade}{c.section}</Kicker><h1 className="text-[24px] font-semibold">{s.name}</h1><p className="text-[13px] text-muted">Learns in {s.lang === "ar" ? "Arabic" : s.lang === "fr" ? "French" : "English"}</p></div></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Attendance" icon={<UserCheck />}>
          <p className="text-[26px] font-semibold tabular">{a.attended}/{a.total}<span className="ms-2 text-[14px] text-muted">{a.rate ?? "—"}%</span></p>
          <div className="mt-2 flex flex-wrap gap-1">{a.history.map((h) => <span key={h.session.id} title={`${h.session.date}: ${h.mark === "P" ? "present" : "absent"}`} className={cn("flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold", h.mark === "P" ? "bg-cb-mint text-cb-deep" : "bg-red-100 text-red-700")}>{h.mark}</span>)}</div>
          <p className="mt-2 text-[12px] text-muted">{a.byMonth.map((m) => `${new Date(m.month + "-01").toLocaleDateString("en-GB", { month: "short" })}: ${m.attended}/${m.total}`).join(" · ")}</p>
        </Panel>
        <Panel title="Pair work" icon={<Users />}>
          <StudentPairLine studentId={s.id} base="/teach" />
          {(() => {
            const earlier = d.pairs.filter((p) => p.classId === c.id && p.studentIds.includes(s.id) && (p.endedAt || (p.onlyOn && p.onlyOn !== TODAY)));
            return earlier.length ? <p className="mt-2 text-[12.5px] text-muted">Earlier pairs: {earlier.map((p, i) => <React.Fragment key={p.id}>{i > 0 && ", "}<Link to={`/teach/pairs/${p.id}`} className="text-cb-impact hover:underline">{p.studentIds.filter((m) => m !== s.id).map((m) => lk.student(m)?.name.split(" ")[0]).join(" & ") || "alone"}</Link></React.Fragment>)}</p> : null;
          })()}
          <p className="mt-2 text-[12px] text-subtle">Lesson progress and answers belong to the pair, because pairs share a laptop.</p>
        </Panel>
        <Panel title="Documented accommodation" icon={<ShieldAlert />}>
          {s.accommodation ? (
            <div className="space-y-2 text-[13px]">
              <ul className="space-y-1">{s.accommodation.recommendations.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-cb-impact" />{r}</li>)}</ul>
              <p className="text-muted">Record: <Masked value={s.accommodation.documented} what="Accommodation record" /></p>
              <p className="text-[12px] text-subtle">Source: {s.accommodation.source}. Use it to adapt access, not to judge ability.</p>
            </div>
          ) : <p className="text-[13px] text-muted">None recorded.</p>}
        </Panel>
      </div>
      <Panel title="Notes" className="mt-4" icon={<NotebookPen />}>
        <div className="mb-3 flex flex-wrap gap-2">
          {(["progress", "support", "praise"] as const).map((k) => <button key={k} onClick={() => setKind(k)} className={cn("rounded-lg border px-3 py-1.5 text-[13px] font-medium capitalize", kind === k ? "border-cb-deep bg-cb-deep text-white" : "border-line text-muted")}>{k}</button>)}
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a short note…" className={cn(selectCls, "min-w-[200px] flex-1")} />
          <Button disabled={!text.trim()} onClick={() => { upUpdate((dd) => { dd.notes.push({ id: newId("sn"), studentId: s.id, classId: c.id, teacherId: teacher.id, date: TODAY, kind, text: text.trim() }); }); setText(""); notify("Note saved"); }}><Check />Save</Button>
        </div>
        {notes.length ? <ul className="divide-y divide-line">{notes.map((n) => <li key={n.id} className="flex gap-2 py-2 text-[14px]"><Pill tone={n.kind === "praise" ? "green" : n.kind === "support" ? "amber" : "blue"}>{n.kind}</Pill><span className="flex-1">{n.text}</span><span className="text-[12px] text-muted">{fmtDate(n.date, lang)}</span></li>)}</ul> : <Empty>No notes yet.</Empty>}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Preparation assistant: knows the school, grade, class, curriculum, lesson and session */

function PrepWorkspace({ lesson, klass, sessionNo }: { lesson: Lesson; klass: Klass; sessionNo: number }) {
  const { d, teacher } = useTeacher();
  const { lang } = useT();
  const ctx: PrepContext = { d, lesson, klass, sessionNo, teacherId: teacher.id };
  const saved = d.prepNotes.filter((p) => p.teacherId === teacher.id && p.lessonId === lesson.id).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        {saved.length > 0 && <Panel title={tt("My prep notes")} sub={`L${lesson.number} · ${lesson.title}`} icon={<NotebookPen />}>
          {saved.length ? (
            <div className="space-y-2">
              {saved.map((p) => (
                <details key={p.id} className="rounded-xl bg-ai-50/60 p-3 ring-1 ring-ai-200/60" open={saved.indexOf(p) === 0}>
                  <summary className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold"><span className="flex-1">{p.title}</span><span className="text-[11px] font-normal text-muted">{fmtDate(p.date, lang)}</span>
                    <button aria-label={tt("Delete note")} onClick={(e) => { e.preventDefault(); upUpdate((dd) => { dd.prepNotes = dd.prepNotes.filter((x) => x.id !== p.id); }); }} className="rounded p-1 text-subtle hover:text-red-600"><Trash2 className="size-3.5" /></button></summary>
                  <ul className="mt-2 space-y-1">{p.items.map((it, i) => <li key={i} className="flex gap-2 text-[13px]"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ai-500" />{it}</li>)}</ul>
                </details>
              ))}
            </div>
          ) : null}
        </Panel>}
        <LessonFlowView l={lesson} audience="teacher" classId={klass.id} />
      </div>
      <LessonAssistant ctx={ctx} className="xl:sticky xl:top-4 xl:self-start" />
    </div>
  );
}

export function TeacherPrep() {
  const { d, classes, sessions } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const [params, setParams] = useSearchParams();
  const fallback = sessions.find((s) => s.date >= TODAY && s.status !== "missed") ?? sessions.at(-1);
  const session = sessions.find((s) => s.id === params.get("session")) ?? fallback;
  if (!session) return <Empty>{tt("No sessions scheduled.")}</Empty>;
  // The release this class is taught: preparation never works from the curriculum team's working draft.
  const lesson = classDelivery(d, session.classId, session.lessonId)?.lesson;
  const klass = lk.klass(session.classId)!;
  const options = sessions.filter((s) => s.status !== "missed" && s.date >= addDaysIso(TODAY, -14)).slice(0, 14);
  const header = (
    <PageTitle kicker={tt("Prepare with the assistant")} title={lessonLabel(lesson ?? lk.lesson(session.lessonId), session.sessionNo)} sub={`${lk.classLabel(klass.id)} · ${fmtDate(session.date, lang, { weekday: "long", day: "numeric", month: "long" })} ${session.time}`}
      actions={<select aria-label={tt("Choose a session")} className={cn(selectCls, "w-auto")} value={session.id} onChange={(e) => setParams({ session: e.target.value })}>{options.map((s) => <option key={s.id} value={s.id}>{fmtDate(s.date, "en")} · Gr {lk.klass(s.classId)?.grade}{lk.klass(s.classId)?.section} · {lessonLabel(taughtLesson(d, lk, s), s.sessionNo)}</option>)}</select>} />
  );
  if (!lesson) return (
    <div>
      {header}
      <p role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-[14px] text-amber-950"><Lock className="me-1.5 inline size-4" />{tt("This lesson is not published yet, so there is nothing to prepare from. It appears here once the curriculum team publishes it.")}</p>
    </div>
  );
  const sp = lesson.sessionPlan.find((x) => x.n === session.sessionNo);
  return (
    <div>
      {header}
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-3 md:col-span-2"><p className="kicker text-muted">{tt("This session covers")}</p><p className="mt-1 text-[14px]">{sp ? sp.covers.join(" · ") : lesson.focus}</p></div>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
          <Button size="sm" variant="secondary" asChild><Link to={`/teach/lessons/${lesson.id}`}><FileText />{tt("Plan")}</Link></Button>
          <Button size="sm" variant="secondary" asChild><Link to={`/teach/lessons/${lesson.id}`} state={{ tab: "slides" }}><Presentation />{tt("Slides")}</Link></Button>
          <Button size="sm" variant="secondary" asChild><Link to={`/teach/lessons/${lesson.id}`} state={{ tab: "strategies" }}><Users />{tt("Strategies")}</Link></Button>
        </div>
      </div>
      <PrepWorkspace key={session.id} lesson={lesson} klass={klass} sessionNo={session.sessionNo} />
      <p className="mt-3 text-[12px] text-muted">{tt("{c} classes · {n} saved notes for this lesson.", { c: classes.length, n: d.prepNotes.filter((p) => p.lessonId === lesson.id).length })}</p>
    </div>
  );
}

const addDaysIso = (iso: string, n: number) => { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

/* ------------------------------------------------------------------ */

export function TeacherLessons() {
  return <LessonsIndex releasedOnly base="/teach/lessons" title={tt("Lessons & sessions")} sub={tt("How each lesson runs (who leads each activity), plus slides, strategies, resources and the student-facing lesson.")} />;
}
/** A lesson that was never published: teachers get no content from it, only a clear status. Authors preview
    drafts in the Lesson Studio (Review → Teacher Portal). */
function NotPublishedYet({ l }: { l: Lesson }) {
  return (
    <div>
      <Link to="/teach/lessons" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />{tt("All lessons")}</Link>
      <div role="status" className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
        <p className="flex items-center gap-2 text-[17px] font-semibold"><Lock className="size-5" />{l.title}: {tt("not published yet")}</p>
        <p className="mt-2 text-[14px]">{tt("The curriculum team is still working on this lesson, so there is no version to teach. It appears in your lessons once it is published. Students can't open it.")}</p>
      </div>
    </div>
  );
}

export function TeacherLessonDetail() {
  const { lessonId = "" } = useParams();
  const { classes, sessions, teacher } = useTeacher();
  const d = useUpData();
  const { lang } = useT();
  const tab = (useLocation().state as { tab?: string } | null)?.tab;
  const [sp] = useSearchParams();
  const [view, setView] = React.useState<"guide" | "slides" | "plan" | "student" | "prep">(tab === "slides" || tab === "student" ? tab : sp.get("view") === "prep" ? "prep" : "guide");
  const live = d.lessons.find((x) => x.id === lessonId);
  const [classId, setClassId] = React.useState(() => {
    const s = sessions.find((x) => x.lessonId === lessonId && x.date >= TODAY) ?? sessions.filter((x) => x.lessonId === lessonId).at(-1);
    return s?.classId ?? classes[0]?.id;
  });
  if (!live) return <Empty>Lesson not found.</Empty>;
  const k = classes.find((c) => c.id === classId);
  // Teachers receive the published release their class is taught, never the curriculum team's working draft.
  const released = releasedLesson(live, k);
  if (!released) return <NotPublishedYet l={live} />;
  const l = released;
  const flow = l.flow ?? [];
  const next = sessions.find((x) => x.lessonId === l.id && x.classId === classId && x.date >= TODAY);
  const prep = d.prepNotes.filter((p) => p.lessonId === l.id && p.teacherId === teacher.id && (!p.classId || p.classId === classId));
  const fb = d.lessonFeedback.filter((f) => f.lessonId === l.id);
  const access = flow.filter((a) => a.access?.notes || a.access?.signVideo);
  const st = [d.stage, ...d.otherStages].find((x) => x.id === l.stageId) ?? d.stage;
  return (
    <div>
      <Link to="/teach/lessons" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />All lessons</Link>
      <PageTitle kicker={`${st.title.split(":")[0]} · Lesson ${l.number} · ${l.sessions} session${l.sessions > 1 ? "s" : ""}`} title={l.title} sub={l.focus}
        actions={<FeedbackButton lessonId={l.id} />} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {classes.map((c) => {
          const v = releaseFor(c, live)?.version ?? "–";
          return (
            <span key={c.id} className={cn("inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 text-[13px]", c.id === classId ? "border-cb-deep bg-cb-deep/5" : "border-line bg-surface")}>
              <button onClick={() => setClassId(c.id)} aria-pressed={c.id === classId} className="font-semibold">Gr {c.grade}{c.section}</button>
              <span className="font-mono text-[11.5px] text-muted" title="Curriculum version this class is taught">v{v}</span>
              <OpenToggle classId={c.id} lessonId={l.id} main={c.id === classId} />
            </span>
          );
        })}
        <Seg className="ms-auto" value={view} onChange={setView} options={[{ value: "guide", label: "Teaching guide" }, { value: "slides", label: "Slides" }, { value: "plan", label: "Full plan" }, { value: "student", label: "Student view" }, { value: "prep", label: <span className="inline-flex items-center gap-1 text-ai-700"><Sparkles className="size-3.5" />Prepare with AI</span> }]} />
      </div>

      {view === "guide" && (
        <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-4">
            <LessonFlowView l={l} audience="teacher" classId={classId} />
            {l.strategies.length > 0 && (
              <details className="group rounded-2xl border border-line bg-surface shadow-card">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden"><ChevronRight className="size-4 text-muted transition group-open:rotate-90" /><Users className="size-5 text-cb-impact" />Teaching strategies in this lesson</summary>
                <div className="border-t border-line p-4"><StrategiesView l={l} /></div>
              </details>
            )}
          </div>
          <aside className="space-y-4">
            {prep.length > 0 && (
              <Panel title="Your notes" icon={<NotebookPen />}>
                <ul className="space-y-2 text-[13px]">{prep.slice(0, 3).map((p) => <li key={p.id}><p className="font-medium">{p.title}</p><ul className="mt-0.5 list-disc space-y-0.5 ps-4 text-muted">{p.items.map((x) => <li key={x}>{x}</li>)}</ul></li>)}</ul>
              </Panel>
            )}
            <Panel title="Before you teach" icon={<ClipboardCheck />}>
              <div className="space-y-3 text-[13px]">
                {next && <p><b>Next session:</b> {fmtDate(next.date, lang, { weekday: "short", day: "numeric", month: "short" })} · {next.time} · session {next.sessionNo}/{l.sessions}</p>}
                {l.plan.materials.length > 0 && <div><p className="kicker mb-0.5 text-muted">Materials</p><ul className="list-disc space-y-0.5 ps-4">{l.plan.materials.map((m, i) => <li key={i}>{typeof m === "string" ? m : <a href={m.url} target="_blank" rel="noreferrer" className="text-cb-impact hover:underline">{m.label}</a>}</li>)}</ul></div>}
                {l.planning?.prep?.length ? <div><p className="kicker mb-0.5 text-muted">Before class · for teachers only</p><ul className="list-disc space-y-0.5 ps-4">{l.planning.prep.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
                {l.hardware.length > 0 && !l.plan.materials.length && <p><b>Hardware:</b> {l.hardware.join(", ")}</p>}
                {l.resources.filter((r) => r.audience !== "trainer").length > 0 && <div><p className="kicker mb-0.5 text-muted">Resources</p><ul className="space-y-0.5">{l.resources.filter((r) => r.audience !== "trainer").map((r) => <li key={r.id}>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="text-cb-impact hover:underline">{r.label}</a> : r.label}</li>)}</ul></div>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" onClick={() => setView("prep")}><Sparkles />Prepare with AI</Button>
                  <Button size="sm" variant="secondary" onClick={() => setView("slides")}><Presentation />Slides</Button>
                </div>
              </div>
            </Panel>
            {access.length > 0 && (
              <Panel title="Accessibility" icon={<Eye />}>
                <ul className="space-y-1.5 text-[13px]">{access.map((a) => <li key={a.id}><b>{a.title}:</b> {a.access?.notes}{a.access?.signVideo && <> <a href={a.access.signVideo} target="_blank" rel="noreferrer" className="text-cb-impact hover:underline">Sign-language version</a></>}</li>)}</ul>
              </Panel>
            )}
            {fb.length > 0 && <p className="text-[12.5px] text-muted">{fb.length} feedback note{fb.length > 1 ? "s" : ""} from teachers and trainers on this lesson. <button onClick={() => setView("plan")} className="text-cb-impact hover:underline">See in Full plan</button></p>}
          </aside>
        </div>
      )}
      {view === "slides" && <SlideDeck l={l} />}
      {view === "plan" && (
        <div className="space-y-5">
          <SessionsView l={l} />
          <TeachingPlanView l={l} />
          <ResourcesList l={l} />
          {fb.length > 0 && <Panel title="Feedback on this lesson" icon={<MessageSquare />}><div className="space-y-2">{fb.map((f) => <div key={f.id} className="rounded-xl border border-line bg-surface p-3 text-[14px]"><div className="flex flex-wrap items-center gap-2 text-[12px] text-muted"><b className="text-fg">{d.staff[f.from]?.name ?? d.teachers.find((t) => t.id === f.from)?.name ?? f.from}</b>{f.category && <Pill>{f.category}</Pill>}<span>{fmtDate(f.date, lang)}</span><Pill tone={f.status === "done" ? "green" : f.status === "planned" ? "blue" : "amber"} className="ms-auto">{f.status}</Pill></div><p className="mt-1">{f.text}</p>{f.response && <p className="mt-1 text-[13px] text-cb-impact">Curriculum team: {f.response}</p>}</div>)}</div></Panel>}
        </div>
      )}
      {view === "student" && <StudentPreview l={l} />}
      {view === "prep" && (() => { const s = sessions.find((x) => x.lessonId === l.id && x.classId === classId && x.date >= TODAY) ?? sessions.find((x) => x.lessonId === l.id); return k ? <PrepWorkspace lesson={l} klass={k} sessionNo={s?.sessionNo ?? 1} /> : <Empty>No class to prepare for.</Empty>; })()}
    </div>
  );
}

const CATEGORIES: FeedbackCategory[] = ["Too difficult for the grade", "Concept hard to explain", "Activity instructions", "Teaching strategy guidance", "Timing", "Other"];

function FeedbackButton({ lessonId }: { lessonId: string }) {
  const persona = usePersona();
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [cat, setCat] = React.useState<FeedbackCategory>("Activity instructions");
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><MessageSquare />Suggest an improvement</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Feedback for the curriculum team" description="What worked, what didn’t, what students found hard. Your trainer and the Curriculum Manager can see it."
          footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><Button disabled={!text.trim()} onClick={() => { upUpdate((d) => { d.lessonFeedback.unshift({ id: newId("lf"), lessonId, from: persona.name, role: "teacher", date: TODAY, text: text.trim(), status: "new", category: cat }); }); setOpen(false); setText(""); notify("Feedback sent to the Curriculum Manager"); }}><Send />Send</Button></>}>
          <div className="space-y-3">
            <Field label="Type"><select className={selectCls} value={cat} onChange={(e) => setCat(e.target.value as FeedbackCategory)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. The countdown needs longer pauses; students missed the flashing note." />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function TeacherSchedule() {
  const { d, teacher, classes, sessions } = useTeacher();
  const lk = useUpLookup();
  const persona = usePersona();
  const [req, setReq] = React.useState<ClassSession | null>(null);
  const [reason, setReason] = React.useState("");
  const [proposed, setProposed] = React.useState("");
  const myReqs = d.scheduleRequests.filter((r) => classes.some((c) => c.id === r.classId));
  const group = d.groups.find((g) => g.id === teacher.groupId);
  const events: CalEvent[] = [
    ...sessions.map((s): CalEvent => ({ id: s.id, date: s.date, time: s.time, title: `Gr ${lk.klass(s.classId)?.grade}${lk.klass(s.classId)?.section} · L${lk.lesson(s.lessonId).number} s${s.sessionNo}`, sub: lessonLabel(taughtLesson(d, lk, s), s.sessionNo), tone: s.status === "delivered" ? "green" : s.status === "missed" ? "red" : "blue", to: s.date <= TODAY ? `/teach/attendance/${s.id}` : `/teach/prep?session=${s.id}` })),
    ...(group?.plan ?? []).map((p): CalEvent => ({ id: p.id, date: p.date, title: `Training: ${p.title}`, sub: `${p.hours} h · ${p.mode}`, tone: "ai" })),
    ...d.checkIns.filter((c) => c.teacherId === teacher.id && c.status === "scheduled").map((c): CalEvent => ({ id: c.id, date: c.date, title: "Check-in with trainer", sub: c.mode, tone: "amber" })),
    ...d.observations.filter((o) => o.teacherId === teacher.id && o.status === "scheduled").map((o): CalEvent => ({ id: o.id, date: o.date, title: "Observation visit", sub: lk.className(o.classId), tone: "dark" })),
  ];
  return (
    <div>
      <PageTitle title="Schedule" sub="Your official Stage 1 sessions, training, check-ins and observation visits. Sessions follow the school-approved schedule; you can request a change." />
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <CalendarView events={events} today={TODAY} legend={[{ tone: "blue", label: "Class" }, { tone: "green", label: "Delivered" }, { tone: "ai", label: "Training" }, { tone: "amber", label: "Check-in" }, { tone: "dark", label: "Observation" }]} />
        <div className="space-y-4">
          <Panel title="Next sessions" bodyClass="p-0">
            <ul className="divide-y divide-line">{sessions.filter((s) => s.date >= TODAY && s.status === "planned").slice(0, 5).map((s) => <li key={s.id} className="flex items-center gap-2 px-4 py-2 text-[13px]"><span className="min-w-0 flex-1"><span className="block font-medium">{fmtDate(s.date, "en", { weekday: "short", day: "numeric", month: "short" })} · {lk.className(s.classId)}</span><span className="block truncate text-muted">{lessonLabel(taughtLesson(d, lk, s), s.sessionNo)}</span></span><Button size="sm" variant="ghost" onClick={() => setReq(s)}>Request change</Button></li>)}</ul>
          </Panel>
          {myReqs.length > 0 && <Panel title="My change requests" bodyClass="p-0"><ul className="divide-y divide-line">{myReqs.map((r) => <li key={r.id} className="px-4 py-2 text-[13px]"><p>{lk.className(r.classId)}: {r.reason}</p><p className="mt-0.5 flex items-center justify-between text-muted">→ {r.proposed}<Pill tone={r.status === "open" ? "amber" : r.status === "approved" ? "green" : "red"}>{r.status}</Pill></p></li>)}</ul></Panel>}
          <p className="flex gap-2 rounded-xl bg-canvas px-3 py-2 text-[12px] text-muted"><Lock className="size-4 shrink-0" />Official schedules are entered by the Project Manager or Teacher Trainer after school approval.</p>
        </div>
      </div>
      <Dialog open={!!req} onOpenChange={(o) => !o && setReq(null)}>
        <DialogContent title="Request a schedule change" description={req ? `${lk.className(req.classId)} · ${req.date} ${req.time}` : ""}
          footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><Button disabled={!reason.trim()} onClick={() => { upUpdate((dd) => { dd.scheduleRequests.unshift({ id: newId("sr"), classId: req!.classId, sessionId: req!.id, from: persona.scope.teacherId ?? "t-rima", reason: reason.trim(), proposed: proposed.trim() || "To be agreed", status: "open", at: TODAY }); }); setReq(null); setReason(""); setProposed(""); notify("Request sent", "The Project Manager will confirm with the school."); }}><Send />Send request</Button></>}>
          <div className="space-y-3"><Field label="Reason"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field><Field label="Proposed new date & time (optional)"><input className={selectCls} value={proposed} onChange={(e) => setProposed(e.target.value)} placeholder="e.g. Thursday 26 Nov, 08:00" /></Field></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TeacherNotes() {
  const { d, teacher, classes } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const [classId, setClassId] = React.useState(classes[0]?.id ?? "");
  const [studentId, setStudentId] = React.useState("");
  const [kind, setKind] = React.useState<StudentNote["kind"]>("progress");
  const [text, setText] = React.useState("");
  const [q, setQ] = React.useState("");
  const notes = d.notes.filter((n) => n.teacherId === teacher.id).sort((a, b) => b.date.localeCompare(a.date)).filter((n) => matches(q, lk.student(n.studentId)?.name, n.text, n.kind));
  const klass = lk.klass(classId);
  return (
    <div>
      <PageTitle title="Student notes" sub="Short notes on progress, support needs and achievements. Shared with your trainer. For safeguarding concerns, use “Report a concern” instead." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Add a note" icon={<NotebookPen />}>
          <div className="space-y-3">
            <Field label="Class"><select className={selectCls} value={classId} onChange={(e) => { setClassId(e.target.value); setStudentId(""); }}>{classes.map((c) => <option key={c.id} value={c.id}>Grade {c.grade}{c.section}</option>)}</select></Field>
            <Field label="Student"><select className={selectCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">Choose a student…</option>{klass?.studentIds.map((id) => <option key={id} value={id}>{lk.student(id)?.name} · {lk.student(id)?.code}</option>)}</select></Field>
            <Field label="Type"><div className="flex gap-1.5">{(["progress", "support", "praise"] as const).map((k) => <button key={k} onClick={() => setKind(k)} className={cn("rounded-lg border px-3 py-1.5 text-[13px] font-medium capitalize", kind === k ? "border-cb-deep bg-cb-deep text-white" : "border-line text-muted")}>{k}</button>)}</div></Field>
            <Field label="Note"><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>
            <Button disabled={!studentId || !text.trim()} onClick={() => { upUpdate((dd) => { dd.notes.push({ id: newId("sn"), studentId, classId, teacherId: teacher.id, date: TODAY, kind, text: text.trim() }); }); setText(""); notify("Note saved"); }}><Check />Save note</Button>
          </div>
        </Panel>
        <Panel title="Recent notes" bodyClass="p-0" action={<SearchInput value={q} onChange={setQ} placeholder="Search notes" className="w-44" />}>
          {notes.length ? <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">{notes.map((n) => <li key={n.id} className="flex gap-3 px-4 py-3"><Avatar name={lk.student(n.studentId)?.name ?? "?"} size={30} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link to={`/teach/students/${n.studentId}`} className="text-[14px] font-medium hover:underline">{lk.student(n.studentId)?.name}</Link><Pill tone={n.kind === "praise" ? "green" : n.kind === "support" ? "amber" : "blue"}>{n.kind}</Pill><span className="text-[12px] text-muted">{lk.className(n.classId)} · {fmtDate(n.date, lang)}</span></div><p className="mt-0.5 text-[14px] text-fg/90">{n.text}</p></div></li>)}</ul> : <div className="p-5"><Empty>No notes found.</Empty></div>}
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TeacherFeedback() {
  const { d, teacher } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const [resp, setResp] = React.useState("");
  const [tab, setTab] = React.useState<"obs" | "checkins">("obs");
  const obs = d.observations.filter((o) => o.teacherId === teacher.id && o.status === "shared").sort((a, b) => b.date.localeCompare(a.date));
  const upcomingObs = d.observations.filter((o) => o.teacherId === teacher.id && o.status === "scheduled");
  const checkIns = d.checkIns.filter((c) => c.teacherId === teacher.id && c.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      <PageTitle title="My feedback" sub="Classroom observations and weekly check-ins with your trainer. Observations are carried out by your Teacher Trainer." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "obs", label: "Observations", count: obs.length }, { value: "checkins", label: "Check-ins", count: checkIns.length }]} />
      {tab === "obs" && (
        <>
          {upcomingObs.map((o) => <p key={o.id} className="mb-3 rounded-xl bg-sky-50 px-4 py-3 text-[14px] text-sky-900"><Eye className="me-1.5 inline size-4" />Your trainer plans to observe {lk.className(o.classId)} on {fmtDate(o.date, lang, { weekday: "long", day: "numeric", month: "long" })} ({lessonLabel(taughtLesson(d, lk, o), o.sessionNo)}).</p>)}
          <div className="space-y-4">
            {obs.map((o) => (
              <Panel key={o.id} title={`${lessonLabel(taughtLesson(d, lk, o), o.sessionNo)} · ${lk.className(o.classId)}`} sub={`Observed by ${lk.staffName(o.trainerId)} on ${fmtDate(o.date, lang, { day: "numeric", month: "long" })}`}
                action={o.acknowledgedAt ? <Pill tone="green"><Check />Acknowledged</Pill> : <Pill tone="amber">New</Pill>}>
                <ObservationRecord o={o} compact />
                {!o.acknowledgedAt && (
                  <div className="mt-4 space-y-2 border-t border-line pt-4">
                    <Field label="Your response (optional)"><Textarea rows={2} value={resp} onChange={(e) => setResp(e.target.value)} placeholder="Thank you. I will try…" /></Field>
                    <Button onClick={() => { upUpdate((dd) => { const x = dd.observations.find((y) => y.id === o.id)!; x.acknowledgedAt = TODAY; if (resp.trim()) x.teacherResponse = resp.trim(); }); setResp(""); notify("Feedback acknowledged", "Your trainer has been notified."); }}><Check />Acknowledge feedback</Button>
                  </div>
                )}
              </Panel>
            ))}
            {!obs.length && <Empty>No shared observations yet.</Empty>}
          </div>
        </>
      )}
      {tab === "checkins" && <div className="space-y-3">{checkIns.map((c) => <Panel key={c.id} title={`Week ${c.week} · ${fmtDate(c.date, lang, { day: "numeric", month: "long" })}`} sub={`${lk.staffName(c.trainerId)} · ${c.mode}`}><p className="text-[14px]">{c.notes}</p>{c.actions && <ul className="mt-2 space-y-1">{c.actions.map((a) => <li key={a} className="text-[13px] text-muted">→ {a}</li>)}</ul>}</Panel>)}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TeacherSafeguarding() {
  const { d, teacher, classes } = useTeacher();
  const lk = useUpLookup();
  const { lang } = useT();
  const [step, setStep] = React.useState<"form" | "sent">("form");
  const [ref, setRef] = React.useState("");
  const [form, setForm] = React.useState({ studentId: "", when: TODAY, what: "", risk: "no" as "no" | "yes" });
  const mine = d.safeguarding.filter((s) => s.submittedBy === teacher.id);
  const submit = () => {
    const r = `SG-${TODAY.slice(5, 7)}${TODAY.slice(8, 10)}-${String(d.safeguarding.length + 5).padStart(2, "0")}`;
    upUpdate((dd) => { dd.safeguarding.unshift({ id: newId("sg"), ref: r, submittedBy: teacher.id, at: TODAY, status: "received" }); });
    setRef(r); setStep("sent"); setForm({ studentId: "", when: TODAY, what: "", risk: "no" });
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Report a safeguarding concern" sub="If you are worried about a child’s safety or wellbeing, tell us here. This goes directly and only to CodeBrave’s Safeguarding Lead." />
      <div className="mb-5 flex gap-3 rounded-xl border border-line bg-surface p-4 text-[13px]">
        <ShieldAlert className="size-5 shrink-0 text-cb-impact" />
        <ul className="space-y-1 text-muted">
          <li><b className="text-fg">Restricted.</b> Only the Safeguarding Lead ({lk.staffName(STAFF_IDS.safeguarding)}) can read the details. Your trainer and the programme team cannot.</li>
          <li>It is not added to student notes, attendance or class records.</li>
          <li><b className="text-fg">If a child is in immediate danger</b>, follow your school’s procedure and call the Safeguarding Lead now. Do not wait for this form.</li>
        </ul>
      </div>
      {step === "sent" ? (
        <Panel>
          <div className="py-4 text-center"><CheckCircle2 className="mx-auto size-10 text-cb-impact" /><h2 className="mt-2 text-[18px] font-semibold">Concern received</h2><p className="mt-1 text-[14px] text-muted">Reference <b className="font-mono text-fg">{ref}</b>. The Safeguarding Lead will contact you if they need more information. The details are no longer visible here.</p><Button className="mt-4" variant="secondary" onClick={() => setStep("form")}>Report another concern</Button></div>
        </Panel>
      ) : (
        <Panel title="Concern details" icon={<Lock />}>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Student (if known)"><select className={selectCls} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}><option value="">Prefer not to say / not known</option>{classes.flatMap((c) => c.studentIds).map((id) => <option key={id} value={id}>{lk.student(id)?.name} ({lk.className(lk.student(id)!.classId)})</option>)}</select></Field>
              <Field label="When did it happen or when did you notice?"><input type="date" className={selectCls} value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} /></Field>
            </div>
            <Field label="What happened or what did you notice?" hint="Write what you saw or heard, in the child’s words where possible. Do not investigate yourself."><Textarea rows={5} value={form.what} onChange={(e) => setForm({ ...form, what: e.target.value })} /></Field>
            <Field label="Is the child at immediate risk?">
              <div className="flex gap-2">{(["no", "yes"] as const).map((v) => <button key={v} onClick={() => setForm({ ...form, risk: v })} className={cn("rounded-lg border px-4 py-2 text-[14px] font-medium", form.risk === v ? (v === "yes" ? "border-red-600 bg-red-600 text-white" : "border-cb-deep bg-cb-deep text-white") : "border-line text-muted")}>{v === "yes" ? "Yes" : "No / not sure"}</button>)}</div>
            </Field>
            {form.risk === "yes" && <p className="rounded-lg bg-red-50 px-3 py-2 text-[14px] font-medium text-red-800"><AlertTriangle className="me-1 inline size-4" />Call the Safeguarding Lead now and follow your school’s emergency procedure. Then submit this form.</p>}
            <div className="flex justify-end"><Button disabled={!form.what.trim()} onClick={submit}><Send />Send to Safeguarding Lead</Button></div>
          </div>
        </Panel>
      )}
      {mine.length > 0 && (
        <Panel title="Concerns you have reported" className="mt-5" bodyClass="p-0">
          <ul className="divide-y divide-line">{mine.map((s) => <li key={s.id} className="flex items-center gap-3 px-4 py-3 text-[14px]"><Lock className="size-4 text-subtle" /><span className="font-mono">{s.ref}</span><span className="flex-1 text-muted">{fmtDate(s.at, lang)}</span><Pill tone={s.status === "received" ? "blue" : "green"}>{s.status === "received" ? "Received" : "With Safeguarding Lead"}</Pill></li>)}</ul>
        </Panel>
      )}
    </div>
  );
}

