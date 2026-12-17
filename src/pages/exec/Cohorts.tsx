/* Co-founder view of Future Builders: the cohort is the central entity. Its pathways, teams, client projects,
   attendance, mentorship, internships and results are grouped in one profile. Students are minors, so co-founders
   see aggregated, de-identified figures only: no names, no individual records. */
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { ArrowRight, Briefcase, CalendarDays, FileText, Lock, Rocket, ShieldCheck, Users } from "lucide-react";
import type { DemoData, FBCohort, Pathway } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { AIMenu } from "@/components/shell/AskPanel";
import { useData, useLookup } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { attendanceRate } from "@/lib/metrics";
import { cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { fmt, indicatorHealth, pctOf, projectState, riskLevel, riskOpen, riskScore } from "@/lib/exec";
import { Facts, HealthBadge, PROGRESS_TONE, StatusPill } from "./ui";
import { AskOwnerButton } from "./AskOwner";

const PATH: Record<Pathway, string> = { ai: "AI & machine learning", web: "Web development", ent: "Entrepreneurship" };
const PATHS: Pathway[] = ["ai", "web", "ent"];

/** Everything about one cohort, aggregated. */
function cohortSummary(d: DemoData, c: FBCohort) {
  const students = d.students.filter((s) => s.cohortId === c.id);
  const ids = new Set(students.map((s) => s.id));
  const active = students.filter((s) => s.status === "Active");
  const sessions = d.fbSessions.filter((s) => s.cohortId === c.id);
  const sids = new Set(sessions.map((s) => s.id));
  const regs = d.registers.filter((r) => r.kind === "fb" && sids.has(r.contextId));
  const att = regs.some((r) => r.status !== "missing") ? attendanceRate(regs) : undefined;
  const teams = d.teams.filter((t) => t.cohortId === c.id);
  const projects = teams.map((t) => ({ team: t, project: d.projects.find((p) => p.id === t.projectId) })).filter((x) => x.project);
  const placements = d.placements.filter((p) => ids.has(p.studentId));
  const mentoring = d.mentorSessions.filter((m) => ids.has(m.studentId));
  const portfolio = d.portfolio.filter((p) => ids.has(p.studentId));
  const pathways = PATHS.map((p) => {
    const st = active.filter((s) => s.pathway === p);
    const pr = regs.filter((r) => sessions.find((x) => x.id === r.contextId)?.pathway === p);
    return { p, students: st.length, teams: teams.filter((t) => t.pathway === p).length, att: pr.some((r) => r.status !== "missing") ? attendanceRate(pr) : undefined, trainer: d.staff.find((s) => c.trainerIds.includes(s.id) && s.title.toLowerCase().includes(p === "ai" ? "ai" : p === "web" ? "web" : "entrepreneur"))?.id };
  });
  const followUps = d.followUps.filter((f) => f.program === "FB" && f.status !== "Done" && (!f.studentId || ids.has(f.studentId)));
  return { c, students, active, sessions, regs, att, teams, projects, placements, mentoring, portfolio, pathways, followUps,
    pending: students.filter((s) => s.status === "Pending consent").length, graduated: students.filter((s) => s.status === "Graduated").length, withdrawn: students.filter((s) => s.status === "Withdrawn").length };
}

function Stat({ label, value, sub, bad, onClick }: { label: string; value: string; sub: string; bad?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} disabled={!onClick} className="rounded-xl border border-line bg-surface p-4 text-left shadow-card transition hover:border-brand-300 disabled:hover:border-line">
      <p className="text-[12.5px] text-muted">{label}</p>
      <p className={cn("mt-1 text-[22px] font-semibold tabular", bad && "text-red-700")}>{value}</p>
      <p className="mt-0.5 text-[12px] text-muted">{sub}</p>
    </button>
  );
}

/** Future Builders for co-founders: program results and the cohorts, each opening its own profile. */
export function ExecFBOverview() {
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators().filter((i) => i.program === "FB");
  const moved = (useLocation().state as { moved?: string } | null)?.moved;
  const clients = d.organizations.filter((o) => o.type === "Client");
  const hosts = d.organizations.filter((o) => o.type === "Internship host");
  const risks = d.risks.filter((r) => riskOpen(r) && (r.area === "Future Builders" || r.id === "rsk-3"));
  return (
    <Workspace area="fb" title="Future Builders" description="Youth pathways into work, study and enterprise. Open a cohort to see its pathways, teams, client projects, attendance, mentorship, internships and results in one place."
      meta={<Badge tone="outline"><Lock className="size-3" /> Students are minors: aggregated figures only</Badge>}
      aiActions={<AIMenu context="Future Builders" items={[{ label: "Summarise cohort progress", prompt: "Summarise cohort progress" }, { label: "Identify risks and opportunities", prompt: "What are our top risks and opportunities?" }]} />}>
      {moved && <Card className="flex items-start gap-2.5 border-brand-200 bg-brand-50/50 p-3 text-[13px]"><Rocket className="mt-0.5 size-4 shrink-0 text-brand-700" /><p><span className="font-medium">{moved} now live inside each cohort’s profile.</span> Open a cohort below. Individual student records stay with the Future Builders team.</p></Card>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {inds.map((i) => (
          <Link key={i.id} to={`/results/${i.id}`} className="rounded-xl border border-line bg-surface p-4 shadow-card hover:border-brand-300">
            <p className="text-[12.5px] leading-snug text-muted">{i.name}</p>
            <p className="mt-1 text-[20px] font-semibold tabular">{fmt(i.current, i.unit)} <span className="text-[13px] font-normal text-muted">of {fmt(i.target, i.unit)}</span></p>
            <Progress value={pctOf(i)} tone={PROGRESS_TONE[indicatorHealth(i)]} className="mt-2" />
            <div className="mt-2 flex items-center justify-between gap-2"><HealthBadge health={indicatorHealth(i)} /><span className="text-[11px] text-subtle">{i.code}{i.illustrative ? " · illustrative" : ""}</span></div>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Cohorts</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {d.fbCohorts.map((c) => { const x = cohortSummary(d, c); return (
            <Link key={c.id} to={`/future-builders/cohorts/${c.id}`} className="group block"><Card className="flex h-full flex-col p-4 transition group-hover:border-brand-300">
              <div className="flex items-start justify-between gap-2"><p className="font-semibold">{c.name}</p><StatusPill status={c.status === "Active" ? "In progress" : c.status === "Graduated" ? "Completed" : "Upcoming"} label={c.status} /></div>
              <p className="mt-0.5 text-[12.5px] text-muted">{formatDate(c.start, { month: "short", year: "numeric" })} – {formatDate(c.end, { month: "short", year: "numeric" })} · PO {L.person(c.poId)}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {(c.status === "Admissions" ? [["Applicants", d.applicants.length], ["Admitted", d.applicants.filter((a) => a.stage === "Admitted").length], ["In review", d.applicants.filter((a) => ["Screening", "Interview", "Decision"].includes(a.stage)).length]] : c.status === "Graduated" ? [["Graduates", x.graduated], ["Teams", x.teams.length], ["Placements", x.placements.filter((p) => ["Placed", "Completed"].includes(p.stage)).length]] : [["Active", x.active.length], ["Teams", x.teams.length], ["Attendance", x.att !== undefined ? `${x.att}%` : "—"]]).map(([k, v]) => <div key={k} className="rounded-md bg-canvas py-1.5"><dd className="text-[17px] font-semibold tabular">{v}</dd><dt className="text-[11px] text-muted">{k}</dt></div>)}
              </dl>
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-medium text-brand-700">Open cohort <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
            </Card></Link>
          ); })}
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card><CardHeader icon={<Briefcase />} title="Client partners" subtitle={`${clients.length} organizations`} /><CardBody className="space-y-1.5 text-[13px]">{clients.map((o) => { const p = d.projects.find((x) => x.clientId === o.id); return <p key={o.id} className="flex justify-between gap-2"><span>{o.name}</span><span className="text-muted">{p ? "Project in delivery" : "No current project"}</span></p>; })}</CardBody></Card>
        <Card><CardHeader icon={<ShieldCheck />} title="Internship hosts" subtitle="Placements need a passed safeguarding check" /><CardBody className="space-y-1.5 text-[13px]">{hosts.map((o) => <p key={o.id} className="flex items-center justify-between gap-2"><span>{o.name}</span><StatusPill status={o.safeguardingCheck === "Passed" ? "Done" : o.safeguardingCheck === "Pending" ? "Pending" : "Not started"} label={`Check: ${o.safeguardingCheck ?? "—"}`} /></p>)}</CardBody></Card>
        <Card><CardHeader title="Program risks" /><CardBody className="space-y-2">{risks.map((r) => <Link key={r.id} to={`/executive/risks?r=${r.id}`} className="block rounded-md border border-line p-2 text-[13px] hover:bg-canvas"><span className="font-medium">{r.title}</span><span className="block text-[12px] text-muted">{riskLevel(riskScore(r)).label} · {L.person(r.ownerId)}</span></Link>)}</CardBody></Card>
      </div>
    </Workspace>
  );
}

const TABS = [["overview", "Overview"], ["pathways", "Pathways & teams"], ["projects", "Projects & clients"], ["attendance", "Attendance"], ["support", "Mentorship & support"], ["internships", "Internships & partners"], ["results", "Results & outcomes"], ["docs", "Reports & documents"]] as const;
type Tab = (typeof TABS)[number][0];

export function ExecCohortProfile() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators().filter((i) => i.program === "FB");
  const [sp, setSp] = useSearchParams();
  const tab = (TABS.some(([k]) => k === sp.get("tab")) ? sp.get("tab") : "overview") as Tab;
  const go = (t: Tab) => setSp(t === "overview" ? {} : { tab: t }, { replace: true });
  const movedHere = (useLocation().state as { moved?: string } | null)?.moved;
  const c = d.fbCohorts.find((x) => x.id === id);
  if (!c) return <Workspace area="fb" title="Cohort not found" crumbs={[{ label: "Future Builders", to: "/future-builders" }]}><EmptyState title="Unknown cohort" action={<Button asChild size="sm"><Link to="/future-builders">All cohorts</Link></Button>} /></Workspace>;
  const x = cohortSummary(d, c);
  const orgProject = d.orgProjects.find((p) => p.id === "op-fbc");
  const upcoming = x.sessions.filter((s) => s.date >= DEMO_TODAY).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  const placed = x.placements.filter((p) => ["Placed", "Completed"].includes(p.stage)).length;
  const inPipeline = x.placements.length - placed;
  const openings = d.openings;
  const stages = ["Shortlisted", "Shared with host", "Interview", "Agreement", "Placed", "Completed"] as const;
  const consentOk = x.students.filter((s) => s.status !== "Pending consent").length;
  const docs = d.documents.filter((dd) => dd.context.includes(c.name.replace("Future Builders ", "FB ")) || dd.context.includes("Placement"));
  const evidence = d.evidence.filter((e) => e.program === "FB");
  const counts: Partial<Record<Tab, number>> = { pathways: x.teams.length, projects: x.projects.length, internships: x.placements.length, support: x.followUps.length };
  const admissions = c.status === "Admissions";
  const appStages = ["Applied", "Screening", "Interview", "Decision", "Admitted", "Waitlist", "Declined"] as const;
  return (
    <Workspace area="fb" hideSubnav title={c.name} crumbs={[{ label: "Future Builders", to: "/future-builders" }, { label: c.name }]}
      description={`${formatDate(c.start, { day: "numeric", month: "long", year: "numeric" })} – ${formatDate(c.end, { day: "numeric", month: "long", year: "numeric" })} · Project Officer ${L.person(c.poId)}`}
      meta={<><StatusPill status={c.status === "Active" ? "In progress" : c.status === "Graduated" ? "Completed" : "Upcoming"} label={c.status} /><Badge tone="outline"><Lock className="size-3" /> Aggregated, de-identified figures</Badge></>}
      actions={<AskOwnerButton topic={`${c.name}: cohort update`} ownerId="s-tarek" link={`/future-builders/cohorts/${c.id}`} question={`Could you share a short update on ${c.name}: progress, concerns and anything you need from leadership?`} label="Ask Tarek for an update" />}>
      {movedHere && <Card className="flex items-start gap-2.5 border-brand-200 bg-brand-50/50 p-3 text-[13px]"><Rocket className="mt-0.5 size-4 shrink-0 text-brand-700" /><p><span className="font-medium">{movedHere} for leadership are shown here, inside the cohort,</span> as aggregated figures. Individual student records stay with the Future Builders team.</p></Card>}
      <nav className="-mt-1 flex flex-wrap gap-x-1 border-b border-line" aria-label="Cohort sections">
        {TABS.map(([k, label]) => <button key={k} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined} className={cn("-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-[13.5px] font-medium", tab === k ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-fg")}>{label}{counts[k] !== undefined && <span className="rounded-full bg-canvas px-1.5 text-[11px] tabular text-muted">{counts[k]}</span>}</button>)}
      </nav>

      {tab === "overview" && (
        <div className="space-y-5">
          {admissions ? (
            <Card><CardHeader title="Admissions" subtitle="Applicants for this cohort, by stage (counts only)" /><CardBody>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">{appStages.map((st) => <div key={st} className="rounded-lg bg-canvas p-2 text-center"><p className="text-[18px] font-semibold tabular">{d.applicants.filter((a) => a.stage === st).length}</p><p className="text-[11px] text-muted">{st}</p></div>)}</div>
              <p className="mt-3 text-[12.5px] text-muted">Pathway preferences: {PATHS.map((p) => `${PATH[p]} ${d.applicants.filter((a) => a.pathwayPref === p).length}`).join(" · ")}. Admission decisions are made by the Future Builders team.</p>
            </CardBody></Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label={c.status === "Graduated" ? "Graduates" : "Active students"} value={String(c.status === "Graduated" ? x.graduated : x.active.length)} sub={`${x.pending} waiting for guardian consent · ${x.withdrawn} withdrawn`} onClick={() => go("pathways")} />
              <Stat label="Session attendance" value={x.att !== undefined ? `${x.att}%` : "—"} sub="Target 85% · submitted registers" bad={x.att !== undefined && x.att < 85} onClick={() => go("attendance")} />
              <Stat label="Teams & projects" value={`${x.teams.length} · ${x.projects.filter((p) => p.project!.kind === "client").length} client`} sub={`${x.projects.filter((p) => p.project!.milestones.some((m) => m.status === "Changes requested")).length} with changes requested`} onClick={() => go("projects")} />
              <Stat label="Internships" value={`${placed} placed`} sub={`${inPipeline} in the matching pipeline`} onClick={() => go("internships")} />
            </div>
          )}
          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              {!admissions && <Card><CardHeader title="Pathways at a glance" /><CardBody><ul className="grid gap-3 sm:grid-cols-3">{x.pathways.map((p) => <li key={p.p} className="rounded-lg border border-line p-3"><p className="text-[13.5px] font-semibold">{PATH[p.p]}</p><p className="mt-1 text-[12.5px] text-muted">{p.students} students · {p.teams} teams</p><p className={cn("mt-1 text-[18px] font-semibold tabular", p.att !== undefined && p.att < 85 && "text-red-700")}>{p.att !== undefined ? `${p.att}%` : "—"}</p><p className="text-[11.5px] text-muted">attendance</p></li>)}</ul></CardBody></Card>}
              <Card><CardHeader icon={<CalendarDays />} title="Coming up" subtitle="Next sessions and workshops" /><CardBody>{upcoming.length ? <ul className="divide-y divide-line">{upcoming.map((s) => <li key={s.id} className="flex items-center gap-3 py-2 text-[13px]"><span className="w-16 shrink-0 tabular text-muted">{formatDate(s.date)}</span><span className="flex-1">{s.title}<span className="block text-[12px] text-muted">{s.type}{s.pathway ? ` · ${PATH[s.pathway]}` : ""} · {L.person(s.leadId)}</span></span><span className="text-[12px] text-muted">{relativeDay(s.date)}</span></li>)}</ul> : <p className="text-[13px] text-muted">No upcoming sessions.</p>}</CardBody></Card>
            </div>
            <aside className="space-y-5">
              <Card><CardHeader title="Team" /><CardBody><Facts stack items={[["Program manager", L.person("s-tarek")], ["Project Officer", L.person(c.poId)], ["Trainers", c.trainerIds.map((t) => L.person(t)).join(", ") || "To be assigned"]]} /></CardBody></Card>
              {orgProject && !admissions && <Link to={`/executive/projects/${orgProject.id}`} className="block"><Card className="p-4 hover:border-brand-300"><p className="text-[12.5px] text-muted">Leadership project</p><p className="font-medium">{orgProject.name}</p><div className="mt-1"><StatusPill status={projectState(orgProject, d).health} /></div></Card></Link>}
              <p className="flex items-start gap-1.5 text-[12px] text-subtle"><Lock className="mt-0.5 size-3.5 shrink-0" />Students are minors. Co-founders see counts and averages only; names, guardians, portfolios and individual attendance stay with the Future Builders team.</p>
            </aside>
          </div>
        </div>
      )}

      {tab === "pathways" && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-3">{x.pathways.map((p) => (
            <Card key={p.p} className="p-4"><p className="font-semibold">{PATH[p.p]}</p><p className="mt-0.5 text-[12.5px] text-muted">Trainer {L.person(p.trainer)}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">{[["Students", p.students], ["Teams", p.teams], ["Attendance", p.att !== undefined ? `${p.att}%` : "—"]].map(([k, v]) => <div key={k} className="rounded-md bg-canvas py-1.5"><dd className="text-[16px] font-semibold tabular">{v}</dd><dt className="text-[11px] text-muted">{k}</dt></div>)}</dl>
            </Card>
          ))}</div>
          <Card><CardHeader icon={<Users />} title="Teams" subtitle="Team size only; members are not listed for leadership" /><CardBody>
            {x.teams.length ? <ul className="divide-y divide-line">{x.teams.map((t) => { const p = d.projects.find((y) => y.id === t.projectId); return <li key={t.id} className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]"><span className="min-w-0 flex-1"><span className="font-medium">{t.name}</span><span className="block text-[12px] text-muted">{PATH[t.pathway]} · {t.memberIds.length} students</span></span><span className="text-muted">{p?.title}</span>{p && <Badge tone={p.kind === "client" ? "info" : "outline"}>{p.kind === "client" ? "Client project" : "Team project"}</Badge>}</li>; })}</ul> : <EmptyState title="No teams yet" />}
          </CardBody></Card>
        </div>
      )}

      {tab === "projects" && (
        <div className="space-y-4">
          {x.projects.length === 0 && <EmptyState title="No projects for this cohort" />}
          {x.projects.map(({ team, project: p }) => { const client = d.organizations.find((o) => o.id === p!.clientId); const done = p!.milestones.filter((m) => m.status === "Approved").length; return (
            <Card key={p!.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{p!.title}</p><p className="text-[12.5px] text-muted">{client ? `Client: ${client.name} · ` : "Team project · "}{team.name} · {PATH[team.pathway]}</p></div><span className="text-[12px] tabular text-muted">{done}/{p!.milestones.length} milestones approved</span></div>
              <p className="mt-1 text-[13px] text-muted">{p!.summary}</p>
              <Progress value={(done / Math.max(1, p!.milestones.length)) * 100} className="mt-3" tone={p!.milestones.some((m) => m.status !== "Approved" && m.due < DEMO_TODAY) ? "warning" : "success"} />
              <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">{p!.milestones.map((m) => { const late = m.status !== "Approved" && m.due < DEMO_TODAY; return <li key={m.id} className="flex items-center justify-between gap-2 rounded-md border border-line px-2.5 py-1.5 text-[12.5px]"><span>{m.title} <span className="text-muted">· {formatDate(m.due)}</span></span><StatusPill status={m.status === "Approved" ? "Done" : late ? "Late" : m.status === "Changes requested" ? "At risk" : m.status === "Not started" ? "Not started" : "In progress"} label={late && m.status !== "Changes requested" ? "Late" : m.status} /></li>; })}</ol>
            </Card>
          ); })}
        </div>
      )}

      {tab === "attendance" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Overall attendance" value={x.att !== undefined ? `${x.att}%` : "—"} sub="Target 85%" bad={x.att !== undefined && x.att < 85} />
            <Stat label="Sessions held" value={String(x.sessions.filter((s) => s.date < DEMO_TODAY).length)} sub={`${x.sessions.filter((s) => s.date >= DEMO_TODAY).length} scheduled`} />
            <Stat label="Registers missing" value={String(x.regs.filter((r) => r.status === "missing" && r.date < DEMO_TODAY).length)} sub="Past sessions without a submitted register" />
          </div>
          <Card><CardHeader title="Attendance by pathway and session type" subtitle="Aggregated from submitted registers" /><CardBody>
            <ul className="space-y-3">{x.pathways.map((p) => <li key={p.p}><div className="flex justify-between text-[13px]"><span>{PATH[p.p]}</span><span className="tabular font-medium">{p.att !== undefined ? `${p.att}%` : "—"}</span></div><Progress value={p.att ?? 0} tone={p.att !== undefined && p.att < 85 ? "warning" : "success"} className="mt-1" /></li>)}</ul>
            <div className="mt-4 grid gap-2 sm:grid-cols-4">{(["Learning session", "Workshop", "Student meeting", "Mentor meeting"] as const).map((t) => { const ids = new Set(x.sessions.filter((s) => s.type === t).map((s) => s.id)); const rs = x.regs.filter((r) => ids.has(r.contextId)); return <div key={t} className="rounded-lg bg-canvas p-2.5 text-[12.5px]"><p className="text-muted">{t}</p><p className="text-[16px] font-semibold tabular">{rs.some((r) => r.status !== "missing") ? `${attendanceRate(rs)}%` : "—"}</p></div>; })}</div>
            <p className="mt-3 text-[12px] text-muted">{x.followUps.filter((f) => f.studentId).length} absence follow-up{x.followUps.filter((f) => f.studentId).length === 1 ? " is" : "s are"} open with the Project Officer.</p>
          </CardBody></Card>
        </div>
      )}

      {tab === "support" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHeader title="Mentorship" subtitle="Sessions logged with mentors (counts only)" /><CardBody>
            <p className="text-[24px] font-semibold tabular">{x.mentoring.length}</p><p className="text-[12.5px] text-muted">mentor sessions · {new Set(x.mentoring.map((m) => m.studentId)).size} students mentored · {x.active.filter((s) => s.mentorId).length} of {x.active.length} active students have a mentor</p>
            <ul className="mt-3 space-y-1 text-[13px]">{[...new Set(x.mentoring.map((m) => m.mentorId))].map((mid) => <li key={mid} className="flex justify-between"><span>{L.person(mid)}</span><span className="tabular text-muted">{x.mentoring.filter((m) => m.mentorId === mid).length} sessions</span></li>)}</ul>
          </CardBody></Card>
          <Card><CardHeader title="Support and follow-ups" subtitle="Open items with the Future Builders team" /><CardBody className="space-y-2 text-[13px]">
            {x.followUps.length ? x.followUps.map((f) => <div key={f.id} className="rounded-md border border-line p-2"><p className="font-medium">{f.studentId ? f.title.replace(/:.*$/, "") + " (1 student)" : f.title}</p><p className="text-[12px] text-muted">{L.person(f.ownerId)} · due {relativeDay(f.due)}</p></div>) : <p className="text-muted">Nothing open.</p>}
            <p className="text-[12px] text-muted">Guardian consent: {consentOk} of {x.students.length} students cleared. Student accounts stay inactive until consent is given.</p>
          </CardBody></Card>
        </div>
      )}

      {tab === "internships" && (
        <div className="space-y-5">
          <Card><CardHeader title="Placement pipeline" subtitle="Students at each stage (counts only)" /><CardBody>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{stages.map((st) => <div key={st} className="rounded-lg bg-canvas p-2 text-center"><p className="text-[18px] font-semibold tabular">{x.placements.filter((p) => p.stage === st).length}</p><p className="text-[11px] text-muted">{st}</p></div>)}</div>
            <p className="mt-3 text-[12.5px] text-muted">FB-03 target: 12 placements this academic year. {inds.find((i) => i.id === "ind-fb-intern") && `Currently ${inds.find((i) => i.id === "ind-fb-intern")!.current}.`}</p>
          </CardBody></Card>
          <Card><CardHeader title="Host partners and openings" subtitle="No placement can start until the host’s safeguarding check has passed" /><CardBody>
            <div className="-mx-5 overflow-x-auto"><table className="w-full min-w-[560px] text-[13px]"><thead><tr className="border-y border-line bg-canvas/60 text-left text-[12px] text-muted"><th className="px-5 py-2 font-medium">Host</th><th className="px-5 py-2 font-medium">Opening</th><th className="px-5 py-2 font-medium">Seats</th><th className="px-5 py-2 font-medium">Status</th><th className="px-5 py-2 font-medium">Safeguarding check</th></tr></thead>
              <tbody>{openings.map((o) => { const h = d.organizations.find((y) => y.id === o.hostId); return <tr key={o.id} className="border-b border-line last:border-0"><td className="px-5 py-2 font-medium">{h?.name}</td><td className="px-5 py-2">{o.title} <span className="text-muted">· {PATH[o.pathway]}</span></td><td className="px-5 py-2 tabular">{o.seats}</td><td className="px-5 py-2"><StatusPill status={o.status === "Filled" ? "Done" : "Open"} label={o.status} /></td><td className="px-5 py-2"><StatusPill status={h?.safeguardingCheck === "Passed" ? "Done" : h?.safeguardingCheck === "Pending" ? "Pending" : "Not started"} label={h?.safeguardingCheck ?? "—"} /></td></tr>; })}</tbody></table></div>
          </CardBody></Card>
        </div>
      )}

      {tab === "results" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{inds.map((i) => <Link key={i.id} to={`/results/${i.id}`} className="rounded-xl border border-line bg-surface p-4 shadow-card hover:border-brand-300"><p className="text-[12.5px] text-muted">{i.name}</p><p className="mt-1 text-[20px] font-semibold tabular">{fmt(i.current, i.unit)} <span className="text-[13px] font-normal text-muted">/ {fmt(i.target, i.unit)}</span></p><div className="mt-2"><HealthBadge health={indicatorHealth(i)} /></div></Link>)}</div>
          <Card><CardHeader title="Learning outcomes" subtitle="Cohort averages" /><CardBody className="grid gap-3 sm:grid-cols-3 text-[13px]">
            <div className="rounded-lg bg-canvas p-3"><p className="text-muted">Average career readiness</p><p className="text-[20px] font-semibold tabular">{x.active.length ? Math.round(x.active.reduce((a, s) => a + s.readiness, 0) / x.active.length) : "—"}%</p></div>
            <div className="rounded-lg bg-canvas p-3"><p className="text-muted">Portfolio items</p><p className="text-[20px] font-semibold tabular">{x.portfolio.length}</p><p className="text-[12px] text-muted">{x.portfolio.filter((p) => p.endorsed).length} endorsed by trainers</p></div>
            <div className="rounded-lg bg-canvas p-3"><p className="text-muted">Graduates in work, study or training</p><p className="text-[20px] font-semibold tabular">{inds.find((i) => i.id === "ind-fb-grad")?.current}%</p><p className="text-[12px] text-muted">FB-05 · illustrative survey figure</p></div>
          </CardBody></Card>
        </div>
      )}

      {tab === "docs" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHeader icon={<FileText />} title="Documents" /><CardBody className="space-y-2">{docs.length ? docs.map((dd) => <div key={dd.id} className="flex items-center gap-3 rounded-lg border border-line p-3 text-[13px]"><FileText className="size-4 text-muted" /><span className="flex-1"><span className="block font-medium">{dd.title}</span><span className="text-[12px] text-muted">{dd.type} · {dd.access}</span></span><span className="text-[12px] text-muted">{formatDate(dd.updatedAt)}</span></div>) : <p className="text-[13px] text-muted">No documents linked to this cohort.</p>}<Link to="/future-builders/reports" className="inline-flex items-center gap-1 text-[13px] text-brand-700 hover:underline">Future Builders reports <ArrowRight className="size-3" /></Link></CardBody></Card>
          <Card><CardHeader title="Evidence and stories" subtitle="Consented items only are used in reports" /><CardBody className="space-y-2 text-[13px]">{evidence.map((e) => <Link key={e.id} to="/results/evidence" className="flex items-center justify-between gap-2 rounded-md border border-line p-2 hover:bg-canvas"><span>{e.title}</span><StatusPill status={e.consent === "Consented" ? "Done" : "Pending"} label={e.consent} /></Link>)}</CardBody></Card>
        </div>
      )}
    </Workspace>
  );
}

