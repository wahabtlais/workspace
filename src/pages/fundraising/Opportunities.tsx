import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusPill, AgentRunner } from "@/pages/exec/ui";
import { usePersona } from "@/store/hooks";
import type { FundOpportunity } from "@/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Workspace } from "@/components/common/Workspace";
import { Board } from "@/components/data/Board";
import { useDemo } from "@/store/demoStore";
import { toast } from "@/store/uiStore";
import { useData, useLookup } from "@/store/hooks";
import { formatDate, relativeDay } from "@/lib/utils";
import { k, pipelineSummary } from "@/lib/exec";
import { createDecision } from "@/store/execActions";
import { AIMenu } from "@/components/shell/AskPanel";

const STAGES: FundOpportunity["stage"][] = ["Identified", "Qualifying", "Drafting", "Submitted", "Awarded", "Declined"];
const DEFAULT_CHECKS = ["Registered non-profit for 3+ years", "Program fits the call’s focus", "Works with the target age group", "Audited accounts for last 2 years", "Co-funding requirement can be met"];

export default function Opportunities() {
  const d = useData();
  const L = useLookup();
  const update = useDemo((s) => s.update);
  const nav = useNavigate();
  const ps = pipelineSummary(d);
  return (
    <Workspace area="fundraising" title="Opportunities" description="Pipeline from identified to awarded. Open a card for its details, eligibility and go / no-go decision; drag a card to change its stage." aiActions={<AIMenu context="Opportunities" items={[{ label: "Research funding opportunities", prompt: "Research funding opportunities that fit us" }, { label: "Analyze eligibility", prompt: "Check eligibility for Girls in Tech Futures 2027" }, { label: "Draft a proposal", prompt: "Draft a proposal for Girls in Tech Futures 2027" }]} />}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[ps.potential, ps.preparing, ps.submitted, ps.awarded].map((t) => <div key={t.label} className="rounded-xl border border-line bg-surface p-3 shadow-card"><p className="text-[12.5px] text-muted">{t.label}</p><p className="text-[20px] font-semibold tabular">USD {k(t.amount)}</p><p className="text-[11.5px] text-subtle">{t.n} · {t.help}</p></div>)}</div>
      <p className="-mt-2 text-[12px] text-subtle">Each stage is shown on its own. Potential and in-progress amounts are never added to submitted or awarded funding.</p>
      <Board columns={STAGES} items={d.opportunities} getColumn={(o) => o.stage} onMove={(o, to) => update((x) => { x.opportunities.find((y) => y.id === o.id)!.stage = to as FundOpportunity["stage"]; })}
        renderCard={(o) => (
          <button onClick={() => nav(`/fundraising/opportunities/${o.id}`)} className="block w-full text-left">
            <p className="font-medium">{o.title}</p><p className="text-[12px] text-muted">{o.funder}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1"><Badge tone="outline">USD {Math.round(o.amount / 1000)}k</Badge><Badge tone={o.program === "SU" ? "su" : o.program === "FB" ? "fb" : "neutral"}>{o.program}</Badge>{o.fit !== undefined && <Badge tone="info">Fit {o.fit}%</Badge>}</div>
            <p className="mt-1.5 text-[11px] text-subtle">Deadline {relativeDay(o.deadline)} · {L.person(o.ownerId)}</p>
          </button>
        )} />
    </Workspace>
  );
}

/** Opportunity detail: everything needed for a go / no-go decision on one page. */
export function OpportunityDetail() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const update = useDemo((s) => s.update);
  const o = d.opportunities.find((x) => x.id === id);
  if (!o) return <Workspace area="fundraising" title="Opportunity not found" crumbs={[{ label: "Fundraising & Partnerships", to: "/fundraising" }, { label: "Opportunities", to: "/fundraising/opportunities" }]}><EmptyState title="Unknown opportunity" action={<Button asChild size="sm"><Link to="/fundraising/opportunities">All opportunities</Link></Button>} /></Workspace>;
  const checks = o.eligibility ?? DEFAULT_CHECKS.map((item) => ({ item, met: null as boolean | null }));
  const dec = d.decisions.find((x) => x.opportunityId === o.id);
  const met = checks.filter((c) => c.met).length;
  const funder = d.organizations.find((x) => x.name === o.funder);
  const others = d.opportunities.filter((x) => x.funder === o.funder && x.id !== o.id);
  const days = Math.round((new Date(o.deadline).getTime() - new Date("2026-11-17").getTime()) / 86400000);
  const canManage = persona.role === "exec" || persona.role === "fundraising";
  const programName = o.program === "SU" ? "School Upskilling" : o.program === "FB" ? "Future Builders" : "Organization";
  const requestGo = () => {
    createDecision({ title: `Go / no-go: ${o.title} (USD ${Math.round(o.amount / 1000)}k)`, context: `${o.funder} · eligibility ${met}/${checks.length} met`, requestedBy: persona.staffId ?? "s-joelle", due: o.deadline, link: `/fundraising/opportunities/${o.id}`, opportunityId: o.id, category: "Funding", department: "Fundraising", priority: "High", ownerId: "s-rana",
      impact: { amount: o.amount, currency: "USD", text: `Potential USD ${o.amount.toLocaleString("en-US")} for ${programName}.` }, evidence: [{ label: "Opportunity and eligibility", link: `/fundraising/opportunities/${o.id}` }] });
    toast({ tone: "success", title: "Go / no-go sent to the co-founders", body: "It is in their Inbox and on the Decisions page." });
  };
  return (
    <Workspace area="fundraising" hideSubnav title={o.title} description={`${o.funder} · USD ${o.amount.toLocaleString("en-US")} requested`}
      crumbs={[{ label: "Fundraising & Partnerships", to: "/fundraising" }, { label: "Opportunities", to: "/fundraising/opportunities" }, { label: o.title }]}
      meta={<><StatusPill status={o.stage} /><Badge tone={o.program === "SU" ? "su" : o.program === "FB" ? "fb" : "neutral"}>{programName}</Badge>{o.fit !== undefined && <Badge tone="info">Fit {o.fit}%</Badge>}<Badge tone={days < 30 ? "danger" : days < 60 ? "warning" : "neutral"}>Deadline {formatDate(o.deadline, { day: "numeric", month: "long", year: "numeric" })} · {relativeDay(o.deadline)}</Badge></>}
      actions={canManage && <>{(o.stage === "Identified" || o.stage === "Qualifying") && !dec && <Button onClick={requestGo}>Request go / no-go decision</Button>}{dec && <Button asChild variant="secondary"><Link to={`/executive/decisions/${dec.id}`}>Decision: {dec.status}</Link></Button>}</>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card><CardHeader title="Eligibility" subtitle={`${met} of ${checks.length} criteria met${checks.some((c) => c.met === null) ? " · open items need a decision by a person" : ""}`} /><CardBody>
            <ul className="space-y-2">{checks.map((c) => <li key={c.item} className="flex items-center gap-2 text-[14px]">{c.met === true ? <CheckCircle2 className="size-4 text-emerald-600" /> : c.met === false ? <XCircle className="size-4 text-red-600" /> : <Circle className="size-4 text-subtle" />}<span className="flex-1">{c.item}</span><span className="text-[12px] text-muted">{c.met === true ? "Met" : c.met === false ? "Not met" : "To confirm"}</span></li>)}</ul>
          </CardBody></Card>
          {canManage && <AgentRunner agent="Research Agent" purpose="Checks eligibility against the organization profile and outlines a proposal with cited figures." steps={["Reading the call summary", "Checking the organization profile", "Matching program indicators", "Pre-filling eligibility", "Outlining a proposal"]} startLabel="Assess eligibility and outline a proposal"
            run={() => DEFAULT_CHECKS.map((item, i) => ({ item, met: i === 4 ? null : i !== 2 || o.program !== "Org" }))}
            render={(cs) => (
              <div className="space-y-2 text-[13.5px]">
                <p><span className="font-semibold">Eligibility: </span>{cs.filter((c) => c.met).length} of {cs.length} likely met; “{cs.find((c) => c.met === null)?.item}” needs a decision by a person.</p>
                <p className="font-semibold">Proposal outline</p>
                <ol className="list-decimal space-y-0.5 ps-5"><li>Organization background</li><li>Need and context in {o.program === "SU" ? "public schools" : "youth employment"}</li><li>Approach: {o.program === "SU" ? "Teaching Fellows, coaching and classroom observation" : "projects, mentorship and internships"}</li><li>Results framework citing {o.program === "SU" ? "SU-02 learning gain and SU-06 observation score" : "FB-02 attendance and FB-03 internships"}</li><li>Budget narrative (from Finance; not in the platform)</li></ol>
              </div>
            )}
            applyLabel="Save the eligibility checklist" onApply={(cs) => { update((x) => { const y = x.opportunities.find((z) => z.id === o.id)!; y.eligibility = cs; y.fit = y.fit ?? 78; if (y.stage === "Identified") y.stage = "Qualifying"; }); toast({ tone: "ai", title: "Eligibility checklist saved", body: "Reviewed by you. Open items still need a decision." }); }} />}
          {dec && <Card className="p-4"><p className="text-[14px] font-semibold">Go / no-go decision</p><p className="mt-1 text-[13.5px]">{dec.status === "Pending" ? `Waiting for a co-founder, due ${formatDate(dec.due)}.` : `${dec.status} by ${L.person(dec.decidedBy)}${dec.decidedAt ? ` on ${formatDate(dec.decidedAt)}` : ""}.`}{dec.rationale ? ` “${dec.rationale}”` : ""}</p><Button asChild size="sm" variant="secondary" className="mt-2"><Link to={`/executive/decisions/${dec.id}`}>Open decision</Link></Button></Card>}
        </div>
        <aside className="space-y-5">
          <Card><CardHeader title="Details" /><CardBody className="space-y-2 text-[13.5px]">
            <p><span className="text-muted">Funder: </span>{o.funder}</p><p><span className="text-muted">Amount requested: </span>USD {o.amount.toLocaleString("en-US")}</p><p><span className="text-muted">Stage: </span>{o.stage}</p><p><span className="text-muted">Owner: </span>{L.person(o.ownerId)}</p>
            {funder && <p><span className="text-muted">Relationship owner: </span>{L.person(funder.ownerId)}</p>}
          </CardBody></Card>
          {others.length > 0 && <Card><CardHeader title={`Other opportunities with ${o.funder}`} /><CardBody className="space-y-1">{others.map((x) => <Link key={x.id} to={`/fundraising/opportunities/${x.id}`} className="flex items-center justify-between gap-2 rounded-md px-1 py-1 text-[13px] hover:bg-canvas"><span className="truncate">{x.title}</span><StatusPill status={x.stage} /></Link>)}</CardBody></Card>}
          {canManage && <Card><CardHeader title="Move stage" /><CardBody><div className="flex flex-wrap gap-1.5">{STAGES.map((st) => <Button key={st} size="sm" variant={o.stage === st ? "subtle" : "ghost"} onClick={() => { update((x) => { x.opportunities.find((y) => y.id === o.id)!.stage = st; }); toast({ tone: "success", title: `Moved to ${st}` }); }}>{st}</Button>)}</div></CardBody></Card>}
        </aside>
      </div>
    </Workspace>
  );
}
