import { useState } from "react";
import { Link, useLocation } from "react-router";
import { ArrowRight, Lock, Rocket, School as SchoolIcon, Search } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { AIMenu } from "@/components/shell/AskPanel";
import { useData, useLookup } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { cn } from "@/lib/utils";
import { fmt, indicatorHealth, pctOf, schoolSummaries, type SchoolSummary } from "@/lib/exec";
import { Chips, Facts, HealthBadge, MoreLink, PROGRESS_TONE, StatusPill } from "./ui";
import { AskOwnerButton } from "./AskOwner";

const PROGRAMS = {
  SU: { name: "School Upskilling", icon: SchoolIcon, to: "/school-upskilling", objective: "Train and certify Teaching Fellows and support public school teachers so pupils gain measurable digital skills.", pm: "s-maya" },
  FB: { name: "Future Builders", icon: Rocket, to: "/future-builders", objective: "Young people build real projects, internships and portfolios that lead to work, study or enterprise.", pm: "s-tarek" },
};

export function ProgramsImpact() {
  const d = useData();
  const inds = useLiveIndicators();
  const schools = schoolSummaries(d);
  const tfc = d.tfCohorts.find((c) => c.id === "tfc-2");
  const fbc = d.fbCohorts.find((c) => c.id === "fbc-2");
  const facts = {
    SU: [["Partner schools", `${d.schools.filter((s) => s.status === "Active").length} active · ${d.schools.filter((s) => s.status === "Onboarding").length} onboarding`], ["Pupils on rosters", inds.find((i) => i.id === "ind-su-reach")!.current.toLocaleString("en-US")], ["Teaching Fellows", `${d.tfs.filter((t) => t.certifiedAt).length} certified · ${d.tfs.filter((t) => t.cohortId === "tfc-2").length} in ${tfc?.name ?? "training"}`], ["Schools with an alert", `${schools.filter((s) => s.s.status === "Active" && s.alerts.length).length}`]],
    FB: [["Current cohort", fbc?.name ?? "2026–27"], ["Active students", inds.find((i) => i.id === "ind-fb-active")!.current], ["Client projects in delivery", d.projects.filter((p) => p.kind === "client").length], ["Internships placed", inds.find((i) => i.id === "ind-fb-intern")!.current]],
  } as const;
  const wins = { SU: inds.filter((i) => i.program === "SU" && i.current >= i.target).map((i) => `${i.name}: ${fmt(i.current, i.unit)} against ${fmt(i.target, i.unit)}`), FB: inds.filter((i) => i.program === "FB" && i.current >= i.target).map((i) => `${i.name}: ${fmt(i.current, i.unit)} against ${fmt(i.target, i.unit)}`) };
  return (
    <Workspace area="executive" title="Programs & impact" description="How each program is performing against its commitments. Open a figure for its evidence, or a school for its situation; day-to-day delivery stays with the program teams."
      actions={<Button asChild variant="secondary"><Link to="/school-upskilling/schools"><SchoolIcon /> Schools directory</Link></Button>}
      aiActions={<AIMenu context="Programs & impact" items={[{ label: "Explain the change in observation scores", prompt: "Explain the change in observation scores and learning gain" }, { label: "Summarise cohort progress", prompt: "Summarise cohort progress" }, { label: "Identify risks and opportunities", prompt: "What are our top risks and opportunities?" }]} />}>
      <div className="grid gap-5 xl:grid-cols-2">
        {(["SU", "FB"] as const).map((p) => {
          const P = PROGRAMS[p];
          const xs = inds.filter((i) => i.program === p);
          const below = xs.filter((i) => indicatorHealth(i) !== "on");
          const st = below.some((i) => indicatorHealth(i) === "off") ? "off" : below.length ? "risk" : "on";
          return (
            <Card key={p} className="flex flex-col">
              <div className="flex flex-wrap items-start gap-3 border-b border-line p-5">
                <span className={cn("flex size-10 items-center justify-center rounded-xl", p === "SU" ? "bg-su-50 text-su" : "bg-fb-50 text-fb")}><P.icon className="size-5" /></span>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-[17px] font-semibold">{P.name}</h2><HealthBadge health={st} label={below.length ? `${below.length} of ${xs.length} indicators below target` : "All indicators on track"} /></div><p className="mt-1 text-[13px] text-muted">{P.objective}</p></div>
                <Button asChild size="sm" variant="secondary"><Link to={P.to}>Open program workspace <ArrowRight /></Link></Button>
              </div>
              <div className="space-y-5 p-5">
                <Facts items={facts[p].map(([k, v]) => [k, String(v)] as [string, string])} />
                <div>
                  <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-subtle">Results against targets</p>
                  <ul className="space-y-2.5">{xs.map((i) => (
                    <li key={i.id}><Link to={`/results/${i.id}`} className="block rounded-md p-1 hover:bg-canvas">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]"><span>{i.name}{i.illustrative && <span className="ms-1 text-[11.5px] text-subtle">(illustrative)</span>}</span><span className="flex items-center gap-2"><span className="tabular font-medium">{fmt(i.current, i.unit)} / {fmt(i.target, i.unit)}</span><HealthBadge health={indicatorHealth(i)} /></span></div>
                      <Progress value={pctOf(i)} tone={PROGRESS_TONE[indicatorHealth(i)]} className="mt-1.5" />
                    </Link></li>
                  ))}</ul>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-emerald-50/60 p-3"><p className="text-[12px] font-semibold uppercase tracking-wide text-emerald-800">Achievements</p><ul className="mt-1 space-y-1 text-[13px]">{wins[p].length ? wins[p].map((w) => <li key={w}>• {w}</li>) : <li className="text-muted">No indicator above target yet.</li>}</ul></div>
                  <div className="rounded-lg bg-amber-50/70 p-3"><p className="text-[12px] font-semibold uppercase tracking-wide text-amber-900">Needs leadership attention</p><ul className="mt-1 space-y-1 text-[13px]">{below.length ? below.map((i) => <li key={i.id}>• <Link to={`/results/${i.id}`} className="hover:underline">{i.name}</Link> at {pctOf(i)}% of target</li>) : <li className="text-muted">Nothing below target.</li>}</ul>
                    {below.length > 0 && <div className="mt-2"><AskOwnerButton topic={`${P.name}: indicators below target`} ownerId={P.pm} link="/executive/programs" question={`${below.map((i) => i.code).join(", ")} are below target. What is the plan to recover, and what do you need from us?`} label={`Ask ${p === "SU" ? "Maya" : "Tarek"} for a plan`} /></div>}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      <Card><CardHeader title="Schools needing attention" subtitle="Active schools with an attendance, observation, register or follow-up alert" action={<MoreLink to="/school-upskilling/schools">All schools</MoreLink>} /><CardBody>
        <SchoolRows rows={schools.filter((r) => r.s.status === "Active" && (r.alerts.length || r.risks.length)).sort((a, b) => b.score - a.score)} />
      </CardBody></Card>
    </Workspace>
  );
}

function SchoolRows({ rows }: { rows: SchoolSummary[] }) {
  const L = useLookup();
  if (!rows.length) return <EmptyState title="No schools match" body="Try a different search or filter." />;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[880px] text-[13px]">
        <thead><tr className="border-y border-line bg-canvas/60 text-left text-[12px] text-muted">{["School", "Status", "Pupils", "Attendance", "Observation avg", "Learning gain 25–26", "Alerts"].map((h) => <th key={h} className="px-5 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.s.id} className="border-b border-line last:border-0 hover:bg-canvas/50">
            <td className="px-5 py-2.5"><Link to={`/school-upskilling/schools/${r.s.id}`} className="font-medium hover:underline">{r.s.name}</Link><span className="block text-[11.5px] text-muted">{r.s.region} · PO {L.person(r.s.poId)}</span></td>
            <td className="px-5 py-2.5"><StatusPill status={r.s.status === "Active" ? "Open" : "Not started"} label={r.s.status} /></td>
            <td className="px-5 py-2.5 tabular">{r.pupils || "—"}</td>
            <td className="px-5 py-2.5 tabular">{r.att !== undefined ? <span className={cn(r.att < 85 && "font-medium text-red-700")}>{r.att}%{r.attTrend !== undefined && r.attTrend !== 0 && <span className={cn("ms-1 text-[11.5px]", r.attTrend < 0 ? "text-red-700" : "text-emerald-700")}>{r.attTrend > 0 ? "▲" : "▼"}{Math.abs(r.attTrend)}</span>}</span> : "—"}</td>
            <td className="px-5 py-2.5 tabular">{r.obs !== undefined ? <span className={cn(r.obs < 3 && "font-medium text-amber-800")}>{r.obs}</span> : "—"}</td>
            <td className="px-5 py-2.5 tabular">{r.gain !== undefined ? `+${r.gain}` : "—"}</td>
            <td className="px-5 py-2.5">{r.alerts.length || r.risks.length ? <div className="flex flex-wrap gap-1">{r.alerts.slice(0, 2).map((a) => <Badge key={a.text} tone={a.tone}>{a.text}</Badge>)}{r.alerts.length > 2 && <Badge tone="outline">+{r.alerts.length - 2}</Badge>}{r.risks.length > 0 && <Badge tone="danger">Risk</Badge>}</div> : <span className="text-subtle">None</span>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function SchoolsDirectory() {
  const d = useData();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "alerts" | "Active" | "Onboarding">("all");
  const [region, setRegion] = useState("");
  const moved = (useLocation().state as { moved?: string } | null)?.moved;
  const all = schoolSummaries(d);
  const rows = all.filter((r) => (f === "all" || (f === "alerts" ? r.alerts.length > 0 || r.risks.length > 0 : r.s.status === f)) && (!region || r.s.region === region) && (!q.trim() || `${r.s.name} ${r.s.region} ${r.s.principal}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name));
  return (
    <Workspace area="su" title="Schools" description="Every partner school with an aggregated summary and its alerts. Open a school to see everything about it in one place: classes, Teaching Fellows, trainers, attendance, visits, follow-ups, results and documents."
      meta={<Badge tone="outline"><Lock className="size-3" /> Aggregated figures only: no individual pupil records</Badge>}>
      {moved && <Card className="flex items-start gap-2.5 border-brand-200 bg-brand-50/50 p-3 text-[13px]"><SchoolIcon className="mt-0.5 size-4 shrink-0 text-brand-700" /><p><span className="font-medium">{moved} now live inside each school’s profile.</span> Open a school below and use its tabs. The program team keeps the organization-wide operational list.</p></Card>}
      <div className="flex flex-wrap items-center gap-3">
        <Chips value={f} onChange={setF} options={[{ value: "all", label: "All schools", count: all.length }, { value: "alerts", label: "With alerts", count: all.filter((r) => r.alerts.length || r.risks.length).length }, { value: "Active", label: "Active", count: all.filter((r) => r.s.status === "Active").length }, { value: "Onboarding", label: "Onboarding", count: all.filter((r) => r.s.status === "Onboarding").length }]} />
        <div className="ms-auto flex flex-wrap gap-2">
          <select aria-label="Region" className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[13px]" value={region} onChange={(e) => setRegion(e.target.value)}><option value="">All regions</option>{[...new Set(d.schools.map((s) => s.region))].sort().map((r) => <option key={r}>{r}</option>)}</select>
          <div className="relative"><Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-subtle" /><Input className="w-60 ps-8" placeholder="Search school, region or principal" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>
      <Card><CardBody className="pt-4"><SchoolRows rows={rows} /></CardBody></Card>
      <p className="text-[12px] text-subtle">Attendance and register completion come from submitted class registers; observation averages from visits since 1 September; learning gain from the 2025–26 pre/post assessment.</p>
    </Workspace>
  );
}

/** School Upskilling for co-founders: program results, every school with its situation, and the Teaching Fellow cohorts. */
export function ExecSUOverview() {
  const d = useData();
  const L = useLookup();
  const inds = useLiveIndicators().filter((i) => i.program === "SU");
  const rows = schoolSummaries(d).sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name));
  return (
    <Workspace area="su" title="School Upskilling" description="Teaching Fellows and public school teachers bringing digital skills to pupils. Start from a school to see its whole situation; program results and Teaching Fellow cohorts are summarised here."
      meta={<Badge tone="outline"><Lock className="size-3" /> Aggregated pupil figures only</Badge>}
      actions={<Button asChild><Link to="/school-upskilling/schools"><SchoolIcon /> Schools directory</Link></Button>}
      aiActions={<AIMenu context="School Upskilling" items={[{ label: "Explain observation scores and learning gain", prompt: "Explain the change in observation scores and learning gain" }, { label: "Which schools need attention?", prompt: "What are our top risks and opportunities?" }]} />}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {inds.map((i) => (
          <Link key={i.id} to={`/results/${i.id}`} className="rounded-xl border border-line bg-surface p-4 shadow-card hover:border-brand-300">
            <p className="text-[12.5px] leading-snug text-muted">{i.name}</p>
            <p className="mt-1 text-[20px] font-semibold tabular">{fmt(i.current, i.unit)} <span className="text-[13px] font-normal text-muted">of {fmt(i.target, i.unit)}</span></p>
            <Progress value={pctOf(i)} tone={PROGRESS_TONE[indicatorHealth(i)]} className="mt-2" />
            <div className="mt-2 flex items-center justify-between gap-2"><HealthBadge health={indicatorHealth(i)} /><span className="text-[11px] text-subtle">{i.code}</span></div>
          </Link>
        ))}
      </div>
      <Card><CardHeader title="Partner schools" subtitle={`${rows.filter((r) => r.s.status === "Active").length} active · ${rows.filter((r) => r.s.status === "Onboarding").length} onboarding · schools with alerts first`} action={<MoreLink to="/school-upskilling/schools">Search and filter</MoreLink>} /><CardBody>
        <SchoolRows rows={rows} />
      </CardBody></Card>
      <Card><CardHeader title="Teaching Fellow cohorts" subtitle="Training, certification and deployment" action={<MoreLink to="/school-upskilling/teaching-fellows">Cohort details</MoreLink>} /><CardBody>
        <div className="grid gap-3 md:grid-cols-3">{d.tfCohorts.map((c) => { const xs = d.tfs.filter((t) => t.cohortId === c.id); return (
          <div key={c.id} className="rounded-lg border border-line p-3">
            <div className="flex items-center justify-between gap-2"><p className="font-semibold">{c.name}</p><StatusPill status={c.status === "Deployed" ? "Done" : c.status === "In training" ? "In progress" : "Upcoming"} label={c.status} /></div>
            <p className="mt-0.5 text-[12.5px] text-muted">Trainers: {c.trainerIds.map((t) => L.person(t).split(" ")[0]).join(", ") || "—"}</p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-center">{[["Fellows", xs.length], ["Certified", xs.filter((t) => t.certifiedAt).length], ["Deployed", xs.filter((t) => t.schoolId).length]].map(([k, v]) => <div key={k} className="rounded-md bg-canvas py-1.5"><dd className="text-[16px] font-semibold tabular">{v}</dd><dt className="text-[11px] text-muted">{k}</dt></div>)}</dl>
          </div>
        ); })}</div>
      </CardBody></Card>
    </Workspace>
  );
}
