import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Check, Clock, FileText, HelpCircle, Link2, MessageSquare, Search, UserRound, X } from "lucide-react";
import type { Decision } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { decideDecision, requestDecisionInfo } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { formatDate } from "@/lib/utils";
import { dueLabel, isOpenDecision, otherCofounder, rankDecisions, riskLevel, riskScore } from "@/lib/exec";
import { AgentRunner, Chips, Facts, Field, StaffSelect, StatusPill, Timeline } from "./ui";

const money = (x: Decision) => (x.impact?.amount ? `${x.impact.currency ?? "USD"} ${x.impact.amount.toLocaleString("en-US")}` : undefined);
const PRI_TONE = { High: "danger", Medium: "warning", Low: "neutral" } as const;

export function DecisionsList() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const nav = useNavigate();
  const [tab, setTab] = useState<"open" | "mine" | "other" | "decided" | "all">("open");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const other = otherCofounder(persona.staffId);
  const open = rankDecisions(d.decisions);
  const decided = d.decisions.filter((x) => !isOpenDecision(x)).sort((a, b) => (b.decidedAt ?? b.due).localeCompare(a.decidedAt ?? a.due));
  const base = tab === "open" ? open : tab === "mine" ? open.filter((x) => x.ownerId === persona.staffId) : tab === "other" ? open.filter((x) => x.ownerId === other) : tab === "decided" ? decided : [...open, ...decided];
  const list = base.filter((x) => (!cat || x.category === cat) && (!q.trim() || `${x.title} ${x.context} ${L.person(x.requestedBy)}`.toLowerCase().includes(q.trim().toLowerCase())));
  const cats = [...new Set(d.decisions.map((x) => x.category).filter(Boolean))] as string[];
  return (
    <Workspace area="executive" title="Decisions" description="Everything that needs a co-founder’s decision, most urgent first. Open a decision to see the background, evidence and implications, then decide and record why.">
      <div className="flex flex-wrap items-center gap-3">
        <Chips value={tab} onChange={setTab} options={[{ value: "open", label: "Waiting", count: open.length }, { value: "mine", label: "My area", count: open.filter((x) => x.ownerId === persona.staffId).length }, { value: "other", label: `${L.person(other).split(" ")[0]}’s area`, count: open.filter((x) => x.ownerId === other).length }, { value: "decided", label: "Decided", count: decided.length }, { value: "all", label: "All" }]} />
        <div className="ms-auto flex flex-wrap gap-2">
          <select aria-label="Category" className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[13px]" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          <div className="relative"><Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-subtle" /><Input className="w-56 ps-8" placeholder="Search decisions" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>
      <Card className="overflow-hidden">
        {list.length === 0 ? <div className="p-6"><EmptyState title={tab === "open" ? "No decisions waiting" : "No decisions match"} body="New requests for a co-founder decision appear here and in your Inbox." /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13px]">
              <thead><tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-muted">{["Decision", "Requested by", "Priority", "Due", "Impact", "Status"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>{list.map((x) => { const due = dueLabel(x.due); const open = isOpenDecision(x); return (
                <tr key={x.id} onClick={() => nav(`/executive/decisions/${x.id}`)} className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas/60">
                  <td className="px-4 py-3"><Link to={`/executive/decisions/${x.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-fg hover:underline">{x.title}</Link><span className="mt-0.5 block text-[12px] text-muted">{x.category ?? "Decision"} · {x.department ?? "Executive"}{x.ownerId ? ` · ${x.ownerId === persona.staffId ? "your area" : `${L.person(x.ownerId).split(" ")[0]}’s area`}` : ""}</span></td>
                  <td className="px-4 py-3 text-muted">{L.person(x.requestedBy)}</td>
                  <td className="px-4 py-3">{x.priority && <Badge tone={PRI_TONE[x.priority]}>{x.priority}</Badge>}</td>
                  <td className="px-4 py-3">{open ? <Badge tone={due.tone}>{due.text}</Badge> : <span className="text-muted">{x.decidedAt ? `Decided ${formatDate(x.decidedAt)}` : formatDate(x.due)}</span>}</td>
                  <td className="px-4 py-3 text-muted">{money(x) ?? <span className="text-subtle">Non-financial</span>}</td>
                  <td className="px-4 py-3"><StatusPill status={x.status} /></td>
                </tr>
              ); })}</tbody>
            </table>
          </div>
        )}
      </Card>
    </Workspace>
  );
}

function DecideDialog({ x, status, onClose }: { x: Decision; status: Decision["status"]; onClose: () => void }) {
  const [why, setWhy] = useState("");
  const label = status === "Approved" ? (x.opportunityId ? "Go: approve" : "Approve") : status === "Declined" ? (x.opportunityId ? "No-go: decline" : "Decline") : "Defer";
  const effect = x.implications?.find((i) => (status === "Approved" ? ["Approve", "Go"] : status === "Declined" ? ["Decline", "No-go"] : ["Defer"]).includes(i.option))?.text;
  return (
    <DialogContent title={`${label}: ${x.title}`} description="Your decision and rationale are recorded in the decision log with today’s date."
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button variant={status === "Approved" ? "success" : status === "Declined" ? "danger" : "primary"} disabled={status !== "Approved" && !why.trim()} onClick={() => { decideDecision(x.id, status, why); onClose(); }}>{status === "Approved" ? <Check /> : status === "Declined" ? <X /> : <Clock />} Confirm: {label.toLowerCase()}</Button></>}>
      {effect && <div className="mb-3 rounded-lg bg-canvas p-3 text-[13px]"><p className="font-medium">What happens next</p><p className="mt-0.5 text-muted">{effect}</p></div>}
      <Field label={status === "Approved" ? "Rationale (optional)" : "Rationale (required)"} hint="Visible to the requester and in the decision history."><Textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={status === "Deferred" ? "e.g. Waiting for the co-funding confirmation" : "Why you decided this way"} /></Field>
    </DialogContent>
  );
}

function AskDialog({ x, onClose }: { x: Decision; onClose: () => void }) {
  const persona = usePersona();
  const [to, setTo] = useState(x.requestedBy);
  const [q, setQ] = useState("");
  const other = otherCofounder(persona.staffId);
  return (
    <DialogContent title="Request more information" description={x.title}
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!q.trim()} onClick={() => { requestDecisionInfo(x.id, to, q.trim()); onClose(); }}>Send question</Button></>}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">{[x.requestedBy, other].filter((v, i, a) => a.indexOf(v) === i).map((id) => <Button key={id} size="sm" variant={to === id ? "subtle" : "ghost"} onClick={() => setTo(id)}>{id === other ? "Ask the other co-founder" : "Ask the requester"}</Button>)}</div>
        <Field label="Send to"><StaffSelect value={to} onChange={setTo} /></Field>
        <Field label="Question"><Textarea rows={3} value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need to know before deciding?" /></Field>
        <p className="text-[12px] text-muted">{to === other ? "Coordination only: the decision stays with you and stays Pending." : "The decision is marked “Info requested” until you decide."} You can track the answer in My requests.</p>
      </div>
    </DialogContent>
  );
}

export function DecisionDetail() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const [dlg, setDlg] = useState<Decision["status"] | "ask" | null>(null);
  const x = d.decisions.find((y) => y.id === id);
  const related = useMemo(() => {
    if (!x) return { req: undefined, risks: [], asks: [] };
    const req = x.requestId ? d.requests.find((r) => r.id === x.requestId) : undefined;
    const riskIds = (x.evidence ?? []).map((e) => e.link.match(/r=(rsk-[\w-]+)/)?.[1]).filter(Boolean);
    return { req, risks: d.risks.filter((r) => riskIds.includes(r.id)), asks: d.infoRequests.filter((r) => r.link === `/executive/decisions/${x.id}`) };
  }, [d, x]);
  if (!x) return <Workspace area="executive" title="Decision not found" crumbs={[{ label: "Executive", to: "/executive" }, { label: "Decisions", to: "/executive/decisions" }]}><EmptyState title="This decision does not exist" body="It may have been removed by resetting the demo." action={<Button asChild size="sm"><Link to="/executive/decisions">Back to decisions</Link></Button>} /></Workspace>;
  const open = isOpenDecision(x);
  const canDecide = persona.role === "exec";
  const due = dueLabel(x.due);
  const mine = !x.ownerId || x.ownerId === persona.staffId;
  const go = !!x.opportunityId;
  return (
    <Workspace area="executive" hideSubnav title={x.title} crumbs={[{ label: "Executive", to: "/executive" }, { label: "Decisions", to: "/executive/decisions" }, { label: x.title }]}
      meta={<><StatusPill status={x.status} />{x.priority && <Badge tone={PRI_TONE[x.priority]}>{x.priority} priority</Badge>}{open && <Badge tone={due.tone}>{due.text}</Badge>}{x.category && <Badge tone="outline">{x.category}</Badge>}</>}
      description={x.context}>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {open && canDecide && (
            <Card className="border-brand-200 bg-brand-50/30 p-4">
              <p className="text-[14px] font-semibold">Your decision</p>
              <p className="mt-0.5 text-[13px] text-muted">{mine ? "This decision sits in your area." : `This sits in ${L.person(x.ownerId).split(" ")[0]}’s area. You can still decide; ${L.person(x.ownerId).split(" ")[0]} will be notified.`}{x.status === "Info requested" && " You asked for more information; check My requests for the answer."}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="success" onClick={() => setDlg("Approved")}><Check /> {go ? "Go" : "Approve"}</Button>
                <Button variant="secondary" onClick={() => setDlg("Declined")}><X /> {go ? "No-go" : "Decline"}</Button>
                <Button variant="ghost" onClick={() => setDlg("Deferred")}><Clock /> Defer</Button>
                <Button variant="ghost" onClick={() => setDlg("ask")}><HelpCircle /> Request more information</Button>
              </div>
            </Card>
          )}
          {!open && (
            <Card className="p-4">
              <p className="text-[14px] font-semibold">Decision recorded</p>
              <p className="mt-1 text-[13.5px]">{x.status} by {L.person(x.decidedBy)}{x.decidedAt ? ` on ${formatDate(x.decidedAt, { day: "numeric", month: "long", year: "numeric" })}` : ""}.</p>
              {x.rationale && <p className="mt-1 text-[13.5px] text-muted"><span className="font-medium text-fg">Rationale: </span>{x.rationale}</p>}
              {canDecide && x.status === "Deferred" && <Button size="sm" variant="secondary" className="mt-3" onClick={() => decideDecision(x.id, "Pending", "Reopened for decision")}>Reopen for decision</Button>}
            </Card>
          )}
          <Card><CardHeader title="Background" /><CardBody className="space-y-3 text-[14px]">
            <p>{x.background ?? x.context}</p>
            {x.why && <div><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">Why a decision is needed</p><p className="mt-0.5">{x.why}</p></div>}
          </CardBody></Card>
          {x.implications && <Card><CardHeader title="What each option means" /><CardBody><ul className="grid gap-2 sm:grid-cols-3">{x.implications.map((i) => <li key={i.option} className="rounded-lg border border-line p-3"><p className="text-[13px] font-semibold">{i.option}</p><p className="mt-1 text-[13px] text-muted">{i.text}</p></li>)}</ul></CardBody></Card>}
          <AgentRunner agent="Decision brief" purpose="Summarises the evidence, the options and what to check before deciding." steps={["Reading the request and history", "Checking linked records", "Comparing options", "Writing the brief"]} startLabel="Prepare a decision brief"
            run={() => ({ risks: related.risks, req: related.req })}
            render={(r) => (
              <div className="space-y-2 text-[13.5px]">
                <p><span className="font-semibold">In short: </span>{x.why ?? x.context}</p>
                {x.impact && <p><span className="font-semibold">Impact: </span>{x.impact.text}</p>}
                {r.req && <p><span className="font-semibold">Approval route: </span>{r.req.chain.map((c) => `${c.label} (${c.status})`).join(" → ")}.</p>}
                {r.risks.map((k) => <p key={k.id}><span className="font-semibold">Related risk: </span>{k.title} ({riskLevel(riskScore(k)).label.toLowerCase()}, {k.status.toLowerCase()}). Deciding affects its mitigation.</p>)}
                <p><span className="font-semibold">Check before deciding: </span>{x.opportunityId ? "whether the co-funding requirement can be met." : x.obligationId ? "that M&E verified the figures and the report reads well for the donor." : x.requestId ? "that the amount fits the operations budget." : "the effect on the timeline for everyone involved."}</p>
                <p className="text-[12px] text-muted">The recommendation is yours to make: the brief does not choose an option.</p>
              </div>
            )} />
        </div>
        <aside className="space-y-5">
          <Card><CardBody className="pt-5"><Facts stack items={[
            ["Requested by", <span className="flex items-center gap-1.5"><UserRound className="size-3.5 text-muted" />{L.person(x.requestedBy)}</span>],
            ["Department", x.department ?? "Executive"],
            ["Responsible co-founder", x.ownerId ? L.person(x.ownerId) : "Either co-founder"],
            ["Due", formatDate(x.due, { day: "numeric", month: "long", year: "numeric" })],
            ["Financial impact", money(x) ?? "None stated"],
          ]} /></CardBody></Card>
          {(x.evidence?.length || x.link) && <Card><CardHeader icon={<FileText />} title="Evidence and documents" /><CardBody className="space-y-1">{(x.evidence ?? [{ label: "Open the related record", link: x.link! }]).map((e) => <Link key={e.link + e.label} to={e.link} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-brand-700 hover:bg-canvas"><Link2 className="size-3.5" />{e.label}</Link>)}</CardBody></Card>}
          {related.req && <Card><CardHeader title={`Linked request ${related.req.id}`} subtitle={related.req.title} /><CardBody className="text-[13px]"><ol className="space-y-1">{related.req.chain.map((c) => <li key={c.label} className="flex items-center justify-between gap-2"><span>{c.label}</span><StatusPill status={c.status === "approved" ? "Approved" : c.status === "rejected" ? "Declined" : c.status === "pending" ? "Pending" : "Not started"} label={c.status} /></li>)}</ol><p className="mt-2 text-[12px] text-muted">The executive step of this request and this decision are the same approval.</p></CardBody></Card>}
          {related.asks.length > 0 && <Card><CardHeader icon={<MessageSquare />} title="Questions asked" /><CardBody className="space-y-2">{related.asks.map((r) => <Link key={r.id} to="/requests" className="block rounded-md border border-line p-2 text-[13px] hover:bg-canvas"><span className="flex items-center justify-between gap-2"><span>To {L.person(r.toId)}</span><StatusPill status={r.status} /></span><span className="mt-0.5 block text-[12px] text-muted">{r.thread[r.thread.length - 1].text}</span></Link>)}</CardBody></Card>}
          <Card><CardHeader title="History" /><CardBody><Timeline items={x.history ?? []} name={L.person} /></CardBody></Card>
        </aside>
      </div>
      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>{dlg === "ask" ? <AskDialog x={x} onClose={() => setDlg(null)} /> : dlg ? <DecideDialog x={x} status={dlg} onClose={() => setDlg(null)} /> : null}</Dialog>
    </Workspace>
  );
}

