import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { CalendarClock, CircleAlert, ExternalLink, FolderKanban, Info, Link2, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { useData, useLookup } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { departmentCapacity, fmt, indicatorHealth, priorityProgress, projectState, riskLevel, riskScore } from "@/lib/exec";
import { AgentRunner, Chips, Facts, HealthBadge, StatusPill } from "./ui";
import { AskOwnerButton } from "./AskOwner";

/* ================= Teams & workload ================= */

export function TeamsWorkload() {
  const d = useData();
  const L = useLookup();
  const [sp] = useSearchParams();
  const rows = departmentCapacity(d);
  const [sel, setSel] = useState(sp.get("t") ?? rows.find((r) => r.concern)?.dep ?? rows[0]?.dep);
  const cur = rows.find((r) => r.dep === sel) ?? rows[0];
  const pris = d.priorities.filter((p) => p.department === cur?.dep || p.contributors?.some((c) => cur?.people.some((x) => x.id === c)));
  return (
    <Workspace area="executive" title="Teams & workload" description="Whether each team has the capacity and support it needs. Figures are counts of open records in the platform (follow-ups, Inbox items, approvals, projects), not measured hours or individual performance.">
      <Card className="flex items-start gap-2.5 border-brand-100 bg-brand-50/40 p-3 text-[13px]"><Info className="mt-0.5 size-4 shrink-0 text-brand-700" /><p><span className="font-medium">How to read this: </span>a team is flagged “may need support” when it has overdue follow-ups, about three or more open items per person, or owns a high risk. This is a prompt for a conversation, not a judgement of anyone’s work.</p></Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => (
          <button key={r.dep} onClick={() => setSel(r.dep)} aria-pressed={sel === r.dep} className={cn("rounded-xl border bg-surface p-4 text-left shadow-card transition hover:border-brand-300", sel === r.dep ? "border-brand-400 ring-2 ring-brand-100" : "border-line")}>
            <div className="flex items-center justify-between gap-2"><p className="font-semibold">{r.dep}</p>{r.concern ? <Badge tone="warning"><CircleAlert />May need support</Badge> : <Badge tone="success">No concerns</Badge>}</div>
            <p className="mt-0.5 text-[12.5px] text-muted">{r.people.length} {r.people.length === 1 ? "person" : "people"}</p>
            <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
              {[["Follow-ups", r.followUps.length], ["Overdue", r.overdue.length], ["Inbox", r.inbox.length], ["Projects", r.projects.length]].map(([k, v]) => <div key={k} className="rounded-md bg-canvas py-1.5"><dd className={cn("text-[17px] font-semibold tabular", k === "Overdue" && Number(v) > 0 && "text-red-700")}>{v}</dd><dt className="text-[11px] text-muted">{k}</dt></div>)}
            </dl>
            {r.reasons.length > 0 && <p className="mt-2 text-[12px] text-amber-900">{r.reasons.join(" · ")}</p>}
          </button>
        ))}
      </div>
      {cur && (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <Card><CardHeader icon={<Users />} title={`${cur.dep}: people and open work`} subtitle="Responsibilities come from each person’s role; counts are their open records" /><CardBody>
            <ul className="divide-y divide-line">{cur.people.map((p) => {
              const fu = cur.followUps.filter((f) => f.ownerId === p.id);
              const od = fu.filter((f) => f.due < DEMO_TODAY).length;
              const risks = cur.risks.filter((r) => r.ownerId === p.id);
              const lv = d.leave.find((l) => l.staffId === p.id && l.to >= DEMO_TODAY);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]">
                  <Avatar name={p.name} size={30} />
                  <span className="min-w-0 flex-1"><span className="block font-medium">{p.name}</span><span className="block text-[12px] text-muted">{p.title}</span></span>
                  <span className="text-[12px] text-muted">{fu.length} follow-up{fu.length === 1 ? "" : "s"}{od ? <span className="text-red-700"> ({od} overdue)</span> : ""}{risks.length ? ` · owns ${risks.length} risk${risks.length > 1 ? "s" : ""}` : ""}</span>
                  {lv && <Badge tone="neutral">Leave {formatDate(lv.from)}{lv.to !== lv.from ? `–${formatDate(lv.to)}` : ""}{lv.status === "Pending" ? " (pending)" : ""}</Badge>}
                </li>
              );
            })}</ul>
          </CardBody></Card>
          <div className="space-y-5">
            <Card><CardHeader icon={<FolderKanban />} title="Projects and priorities" /><CardBody className="space-y-2 text-[13px]">
              {cur.projects.map((p) => <Link key={p.id} to={`/executive/projects/${p.id}`} className="flex items-center justify-between gap-2 rounded-md border border-line p-2 hover:bg-canvas"><span className="truncate">{p.name}</span><StatusPill status={projectState(p, d).health} /></Link>)}
              {pris.map((p) => <Link key={p.id} to={`/executive/priorities?p=${p.id}`} className="flex items-center justify-between gap-2 rounded-md border border-line p-2 hover:bg-canvas"><span className="truncate">Objective: {p.objective}</span></Link>)}
              {!cur.projects.length && !pris.length && <p className="text-muted">No leadership projects or objectives led by this team.</p>}
            </CardBody></Card>
            <Card><CardHeader icon={<CalendarClock />} title="Coming up" subtitle="Donor obligations owned by this team (45 days)" /><CardBody className="space-y-1.5 text-[13px]">
              {cur.obligations.length ? cur.obligations.map((o) => <p key={o.id} className="flex justify-between gap-2"><span>{o.title}</span><span className="shrink-0 text-muted">{relativeDay(o.due)}</span></p>) : <p className="text-muted">None.</p>}
            </CardBody></Card>
            {cur.concern && <AskOwnerButton topic={`${cur.dep}: support needed?`} ownerId={cur.people.find((p) => ["su_pm", "fb_pm", "curriculum", "ops_hr", "fundraising", "me"].includes(p.role))?.id ?? cur.people[0].id} link={`/executive/teams?t=${encodeURIComponent(cur.dep)}`} question={`The team overview shows ${cur.reasons.join(", ")}. What support would help most right now?`} label="Ask the team lead what support would help" />}
          </div>
        </div>
      )}
      <AgentRunner agent="Workload review" purpose="Identifies workload concerns and suggests where support may be needed. Suggestions only." steps={["Counting open follow-ups and approvals", "Checking overdue work and leave", "Checking risks and deadlines", "Suggesting support"]} startLabel="Identify workload concerns"
        run={() => rows.filter((r) => r.concern)}
        render={(xs) => xs.length ? <ul className="space-y-1.5 text-[13.5px]">{xs.map((r) => <li key={r.dep}><span className="font-semibold">{r.dep}</span>: {r.reasons.join(", ")}. {r.overdue.length ? `Consider asking ${L.person(r.overdue[0].ownerId).split(" ")[0]} which follow-ups can be re-assigned or re-dated.` : r.risks.length ? "Check the high risk’s mitigation has enough people behind it." : "Check whether approvals can be delegated."}</li>)}</ul> : <p className="text-[13.5px]">No team shows a workload concern in the records.</p>} />
    </Workspace>
  );
}

/* ================= Projects portfolio ================= */

const ORDER = ["Delayed", "At risk", "On track", "Completed"];

export function ProjectsPortfolio() {
  const d = useData();
  const L = useLookup();
  const [f, setF] = useState<"all" | "attention" | "SU" | "FB" | "Org">("all");
  const rows = d.orgProjects.map((p) => ({ p, st: projectState(p, d) })).sort((a, b) => ORDER.indexOf(a.st.health) - ORDER.indexOf(b.st.health) || a.p.end.localeCompare(b.p.end));
  const view = rows.filter((r) => f === "all" || (f === "attention" ? ["At risk", "Delayed"].includes(r.st.health) : r.p.program === f));
  return (
    <Workspace area="executive" title="Projects & milestones" description="The organization’s leadership projects: purpose, owner, milestones, dependencies and risks. Delivery is managed by each team in its own workspace.">
      <Chips value={f} onChange={setF} options={[{ value: "all", label: "All projects", count: rows.length }, { value: "attention", label: "Need attention", count: rows.filter((r) => ["At risk", "Delayed"].includes(r.st.health)).length }, { value: "SU", label: "School Upskilling" }, { value: "FB", label: "Future Builders" }, { value: "Org", label: "Organization" }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        {view.map(({ p, st }) => (
          <Link key={p.id} to={`/executive/projects/${p.id}`} className="block"><Card className="h-full p-4 transition hover:border-brand-300">
            <div className="flex items-start justify-between gap-2"><p className="font-semibold leading-snug">{p.name}</p><StatusPill status={st.health} /></div>
            <p className="mt-1 line-clamp-2 text-[13px] text-muted">{p.purpose}</p>
            <div className="mt-3 flex items-center gap-2"><Progress value={st.pct} tone={st.health === "Delayed" ? "danger" : st.health === "At risk" ? "warning" : "success"} /><span className="w-28 shrink-0 text-right text-[12px] text-muted">{st.done} of {st.ms.length} milestones</span></div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted"><span>{p.department}</span><span>Owner {L.person(p.ownerId)}</span><span>{formatDate(p.start, { month: "short", year: "numeric" })} – {formatDate(p.end, { day: "numeric", month: "short", year: "numeric" })}</span></div>
            {st.next && <p className="mt-2 text-[12.5px]"><span className="text-muted">Next: </span>{st.next.title} · {relativeDay(st.next.due)}{st.next.status === "Late" && <span className="font-medium text-red-700"> (late)</span>}</p>}
            {st.openRisks.length > 0 && <p className="mt-1 text-[12.5px] text-red-800">{st.openRisks.length} open risk{st.openRisks.length > 1 ? "s" : ""}: {st.openRisks[0].title}</p>}
          </Card></Link>
        ))}
      </div>
      {!view.length && <EmptyState title="No projects match this filter" />}
    </Workspace>
  );
}

export function ProjectDetail() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators();
  const p = d.orgProjects.find((x) => x.id === id);
  if (!p) return <Workspace area="executive" title="Project not found" crumbs={[{ label: "Projects", to: "/executive/projects" }]}><EmptyState title="Unknown project" action={<Button asChild size="sm"><Link to="/executive/projects">All projects</Link></Button>} /></Workspace>;
  const st = projectState(p, d);
  const grants = d.grants.filter((g) => p.grantIds.includes(g.id));
  const pis = inds.filter((i) => p.indicatorIds.includes(i.id));
  const pris = d.priorities.filter((x) => x.initiativeIds?.includes(p.id));
  return (
    <Workspace area="executive" hideSubnav title={p.name} description={p.purpose} crumbs={[{ label: "Executive", to: "/executive" }, { label: "Projects & milestones", to: "/executive/projects" }, { label: p.name }]}
      meta={<><StatusPill status={st.health} /><Badge tone="outline">{p.department}</Badge></>}
      actions={<><AskOwnerButton topic={`Project update: ${p.name}`} ownerId={p.ownerId} link={`/executive/projects/${p.id}`} question="Could you share a short update: progress, anything blocking you, and whether the end date still holds?" related={{ kind: "project", id: p.id, label: p.name }} label={`Ask ${L.person(p.ownerId).split(" ")[0]} for an update`} />{p.link && <Button asChild variant="secondary"><Link to={p.link}>Open in workspace <ExternalLink /></Link></Button>}</>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card><CardBody className="pt-5"><Facts items={[["Owner", L.person(p.ownerId)], ["Program", p.program === "Org" ? "Organization-wide" : p.program === "SU" ? "School Upskilling" : "Future Builders"], ["Start", formatDate(p.start, { day: "numeric", month: "short", year: "numeric" })], ["Expected completion", formatDate(p.end, { day: "numeric", month: "short", year: "numeric" })], ["Progress", `${st.pct}% · ${st.done} of ${st.ms.length} milestones`], ["Late milestones", String(st.late)]]} />
            {p.update && <p className="mt-4 rounded-lg bg-canvas p-3 text-[13.5px]"><span className="font-medium">Latest update: </span>{p.update}</p>}
          </CardBody></Card>
          <Card><CardHeader title="Milestones" subtitle={p.fbProjectIds ? "Includes milestones rolled up live from Future Builders projects" : "Status updates from linked decisions and obligations automatically"} /><CardBody>
            <ol className="space-y-0">{st.ms.map((m, i) => (
              <li key={m.title + i} className="flex items-start gap-3 border-s-2 border-line pb-3 ps-4 last:pb-0" style={{ borderColor: m.status === "Done" ? "#10b981" : m.status === "Late" ? "#ef4444" : undefined }}>
                <span className="min-w-0 flex-1 text-[13.5px]"><span className={cn("font-medium", m.status === "Done" && "text-muted line-through decoration-1")}>{m.title}</span><span className="block text-[12px] text-muted">{formatDate(m.due, { day: "numeric", month: "short", year: "numeric" })} · {relativeDay(m.due)}</span></span>
                <StatusPill status={m.status} />
              </li>
            ))}</ol>
          </CardBody></Card>
          <AgentRunner agent="Project analysis" purpose="Summarises progress and identifies potential delays from milestones, dependencies and risks." steps={["Reading milestones", "Checking dependencies", "Checking linked risks and decisions", "Summarising"]} startLabel="Summarise progress and delays"
            run={() => st}
            render={(x) => (
              <div className="space-y-1.5 text-[13.5px]">
                <p>{x.done} of {x.ms.length} milestones are done ({x.pct}%).{x.next ? ` Next: “${x.next.title}”, ${relativeDay(x.next.due).toLowerCase()}.` : ""}</p>
                {x.late > 0 && <p className="text-red-800">{x.late} milestone{x.late > 1 ? "s are" : " is"} past due: {x.ms.filter((m) => m.status === "Late").map((m) => m.title).join(", ")}.</p>}
                {p.dependencies.length > 0 && <p>Possible delay: depends on {p.dependencies.join("; ").toLowerCase()}.</p>}
                {x.openRisks.map((r) => <p key={r.id}>Risk to watch: {r.title} ({riskLevel(riskScore(r)).label.toLowerCase()}). Mitigation: {r.mitigation}</p>)}
                <p className="text-muted">{x.health === "On track" ? "No sign of delay in the records." : `Suggested: ask ${L.person(p.ownerId).split(" ")[0]} whether the end date (${formatDate(p.end)}) still holds.`}</p>
              </div>
            )} />
        </div>
        <aside className="space-y-5">
          <Card><CardHeader icon={<Link2 />} title="Dependencies" /><CardBody>{p.dependencies.length ? <ul className="space-y-1.5 text-[13px]">{p.dependencies.map((x) => <li key={x}>• {x}</li>)}</ul> : <p className="text-[13px] text-muted">None recorded.</p>}</CardBody></Card>
          <Card><CardHeader icon={<CircleAlert />} title="Risks and issues" /><CardBody className="space-y-2">{st.openRisks.length ? st.openRisks.map((r) => <Link key={r.id} to={`/executive/risks?r=${r.id}`} className="block rounded-md border border-line p-2 text-[13px] hover:bg-canvas"><span className="font-medium">{r.title}</span><span className="block text-[12px] text-muted">{riskLevel(riskScore(r)).label} · {L.person(r.ownerId)} · {r.status}</span></Link>) : <p className="text-[13px] text-muted">No open risks.</p>}</CardBody></Card>
          <Card><CardHeader title="Funding and commitments" /><CardBody className="space-y-2 text-[13px]">
            {grants.map((g) => <Link key={g.id} to={`/fundraising/grants/${g.id}`} className="block text-brand-700 hover:underline">{g.title} ({g.currency} {g.amount.toLocaleString("en-US")})</Link>)}
            {pis.map((i) => <Link key={i.id} to={`/results/${i.id}`} className="flex items-center justify-between gap-2 rounded-md hover:bg-canvas"><span>{i.code} {i.name}</span><span className="flex shrink-0 items-center gap-1.5 tabular">{fmt(i.current, i.unit)}<HealthBadge health={indicatorHealth(i)} /></span></Link>)}
            {pris.map((x) => <Link key={x.id} to={`/executive/priorities?p=${x.id}`} className="block text-brand-700 hover:underline">Objective: {x.objective} ({priorityProgress(x, inds).pct}%)</Link>)}
            {!grants.length && !pis.length && !pris.length && <p className="text-muted">No linked funding or indicators.</p>}
          </CardBody></Card>
        </aside>
      </div>
    </Workspace>
  );
}
