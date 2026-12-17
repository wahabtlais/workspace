import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Workspace } from "@/components/common/Workspace";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/data/DataTable";
import { FundraisingPanel } from "@/pages/staff/home/panelsOrg";
import { useData, useLookup } from "@/store/hooks";
import { formatDate, relativeDay } from "@/lib/utils";
import { Link, useParams } from "react-router";
import { EmptyState } from "@/components/common/EmptyState";
import { useLiveIndicators } from "@/lib/indicators";
import { fmt, indicatorHealth } from "@/lib/exec";
import { HealthBadge, StatusPill } from "@/pages/exec/ui";
import { AIMenu } from "@/components/shell/AskPanel";

export function FundOverview() {
  return <Workspace area="fundraising" title="Fundraising & Partnerships" description="Pipeline, grants, obligations and evidence, connected to live program indicators." aiActions={<AIMenu context="Fundraising" items={[{ label: "Research funding opportunities", prompt: "Research funding opportunities that fit us" }, { label: "Analyze eligibility", prompt: "Check eligibility for Girls in Tech Futures 2027" }, { label: "Draft a proposal", prompt: "Draft a proposal for Girls in Tech Futures 2027" }, { label: "Prepare a donor report", prompt: "Draft the semi-annual report for Northbridge" }]} />}><FundraisingPanel /></Workspace>;
}

export function Donors() {
  const d = useData();
  const L = useLookup();
  const orgs = d.organizations.filter((o) => o.type === "Donor" || o.type === "Partner");
  return (
    <Workspace area="fundraising" title="Donors & partners" description="Every donor and partner, with its relationship owner. Open one to see its grants, opportunities, obligations and reports together.">
      <DataTable rows={orgs} rowLink={(o) => `/fundraising/donors/${o.id}`} search={(o) => o.name} filters={[{ key: "t", label: "Type", options: ["Donor", "Partner"], get: (o) => o.type }]}
        columns={[
          { key: "n", header: "Organization", cell: (o) => <span className="font-medium">{o.name}</span> },
          { key: "t", header: "Type", cell: (o) => <Badge tone="outline">{o.type}</Badge> },
          { key: "s", header: "Sector", cell: (o) => <span className="text-muted">{o.sector}</span>, hideOnMobile: true },
          { key: "g", header: "Active grants", cell: (o) => d.grants.filter((g) => g.donorId === o.id && g.status !== "Closed").length },
          { key: "p", header: "Pipeline", cell: (o) => d.opportunities.filter((x) => x.funder === o.name && !["Awarded", "Declined"].includes(x.stage)).length },
          { key: "c", header: "Contact", cell: (o) => <span className="text-muted">{o.contact}</span>, hideOnMobile: true },
          { key: "r", header: "Owner", cell: (o) => L.person(o.ownerId) },
        ]} />
    </Workspace>
  );
}

export function Proposals() {
  const d = useData();
  const props = d.opportunities.filter((o) => ["Drafting", "Submitted"].includes(o.stage));
  const sections = ["Organization background", "Need & context", "Approach", "Results framework", "Budget narrative"];
  return (
    <Workspace area="fundraising" title="Proposals" description="Sections drafted with help from the Fundraising Agent, every figure cited from Results & Indicators, then reviewed and approved.">
      {props.map((o, k) => (
        <Card key={o.id}><CardHeader title={o.title} subtitle={`${o.funder} · deadline ${formatDate(o.deadline)}`} action={<StatusBadge status={o.stage} />} />
          <CardBody className="grid gap-2 sm:grid-cols-5">{sections.map((s, i) => { const done = o.stage === "Submitted" || i < 2 + k; return <div key={s} className="rounded-lg border border-line p-2.5 text-[12px]"><p className="font-medium">{s}</p><Badge tone={done ? "success" : "neutral"} className="mt-1">{done ? "Drafted" : "To do"}</Badge></div>; })}</CardBody>
        </Card>
      ))}
    </Workspace>
  );
}

/** Donor profile: the relationship is the entry point; grants, pipeline, obligations and reports sit inside it. */
export function DonorProfile() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators();
  const o = d.organizations.find((x) => x.id === id);
  if (!o) return <Workspace area="fundraising" title="Organization not found" crumbs={[{ label: "Fundraising & Partnerships", to: "/fundraising" }, { label: "Donors & partners", to: "/fundraising/donors" }]}><EmptyState title="Unknown organization" /></Workspace>;
  const grants = d.grants.filter((g) => g.donorId === o.id);
  const opps = d.opportunities.filter((x) => x.funder === o.name);
  const obls = d.obligations.filter((x) => grants.some((g) => g.id === x.grantId)).sort((a, b) => a.due.localeCompare(b.due));
  const reports = d.reports.filter((r) => r.audience === o.name || obls.some((x) => x.id === r.obligationId));
  const committed = inds.filter((i) => grants.some((g) => g.indicatorIds.includes(i.id)));
  return (
    <Workspace area="fundraising" hideSubnav title={o.name} description={`${o.type} · ${o.sector} · contact ${o.contact} · relationship owner ${L.person(o.ownerId)}`}
      crumbs={[{ label: "Fundraising & Partnerships", to: "/fundraising" }, { label: "Donors & partners", to: "/fundraising/donors" }, { label: o.name }]}>
      <div className="grid gap-3 sm:grid-cols-4">
        {[["Active grants", grants.filter((g) => g.status !== "Closed").length], ["Award value", grants.map((g) => `${g.currency} ${Math.round(g.amount / 1000)}k`).join(" + ") || "—"], ["Open opportunities", opps.filter((x) => !["Awarded", "Declined"].includes(x.stage)).length], ["Obligations due", obls.filter((x) => x.status !== "Submitted").length]].map(([k, v]) => <Card key={k} className="p-4"><p className="text-[12.5px] text-muted">{k}</p><p className="mt-1 text-[20px] font-semibold tabular">{v}</p></Card>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title="Grants" /><CardBody className="space-y-2">{grants.length ? grants.map((g) => <Link key={g.id} to={`/fundraising/grants/${g.id}`} className="flex items-center justify-between gap-2 rounded-md border border-line p-2.5 text-[13px] hover:bg-canvas"><span><span className="block font-medium">{g.title}</span><span className="text-muted">{g.currency} {g.amount.toLocaleString("en-US")} · until {formatDate(g.end, { month: "short", year: "numeric" })}</span></span><StatusPill status={g.status === "Active" ? "In progress" : g.status === "Closing" ? "At risk" : "Closed"} label={g.status} /></Link>) : <p className="text-[13px] text-muted">No grants with this organization.</p>}</CardBody></Card>
        <Card><CardHeader title="Opportunities" /><CardBody className="space-y-2">{opps.length ? opps.map((x) => <Link key={x.id} to={`/fundraising/opportunities/${x.id}`} className="flex items-center justify-between gap-2 rounded-md border border-line p-2.5 text-[13px] hover:bg-canvas"><span><span className="block font-medium">{x.title}</span><span className="text-muted">USD {x.amount.toLocaleString("en-US")} · deadline {formatDate(x.deadline)}</span></span><StatusPill status={x.stage === "Awarded" ? "Done" : x.stage === "Declined" ? "Declined" : "In progress"} label={x.stage} /></Link>) : <p className="text-[13px] text-muted">No opportunities in the pipeline.</p>}</CardBody></Card>
        <Card><CardHeader title="Obligations" subtitle="Reports and visits owed to this donor" /><CardBody className="space-y-2">{obls.length ? obls.map((x) => <div key={x.id} className="flex items-center justify-between gap-2 rounded-md border border-line p-2.5 text-[13px]"><span><span className="block font-medium">{x.title}</span><span className="text-muted">{formatDate(x.due)} · {relativeDay(x.due)} · {L.person(x.ownerId)}</span></span><StatusPill status={x.status === "Submitted" || x.status === "Approved" ? "Done" : x.status === "In review" ? "Under review" : "Draft"} label={x.status} /></div>) : <p className="text-[13px] text-muted">None.</p>}</CardBody></Card>
        <Card><CardHeader title="Committed indicators and reports" /><CardBody className="space-y-2 text-[13px]">
          {committed.map((i) => <Link key={i.id} to={`/results/${i.id}`} className="flex items-center justify-between gap-2 hover:underline"><span>{i.code} {i.name}</span><span className="flex shrink-0 items-center gap-1.5 tabular">{fmt(i.current, i.unit)}<HealthBadge health={indicatorHealth(i)} /></span></Link>)}
          {reports.map((r) => <Link key={r.id} to={`/executive/reports/${r.id}`} className="flex items-center justify-between gap-2 rounded-md border border-line p-2 hover:bg-canvas"><span>{r.title}</span><StatusPill status={r.status} /></Link>)}
          {!committed.length && !reports.length && <p className="text-muted">Nothing linked yet.</p>}
        </CardBody></Card>
      </div>
    </Workspace>
  );
}
