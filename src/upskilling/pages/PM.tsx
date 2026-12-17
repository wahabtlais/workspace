import * as React from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { AlertTriangle, BookOpen, Check, ChevronLeft, ChevronRight, ClipboardCheck, FileText, FolderKanban, HandCoins, Lock, MessagesSquare, Plus, School as SchoolIcon, ShieldCheck, Sparkles, Trash2, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { attendanceRate, classAttendance, classProgress, FOLLOWUP_LABEL, lessonLabel, newId, notify, raiseFollowUps, stage1Lessons, studentAttendance, trainingHours, upUpdate, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import type { AttendanceFollowUp, Consent, ConsentKey, Donor, FollowUpStatus, Project, UpData } from "../types";
import { count, AssistantPanel, CalendarView, Empty, Field, Figure, FilterSelect, Kicker, Masked, matches, Meter, PageTitle, Panel, Pill, SearchInput, Seg, selectCls, TabStrip, type CalEvent, type PillTone } from "../ui";
import { assessmentFor, averageOf, masteryOf, resultsOf, submissionsOf } from "../assessments";
import { PM_ACTIONS, pmAssist } from "../assist";
import { TeacherProfile } from "./Shared";
import { approveSchool, ProgrammeHome, ProgrammeImplementation, ProgrammeReports, ProgrammeSupport, ProgrammeTraining, ScheduleManager } from "./Programme";

/* Project Manager: donors → projects → schools → grades → sections → students, with delivery,
   attendance follow-ups, assessments and reporting. Sensitive student data stays masked until needed. */

export const FU_TONE: Record<FollowUpStatus, PillTone> = { pending_teacher: "amber", teacher_responded: "blue", under_review: "ai", resolved: "green", further_follow_up: "red" };
const CONSENT_LABEL: Record<ConsentKey, string> = { photos: "Photos", videos: "Videos", projectMedia: "Project photos/videos", quotes: "Quotes" };
const CONSENT_TEXT: Record<Consent, string> = { granted: "Granted", pending: "Pending", not_granted: "Not granted" };
const PM_NAME = "Maya Saleh";

function preScore(d: UpData, studentId: string) {
  return averageOf(resultsOf(d, "pre", [studentId]));
}
function chainOf(d: UpData, schoolId: string) {
  const school = d.schools.find((s) => s.id === schoolId)!;
  const project = d.projects.find((p) => p.id === school.projectId);
  const donor = project ? d.donors.find((x) => x.id === project.donorId) : undefined;
  return { school, project, donor };
}
const monthName = (m: string) => new Date(m + "-01").toLocaleDateString("en-GB", { month: "short" });
const Crumb = () => <ChevronRight className="size-3.5 rtl:rotate-180" />;

/* ================================================================== */
/* Donors */

export function ProgrammeDonors() {
  const d = useUpData();
  const [adding, setAdding] = React.useState(false);
  const [form, setForm] = React.useState<Omit<Donor, "id">>({ name: "", type: "Foundation", contact: "", reporting: "Quarterly", since: TODAY });
  return (
    <div>
      <PageTitle title="Donors" sub="Who funds the work, how often they expect reports, and the projects they fund." actions={<Button onClick={() => setAdding((a) => !a)}><Plus />Add donor</Button>} />
      {adding && (
        <Panel title="New donor" className="mb-4">
          <div className="grid gap-3 md:grid-cols-5">
            <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Type"><select className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Donor["type"] })}>{(["UN agency", "Foundation", "Corporate", "Government"] as const).map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Contact"><Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
            <Field label="Reporting"><select className={selectCls} value={form.reporting} onChange={(e) => setForm({ ...form, reporting: e.target.value as Donor["reporting"] })}>{(["Monthly", "Quarterly", "Semi-annual"] as const).map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Partner since"><Input type="date" value={form.since} onChange={(e) => setForm({ ...form, since: e.target.value })} /></Field>
          </div>
          <div className="mt-3 flex gap-2"><Button disabled={!form.name.trim()} onClick={() => { upUpdate((dd) => { dd.donors.push({ id: newId("don"), ...form, name: form.name.trim() }); }); setAdding(false); setForm({ ...form, name: "", contact: "" }); notify("Donor added"); }}><Check />Save donor</Button><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></div>
        </Panel>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {d.donors.map((x) => {
          const projects = d.projects.filter((p) => p.donorId === x.id);
          const schools = new Set(projects.flatMap((p) => p.schoolIds));
          const students = d.classes.filter((c) => schools.has(c.schoolId)).reduce((a, c) => a + c.studentIds.length, 0);
          return (
            <Link key={x.id} to={`/programme/donors/${x.id}`} className="rounded-xl border border-line bg-surface p-5 shadow-card transition hover:border-cb-green">
              <div className="flex items-start justify-between gap-2"><div><p className="text-[17px] font-semibold">{x.name}</p><p className="text-[13px] text-muted">{x.type} · {x.reporting} reporting · since {fmtDate(x.since, "en", { month: "short", year: "numeric" })}</p></div><HandCoins className="size-5 text-cb-impact" /></div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">{([["Projects", projects.length], ["Schools", schools.size], ["Students", students]] as const).map(([k, v]) => <div key={k} className="rounded-lg bg-canvas py-2"><p className="text-[18px] font-semibold">{v}</p><p className="text-[11px] text-muted">{k}</p></div>)}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ProgrammeDonor() {
  const { donorId = "" } = useParams();
  const d = useUpData();
  const navigate = useNavigate();
  const x = d.donors.find((y) => y.id === donorId);
  const [edit, setEdit] = React.useState(false);
  const [form, setForm] = React.useState<Donor | undefined>(x);
  if (!x || !form) return <Empty>Donor not found.</Empty>;
  const projects = d.projects.filter((p) => p.donorId === x.id);
  return (
    <div>
      <Link to="/programme/donors" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Donors</Link>
      <PageTitle kicker={`${x.type} · ${x.reporting} reporting`} title={x.name} sub={x.notes}
        actions={<><Button variant="secondary" onClick={() => setEdit((e) => !e)}>{edit ? "Close" : "Edit"}</Button><Button variant="ghost" disabled={projects.length > 0} title={projects.length ? "Move or close its projects first" : undefined} onClick={() => { upUpdate((dd) => { dd.donors = dd.donors.filter((y) => y.id !== x.id); }); notify("Donor removed"); navigate("/programme/donors"); }}><Trash2 />Remove</Button></>} />
      {edit && (
        <Panel className="mb-4" title="Edit donor">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Contact"><Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
            <Field label="Reporting"><select className={selectCls} value={form.reporting} onChange={(e) => setForm({ ...form, reporting: e.target.value as Donor["reporting"] })}>{(["Monthly", "Quarterly", "Semi-annual"] as const).map((v) => <option key={v}>{v}</option>)}</select></Field>
            <Field label="Notes"><Input value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </div>
          <Button className="mt-3" onClick={() => { upUpdate((dd) => { Object.assign(dd.donors.find((y) => y.id === x.id)!, form); }); setEdit(false); notify("Donor updated"); }}><Check />Save</Button>
        </Panel>
      )}
      <div className="mb-4 grid gap-3 md:grid-cols-3"><Figure label="Contact" value={<span className="text-[15px]">{x.contact}</span>} /><Figure label="Projects funded" value={projects.length} /><Figure label="Reporting" value={<span className="text-[15px]">{x.reporting}</span>} sub="Draft donor updates with the project assistant" to={projects[0] ? `/programme/projects/${projects[0].id}?tab=assistant` : "/programme/reports"} /></div>
      <Panel title="Projects" icon={<FolderKanban />} bodyClass="p-0" action={<Button size="sm" variant="secondary" onClick={() => navigate("/programme/projects", { state: { donorId: x.id } })}><Plus />New project</Button>}>
        {projects.length ? <ul className="divide-y divide-line">{projects.map((p) => <li key={p.id}><Link to={`/programme/projects/${p.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas"><span className="flex-1"><span className="block text-[14px] font-medium">{p.name}</span><span className="block text-[12px] text-muted">{fmtDate(p.start, "en", { month: "short", year: "numeric" })} – {fmtDate(p.end, "en", { month: "short", year: "numeric" })} · {p.schoolIds.length} schools</span></span><Pill tone={p.status === "active" ? "green" : "grey"}>{p.status}</Pill><ChevronRight className="size-4 text-subtle rtl:rotate-180" /></Link></li>)}</ul> : <div className="p-5"><Empty>No projects yet.</Empty></div>}
      </Panel>
    </div>
  );
}

/* ================================================================== */
/* Projects */

export function ProgrammeProjects() {
  const d = useUpData();
  const lk = useUpLookup();
  const navigate = useNavigate();
  const loc = useLocation();
  const preDonor = (loc.state as { donorId?: string } | null)?.donorId;
  const [adding, setAdding] = React.useState(!!preDonor);
  const [form, setForm] = React.useState({ name: "", donorId: preDonor ?? d.donors[0]?.id ?? "", start: TODAY, end: "2027-07-31", students: 100, teachers: 4 });
  return (
    <div>
      <PageTitle title="Projects" sub="Each project is funded by a donor and includes one or more schools." actions={<Button onClick={() => setAdding((a) => !a)}><Plus />New project</Button>} />
      {adding && (
        <Panel title="New project" className="mb-4">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="md:col-span-2"><Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
            <Field label="Donor"><select className={selectCls} value={form.donorId} onChange={(e) => setForm({ ...form, donorId: e.target.value })}>{d.donors.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
            <Field label="Start"><Input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="End"><Input type="date" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
            <Field label="Target students"><Input type="number" value={form.students} onChange={(e) => setForm({ ...form, students: Number(e.target.value) })} /></Field>
          </div>
          <div className="mt-3 flex gap-2"><Button disabled={!form.name.trim() || !form.donorId} onClick={() => { const id = newId("prj"); upUpdate((dd) => { dd.projects.push({ id, name: form.name.trim(), donorId: form.donorId, start: form.start, end: form.end, status: "planning", schoolIds: [], targets: { students: form.students, teachers: form.teachers, sessionsPerClass: dd.stage.sessions }, pmId: STAFF_IDS.pm, sumId: STAFF_IDS.sum, summary: "" }); }); notify("Project created", "Now link its schools."); navigate(`/programme/projects/${id}?tab=schools`); }}><Check />Create</Button><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></div>
        </Panel>
      )}
      <div className="space-y-3">
        {d.projects.map((p) => {
          const classes = d.classes.filter((c) => p.schoolIds.includes(c.schoolId));
          const students = classes.reduce((a, c) => a + c.studentIds.length, 0);
          const ses = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
          const del = ses.filter((s) => s.status === "delivered").length;
          return (
            <Link key={p.id} to={`/programme/projects/${p.id}`} className="block rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-cb-green">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">{p.name}</p><p className="text-[13px] text-muted">{lk.donor(p.donorId)?.name} · {p.schoolIds.map((s) => lk.school(s)?.name).join(", ") || "No schools linked"}</p></div>
                <Pill tone={p.status === "active" ? "green" : p.status === "planning" ? "amber" : "grey"}>{p.status}</Pill>
              </div>
              <div className="mt-3 grid gap-3 text-[13px] sm:grid-cols-3">
                <div><div className="flex justify-between"><span className="text-muted">Students</span><span className="tabular">{students}/{p.targets.students}</span></div><Meter value={students} max={p.targets.students} className="mt-1" /></div>
                <div><div className="flex justify-between"><span className="text-muted">Sessions delivered</span><span className="tabular">{del}/{ses.length}</span></div><Meter value={del} max={Math.max(1, ses.length)} className="mt-1" /></div>
                <div className="flex justify-between"><span className="text-muted">Attendance</span><span className="tabular">{attendanceRate(ses) ?? "—"}%</span></div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

type ProjectTab = "overview" | "schools" | "assistant";
export function ProgrammeProject() {
  const { projectId = "" } = useParams();
  const [params] = useSearchParams();
  const d = useUpData();
  const lk = useUpLookup();
  const p = d.projects.find((x) => x.id === projectId);
  const [tab, setTab] = React.useState<ProjectTab>((params.get("tab") as ProjectTab) ?? "overview");
  if (!p) return <Empty>Project not found.</Empty>;
  const toggleSchool = (sid: string) => upUpdate((dd) => {
    const pr = dd.projects.find((x) => x.id === p.id)!;
    const s = dd.schools.find((x) => x.id === sid)!;
    if (pr.schoolIds.includes(sid)) { pr.schoolIds = pr.schoolIds.filter((x) => x !== sid); return; }
    dd.projects.forEach((o) => { o.schoolIds = o.schoolIds.filter((x) => x !== sid); });
    pr.schoolIds.push(sid); s.projectId = pr.id;
  });
  const classes = d.classes.filter((c) => p.schoolIds.includes(c.schoolId));
  const ses = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
  return (
    <div>
      <Link to="/programme/projects" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Projects</Link>
      <PageTitle kicker={<Link to={`/programme/donors/${p.donorId}`} className="hover:underline">{lk.donor(p.donorId)?.name}</Link>} title={p.name} sub={p.summary}
        actions={<Seg value={p.status} onChange={(v) => upUpdate((dd) => { dd.projects.find((x) => x.id === p.id)!.status = v; })} options={[{ value: "planning" as Project["status"], label: "Planning" }, { value: "active", label: "Active" }, { value: "closed", label: "Closed" }]} />} />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Overview" }, { value: "schools", label: "Schools", count: p.schoolIds.length }, { value: "assistant", label: <span className="flex items-center gap-1"><Sparkles className="size-3.5" />Assistant</span> }]} />
      {tab === "overview" && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Figure label="Period" value={<span className="text-[15px]">{fmtDate(p.start, "en", { month: "short", year: "numeric" })} – {fmtDate(p.end, "en", { month: "short", year: "numeric" })}</span>} />
            <Figure label="Students" value={`${classes.reduce((a, c) => a + c.studentIds.length, 0)}/${p.targets.students}`} sub="enrolled / target" />
            <Figure label="Sessions" value={`${ses.filter((s) => s.status === "delivered").length}/${ses.length}`} sub="delivered / scheduled" />
            <Figure label="Attendance" value={`${attendanceRate(ses) ?? "—"}%`} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="People" icon={<Users />}><ul className="space-y-1.5 text-[14px]"><li>Project Manager: <b>{lk.staffName(p.pmId)}</b></li><li>School Upskilling Manager: <b>{lk.staffName(p.sumId)}</b></li><li>Trainers: <b>{[...new Set(p.schoolIds.map((s) => lk.school(s)!.trainerId))].map((t) => lk.staffName(t)).join(", ") || "—"}</b></li><li>Teachers: <b>{new Set(classes.map((c) => c.teacherId)).size}</b> (target {p.targets.teachers})</li></ul></Panel>
            <Panel title="Schools" icon={<SchoolIcon />} bodyClass="p-0">{p.schoolIds.length ? <ul className="divide-y divide-line">{p.schoolIds.map((sid) => { const s = lk.school(sid)!; const cls = d.classes.filter((c) => c.schoolId === sid); return <li key={sid}><Link to={`/programme/schools/${sid}`} className="flex items-center justify-between px-5 py-2.5 text-[14px] hover:bg-canvas"><span>{s.name}</span><span className="text-[12px] text-muted">{cls.length} classes · {cls.reduce((a, c) => a + classProgress(d, c.id).delivered, 0)} sessions delivered</span></Link></li>; })}</ul> : <div className="p-5"><Empty>No schools linked.</Empty></div>}</Panel>
          </div>
        </>
      )}
      {tab === "schools" && (
        <Panel title="Link schools to this project" sub="A school belongs to one project at a time. Linking it here moves it from its current project.">
          <ul className="divide-y divide-line">{d.schools.map((s) => { const on = p.schoolIds.includes(s.id); const other = d.projects.find((x) => x.id !== p.id && x.schoolIds.includes(s.id)); return <li key={s.id} className="flex items-center gap-3 py-2.5"><input type="checkbox" checked={on} onChange={() => toggleSchool(s.id)} className="size-4 accent-[var(--color-cb-impact)]" aria-label={`Link ${s.name}`} /><Link to={`/programme/schools/${s.id}`} className="flex-1 text-[14px] hover:underline">{s.name} <span className="text-muted">· {s.area}</span></Link>{other && !on && <span className="text-[12px] text-muted">in {other.name}</span>}</li>; })}</ul>
        </Panel>
      )}
      {tab === "assistant" && <PMAssistant projectId={p.id} />}
    </div>
  );
}

export function PMAssistant({ projectId }: { projectId: string }) {
  const d = useUpData();
  const lk = useUpLookup();
  const [saved, setSaved] = React.useState<{ title: string; items: string[] }[]>([]);
  const p = d.projects.find((x) => x.id === projectId);
  if (!p) return <Empty>Choose a project.</Empty>;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <AssistantPanel title="Project assistant" context={[p.name, lk.donor(p.donorId)?.name ?? "", count(p.schoolIds.length, "school"), `Today ${fmtDate(TODAY, "en")}`]}
        intro="Drafts and summaries from project records. It never changes records or sends messages: you review, edit and decide."
        actions={PM_ACTIONS.map((a) => ({ key: a.key, label: a.label, run: () => pmAssist(a.key, d, projectId) }))}
        acceptLabel="Keep as draft" onAccept={(r, items) => { setSaved((s) => [{ title: r.title, items }, ...s]); notify("Draft kept", "Copy it into your report or message when ready.", "info"); }} />
      <Panel title="Kept drafts" icon={<FileText />}>
        {saved.length ? <div className="space-y-3">{saved.map((s, i) => <div key={i} className="rounded-lg border border-line p-3"><p className="text-[13px] font-semibold">{s.title}</p><ul className="mt-1 space-y-1 text-[13px]">{s.items.map((it, k) => <li key={k}>{it}</li>)}</ul><Button size="sm" variant="ghost" className="mt-2" onClick={() => { void navigator.clipboard?.writeText(s.items.join("\n")); notify("Copied to clipboard", undefined, "info"); }}>Copy text</Button></div>)}</div> : <Empty>Drafts you keep appear here. Nothing is sent automatically.</Empty>}
      </Panel>
    </div>
  );
}

/* ================================================================== */
/* School profile */

type SchoolTab = "overview" | "classes" | "students" | "schedule" | "attendance" | "assessments" | "training" | "support" | "risks";
export function SchoolProfile() {
  const { schoolId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [tab, setTab] = React.useState<SchoolTab>("overview");
  const [issue, setIssue] = React.useState("");
  const s = lk.school(schoolId);
  if (!s) return <Empty>School not found.</Empty>;
  const { project, donor } = chainOf(d, s.id);
  const cls = d.classes.filter((c) => c.schoolId === s.id);
  const teachers = d.teachers.filter((t) => t.schoolId === s.id);
  const ses = d.sessions.filter((x) => cls.some((c) => c.id === x.classId));
  const students = cls.flatMap((c) => c.studentIds);
  const obs = d.observations.filter((o) => cls.some((c) => c.id === o.classId)).sort((a, b) => b.date.localeCompare(a.date));
  const ci = d.checkIns.filter((c) => teachers.some((t) => t.id === c.teacherId));
  const events: CalEvent[] = ses.map((x) => ({ id: x.id, date: x.date, time: x.time, title: `${lk.className(x.classId)} · L${lk.lesson(x.lessonId).number}.${x.sessionNo}`, sub: lk.teacher(lk.klass(x.classId)!.teacherId)?.name, tone: x.status === "delivered" ? "green" : x.status === "missed" ? "red" : x.approvedBySchool ? "blue" : "amber" }));
  const pre = resultsOf(d, "pre", students);
  const openIssues = s.issues.filter((i) => i.status === "open").length;
  return (
    <div>
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[13px] text-muted">
        <Link to="/programme/schools" className="hover:text-fg">Schools</Link><Crumb />
        {donor && <><Link to={`/programme/donors/${donor.id}`} className="hover:text-fg">{donor.name}</Link><Crumb /></>}
        {project && <><Link to={`/programme/projects/${project.id}`} className="hover:text-fg">{project.name}</Link><Crumb /></>}
        <span className="text-fg">{s.name}</span>
      </nav>
      <PageTitle kicker={s.area} title={s.name} sub={`Principal ${s.principal} · ${s.phone}`}
        actions={s.scheduleApproved ? <Pill tone="green" dot>Schedule approved</Pill> : <Button onClick={() => approveSchool(s.id, s.name)}><Check />Record school approval</Button>} />
      <TabStrip value={tab} onChange={setTab} tabs={[
        { value: "overview", label: "Overview" }, { value: "classes", label: "Grades & sections", count: cls.length }, { value: "students", label: "Students", count: students.length },
        { value: "schedule", label: "Schedule" }, { value: "attendance", label: "Attendance" }, { value: "assessments", label: "Assessments" },
        { value: "training", label: "Training" }, { value: "support", label: "Observations & check-ins" }, { value: "risks", label: "Risks & concerns", count: openIssues },
      ]} />

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Programme" icon={<FolderKanban />}><ul className="space-y-1.5 text-[14px]"><li>Donor: {donor ? <Link className="font-semibold text-cb-impact hover:underline" to={`/programme/donors/${donor.id}`}>{donor.name}</Link> : "—"}</li><li>Project: {project ? <Link className="font-semibold text-cb-impact hover:underline" to={`/programme/projects/${project.id}`}>{project.name}</Link> : "—"}</li><li>Curriculum: <b>{d.stage.title}</b></li></ul></Panel>
          <Panel title="Assigned team" icon={<Users />}><ul className="space-y-1.5 text-[14px]"><li>Project Manager: <b>{lk.staffName(s.pmId)}</b></li><li>School Upskilling Manager: <b>{lk.staffName(s.sumId)}</b></li><li>Trainer: <b>{lk.staffName(s.trainerId)}</b></li><li>Teachers: {teachers.map((t) => <Link key={t.id} to={`/programme/people/teachers/${t.id}`} className="me-2 font-medium text-cb-impact hover:underline">{t.name}</Link>)}</li></ul></Panel>
          <Panel title="Implementation" icon={<ClipboardCheck />}>
            <p className="text-[26px] font-semibold tabular">{ses.filter((x) => x.status === "delivered").length}<span className="text-[14px] text-muted">/{ses.length} sessions</span></p>
            <p className="text-[13px] text-muted">Attendance {attendanceRate(ses) ?? "—"}% · {students.length} students · {obs.filter((o) => o.status === "shared").length} observations shared</p>
            {openIssues > 0 && <button onClick={() => setTab("risks")} className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-start text-[12px] text-amber-900"><AlertTriangle className="me-1 inline size-3.5" />{openIssues} open concern(s)</button>}
          </Panel>
        </div>
      )}

      {tab === "classes" && (
        <Panel bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[14px]">
              <thead className="bg-canvas text-[12px] text-muted"><tr>{["Grade", "Section", "Teacher", "Slot", "Students", "Progress", "Attendance"].map((h) => <th key={h} className="px-4 py-2 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">{cls.map((c) => { const pr = classProgress(d, c.id); return <tr key={c.id}><td className="px-4 py-2.5 font-medium">{c.grade}</td><td className="px-4 py-2.5">{c.section}</td><td className="px-4 py-2.5"><Link to={`/programme/people/teachers/${c.teacherId}`} className="hover:underline">{lk.teacher(c.teacherId)?.name}</Link></td><td className="px-4 py-2.5 text-muted">{c.day} {c.time} · {c.room}</td><td className="px-4 py-2.5"><button onClick={() => setTab("students")} className="hover:underline">{c.studentIds.length}</button></td><td className="px-4 py-2.5"><div className="flex items-center gap-2"><Meter value={pr.delivered} max={pr.total} className="w-20" /><span className="text-[12px] text-muted">{pr.delivered}/{pr.total}</span></div></td><td className="px-4 py-2.5">{classAttendance(d, c.id).rate ?? "—"}%</td></tr>; })}</tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === "students" && <StudentTable fixedSchool={s.id} />}
      {tab === "schedule" && <CalendarView events={events} today={TODAY} legend={[{ tone: "blue", label: "Planned" }, { tone: "green", label: "Delivered" }, { tone: "red", label: "Missed" }, { tone: "amber", label: "Awaiting school approval" }]} />}
      {tab === "attendance" && (
        <Panel bodyClass="p-0">
          <table className="w-full text-[14px]">
            <thead className="bg-canvas text-[12px] text-muted"><tr><th className="px-4 py-2 text-start font-medium">Class</th><th className="px-4 py-2 text-start font-medium">Overall</th><th className="px-4 py-2 text-start font-medium">By month</th><th className="px-4 py-2 text-start font-medium">Follow-ups</th></tr></thead>
            <tbody className="divide-y divide-line">{cls.map((c) => { const a = classAttendance(d, c.id); const f = d.attendanceFollowUps.filter((x) => x.classId === c.id); return <tr key={c.id}><td className="px-4 py-2.5">Grade {c.grade}{c.section}</td><td className="px-4 py-2.5 tabular">{a.rate ?? "—"}%</td><td className="px-4 py-2.5 text-[13px] text-muted">{a.byMonth.map((m) => `${monthName(m.month)}: ${m.rate}%`).join(" · ") || "—"}</td><td className="px-4 py-2.5">{f.length ? <Link to="/programme/follow-ups" className="text-cb-impact hover:underline">{f.filter((x) => x.status !== "resolved").length} open / {f.length}</Link> : "—"}</td></tr>; })}</tbody>
          </table>
        </Panel>
      )}
      {tab === "assessments" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Pre-assessment (approved)" sub={`${pre.length}/${students.length} students assessed`}>{pre.length ? <ConceptBars rows={masteryOf(d, pre)} /> : <Empty>Not yet given.</Empty>}</Panel>
          <Panel title="Post-assessment"><Empty>Draft with the Curriculum Manager: given at the end of Stage 1.</Empty></Panel>
        </div>
      )}
      {tab === "training" && (
        <Panel bodyClass="p-0"><ul className="divide-y divide-line">{teachers.map((t) => { const h = trainingHours(d, t.id); return <li key={t.id} className="grid items-center gap-2 px-5 py-3 sm:grid-cols-[200px_1fr_80px]"><Link to={`/programme/people/teachers/${t.id}`} className="text-[14px] font-medium hover:underline">{t.name}</Link><Meter value={h.done} max={h.required} tone={h.done >= h.required ? "green" : "amber"} /><span className="text-[13px] tabular">{h.done}/{h.required} h</span></li>; })}</ul></Panel>
      )}
      {tab === "support" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Observations" icon={<ShieldCheck />} bodyClass="p-0">{obs.length ? <ul className="divide-y divide-line">{obs.map((o) => <li key={o.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]"><span className="flex-1">{lk.teacher(o.teacherId)?.name} · {lessonLabel(lk.lesson(o.lessonId), o.sessionNo)}</span><span className="text-muted">{fmtDate(o.date, lang)}</span><Pill tone={o.status === "shared" ? "green" : o.status === "draft" ? "grey" : "blue"}>{o.status}</Pill></li>)}</ul> : <div className="p-5"><Empty>No observations yet.</Empty></div>}</Panel>
          <Panel title="Check-ins" sub="Counts only: notes stay between trainer and teacher" icon={<MessagesSquare />} bodyClass="p-0"><ul className="divide-y divide-line">{teachers.map((t) => { const c = ci.filter((x) => x.teacherId === t.id); return <li key={t.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]"><span className="flex-1">{t.name}</span><Pill tone="green">{c.filter((x) => x.status === "done").length} done</Pill>{c.some((x) => x.status === "missed") && <Pill tone="amber">{c.filter((x) => x.status === "missed").length} missed</Pill>}<Pill>{c.filter((x) => x.status === "scheduled").length} scheduled</Pill></li>; })}</ul></Panel>
        </div>
      )}
      {tab === "risks" && (
        <Panel title="Risks & concerns" sub="Logged by the project team. Each has an owner and a status.">
          {s.issues.length ? <ul className="divide-y divide-line">{s.issues.map((i) => <li key={i.id} className="flex flex-wrap items-center gap-2 py-2.5 text-[14px]"><span className={cn("flex-1", i.status === "resolved" && "text-muted line-through")}>{i.text}</span><span className="text-[12px] text-muted">{i.owner} · {fmtDate(i.date, lang)}</span>{i.status === "open" ? <Button size="sm" variant="secondary" onClick={() => { upUpdate((dd) => { dd.schools.find((x) => x.id === s.id)!.issues.find((x) => x.id === i.id)!.status = "resolved"; }); notify("Marked resolved"); }}><Check />Resolve</Button> : <Pill tone="green">resolved</Pill>}</li>)}</ul> : <Empty>No concerns logged.</Empty>}
          <div className="mt-3 flex gap-2"><Input value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Describe a new risk or concern" /><Button disabled={!issue.trim()} onClick={() => { upUpdate((dd) => { dd.schools.find((x) => x.id === s.id)!.issues.unshift({ id: newId("is"), text: issue.trim(), status: "open", date: TODAY, owner: PM_NAME }); }); setIssue(""); notify("Concern logged"); }}><Plus />Add</Button></div>
        </Panel>
      )}
    </div>
  );
}

function ConceptBars({ rows }: { rows: { concept: string; pct: number; n: number }[] }) {
  if (!rows.length) return <Empty>No results yet.</Empty>;
  return <ul className="space-y-2">{rows.map((r) => <li key={r.concept}><div className="flex justify-between text-[13px]"><span>{tt(r.concept)}</span><span className="tabular text-muted">{r.pct}%</span></div><Meter value={r.pct} tone={r.pct < 40 ? "amber" : "green"} className="mt-1" /></li>)}</ul>;
}

/* ================================================================== */
/* People: staff, teachers, students (Donor → Project → School → Grade → Section → Student) */

function StudentTable({ fixedSchool, initial }: { fixedSchool?: string; initial?: { schoolId?: string; classId?: string } }) {
  const d = useUpData();
  const lk = useUpLookup();
  const [donor, setDonor] = React.useState("all");
  const [project, setProject] = React.useState("all");
  const [school, setSchool] = React.useState(fixedSchool ?? initial?.schoolId ?? "all");
  const [grade, setGrade] = React.useState("all");
  const [klass, setKlass] = React.useState(initial?.classId ?? "all");
  const [q, setQ] = React.useState("");
  const [limit, setLimit] = React.useState(30);
  const projects = d.projects.filter((p) => donor === "all" || p.donorId === donor);
  const schools = d.schools.filter((s) => project !== "all" ? s.projectId === project : donor === "all" || projects.some((p) => p.id === s.projectId));
  const classes = d.classes.filter((c) => (school === "all" ? schools.some((s) => s.id === c.schoolId) : c.schoolId === school) && (grade === "all" || String(c.grade) === grade));
  const list = classes.filter((c) => klass === "all" || c.id === klass).flatMap((c) => c.studentIds.map((id) => lk.student(id)!)).filter((s) => s && matches(q, s.name, s.code, s.guardian.name));
  const latestFu = (sid: string) => d.attendanceFollowUps.filter((f) => f.studentId === sid).sort((a, b) => b.raisedAt.localeCompare(a.raisedAt))[0];
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!fixedSchool && <>
          <FilterSelect label="Donor" value={donor} onChange={(v) => { setDonor(v); setProject("all"); setSchool("all"); setKlass("all"); }} options={[{ value: "all", label: "All donors" }, ...d.donors.map((x) => ({ value: x.id, label: x.name }))]} />
          <ChevronRight className="size-4 text-subtle rtl:rotate-180" />
          <FilterSelect label="Project" value={project} onChange={(v) => { setProject(v); setSchool("all"); setKlass("all"); }} options={[{ value: "all", label: "All projects" }, ...projects.map((x) => ({ value: x.id, label: x.name }))]} />
          <ChevronRight className="size-4 text-subtle rtl:rotate-180" />
          <FilterSelect label="School" value={school} onChange={(v) => { setSchool(v); setKlass("all"); }} options={[{ value: "all", label: "All schools" }, ...schools.map((x) => ({ value: x.id, label: x.name }))]} />
          <ChevronRight className="size-4 text-subtle rtl:rotate-180" />
        </>}
        <FilterSelect label="Grade" value={grade} onChange={(v) => { setGrade(v); setKlass("all"); }} options={[{ value: "all", label: "All grades" }, ...[...new Set(d.classes.map((c) => c.grade))].sort().map((g) => ({ value: String(g), label: `Grade ${g}` }))]} className="min-w-[110px]" />
        <FilterSelect label="Section" value={klass} onChange={setKlass} options={[{ value: "all", label: "All sections" }, ...classes.map((c) => ({ value: c.id, label: fixedSchool ? `${c.grade}${c.section}` : `${lk.school(c.schoolId)?.name.split(" ")[0]} · ${c.grade}${c.section}` }))]} />
        <SearchInput value={q} onChange={setQ} placeholder="Name, ID or guardian" className="w-56" />
        <span className="ms-auto text-[12px] text-muted">{list.length} students</span>
      </div>
      <Panel bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead className="bg-canvas text-muted"><tr>{["ID", "Student", "Gender", "School · class", "Attendance", "Pre-test", "Consents", "Follow-up"].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {list.slice(0, limit).map((s) => {
                const c = lk.klass(s.classId)!;
                const a = studentAttendance(d, s.id);
                const fu = latestFu(s.id);
                const pre = preScore(d, s.id);
                return (
                  <tr key={s.id} className="hover:bg-canvas/60">
                    <td className="px-3 py-2 font-mono text-[12px] text-muted">{s.code}</td>
                    <td className="px-3 py-2"><Link to={`/programme/people/students/${s.id}`} className="font-medium hover:underline">{s.name}</Link>{s.accommodation && <Lock className="ms-1 inline size-3 text-subtle" aria-label="Has a documented accommodation" />}</td>
                    <td className="px-3 py-2">{s.gender}</td>
                    <td className="px-3 py-2 text-muted">{lk.school(c.schoolId)?.name.split(" ").slice(0, 2).join(" ")} · {c.grade}{c.section}</td>
                    <td className="px-3 py-2 tabular">{a.total ? `${a.attended}/${a.total}` : "—"}</td>
                    <td className="px-3 py-2 tabular">{pre !== null ? `${pre}%` : "—"}</td>
                    <td className="px-3 py-2"><span className="flex gap-0.5">{(Object.keys(CONSENT_LABEL) as ConsentKey[]).map((k) => <span key={k} title={`${CONSENT_LABEL[k]}: ${CONSENT_TEXT[s.consent[k]]}`} className={cn("size-2.5 rounded-full", s.consent[k] === "granted" ? "bg-cb-green" : s.consent[k] === "pending" ? "bg-amber-400" : "bg-red-500")} />)}</span></td>
                    <td className="px-3 py-2">{fu ? <Pill tone={FU_TONE[fu.status]}>{FOLLOWUP_LABEL[fu.status]}</Pill> : <span className="text-subtle">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {list.length > limit && <div className="border-t border-line p-2 text-center"><Button size="sm" variant="ghost" onClick={() => setLimit((l) => l + 50)}>Show more ({list.length - limit} more)</Button></div>}
      </Panel>
      <p className="mt-2 text-[12px] text-muted">Fictional students. Guardian phone numbers and accommodation records appear only on a student’s profile, after choosing “Show”.</p>
    </div>
  );
}

type PeopleTab = "staff" | "teachers" | "students";
export function ProgrammePeople() {
  const d = useUpData();
  const lk = useUpLookup();
  const loc = useLocation();
  const init = (loc.state ?? {}) as { tab?: PeopleTab; schoolId?: string; classId?: string };
  const [tab, setTab] = React.useState<PeopleTab>(init.tab ?? "students");
  const [q, setQ] = React.useState("");
  return (
    <div>
      <PageTitle title="People" sub="CodeBrave staff, teachers and students across all projects." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "students", label: "Students", count: d.students.length }, { value: "teachers", label: "Teachers", count: d.teachers.length }, { value: "staff", label: "CodeBrave staff", count: Object.keys(d.staff).length }]} />
      {tab === "students" && <StudentTable initial={init} />}
      {tab === "teachers" && (
        <>
          <SearchInput value={q} onChange={setQ} placeholder="Search teachers or schools" className="mb-3 max-w-xs" />
          <Panel bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-[14px]">
                <thead className="bg-canvas text-[12px] text-muted"><tr>{["Teacher", "School", "Classes", "Training", "Trainer", "Observations"].map((h) => <th key={h} className="px-4 py-2 text-start font-medium">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">{d.teachers.filter((t) => matches(q, t.name, lk.school(t.schoolId)?.name)).map((t) => { const h = trainingHours(d, t.id); const cls = d.classes.filter((c) => c.teacherId === t.id); return <tr key={t.id}><td className="px-4 py-2.5"><Link to={`/programme/people/teachers/${t.id}`} className="flex items-center gap-2 font-medium hover:underline"><Avatar name={t.name} size={24} />{t.name}</Link></td><td className="px-4 py-2.5"><Link to={`/programme/schools/${t.schoolId}`} className="hover:underline">{lk.school(t.schoolId)?.name}</Link></td><td className="px-4 py-2.5">{cls.map((c) => `${c.grade}${c.section}`).join(", ")}</td><td className="px-4 py-2.5"><span className={cn("tabular", h.missed > 0 && "text-amber-800")}>{h.done}/{h.required} h</span></td><td className="px-4 py-2.5">{lk.staffName(lk.school(t.schoolId)!.trainerId)}</td><td className="px-4 py-2.5">{d.observations.filter((o) => o.teacherId === t.id && o.status === "shared").length}</td></tr>; })}</tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
      {tab === "staff" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(d.staff).map(([id, s]) => { const tr = d.trainers.find((t) => t.id === id); return <div key={id} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"><Avatar name={s.name} size={36} /><div className="min-w-0"><p className="font-medium">{s.name}</p><p className="text-[13px] text-muted">{s.title}</p>{tr && <p className="mt-1 text-[12px] text-muted">Schools: {tr.schoolIds.map((x) => lk.school(x)?.name).join(", ") || "—"}</p>}{s.email && <p className="text-[12px] text-subtle">{s.email}</p>}</div></div>; })}
        </div>
      )}
    </div>
  );
}

export function ProgrammeTeacher() {
  const { teacherId = "" } = useParams();
  return <TeacherProfile teacherId={teacherId} backTo="/programme/people" privateNotes />;
}

/* ================================================================== */
/* Student profile (PM): identity, guardian, consents, attendance, learning, support */

export function ProgrammeStudent() {
  const { studentId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [support, setSupport] = React.useState("");
  const s = lk.student(studentId);
  if (!s) return <Empty>Student not found.</Empty>;
  const c = lk.klass(s.classId)!;
  const { school, project, donor } = chainOf(d, c.schoolId);
  const a = studentAttendance(d, s.id);
  const lessons = stage1Lessons(d);
  const done = d.progress.filter((p) => p.studentId === s.id && p.stage === "done").length;
  const pre = preScore(d, s.id);
  const fus = d.attendanceFollowUps.filter((f) => f.studentId === s.id);
  const setConsent = (k: ConsentKey, v: Consent) => { upUpdate((dd) => { const st = dd.students.find((x) => x.id === s.id)!; st.consent[k] = v; st.consent.updated = TODAY; }); notify("Consent updated", `${CONSENT_LABEL[k]}: ${CONSENT_TEXT[v]}`); };
  return (
    <div>
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[13px] text-muted">
        {donor && <><Link to={`/programme/donors/${donor.id}`} className="hover:text-fg">{donor.name}</Link><Crumb /></>}
        {project && <><Link to={`/programme/projects/${project.id}`} className="hover:text-fg">{project.name}</Link><Crumb /></>}
        <Link to={`/programme/schools/${school.id}`} className="hover:text-fg">{school.name}</Link><Crumb />
        <span>Grade {c.grade}</span><Crumb /><Link to="/programme/people" state={{ tab: "students", schoolId: school.id, classId: c.id }} className="hover:text-fg">Section {c.section}</Link>
      </nav>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={s.name} size={56} />
        <div className="min-w-0 flex-1"><Kicker>{s.code}</Kicker><h1 className="text-[26px] font-semibold">{s.name}</h1><p className="text-[13px] text-muted">Teacher <Link to={`/programme/people/teachers/${c.teacherId}`} className="hover:underline">{lk.teacher(c.teacherId)?.name}</Link> · learns in {s.lang.toUpperCase()}</p></div>
        <Pill tone={done >= lessons.length ? "green" : "blue"}>{done >= lessons.length ? "Stage 1 complete" : `In progress · ${done}/${lessons.length} lessons`}</Pill>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Identity & guardian" icon={<Users />}>
          <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-[14px]">
            <dt className="text-muted">Student ID</dt><dd className="font-mono">{s.code}</dd>
            <dt className="text-muted">Gender</dt><dd>{s.gender === "F" ? "Female" : "Male"}</dd>
            <dt className="text-muted">Nationality</dt><dd>{s.nationality}</dd>
            <dt className="text-muted">Year of birth</dt><dd>{s.birthYear}</dd>
            <dt className="text-muted">Guardian</dt><dd>{s.guardian.name}</dd>
            <dt className="text-muted">Guardian phone</dt><dd><Masked value={s.guardian.phone} what="Guardian phone" /></dd>
          </dl>
        </Panel>
        <Panel title="Consents" sub={`Last updated ${fmtDate(s.consent.updated, lang)}`} icon={<ShieldCheck />}>
          <ul className="space-y-2">{(Object.keys(CONSENT_LABEL) as ConsentKey[]).map((k) => (
            <li key={k} className="flex flex-wrap items-center gap-2"><span className="flex-1 text-[13px]">{CONSENT_LABEL[k]}</span>
              <div className="inline-flex rounded-lg border border-line p-0.5">{(["granted", "pending", "not_granted"] as Consent[]).map((v) => <button key={v} onClick={() => s.consent[k] !== v && setConsent(k, v)} aria-pressed={s.consent[k] === v} className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium", s.consent[k] === v ? (v === "granted" ? "bg-cb-impact text-white" : v === "pending" ? "bg-amber-400 text-amber-950" : "bg-red-600 text-white") : "text-muted hover:text-fg")}>{CONSENT_TEXT[v]}</button>)}</div>
            </li>))}
          </ul>
        </Panel>
        <Panel title="Documented accommodation" icon={<Lock />}>
          {s.accommodation ? (
            <div className="space-y-2 text-[13px]">
              <p><Masked value={s.accommodation.documented} what="Accommodation record" /></p>
              <ul className="space-y-1">{s.accommodation.recommendations.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-cb-impact" />{r}</li>)}</ul>
              <p className="text-[12px] text-subtle">{s.accommodation.source}. Used only to adapt access, never to infer ability.</p>
            </div>
          ) : <p className="text-[13px] text-muted">None documented.</p>}
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Attendance" icon={<UserCheck />}>
          <p className="text-[26px] font-semibold tabular">{a.attended}/{a.total}<span className="ms-2 text-[14px] text-muted">{a.rate ?? "—"}%</span></p>
          <p className="text-[12px] text-muted">{a.byMonth.map((m) => `${monthName(m.month)}: ${m.attended}/${m.total}`).join(" · ") || "No sessions recorded yet"}</p>
          <div className="mt-2 flex flex-wrap gap-1">{a.history.map((h) => <span key={h.session.id} title={`${h.session.date}: ${h.mark === "P" ? "present" : "absent"}`} className={cn("flex size-6 items-center justify-center rounded text-[10px] font-bold", h.mark === "P" ? "bg-cb-mint text-cb-deep" : "bg-red-100 text-red-700")}>{h.mark}</span>)}</div>
        </Panel>
        <Panel title="Learning progress" icon={<BookOpen />}>
          <dl className="grid grid-cols-[140px_1fr] gap-y-1.5 text-[14px]"><dt className="text-muted">Pre-assessment</dt><dd className="tabular">{pre !== null ? `${pre}%` : "Not taken"}</dd><dt className="text-muted">Post-assessment</dt><dd className="text-muted">End of Stage 1</dd><dt className="text-muted">Sessions attended</dt><dd className="tabular">{a.attended}</dd><dt className="text-muted">Lessons completed</dt><dd className="tabular">{done}/{lessons.length}</dd></dl>
        </Panel>
        <Panel title="Support & follow-up" icon={<MessagesSquare />}>
          {fus.map((f) => <Link key={f.id} to={`/programme/follow-ups?id=${f.id}`} className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2 text-[13px] hover:bg-canvas/70"><span>Attendance follow-up · {f.absences} absences</span><Pill tone={FU_TONE[f.status]}>{FOLLOWUP_LABEL[f.status]}</Pill></Link>)}
          <ul className="space-y-1.5">{s.supportRecords.map((r) => <li key={r.id} className="text-[13px]"><span className="text-muted">{fmtDate(r.date, lang)} · {r.by}:</span> {r.text}</li>)}</ul>
          {!fus.length && !s.supportRecords.length && <p className="text-[13px] text-muted">No support records.</p>}
          <div className="mt-2 flex gap-2"><Input value={support} onChange={(e) => setSupport(e.target.value)} placeholder="Add a support record" /><Button size="sm" aria-label="Add support record" disabled={!support.trim()} onClick={() => { upUpdate((dd) => { dd.students.find((x) => x.id === s.id)!.supportRecords.push({ id: newId("sr"), date: TODAY, by: PM_NAME, text: support.trim() }); }); setSupport(""); notify("Support record added"); }}><Plus /></Button></div>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Curriculum delivery: lesson delivery, official schedule, training, teacher support */

type DeliveryTab = "lessons" | "schedule" | "training" | "support";
export function ProgrammeDelivery() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as DeliveryTab) ?? "lessons";
  return (
    <div>
      <PageTitle title="Curriculum delivery" sub="What was planned, and what happened in every class." />
      <TabStrip value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} tabs={[{ value: "lessons", label: "Lesson delivery" }, { value: "schedule", label: "Official schedule" }, { value: "training", label: "Teacher training" }, { value: "support", label: "Check-ins & observations" }]} />
      {tab === "lessons" && <ProgrammeImplementation embedded />}
      {tab === "schedule" && <ScheduleManager embedded />}
      {tab === "training" && <ProgrammeTraining embedded />}
      {tab === "support" && <ProgrammeSupport embedded />}
    </div>
  );
}

/* ================================================================== */
/* Attendance: rule settings, rates by project / school / class / month */

export function ProgrammeAttendanceOverview() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [project, setProject] = React.useState("all");
  const schools = d.schools.filter((s) => project === "all" || s.projectId === project);
  const classes = d.classes.filter((c) => schools.some((s) => s.id === c.schoolId));
  const ses = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
  const months = [...new Set(ses.filter((s) => s.attendance).map((s) => s.date.slice(0, 7)))].sort();
  const missing = ses.filter((s) => s.status === "delivered" && !s.attendance);
  const atThreshold = classes.flatMap((c) => c.studentIds).map((id) => ({ s: lk.student(id)!, a: studentAttendance(d, id) })).filter((x) => x.s && x.a.missed >= d.settings.absenceThreshold).sort((a, b) => b.a.missed - a.a.missed);
  return (
    <div>
      <PageTitle title="Attendance" sub="Present / absent records from every session. Repeated absences start a follow-up with the teacher. They never label a student."
        actions={<FilterSelect label="Project" value={project} onChange={setProject} options={[{ value: "all", label: "All projects" }, ...d.projects.map((p) => ({ value: p.id, label: p.name }))]} />} />
      <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_1fr_1.3fr]">
        <Figure label="Overall attendance" value={`${attendanceRate(ses) ?? "—"}%`} sub={`${ses.filter((s) => s.attendance).length} recorded sessions`} />
        <Figure label="Sessions without attendance" value={missing.length} tone={missing.length ? "warn" : undefined} sub={missing.map((s) => `${lk.classLabel(s.classId)}, ${fmtDate(s.date, lang)}`).join("; ") || "All recorded"} />
        <Panel title="Follow-up rule" icon={<UserCheck />}>
          <div className="flex flex-wrap items-center gap-2 text-[14px]">Ask the teacher when absences reach
            <Seg value={String(d.settings.absenceThreshold)} onChange={(v) => { upUpdate((dd) => { dd.settings.absenceThreshold = Number(v); }); notify("Threshold updated", "Applies to new follow-ups."); }} options={[{ value: "2", label: "2" }, { value: "3", label: "3" }]} />
            <Button size="sm" variant="secondary" onClick={() => { let n = 0; upUpdate((dd) => { n = raiseFollowUps(dd, TODAY).length; }); notify(n ? `${n} follow-up request(s) sent to teachers` : "No new follow-ups needed", undefined, "info"); }}>Apply rule now</Button>
          </div>
          <p className="mt-2 text-[12px] text-muted">The platform asks the teacher for context. You review the answer and decide. Nothing changes a student’s status automatically.</p>
        </Panel>
      </div>
      <Panel title="By school and class" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="bg-canvas text-muted"><tr><th className="px-4 py-2 text-start font-medium">Class</th><th className="px-4 py-2 text-start font-medium">Overall</th>{months.map((m) => <th key={m} className="px-4 py-2 text-start font-medium">{monthName(m)}</th>)}<th className="px-4 py-2 text-start font-medium">At threshold</th></tr></thead>
            <tbody className="divide-y divide-line">{classes.map((c) => { const a = classAttendance(d, c.id); const n = c.studentIds.filter((id) => studentAttendance(d, id).missed >= d.settings.absenceThreshold).length; return <tr key={c.id}><td className="px-4 py-2"><Link to={`/programme/schools/${c.schoolId}`} className="hover:underline">{lk.classLabel(c.id)}</Link></td><td className="px-4 py-2">{a.rate !== null ? <div className="flex items-center gap-2"><Meter value={a.rate} className="w-20" />{a.rate}%</div> : <span className="text-muted">Not started</span>}</td>{months.map((m) => { const r = a.byMonth.find((x) => x.month === m); return <td key={m} className="px-4 py-2 tabular">{r ? `${r.rate}%` : "—"}</td>; })}<td className="px-4 py-2">{n || <span className="text-subtle">0</span>}</td></tr>; })}</tbody>
          </table>
        </div>
      </Panel>
      <Panel className="mt-4" title={`Students with ${d.settings.absenceThreshold} or more absences`} sub="For follow-up only: the reason is asked, not assumed." bodyClass="p-0">
        {atThreshold.length ? <ul className="divide-y divide-line">{atThreshold.slice(0, 15).map(({ s, a }) => { const f = d.attendanceFollowUps.filter((x) => x.studentId === s.id).at(-1); return <li key={s.id} className="flex flex-wrap items-center gap-2 px-4 py-2 text-[13px]"><span className="font-mono text-[12px] text-muted">{s.code}</span><Link to={`/programme/people/students/${s.id}`} className="font-medium hover:underline">{s.name}</Link><span className="text-muted">{lk.classLabel(s.classId)}</span><span className="ms-auto tabular">{a.missed} absences</span>{f ? <Link to={`/programme/follow-ups?id=${f.id}`}><Pill tone={FU_TONE[f.status]}>{FOLLOWUP_LABEL[f.status]}</Pill></Link> : <Pill>No follow-up yet</Pill>}</li>; })}</ul> : <div className="p-5"><Empty>No student has reached the threshold.</Empty></div>}
      </Panel>
    </div>
  );
}

/* ================================================================== */
/* Follow-ups: Pending teacher response → Teacher responded → Under review → Resolved / Further follow-up */

export function ProgrammeFollowUps() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [params] = useSearchParams();
  const [status, setStatus] = React.useState<FollowUpStatus | "all">("all");
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<string | null>(params.get("id"));
  const [note, setNote] = React.useState("");
  const rank = (s: FollowUpStatus) => ({ teacher_responded: 0, further_follow_up: 1, under_review: 2, pending_teacher: 3, resolved: 4 })[s];
  const list = d.attendanceFollowUps
    .filter((f) => (status === "all" || f.status === status) && matches(q, lk.student(f.studentId)?.name, lk.student(f.studentId)?.code, lk.classLabel(f.classId)))
    .sort((a, b) => rank(a.status) - rank(b.status) || b.raisedAt.localeCompare(a.raisedAt));
  const f = d.attendanceFollowUps.find((x) => x.id === sel) ?? list[0];
  const act = (next: FollowUpStatus, text: string) => {
    if (!f) return;
    upUpdate((dd) => { const x = dd.attendanceFollowUps.find((y) => y.id === f.id)!; x.status = next; x.history.push({ at: TODAY, by: PM_NAME, text, status: next }); });
    setNote(""); notify(FOLLOWUP_LABEL[next], next === "further_follow_up" ? "The teacher is asked again." : undefined);
  };
  const count = (s: FollowUpStatus) => d.attendanceFollowUps.filter((x) => x.status === s).length;
  return (
    <div>
      <PageTitle title="Follow-ups" sub={`Raised when a student reaches ${d.settings.absenceThreshold} absences. The teacher explains, then you review and decide.`} actions={<Button variant="secondary" asChild><Link to="/programme/attendance">Rule & attendance</Link></Button>} />
      <TabStrip value={status} onChange={setStatus} tabs={[{ value: "all" as const, label: "All", count: d.attendanceFollowUps.length }, ...(Object.keys(FOLLOWUP_LABEL) as FollowUpStatus[]).map((k) => ({ value: k, label: FOLLOWUP_LABEL[k], count: count(k) }))]} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SearchInput value={q} onChange={setQ} placeholder="Search student, ID or class" className="mb-2" />
          <Panel bodyClass="p-0">
            {list.length ? <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">{list.map((x) => { const st = lk.student(x.studentId); return <li key={x.id}><button onClick={() => setSel(x.id)} className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-start hover:bg-canvas", f?.id === x.id && "bg-cb-mint/30")}><span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{st?.name} <span className="font-mono text-[11px] text-muted">{st?.code}</span></span><span className="block truncate text-[12px] text-muted">{lk.classLabel(x.classId)} · {x.absences} absences · raised {fmtDate(x.raisedAt, lang)}</span></span><Pill tone={FU_TONE[x.status]}>{FOLLOWUP_LABEL[x.status]}</Pill></button></li>; })}</ul> : <div className="p-5"><Empty>No follow-ups in this view.</Empty></div>}
          </Panel>
        </div>
        {f ? <FollowUpDetail f={f} note={note} setNote={setNote} act={act} /> : <Empty>Select a follow-up.</Empty>}
      </div>
    </div>
  );
}

function FollowUpDetail({ f, note, setNote, act }: { f: AttendanceFollowUp; note: string; setNote: (s: string) => void; act: (s: FollowUpStatus, t: string) => void }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const st = lk.student(f.studentId);
  const c = lk.klass(f.classId);
  if (!st || !c) return <Empty>Record not found.</Empty>;
  const sessions = d.sessions.filter((s) => f.sessionIds.includes(s.id));
  return (
    <Panel title={<Link to={`/programme/people/students/${st.id}`} className="hover:underline">{st.name}</Link>} sub={`${st.code} · ${lk.classLabel(c.id)} · teacher ${lk.teacher(c.teacherId)?.name}`} action={<Pill tone={FU_TONE[f.status]}>{FOLLOWUP_LABEL[f.status]}</Pill>}>
      <p className="text-[13px] text-muted">Absent on: {sessions.map((s) => `${fmtDate(s.date, lang)} (${lessonLabel(lk.lesson(s.lessonId), s.sessionNo)})`).join("; ")}</p>
      {f.teacherResponse && <div className="mt-3 rounded-lg bg-canvas p-3 text-[14px]"><p className="kicker text-muted">Teacher’s response</p><p className="mt-1">{f.teacherResponse}</p></div>}
      <ol className="relative mt-4 space-y-3 border-s border-line ps-4">
        {f.history.map((h, i) => <li key={i} className="relative"><span className="absolute -start-[21px] top-1.5 size-2.5 rounded-full bg-cb-green ring-4 ring-white" /><p className="flex flex-wrap items-center gap-1 text-[12px] text-muted">{fmtDate(h.at, lang)} · {h.by} · <Pill tone={FU_TONE[h.status]}>{FOLLOWUP_LABEL[h.status]}</Pill></p><p className="mt-0.5 text-[14px]">{h.text}</p></li>)}
      </ol>
      {f.status !== "resolved" && (
        <div className="mt-4 space-y-2 border-t border-line pt-4">
          <Field label="Note (optional)"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you decided or asked" /></Field>
          <div className="flex flex-wrap gap-2">
            {f.status === "pending_teacher" && <Button size="sm" variant="secondary" onClick={() => act("pending_teacher", note.trim() || "Reminder sent to the teacher.")}>Send reminder</Button>}
            {(f.status === "teacher_responded" || f.status === "further_follow_up") && <Button size="sm" variant="secondary" onClick={() => act("under_review", note.trim() || "Under review.")}>Start review</Button>}
            <Button size="sm" onClick={() => act("resolved", note.trim() || "Reviewed. No further action.")}><Check />Resolve</Button>
            <Button size="sm" variant="ghost" onClick={() => act("further_follow_up", note.trim() || "Needs further follow-up with the teacher.")}>Needs further follow-up</Button>
          </div>
          <p className="text-[12px] text-muted">Resolving closes the request. It does not change the student’s record or status.</p>
        </div>
      )}
    </Panel>
  );
}

/* ================================================================== */
/* Assessments (PM view of approved results) */

export function ProgrammeAssessments() {
  const d = useUpData();
  const lk = useUpLookup();
  const [project, setProject] = React.useState("all");
  const schools = d.schools.filter((s) => project === "all" || s.projectId === project);
  const classes = d.classes.filter((c) => schools.some((s) => s.id === c.schoolId));
  // Each class answers its own grade's assessment: counted per class, then added up.
  const subs = classes.map((c) => ({ c, pre: submissionsOf(d, c, "pre"), post: assessmentFor(d, c, "post") }));
  const res = subs.flatMap((s) => s.pre.results);
  const done = subs.reduce((n, s) => n + s.pre.done, 0);
  const total = subs.reduce((n, s) => n + s.pre.total, 0);
  const grades = [...new Set(classes.map((c) => c.grade))].sort();
  const postReady = grades.filter((g) => d.assessments.some((a) => a.kind === "post" && a.grade === g && a.status === "approved"));
  return (
    <div>
      <PageTitle title={tt("Assessments")} sub={tt("Pre- and post-assessments, one for each grade, written by the Curriculum Manager. Results are indicators of learning, not grades.")} actions={<FilterSelect label={tt("Project")} value={project} onChange={setProject} options={[{ value: "all", label: tt("All projects") }, ...d.projects.map((p) => ({ value: p.id, label: p.name }))]} />} />
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <Figure label={tt("Pre-assessment done")} value={`${done}/${total}`} sub={tt("Average {p}% · {n} classes", { p: averageOf(res) ?? "—", n: classes.length })} />
        <Figure label={tt("Post-assessment ready")} value={tt("{n}/{total} grades", { n: postReady.length, total: grades.length })} sub={postReady.length < grades.length ? tt("Still a draft with the Curriculum Manager") : tt("Approved for the end of Stage 1")} />
        <Figure label={tt("Students not yet assessed")} value={total - done} sub={tt("Classes not started, or absent that day")} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Panel title={tt("By idea (pre-assessment)")} sub={tt("Lowest first, all grades")}><ConceptBars rows={masteryOf(d, res)} /></Panel>
        <Panel title={tt("By class")} bodyClass="p-0">
          <table className="w-full text-[13px]"><thead className="bg-canvas text-muted"><tr><th className="px-4 py-2 text-start font-medium">{tt("Class")}</th><th className="px-4 py-2 text-start font-medium">{tt("Pre-assessment")}</th><th className="px-4 py-2 text-start font-medium">{tt("Average")}</th><th className="px-4 py-2 text-start font-medium">{tt("Post")}</th></tr></thead>
            <tbody className="divide-y divide-line">{subs.map(({ c, pre, post }) => (
              <tr key={c.id}>
                <td className="px-4 py-2"><Link to={`/programme/progress?school=${c.schoolId}`} className="hover:underline">{lk.classLabel(c.id)}</Link></td>
                <td className="whitespace-nowrap px-4 py-2"><span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", pre.total && pre.done === pre.total ? "bg-emerald-100 text-emerald-900" : pre.done ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700")}>{pre.done}/{pre.total}</span>{pre.open && <span className="ms-1.5 text-[11.5px] text-sky-800">{tt("open now")}</span>}</td>
                <td className="px-4 py-2 tabular">{pre.average ?? "—"}{pre.average !== null && "%"}</td>
                <td className="px-4 py-2 text-[12px] text-muted">{post ? (post.status === "approved" ? tt("Ready") : tt("Draft")) : tt("Missing")}</td>
              </tr>
            ))}</tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Overview: monitoring by project */

export function ProjectMonitor() {
  const d = useUpData();
  const lk = useUpLookup();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {d.projects.map((p) => {
        const classes = d.classes.filter((c) => p.schoolIds.includes(c.schoolId));
        const ses = d.sessions.filter((s) => classes.some((c) => c.id === s.classId));
        const due = ses.filter((s) => s.date < TODAY && s.status !== "rescheduled");
        const del = due.filter((s) => s.status === "delivered").length;
        const teachers = [...new Set(classes.map((c) => c.teacherId))];
        const trainingIncomplete = teachers.filter((t) => trainingHours(d, t).missed > 0);
        const noObs = teachers.filter((t) => !d.observations.some((o) => o.teacherId === t && o.status === "shared"));
        const fuOpen = d.attendanceFollowUps.filter((f) => classes.some((c) => c.id === f.classId) && f.status !== "resolved").length;
        const issues = p.schoolIds.flatMap((s) => lk.school(s)?.issues.filter((i) => i.status === "open") ?? []);
        const rows: [string, string, boolean, string][] = [
          [tt("Sessions delivered to date"), `${del}/${due.length}`, del < due.length, "/programme/delivery"],
          [tt("Training incomplete"), trainingIncomplete.map((t) => lk.teacher(t)?.name).join(", ") || tt("None"), trainingIncomplete.length > 0, "/programme/delivery?tab=training"],
          [tt("Teachers without a shared observation"), noObs.length ? `${noObs.length}` : tt("None"), noObs.length > 0, "/programme/delivery?tab=support"],
          [tt("Attendance"), tt("{p}% · {n} follow-ups open", { p: attendanceRate(ses) ?? "—", n: fuOpen }), fuOpen > 0, "/programme/follow-ups"],
          [tt("Open school concerns"), `${issues.length}`, issues.length > 0, p.schoolIds[0] ? `/programme/schools/${p.schoolIds[0]}` : "/programme/schools"],
        ];
        return (
          <Panel key={p.id} title={<Link to={`/programme/projects/${p.id}`} className="hover:underline">{p.name}</Link>} sub={`${lk.donor(p.donorId)?.name} · ${p.schoolIds.length === 1 ? tt("1 school") : tt("{n} schools", { n: p.schoolIds.length })} · ${tt(p.status)}`} icon={<FolderKanban />} bodyClass="p-0">
            <ul className="divide-y divide-line">{rows.map(([k, v, warn, to]) => <li key={k}><Link to={to} className="flex items-center justify-between gap-3 px-5 py-2 text-[13px] hover:bg-canvas"><span className="text-muted">{k}</span><span className={cn("text-end tabular", warn && "font-medium text-amber-800")}>{v}</span></Link></li>)}</ul>
          </Panel>
        );
      })}
    </div>
  );
}

/** PM home: programme overview, then monitoring by project. */
export function PMOverview() {
  return (
    <div>
      <ProgrammeHome />
      <h2 className="mb-3 mt-8 text-[18px] font-semibold">Projects</h2>
      <ProjectMonitor />
    </div>
  );
}

/** Reports: the programme report and the project assistant (drafts only). */
export function ProgrammeReportsHub() {
  const d = useUpData();
  const [tab, setTab] = React.useState<"report" | "assistant">("report");
  const [projectId, setProjectId] = React.useState(d.projects[0]?.id ?? "");
  return (
    <div>
      <PageTitle title="Reports" sub="Planned vs. happened vs. needs attention, ready to share with partners. Drafts are never sent automatically." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "report", label: "Programme report" }, { value: "assistant", label: <span className="flex items-center gap-1"><Sparkles className="size-3.5" />Project assistant</span> }]} />
      {tab === "report" && <ProgrammeReports embedded />}
      {tab === "assistant" && (
        <>
          <div className="mb-3"><FilterSelect label="Project" value={projectId} onChange={setProjectId} options={d.projects.map((p) => ({ value: p.id, label: p.name }))} /></div>
          <PMAssistant key={projectId} projectId={projectId} />
        </>
      )}
    </div>
  );
}
