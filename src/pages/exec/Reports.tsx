import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Archive, Bot, CheckCircle2, FileText, Globe, PenLine, Plus, RotateCcw, Search, Send, Sparkles, TriangleAlert, Undo2 } from "lucide-react";
import type { DemoData, ExecReport } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { moveReport, saveReport, type ReportAction } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { cn, formatDate } from "@/lib/utils";
import { fmt, indicatorHealth, otherCofounder, pctOf, pipelineSummary, k, rankDecisions, riskOpen, riskScore, type LiveIndicator } from "@/lib/exec";
import { AgentRunner, Chips, Field, selectCls, StaffSelect, StatusPill, Timeline } from "./ui";

const TYPES: ExecReport["type"][] = ["Monthly management report", "Quarterly program report", "Annual impact report", "Board report", "Donor report", "Partnership update"];
const AUDIENCE: Record<ExecReport["type"], string> = { "Monthly management report": "Management team", "Quarterly program report": "Leadership and program teams", "Annual impact report": "Public, donors and partners", "Board report": "Board of directors", "Donor report": "Donor", "Partnership update": "Partners" };
const TEMPLATE: Record<ExecReport["type"], string[]> = {
  "Monthly management report": ["Highlights", "Program performance", "Decisions and risks", "Fundraising", "Next month"],
  "Quarterly program report": ["Summary", "School Upskilling", "Future Builders", "Challenges and responses", "Next quarter"],
  "Annual impact report": ["Our year", "Results", "Stories", "Funding", "Looking ahead"],
  "Board report": ["Strategic overview", "Program results", "Funding and partnerships", "Top risks", "Decisions requested"],
  "Donor report": ["Summary", "Results against commitments", "What we learned", "Next period"],
  "Partnership update": ["What we did together", "Results", "Next steps"],
};
const STATUSES: ExecReport["status"][] = ["Draft", "Under review", "Approved", "Published", "Archived"];

/** Reporting Agent: builds a draft only from platform figures, cites indicator codes, and lists what it could not find. */
function draftReport(d: DemoData, inds: LiveIndicator[], type: ExecReport["type"], period: string) {
  const line = (i: LiveIndicator) => `• ${i.name}: ${fmt(i.current, i.unit)} against a target of ${fmt(i.target, i.unit)} (${i.code}${i.illustrative ? ", illustrative" : ""})`;
  const su = inds.filter((i) => i.program === "SU"), fb = inds.filter((i) => i.program === "FB");
  const below = inds.filter((i) => indicatorHealth(i) !== "on");
  const decided = d.decisions.filter((x) => x.decidedAt && x.decidedAt >= "2026-11-01");
  const pending = rankDecisions(d.decisions);
  const risks = d.risks.filter((r) => riskOpen(r) && riskScore(r) >= 10);
  const p = pipelineSummary(d);
  const prior = d.reports.filter((r) => r.type === type && ["Approved", "Published"].includes(r.status)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const body: Record<string, string> = {
    Highlights: `Both programs continued delivery in ${period}. ${inds.filter((i) => i.current >= i.target).length} of ${inds.length} indicators are at or above target.`,
    Summary: `This report covers ${period}. ${inds.filter((i) => i.current >= i.target).length} of ${inds.length} organizational indicators are at or above target; ${below.length} are below.`,
    "Our year": `This report covers ${period}.`,
    "Strategic overview": `${inds.filter((i) => indicatorHealth(i) === "on").length} of ${inds.length} indicators on track. ${pending.length} decisions are open with the co-founders.`,
    "Program performance": [...su, ...fb].filter((i) => !i.illustrative).map(line).join("\n"),
    "Program results": [...su, ...fb].filter((i) => !i.illustrative).map(line).join("\n"),
    Results: inds.filter((i) => !i.illustrative).map(line).join("\n"),
    "Results against commitments": su.map(line).join("\n"),
    "School Upskilling": su.map(line).join("\n"),
    "Future Builders": fb.map(line).join("\n"),
    "Decisions and risks": `Decisions recorded: ${decided.map((x) => x.title).join("; ") || "none this period"}.\nOpen decisions: ${pending.map((x) => x.title).join("; ") || "none"}.\nHigh risks: ${risks.map((r) => r.title).join("; ") || "none"}.`,
    "Top risks": risks.map((r) => `• ${r.title} (score ${riskScore(r)}): ${r.mitigation}`).join("\n") || "No high risks.",
    "Challenges and responses": below.map((i) => `• ${i.name} is at ${pctOf(i)}% of target.`).join("\n"),
    "What we learned": "Schools with stronger classroom observation scores show higher learning gains; coaching is focused on schools below 3.0.",
    Fundraising: `Potential USD ${k(p.potential.amount)} · in progress USD ${k(p.preparing.amount)} · submitted USD ${k(p.submitted.amount)} · awarded USD ${k(p.awarded.amount)} (stages are not added together).`,
    "Funding and partnerships": `Active grants: USD ${k(p.activeGrants.usd)} + EUR ${k(p.activeGrants.eur)} in award value. Pipeline: potential USD ${k(p.potential.amount)}, submitted USD ${k(p.submitted.amount)}.`,
    Funding: `Active grants: USD ${k(p.activeGrants.usd)} + EUR ${k(p.activeGrants.eur)} in award value.`,
    "Decisions requested": pending.map((x) => `• ${x.title}`).join("\n") || "None.",
  };
  const sections = TEMPLATE[type].map((h) => ({ heading: h, body: body[h] ?? "" }));
  const missing = [
    ...sections.filter((s) => !s.body).map((s) => `“${s.heading}” needs your input: the platform has no data for it`),
    ...inds.filter((i) => i.illustrative && sections.some((s) => s.body.includes(i.code))).map((i) => `${i.code} is illustrative: confirm the figure with ${d.staff.find((s) => s.id === i.ownerId)?.name}`),
    "Financial figures (income and spending) are held by Finance and are not in the platform",
  ];
  return { sections, missing, indicatorIds: inds.filter((i) => sections.some((s) => s.body.includes(i.code))).map((i) => i.id), basedOn: prior ? [prior.title] : [] };
}

function NewReport({ onClose }: { onClose: (id?: string) => void }) {
  const d = useData();
  const inds = useLiveIndicators();
  const persona = usePersona();
  const [mode, setMode] = useState<"choose" | "manual" | "ai">("choose");
  const [type, setType] = useState<ExecReport["type"]>("Monthly management report");
  const [period, setPeriod] = useState("November 2026");
  const [title, setTitle] = useState("");
  const base = { title: title || `${type}: ${period}`, type, period, audience: AUDIENCE[type], status: "Draft" as const, ownerId: persona.staffId ?? "s-rana" };
  const refs = d.reports.filter((r) => r.type === type && ["Approved", "Published"].includes(r.status));
  return (
    <DialogContent wide title="New report" description="Choose how to start. Either way, you review and edit everything before it goes for approval."
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>{mode === "manual" && <Button onClick={() => onClose(saveReport({ ...base, createdWith: "Manual", sections: TEMPLATE[type].map((h) => ({ heading: h, body: "" })), indicatorIds: [], missing: [] }))}>Create draft</Button>}</>}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Report type"><select className={selectCls} value={type} onChange={(e) => setType(e.target.value as ExecReport["type"])}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Reporting period"><Input value={period} onChange={(e) => setPeriod(e.target.value)} /></Field>
        <Field label="Title (optional)"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`${type}: ${period}`} /></Field>
      </div>
      <p className="mt-2 text-[12.5px] text-muted">Audience: {AUDIENCE[type]} · Earlier reports of this type: {refs.map((r) => r.title).join(", ") || "none"}</p>
      {mode === "choose" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button onClick={() => setMode("manual")} className="rounded-xl border border-line p-4 text-left hover:border-brand-300 hover:bg-brand-50/40"><PenLine className="size-5 text-brand-600" /><p className="mt-2 font-semibold">Create manually</p><p className="mt-1 text-[13px] text-muted">Start from the standard template for this report type and write each section yourself.</p></button>
          <button onClick={() => setMode("ai")} className="rounded-xl border border-ai-200 bg-ai-50/40 p-4 text-left hover:bg-ai-50"><Sparkles className="size-5 text-ai-600" /><p className="mt-2 font-semibold">Create with AI</p><p className="mt-1 text-[13px] text-muted">The Reporting Agent gathers approved indicators and earlier reports, writes a draft and lists what is missing.</p></button>
        </div>
      )}
      {mode === "manual" && <div className="mt-4 rounded-lg bg-canvas p-3 text-[13px]"><p className="font-medium">Template sections</p><p className="mt-1 text-muted">{TEMPLATE[type].join(" · ")}</p><button className="mt-2 text-[12.5px] text-brand-700 hover:underline" onClick={() => setMode("choose")}>Choose a different approach</button></div>}
      {mode === "ai" && (
        <div className="mt-4">
          <AgentRunner agent="Reporting Agent" purpose={`Drafts a ${type.toLowerCase()} for ${period} from platform records only.`} steps={["Reading earlier reports", "Gathering approved indicators", "Gathering decisions, risks and funding", "Writing the draft", "Checking for missing information"]} startLabel="Prepare draft" autoStart
            run={() => draftReport(d, inds, type, period)}
            render={(r) => (
              <div className="space-y-2 text-[13px]">
                {r.basedOn.length > 0 && <p className="text-muted">Based on the structure of: {r.basedOn.join(", ")}</p>}
                <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-line bg-surface p-3 scrollbar-thin">{r.sections.map((s) => <div key={s.heading}><p className="font-semibold">{s.heading}</p><p className="whitespace-pre-wrap text-muted">{s.body || "— needs your input —"}</p></div>)}</div>
                <div className="rounded-lg bg-amber-50 p-3"><p className="flex items-center gap-1.5 font-semibold text-amber-900"><TriangleAlert className="size-4" /> Missing information</p><ul className="mt-1 space-y-0.5 text-amber-900">{r.missing.map((m) => <li key={m}>• {m}</li>)}</ul></div>
              </div>
            )}
            applyLabel="Save as draft and open the editor" onApply={(r) => onClose(saveReport({ ...base, createdWith: "AI", ...r }))} />
        </div>
      )}
    </DialogContent>
  );
}

export function ReportsLibrary() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const nav = useNavigate();
  const [st, setSt] = useState<"all" | ExecReport["status"]>("all");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState(false);
  const list = d.reports.filter((r) => (st === "all" ? r.status !== "Archived" : r.status === st) && (!type || r.type === type) && (!q.trim() || `${r.title} ${r.period} ${r.audience}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Workspace area="executive" title="Reports" description="Management, board, donor and impact reports, from draft to review, approval and publication. Create one manually or with the Reporting Agent; nothing is published without approval."
      actions={persona.role === "exec" && <Button onClick={() => setOpen(true)}><Plus /> New report</Button>}>
      <div className="flex flex-wrap items-center gap-3">
        <Chips value={st} onChange={setSt} options={[{ value: "all", label: "All current", count: d.reports.filter((r) => r.status !== "Archived").length }, ...STATUSES.map((s) => ({ value: s, label: s, count: d.reports.filter((r) => r.status === s).length }))]} />
        <div className="ms-auto flex flex-wrap gap-2">
          <select aria-label="Report type" className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[13px]" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <div className="relative"><Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-subtle" /><Input className="w-52 ps-8" placeholder="Search reports" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>
      <Card className="overflow-hidden">
        {list.length === 0 ? <div className="p-6"><EmptyState icon={<FileText />} title="No reports here" body="Create a report, or change the filter." /></div> : (
          <ul className="divide-y divide-line">{list.map((r) => (
            <li key={r.id}><button onClick={() => nav(`/executive/reports/${r.id}`)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-canvas/60">
              <FileText className="size-5 shrink-0 text-muted" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{r.title}</span><span className="block text-[12.5px] text-muted">{r.type} · {r.period} · for {r.audience}</span></span>
              <span className="text-[12px] text-muted">{L.person(r.ownerId)} · updated {formatDate(r.updatedAt)}</span>
              {r.createdWith === "AI" && <Badge tone="ai"><Bot />AI draft</Badge>}
              <StatusPill status={r.status} />
            </button></li>
          ))}</ul>
        )}
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>{open && <NewReport onClose={(id) => { setOpen(false); if (id) nav(`/executive/reports/${id}`); }} />}</Dialog>
    </Workspace>
  );
}

const STEPS: ExecReport["status"][] = ["Draft", "Under review", "Approved", "Published"];

export function ReportDetail() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const r = d.reports.find((x) => x.id === id);
  const [draft, setDraft] = useState<ExecReport["sections"]>();
  const [reviewer, setReviewer] = useState<string>();
  const [submitOpen, setSubmitOpen] = useState(false);
  if (!r) return <Workspace area="executive" title="Report not found" crumbs={[{ label: "Reports", to: "/executive/reports" }]}><EmptyState title="Unknown report" action={<Button asChild size="sm"><Link to="/executive/reports">All reports</Link></Button>} /></Workspace>;
  const canEdit = persona.role === "exec" && r.status === "Draft";
  const sections = draft ?? r.sections;
  const dirty = draft !== undefined;
  const act = (a: ReportAction, rv?: string) => moveReport(r.id, a, rv);
  const used = inds.filter((i) => r.indicatorIds.includes(i.id));
  const decision = r.obligationId ? d.decisions.find((x) => x.obligationId === r.obligationId) : undefined;
  return (
    <Workspace area="executive" hideSubnav title={r.title} crumbs={[{ label: "Executive", to: "/executive" }, { label: "Reports", to: "/executive/reports" }, { label: r.title }]}
      description={`${r.type} · ${r.period} · for ${r.audience}`}
      meta={<><StatusPill status={r.status} />{r.createdWith === "AI" && <Badge tone="ai"><Bot />Drafted with the Reporting Agent</Badge>}<span className="text-[12.5px] text-muted">Owner {L.person(r.ownerId)}{r.reviewerId ? ` · reviewer ${L.person(r.reviewerId)}` : ""}</span></>}
      actions={persona.role === "exec" && <>
        {r.status === "Draft" && <Button disabled={dirty} onClick={() => { setReviewer(r.reviewerId ?? otherCofounder(persona.staffId)); setSubmitOpen(true); }}><Send /> Send for review</Button>}
        {r.status === "Under review" && <><Button variant="success" onClick={() => act("approve")}><CheckCircle2 /> Approve</Button><Button variant="secondary" onClick={() => act("changes")}><Undo2 /> Request changes</Button></>}
        {r.status === "Approved" && <Button onClick={() => act("publish")}><Globe /> Publish</Button>}
        {(r.status === "Approved" || r.status === "Published") && <Button variant="ghost" onClick={() => act("archive")}><Archive /> Archive</Button>}
        {r.status === "Archived" && <Button variant="secondary" onClick={() => act("restore")}><RotateCcw /> Restore to draft</Button>}
      </>}>
      <ol className="flex flex-wrap items-center gap-1 text-[12.5px]" aria-label="Approval process">{STEPS.map((s, i) => { const at = STEPS.indexOf(r.status); const done = at > i || r.status === "Published"; const cur = at === i; return (
        <li key={s} className="flex items-center gap-1"><span className={cn("rounded-full px-2.5 py-1 font-medium", cur ? "bg-brand-600 text-white" : done ? "bg-emerald-50 text-emerald-800" : "bg-canvas text-muted")}>{done && !cur ? "✓ " : ""}{s}</span>{i < STEPS.length - 1 && <span className="text-subtle">→</span>}</li>
      ); })}</ol>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {r.status === "Under review" && <Card className="border-amber-200 bg-amber-50/50 p-3 text-[13px]">Under review{r.reviewerId ? ` by ${L.person(r.reviewerId)}` : ""}. Editing is locked; request changes to send it back to draft.{decision && decision.status === "Pending" && <> This approval also decides <Link to={`/executive/decisions/${decision.id}`} className="font-medium text-brand-700 hover:underline">{decision.title}</Link>.</>}</Card>}
          {r.status === "Published" && <Card className="border-emerald-200 bg-emerald-50/50 p-3 text-[13px]">Published on {formatDate(r.updatedAt, { day: "numeric", month: "long", year: "numeric" })}. Published reports are read-only. (Simulated: nothing is sent outside the platform.)</Card>}
          {sections.map((s, i) => (
            <Card key={i}><CardHeader title={canEdit ? <Input value={s.heading} onChange={(e) => setDraft(sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))} className="h-8 text-[15px] font-semibold" aria-label="Section heading" /> : s.heading} /><CardBody>
              {canEdit ? <Textarea rows={Math.max(3, s.body.split("\n").length + 1)} value={s.body} onChange={(e) => setDraft(sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} placeholder="Write this section" /> : <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{s.body || <span className="text-muted">Not written yet.</span>}</p>}
            </CardBody></Card>
          ))}
          {canEdit && <div className="sticky bottom-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur">
            <Button variant="ghost" onClick={() => setDraft([...sections, { heading: "New section", body: "" }])}><Plus /> Add section</Button>
            <span className="ms-auto text-[12px] text-muted">{dirty ? "Unsaved changes" : "All changes saved"}</span>
            <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(undefined)}>Discard</Button>
            <Button disabled={!dirty} onClick={() => { saveReport({ ...r, sections }, "Edited"); setDraft(undefined); }}>Save draft</Button>
          </div>}
        </div>
        <aside className="space-y-5">
          {(r.missing?.length ?? 0) > 0 && <Card className="border-amber-200"><CardHeader icon={<TriangleAlert className="text-amber-600" />} title="Missing information" subtitle="Found while drafting" /><CardBody><ul className="space-y-1 text-[13px]">{r.missing!.map((m) => <li key={m}>• {m}</li>)}</ul></CardBody></Card>}
          <Card><CardHeader title="Evidence used" subtitle="Indicators cited in this report" /><CardBody className="space-y-1.5 text-[13px]">{used.length ? used.map((i) => <Link key={i.id} to={`/results/${i.id}`} className="flex justify-between gap-2 hover:underline"><span>{i.code} {i.name}</span><span className="shrink-0 tabular text-muted">{fmt(i.current, i.unit)}</span></Link>) : <p className="text-muted">No indicators linked yet.</p>}
            {r.basedOn?.length ? <p className="pt-2 text-[12px] text-muted">Based on: {r.basedOn.join(", ")}</p> : null}
            {decision && <p className="pt-2 text-[12px]">Linked decision: <Link to={`/executive/decisions/${decision.id}`} className="text-brand-700 hover:underline">{decision.title}</Link> ({decision.status})</p>}
          </CardBody></Card>
          <Card><CardHeader title="History" /><CardBody><Timeline items={r.history} name={L.person} /></CardBody></Card>
        </aside>
      </div>
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>{submitOpen && (
        <DialogContent title="Send for review" description="The reviewer gets an Inbox task. Editing is locked while the report is under review."
          footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button onClick={() => { act("submit", reviewer); setSubmitOpen(false); }}><Send /> Send</Button></>}>
          <Field label="Reviewer"><StaffSelect value={reviewer ?? "s-karim"} onChange={setReviewer} /></Field>
        </DialogContent>
      )}</Dialog>
    </Workspace>
  );
}
