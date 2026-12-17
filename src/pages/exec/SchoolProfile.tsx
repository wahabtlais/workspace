/* Co-founder school profile: the school is the entry point. Everything about it (classes, Teaching Fellows, trainers,
   attendance, visits, follow-ups, field activities, results, documents) is grouped here, in aggregated form only. */
import { Link, useParams, useSearchParams } from "react-router";
import { CalendarDays, ExternalLink, FileText, Lock, MapPin, Sparkles, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { PupilAttendancePanel } from "@/pages/su/PupilAttendancePanel";
import { useData, useLookup } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { attendanceRate, registerCompletion, sessionProgress } from "@/lib/metrics";
import { cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { riskLevel, riskScore, schoolSummaries } from "@/lib/exec";
import { AgentRunner, Facts, HealthBadge, StatusPill } from "./ui";
import { AskOwnerButton } from "./AskOwner";
import { adminSummary } from "@/ai/learning";

const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri"];
const TABS = [
  ["overview", "Overview"], ["classes", "Classes & rosters"], ["tfs", "Teaching Fellows"], ["team", "Trainers & assignments"], ["attendance", "Attendance"],
  ["visits", "Visits & observations"], ["followups", "Follow-ups & coaching"], ["field", "Field activities"], ["results", "Performance & results"], ["docs", "Reports & documents"],
] as const;
type Tab = (typeof TABS)[number][0];

function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <EmptyState title={empty} />;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px]">
        <thead><tr className="border-y border-line bg-canvas/60 text-left text-[12px] text-muted">{head.map((h) => <th key={h} className="px-5 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0 hover:bg-canvas/50">{r.map((c, j) => <td key={j} className="px-5 py-2.5 align-top">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Stat({ label, value, sub, bad, onClick }: { label: string; value: string; sub: string; bad?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="rounded-xl border border-line bg-surface p-4 text-left shadow-card transition hover:border-brand-300 disabled:hover:border-line" disabled={!onClick}>
      <p className="text-[12.5px] text-muted">{label}</p>
      <p className={cn("mt-1 text-[22px] font-semibold tabular", bad && "text-red-700")}>{value}</p>
      <p className="mt-0.5 text-[12px] text-muted">{sub}</p>
    </button>
  );
}

export function ExecSchoolProfile() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators();
  const [sp, setSp] = useSearchParams();
  const tab = (TABS.some(([k]) => k === sp.get("tab")) ? sp.get("tab") : "overview") as Tab;
  const go = (t: Tab) => setSp(t === "overview" ? {} : { tab: t }, { replace: true });
  const r = schoolSummaries(d).find((x) => x.s.id === id);
  if (!r) return <Workspace area="su" title="School not found" crumbs={[{ label: "School Upskilling", to: "/school-upskilling" }, { label: "Schools", to: "/school-upskilling/schools" }]}><EmptyState title="Unknown school" action={<Button asChild size="sm"><Link to="/school-upskilling/schools">All schools</Link></Button>} /></Workspace>;
  const { s } = r;
  const regs = d.registers.filter((g) => g.kind === "pupil" && r.classes.some((c) => c.id === g.contextId));
  const sessions = d.assessmentSessions.filter((x) => x.schoolId === s.id);
  const results = d.pupilResults.filter((x) => x.schoolId === s.id && x.academicYear === "2025–26");
  const observations = r.visits.filter((v) => v.purpose === "Classroom observation" || v.score !== undefined);
  const coaching = r.visits.filter((v) => v.purpose === "Coaching check-in");
  const field = r.visits.filter((v) => v.purpose === "School meeting" || v.purpose === "Equipment check");
  const events = d.events.filter((e) => e.related?.kind === "school" && e.related.id === s.id);
  const allFollowUps = d.followUps.filter((f) => f.schoolId === s.id).sort((a, b) => a.due.localeCompare(b.due));
  const docs = d.documents.filter((x) => x.context.includes(s.name.split(" ")[0]));
  const evidence = d.evidence.filter((e) => e.excerpt.includes(s.name.split(" ")[0]) || e.title.includes(s.name.split(" ")[0]));
  const asks = d.infoRequests.filter((q) => q.related?.kind === "school" && q.related.id === s.id);
  const reports = r.visits.filter((v) => v.status === "Report drafted" || v.status === "Report approved");
  const orgAtt = inds.find((i) => i.id === "ind-su-att")?.current;
  const orgGain = inds.find((i) => i.id === "ind-su-gain")?.current;
  const peerObs = schoolSummaries(d).filter((x) => x.obs !== undefined);
  const orgObs = peerObs.length ? Math.round((peerObs.reduce((a, x) => a + x.obs!, 0) / peerObs.length) * 10) / 10 : undefined;
  const poSchools = d.schools.filter((x) => x.poId === s.poId).length;
  const trSchools = d.schools.filter((x) => x.trainerId === s.trainerId).length;
  const recent = [
    ...r.visits.filter((v) => v.date <= DEMO_TODAY && v.status !== "Planned").map((v) => ({ at: v.date, text: `${v.purpose} by ${L.person(v.officerId)}${v.score !== undefined ? ` · score ${v.score}` : ""}`, tab: "visits" as Tab })),
    ...allFollowUps.map((f) => ({ at: f.createdAt, text: `Follow-up opened: ${f.title}`, tab: "followups" as Tab })),
    ...asks.map((q) => ({ at: q.createdAt, text: `${L.person(q.fromId)} asked ${L.person(q.toId)}: ${q.topic}`, tab: "followups" as Tab })),
    ...events.map((e) => ({ at: e.date, text: e.title, tab: "field" as Tab })),
  ].filter((x) => x.at <= DEMO_TODAY).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const counts: Partial<Record<Tab, number>> = { classes: r.classes.length, tfs: r.tfs.length, visits: observations.length, followups: r.followUps.length, field: field.length + events.length, docs: docs.length + reports.length + evidence.length };
  const tfClasses = (tfId: string) => r.classes.filter((c) => c.teacherId === tfId);

  return (
    <Workspace area="su" hideSubnav title={s.name}
      crumbs={[{ label: "School Upskilling", to: "/school-upskilling" }, { label: "Schools", to: "/school-upskilling/schools" }, { label: s.name }]}
      description={`${s.region} · Principal ${s.principal} · partner since ${formatDate(s.joined, { month: "long", year: "numeric" })}`}
      meta={<><StatusPill status={s.status === "Active" ? "Open" : "Not started"} label={s.status} /><HealthBadge health={r.health} label={r.health === "off" ? "Needs action" : r.health === "risk" ? "Watch" : "No alerts"} /><Badge tone="outline"><Lock className="size-3" /> Aggregated pupil figures only</Badge></>}
      actions={<AskOwnerButton topic={`${s.name}: school update`} ownerId={s.poId} link={`/school-upskilling/schools/${s.id}`} question={`Could you share a short update on ${s.name}: what is going well, what is not, and what you need from us?`} related={{ kind: "school", id: s.id, label: s.name }} label={`Ask ${L.person(s.poId).split(" ")[0]} for an update`} />}>
      <nav className="-mt-1 flex flex-wrap gap-x-1 border-b border-line" aria-label="School sections">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined} className={cn("relative -mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-[13.5px] font-medium", tab === k ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-fg")}>
            {label}{counts[k] !== undefined && <span className="rounded-full bg-canvas px-1.5 text-[11px] tabular text-muted">{counts[k]}</span>}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-5">
          {r.alerts.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/50 p-4">
              <p className="text-[13.5px] font-semibold text-amber-900">Outstanding issues</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">{r.alerts.map((a) => <Badge key={a.text} tone={a.tone}>{a.text}</Badge>)}{r.risks.map((k) => <Link key={k.id} to={`/executive/risks?r=${k.id}`}><Badge tone="danger">Risk: {k.title}</Badge></Link>)}</ul>
            </Card>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Classes in the program" value={String(r.classes.length)} sub={`Grades ${[...new Set(r.classes.map((c) => c.grade))].sort().join(", ") || s.grades.join(", ")}`} onClick={() => go("classes")} />
            <Stat label="Pupils reached" value={r.pupils ? String(r.pupils) : "—"} sub={`On class rosters · ${Math.round((r.pupils / Math.max(1, inds.find((i) => i.id === "ind-su-reach")!.current)) * 100)}% of the program’s ${inds.find((i) => i.id === "ind-su-reach")!.current} pupils`} onClick={() => go("classes")} />
            <Stat label="Teaching Fellows here" value={String(r.tfs.length)} sub={`Trainer ${L.person(s.trainerId)} · PO ${L.person(s.poId)}`} onClick={() => go("tfs")} />
            <Stat label="Pupil attendance" value={r.att !== undefined ? `${r.att}%` : "—"} sub={r.attTrend !== undefined ? `${r.attTrend >= 0 ? "Up" : "Down"} ${Math.abs(r.attTrend)} pts since mid-October · org ${orgAtt}%` : `Target 85% · org ${orgAtt}%`} bad={r.att !== undefined && r.att < 85} onClick={() => go("attendance")} />
            <Stat label="Observation average" value={r.obs !== undefined ? `${r.obs} / 4` : "—"} sub={`Target 3.0 · all schools ${orgObs ?? "—"}`} bad={r.obs !== undefined && r.obs < 3} onClick={() => go("visits")} />
            <Stat label="Learning gain 2025–26" value={r.gain !== undefined ? `+${r.gain}` : "—"} sub={`Points, pre → post · org +${orgGain}`} onClick={() => go("results")} />
            <Stat label="Register completion" value={r.completion !== undefined ? `${r.completion}%` : "—"} sub="Submitted vs scheduled registers · target 95%" bad={r.completion !== undefined && r.completion < 90} onClick={() => go("attendance")} />
            <Stat label="Open follow-ups" value={String(r.followUps.length)} sub={`${r.followUps.filter((f) => f.due < DEMO_TODAY).length} overdue · last visit ${r.lastVisit ? relativeDay(r.lastVisit.date) : "none"}`} bad={r.followUps.some((f) => f.due < DEMO_TODAY)} onClick={() => go("followups")} />
          </div>
          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <Card><CardHeader title="Recent activity" subtitle="Visits, follow-ups, requests and meetings at this school" /><CardBody>
                {recent.length ? <ul className="divide-y divide-line">{recent.map((x, i) => <li key={i}><button onClick={() => go(x.tab)} className="flex w-full items-start gap-3 py-2 text-left text-[13px] hover:bg-canvas"><span className="w-16 shrink-0 tabular text-muted">{formatDate(x.at)}</span><span className="flex-1">{x.text}</span></button></li>)}</ul> : <p className="text-[13px] text-muted">No recent activity.</p>}
              </CardBody></Card>
              <AgentRunner agent="School insights" purpose="Explains this school’s situation from visits, registers and results (aggregated)." steps={["Reading visit notes", "Comparing attendance over the term", "Comparing with other schools", "Writing a summary"]} startLabel="Explain this school’s performance"
                run={() => r}
                render={(x) => (
                  <div className="space-y-1.5 text-[13.5px]">
                    <p>{x.att !== undefined ? `Attendance is ${x.att}%${x.attTrend !== undefined ? `, ${x.attTrend < 0 ? "down" : "up"} ${Math.abs(x.attTrend)} points since mid-October` : ""} (organization: ${orgAtt}%).` : "No attendance recorded yet."}</p>
                    <p>{x.obs !== undefined ? `Classroom observations average ${x.obs}, ${x.obs >= 3 ? "at or above" : "below"} the 3.0 target.` : "No scored observations this term."}{x.gain !== undefined ? ` Last year’s learning gain was +${x.gain} points.` : ""}</p>
                    {x.visits.find((v) => v.notes) && <p>Most recent visit note: “{x.visits.find((v) => v.notes)!.notes}”</p>}
                    <p className="text-muted">{x.alerts.length ? `Suggested next step: ask ${L.person(s.poId).split(" ")[0]} what support the school needs (${x.alerts[0].text.toLowerCase()}).` : "No action suggested: the school has no alerts."}</p>
                  </div>
                )} />
            </div>
            <aside className="space-y-5">
              <Card><CardHeader title="Program participation" /><CardBody><Facts stack items={[["Program", "School Upskilling"], ["Status", s.status], ["Grades served", s.grades.map((g) => `Grade ${g}`).join(", ")], ["Agreement (MoU)", `${s.mouStatus} · until ${formatDate(s.mouExpires, { month: "short", year: "numeric" })}`], ["Next visit", r.nextVisit ? `${formatDate(r.nextVisit.date)} · ${r.nextVisit.purpose}` : "None planned"]]} /></CardBody></Card>
              <p className="flex items-start gap-1.5 text-[12px] text-subtle"><Lock className="mt-0.5 size-3.5 shrink-0" />Figures are aggregated by school and class. Individual pupil records and safeguarding cases are never shown to co-founders.</p>
            </aside>
          </div>
        </div>
      )}

      {tab === "classes" && (
        <Card><CardHeader title="Classes & rosters" subtitle={`${r.classes.length} classes · ${r.pupils} pupils · roster sizes only`} /><CardBody>
          <Table empty="No classes yet" head={["Class", "Teacher of record", "Timetable", "Pupils", "Attendance", "Registers"]} rows={r.classes.map((c) => { const cr = regs.filter((g) => g.contextId === c.id); const rc = registerCompletion(cr); return [
            <Link to={`/school-upskilling/classes/${c.id}`} className="font-medium hover:underline">Grade {c.grade}-{c.section}</Link>,
            <span>{L.person(c.teacherId)}<span className="block text-[11.5px] text-muted">{c.teacherType === "tf" ? "Teaching Fellow" : "School teacher"}</span></span>,
            <span className="text-muted">{c.days.map((x) => DAYS[x]).join(" & ")} · {c.period}</span>,
            <span className="tabular">{c.pupilIds.length}</span>,
            <span className={cn("tabular", attendanceRate(cr) < 85 && "font-medium text-red-700")}>{cr.length ? `${attendanceRate(cr)}%` : "—"}</span>,
            <span className="tabular text-muted">{rc.done}/{rc.due} submitted{rc.due - rc.done ? <span className="text-amber-800"> · {rc.due - rc.done} missing</span> : ""}</span>,
          ]; })} />
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><Lock className="size-3.5" />Pupil names and individual registers are visible to class teachers and assigned Project Officers only. Opening a class shows its aggregated summary.</p>
        </CardBody></Card>
      )}

      {tab === "tfs" && (
        <Card><CardHeader title="Teaching Fellows at this school" subtitle="Deployment, classes taught and classroom observations" action={<Link to="/school-upskilling/teaching-fellows" className="text-[13px] text-brand-700 hover:underline">All cohorts</Link>} /><CardBody>
          <Table empty="No Teaching Fellows deployed here yet" head={["Teaching Fellow", "Cohort", "Status", "Classes", "Observations", "Latest score"]} rows={r.tfs.map((t) => { const ob = observations.filter((v) => v.tfId === t.id && v.score !== undefined); return [
            <Link to={`/school-upskilling/teaching-fellows/${t.id}`} className="font-medium hover:underline">{t.name}</Link>, <span className="text-muted">{d.tfCohorts.find((c) => c.id === t.cohortId)?.name ?? "—"}</span>,
            <span>{t.stage}{t.certifiedAt ? <span className="block text-[11.5px] text-muted">Certified {formatDate(t.certifiedAt, { month: "short", year: "numeric" })}</span> : null}</span>,
            tfClasses(t.id).map((c) => `${c.grade}-${c.section}`).join(", ") || "—", ob.length, ob[0] ? <Badge tone={ob[0].score! >= 3 ? "success" : "warning"}>{ob[0].score} / 4 · {formatDate(ob[0].date)}</Badge> : "—",
          ]; })} />
          <p className="mt-3 text-[12px] text-muted">Training assessment scores stay in the Teaching Fellows workspace with the program team.</p>
        </CardBody></Card>
      )}

      {tab === "team" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHeader icon={<Users />} title="CodeBrave team for this school" /><CardBody className="space-y-3 text-[13.5px]">
            {[[s.poId, "Project Officer", `Visits, observations and follow-ups · covers ${poSchools} school${poSchools === 1 ? "" : "s"}`], [s.trainerId, "Trainer", `Teaching Fellow training and coaching · covers ${trSchools} school${trSchools === 1 ? "" : "s"}`], ["s-maya", "Program manager", "School Upskilling lead"]].map(([pid, role, what]) => (
              <div key={role} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3"><span><span className="block font-medium">{L.person(pid)}</span><span className="text-[12.5px] text-muted">{role} · {what}</span></span>
                <AskOwnerButton variant="ghost" topic={`${s.name}: question for the ${role.toLowerCase()}`} ownerId={pid} link={`/school-upskilling/schools/${s.id}?tab=team`} question={`A question about ${s.name}: `} related={{ kind: "school", id: s.id, label: s.name }} label="Ask" /></div>
            ))}
          </CardBody></Card>
          <Card><CardHeader icon={<CalendarDays />} title="Planned school activity" /><CardBody className="space-y-2 text-[13px]">
            {r.visits.filter((v) => v.status === "Planned" && v.date >= DEMO_TODAY).map((v) => <p key={v.id} className="flex justify-between gap-2"><span>{v.purpose} · {L.person(v.officerId)}</span><span className="text-muted">{relativeDay(v.date)}</span></p>)}
            {events.filter((e) => e.date >= DEMO_TODAY).map((e) => <p key={e.id} className="flex justify-between gap-2"><span>{e.title}</span><span className="text-muted">{relativeDay(e.date)}</span></p>)}
            {!r.visits.some((v) => v.status === "Planned" && v.date >= DEMO_TODAY) && !events.some((e) => e.date >= DEMO_TODAY) && <p className="text-muted">Nothing planned yet.</p>}
          </CardBody></Card>
        </div>
      )}

      {tab === "attendance" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Attendance this term" value={r.att !== undefined ? `${r.att}%` : "—"} sub={`Organization ${orgAtt}% · target 85%`} bad={r.att !== undefined && r.att < 85} />
            <Stat label="Change since mid-October" value={r.attTrend !== undefined ? `${r.attTrend > 0 ? "+" : ""}${r.attTrend} pts` : "—"} sub="Second half of term vs first half" bad={r.attTrend !== undefined && r.attTrend <= -4} />
            <Stat label="Register completion" value={r.completion !== undefined ? `${r.completion}%` : "—"} sub={`${regs.filter((g) => g.status === "missing" && g.date < DEMO_TODAY).length} registers missing`} bad={r.completion !== undefined && r.completion < 90} />
          </div>
          <PupilAttendancePanel schoolId={s.id} />
        </div>
      )}

      {tab === "visits" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Observation average" value={r.obs !== undefined ? `${r.obs} / 4` : "—"} sub={`Since 1 September · all schools ${orgObs ?? "—"}`} bad={r.obs !== undefined && r.obs < 3} />
            <Stat label="Visits this term" value={String(r.visits.filter((v) => v.date >= "2026-09-01" && v.status !== "Planned").length)} sub={`Last ${r.lastVisit ? relativeDay(r.lastVisit.date) : "none"}`} />
            <Stat label="Next visit" value={r.nextVisit ? formatDate(r.nextVisit.date) : "—"} sub={r.nextVisit?.purpose ?? "None planned"} />
          </div>
          <Card><CardHeader title="Visits & observations" /><CardBody>
            <Table empty="No visits recorded" head={["Date", "Purpose", "Officer", "Teaching Fellow", "Score", "Notes", "Status"]} rows={r.visits.map((v) => [formatDate(v.date), v.purpose, L.person(v.officerId), v.tfId ? L.person(v.tfId) : "—", v.score !== undefined ? <Badge tone={v.score >= 3 ? "success" : "warning"}>{v.score} / 4</Badge> : "—", <span className="text-[12.5px] text-muted">{v.notes ?? "—"}</span>, <StatusPill status={v.status === "Planned" ? "Upcoming" : "Done"} label={v.status} />])} />
          </CardBody></Card>
        </div>
      )}

      {tab === "followups" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            <Card><CardHeader title="Follow-ups" subtitle={`${r.followUps.length} open · ${allFollowUps.length - r.followUps.length} done`} /><CardBody>
              <Table empty="No follow-ups for this school" head={["Follow-up", "Owner", "Due", "Source", "Status"]} rows={allFollowUps.map((f) => [f.title, L.person(f.ownerId), <span className={cn(f.due < DEMO_TODAY && f.status !== "Done" && "font-medium text-red-700")}>{formatDate(f.due)}{f.due < DEMO_TODAY && f.status !== "Done" ? " · overdue" : ""}</span>, <span className="text-[12px] text-muted">{f.source}</span>, <StatusPill status={f.status === "Done" ? "Done" : f.status === "In progress" ? "In progress" : "Open"} />])} />
            </CardBody></Card>
            <Card><CardHeader title="Coaching check-ins" /><CardBody>
              <Table empty="No coaching check-ins yet" head={["Date", "Officer", "Teaching Fellow", "Notes"]} rows={coaching.map((v) => [formatDate(v.date), L.person(v.officerId), v.tfId ? L.person(v.tfId) : "—", <span className="text-muted">{v.notes ?? "—"}</span>])} />
            </CardBody></Card>
          </div>
          <aside className="space-y-5">
            <Card><CardHeader title="Leadership requests" subtitle="Questions asked about this school" /><CardBody className="space-y-2">
              {asks.length ? asks.map((q) => <Link key={q.id} to="/requests" className="block rounded-md border border-line p-2 text-[13px] hover:bg-canvas"><span className="font-medium">{q.kind}: {q.topic}</span><span className="block text-[12px] text-muted">{L.person(q.fromId)} → {L.person(q.toId)} · <StatusPill status={q.status} /></span></Link>) : <p className="text-[13px] text-muted">None yet.</p>}
            </CardBody></Card>
            <Card><CardHeader title="Risks" /><CardBody className="space-y-2">{r.risks.length ? r.risks.map((k) => <Link key={k.id} to={`/executive/risks?r=${k.id}`} className="block rounded-md border border-red-200 bg-red-50/40 p-2 text-[13px] hover:bg-red-50"><span className="font-medium">{k.title}</span><span className="block text-[12px] text-muted">{riskLevel(riskScore(k)).label} · {L.person(k.ownerId)}</span></Link>) : <p className="text-[13px] text-muted">No open risks linked to this school.</p>}</CardBody></Card>
          </aside>
        </div>
      )}

      {tab === "field" && (
        <Card><CardHeader icon={<MapPin />} title="Field activities" subtitle="School meetings, equipment checks and other on-site activity" /><CardBody>
          <Table empty="No field activities recorded" head={["Date", "Activity", "By", "Notes", "Status"]} rows={[
            ...field.map((v) => ({ date: v.date, row: [formatDate(v.date), v.purpose, L.person(v.officerId), <span className="text-muted">{v.notes ?? "—"}</span>, <StatusPill status={v.status === "Planned" ? "Upcoming" : "Done"} label={v.status} />] })),
            ...events.map((e) => ({ date: e.date, row: [formatDate(e.date), e.title, L.person(e.organizerId), <span className="text-muted">{e.description ?? e.type}</span>, <StatusPill status={e.date >= DEMO_TODAY ? "Upcoming" : "Done"} label={e.date >= DEMO_TODAY ? "Scheduled" : "Held"} />] })),
          ].sort((a, b) => b.date.localeCompare(a.date)).map((x) => x.row)} />
        </CardBody></Card>
      )}

      {tab === "results" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Learning gain 2025–26" value={r.gain !== undefined ? `+${r.gain}` : "—"} sub={`Organization +${orgGain} · target 20`} />
            <Stat label="Assessment sessions 2026–27" value={`${sessions.filter((x) => x.status === "Closed").length}/${sessions.length}`} sub={`closed · ${sessions.filter((x) => x.status === "Live").length} live now`} />
            <Stat label="Observation average" value={r.obs !== undefined ? `${r.obs} / 4` : "—"} sub="Teaching quality (target 3.0)" bad={r.obs !== undefined && r.obs < 3} />
          </div>
          <Card><CardHeader title="Learning results by class, 2025–26" subtitle="Class averages from the annual pre/post assessment" /><CardBody>
            <Table empty="No results for 2025–26 (the school may have joined this year)" head={["Class", "Pre average", "Post average", "Gain", "Assessed (pre / post)"]} rows={results.map((x) => [L.className(x.classId), x.preAvg ?? "—", x.postAvg ?? "—", x.preAvg !== null && x.postAvg !== null ? <span className="font-medium tabular">+{Math.round((x.postAvg - x.preAvg) * 10) / 10}</span> : "—", <span className="tabular text-muted">{x.assessedPre} / {x.assessedPost} of {x.enrolled}</span>])} />
          </CardBody></Card>
          <SchoolCurriculum schoolId={s.id} />
          <Card><CardHeader title="Assessment completion, 2026–27" subtitle="Expected = present on the attendance sheet. Verified = form checked for student ID and school." action={<Link to="/assessments/administration" className="text-[13px] text-brand-700 hover:underline">All schools</Link>} /><CardBody>
            <Table empty="No assessment sessions yet" head={["Assessment", "Class", "Status", "Verified / expected", "Missing"]} rows={sessions.map((x) => { const a = x.audience === "pupils" ? adminSummary(d, x.id) : undefined; const c = sessionProgress(x.entries); return [x.title, L.className(x.classId ?? ""), <StatusPill status={x.status === "Closed" ? "Done" : x.status === "Live" ? "In progress" : "Not started"} label={x.status} />, <span className="tabular">{a ? `${a.verified}/${a.expected.length}` : `${c.submitted}/${x.entries.length}`}</span>, <span className="tabular text-muted">{a ? a.missing.length : x.entries.length - c.submitted}</span>]; })} />
            <Progress value={sessions.length ? (sessions.filter((x) => x.status === "Closed").length / sessions.length) * 100 : 0} className="mt-3" />
          </CardBody></Card>
        </div>
      )}

      {tab === "docs" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHeader icon={<FileText />} title="Documents" /><CardBody className="space-y-2">
            {[...docs, { id: "na", title: `School needs assessment: ${s.name}`, type: "Google Doc", updatedAt: s.joined, access: "Inherits from school record", ownerId: s.poId, context: "" }].map((x) => <div key={x.id} className="flex items-center gap-3 rounded-lg border border-line p-3 text-[13px]"><FileText className="size-4 text-muted" /><span className="flex-1"><span className="block font-medium">{x.title}</span><span className="text-[12px] text-muted">{x.type} · {x.access}</span></span><span className="text-[12px] text-muted">{formatDate(x.updatedAt)}</span></div>)}
          </CardBody></Card>
          <div className="space-y-5">
            <Card><CardHeader title="Visit reports" /><CardBody className="space-y-1.5 text-[13px]">{reports.length ? reports.map((v) => <p key={v.id} className="flex justify-between gap-2"><span>{v.purpose}, {formatDate(v.date)} · {L.person(v.officerId)}</span><StatusPill status={v.status === "Report approved" ? "Approved" : "Draft"} label={v.status} /></p>) : <p className="text-muted">No visit reports yet.</p>}</CardBody></Card>
            <Card><CardHeader icon={<Sparkles />} title="Evidence and stories" /><CardBody className="space-y-1.5 text-[13px]">{evidence.length ? evidence.map((e) => <Link key={e.id} to="/results/evidence" className="block text-brand-700 hover:underline">{e.title} <span className="text-muted">· {e.consent}</span></Link>) : <p className="text-muted">No school-specific evidence yet.</p>}<Link to="/school-upskilling/reports" className="mt-2 inline-flex items-center gap-1 text-brand-700 hover:underline">Program reports <ExternalLink className="size-3" /></Link></CardBody></Card>
          </div>
        </div>
      )}
    </Workspace>
  );
}

/** Which curriculum version the school teaches, how far each grade has got, and any local adaptation (class-level only). */
function SchoolCurriculum({ schoolId }: { schoolId: string }) {
  const d = useData();
  const ad = d.adoptions.find((a) => a.target.kind === "school" && a.target.id === schoolId);
  const cur = d.curricula.find((c) => c.id === (ad?.curriculumId ?? "cur-cls"))!;
  const v = cur.versions.find((x) => x.id === ad?.versionId);
  const classes = d.classes.filter((c) => c.schoolId === schoolId);
  const grades = [...new Set(classes.map((c) => c.grade))].sort();
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    <Card>
      <CardHeader title="Curriculum and lesson delivery" subtitle={v ? `${cur.title} ${v.label} since ${formatDate(ad!.since, { month: "short", year: "numeric" })}` : "Not on a curriculum version yet"} action={<Link to="/curriculum/adoption" className="text-[13px] text-brand-700 hover:underline">Where it’s used</Link>} />
      <CardBody className="space-y-3">
        <Table empty="No classes yet" head={["Grade", "Lessons delivered", "Average teacher rating", "Most reported difficulty"]} rows={grades.map((g) => {
          const ids = classes.filter((c) => c.grade === g).map((c) => c.id);
          const dl = d.deliveries.filter((x) => ids.includes(x.classId));
          const total = v?.modules.find((m) => m.grade === g)?.lessons.length ?? 0;
          const diff = dl.map((x) => x.difficulty).filter(Boolean) as string[];
          const top = [...diff.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]?.[0];
          const low = dl.find((x) => (x.rating ?? 5) <= 2);
          return [`Grade ${g}`, <span className="tabular">{new Set(dl.map((x) => x.lessonTitle)).size} of {total}</span>, dl.length ? `${Math.round((dl.reduce((a, x) => a + (x.rating ?? 0), 0) / dl.length) * 10) / 10} / 5` : "—", low ? <Link to={`/curriculum/lessons/${cur.id}/les-${slug(low.lessonTitle)}`} className="hover:underline">{top ?? low.lessonTitle}</Link> : top ?? "—"];
        })} />
        {ad?.adaptations.filter((x) => x.status !== "Declined").map((x) => <p key={x.id} className="text-[12.5px] text-muted"><Badge tone={x.status === "Approved" ? "success" : "warning"}>{x.status} adaptation</Badge> “{x.lessonTitle}”: {x.change}</p>)}
      </CardBody>
    </Card>
  );
}
