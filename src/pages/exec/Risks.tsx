import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Dialog as RDialog } from "radix-ui";
import { ArrowUpRight, Check, Pencil, Plus, RotateCcw, ShieldAlert, X } from "lucide-react";
import type { DemoData, Risk } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent, SheetContent } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { saveRisk, setRiskStatus, type RiskInput } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { addDays, cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { fmt, indicatorHealth, riskLevel, riskOpen, riskScore, riskStatusLabel, type LiveIndicator } from "@/lib/exec";
import { AgentRunner, Chips, Facts, Field, selectCls, StaffSelect, StatusPill, Timeline } from "./ui";

const CATS: NonNullable<Risk["category"]>[] = ["Program delivery", "Financial", "Funding", "Safeguarding", "Operations", "People", "Reputation", "Data & technology"];
const AREAS = ["Organization", "School Upskilling", "Future Builders", "Fundraising", "Operations", "Curriculum"];
const SCALE = ["", "Rare", "Unlikely", "Possible", "Likely", "Almost certain"];
const IMPACT = ["", "Minimal", "Minor", "Moderate", "Major", "Severe"];

function ScoreChip({ r }: { r: Pick<Risk, "likelihood" | "impact"> }) {
  const sc = r.likelihood * r.impact; const lv = riskLevel(sc);
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] font-semibold tabular", lv.tone === "danger" ? "bg-red-50 text-red-800" : lv.tone === "warning" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800")}>{sc} · {lv.label}</span>;
}

function RiskEditor({ initial, onClose }: { initial: RiskInput; onClose: () => void }) {
  const [r, setR] = useState<RiskInput>(initial);
  const set = <K extends keyof RiskInput>(k: K, v: RiskInput[K]) => setR((x) => ({ ...x, [k]: v }));
  return (
    <DialogContent wide title={initial.id ? "Edit risk" : "Add a risk"} description="Score how likely it is and how serious it would be. The owner is notified."
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!r.title.trim() || !r.mitigation.trim()} onClick={() => { saveRisk(r); onClose(); }}>{initial.id ? "Save changes" : "Add to register"}</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2"><Input value={r.title} onChange={(e) => set("title", e.target.value)} placeholder="What could go wrong?" /></Field>
        <Field label="Description" className="sm:col-span-2"><Textarea rows={2} value={r.description ?? ""} onChange={(e) => set("description", e.target.value)} placeholder="Cause and consequence" /></Field>
        <Field label="Category"><select className={selectCls} value={r.category ?? ""} onChange={(e) => set("category", e.target.value as Risk["category"])}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Area"><select className={selectCls} value={r.area} onChange={(e) => set("area", e.target.value)}>{AREAS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label={`Likelihood: ${r.likelihood} (${SCALE[r.likelihood]})`}><input type="range" min={1} max={5} value={r.likelihood} onChange={(e) => set("likelihood", Number(e.target.value))} className="w-full accent-brand-600" /></Field>
        <Field label={`Impact: ${r.impact} (${IMPACT[r.impact]})`}><input type="range" min={1} max={5} value={r.impact} onChange={(e) => set("impact", Number(e.target.value))} className="w-full accent-brand-600" /></Field>
        <div className="sm:col-span-2 flex items-center gap-2 text-[13px]">Severity: <ScoreChip r={r} /></div>
        <Field label="Owner"><StaffSelect value={r.ownerId} onChange={(v) => set("ownerId", v)} /></Field>
        <Field label="Next review"><Input type="date" value={r.reviewDate ?? ""} onChange={(e) => set("reviewDate", e.target.value)} /></Field>
        <Field label="Mitigation plan" className="sm:col-span-2"><Textarea rows={2} value={r.mitigation} onChange={(e) => set("mitigation", e.target.value)} placeholder="What we will do to reduce it" /></Field>
      </div>
    </DialogContent>
  );
}

function RiskPanel({ r, onEdit, onClose }: { r: Risk; onEdit: () => void; onClose: () => void }) {
  const L = useLookup();
  const persona = usePersona();
  const [note, setNote] = useState("");
  const canManage = persona.role === "exec";
  const relLink = r.related ? ({ school: `/school-upskilling/schools/${r.related.id}`, project: `/executive/projects/${r.related.id}`, grant: `/fundraising/grants/${r.related.id}`, indicator: `/results/${r.related.id}`, opportunity: `/fundraising/opportunities/${r.related.id}`, program: "/executive/programs", obligation: "/fundraising/obligations", request: "/operations/requests" } as const)[r.related.kind] : undefined;
  return (
    <SheetContent title={r.title} className="max-w-[520px]">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-1.5"><ScoreChip r={r} /><StatusPill status={riskStatusLabel(r.status)} />{r.source === "AI suggestion" && <Badge tone="ai">From AI suggestion</Badge>}</div><h2 className="mt-2 text-[17px] font-semibold leading-snug">{r.title}</h2></div>
        <button onClick={onClose} className="rounded-md p-1.5 text-muted hover:bg-canvas" aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 scrollbar-thin">
        {r.description && <p className="text-[14px]">{r.description}</p>}
        <Facts items={[["Category", r.category ?? r.area], ["Owner", L.person(r.ownerId)], ["Likelihood", `${r.likelihood} · ${SCALE[r.likelihood]}`], ["Impact", `${r.impact} · ${IMPACT[r.impact]}`], ["Next review", r.reviewDate ? `${formatDate(r.reviewDate)} (${relativeDay(r.reviewDate)})` : "Not set"], ["Related to", r.related ? (relLink ? <Link to={relLink} className="text-brand-700 hover:underline">{r.related.label}</Link> : r.related.label) : "—"]]} />
        <div className="rounded-lg bg-canvas p-3"><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">Mitigation plan</p><p className="mt-1 text-[13.5px]">{r.mitigation}</p></div>
        {canManage && (
          <div className="space-y-2">
            <p className="text-[13px] font-semibold">Actions</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={onEdit}><Pencil /> Edit, re-score or reassign</Button>
              {riskOpen(r) && r.status !== "Escalated" && <Button size="sm" variant="danger" onClick={() => setRiskStatus(r.id, "Escalated", note || undefined)}><ArrowUpRight /> Escalate</Button>}
              {riskOpen(r) && r.status !== "Mitigating" && <Button size="sm" variant="ghost" onClick={() => setRiskStatus(r.id, "Mitigating", note || undefined)}>Mark mitigating</Button>}
              {riskOpen(r) ? <Button size="sm" variant="success" onClick={() => setRiskStatus(r.id, "Closed", note || undefined)}><Check /> Mark resolved</Button> : <Button size="sm" variant="secondary" onClick={() => setRiskStatus(r.id, "Open", note || undefined)}><RotateCcw /> Reopen</Button>}
            </div>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note for the history (e.g. why it is resolved)" />
            <p className="text-[11.5px] text-muted">Escalating adds the risk to the next leadership meeting and notifies the other co-founder and the owner.</p>
          </div>
        )}
        <div><p className="mb-2 text-[13px] font-semibold">History of changes</p><Timeline items={r.history ?? []} name={L.person} /></div>
      </div>
    </SheetContent>
  );
}

/** Risk Analysis Agent: reads deadlines, indicators and opportunities and proposes risks that are not in the register yet. */
function suggestRisks(d: DemoData, inds: LiveIndicator[]): RiskInput[] {
  const has = (s: string) => d.risks.some((r) => riskOpen(r) && (r.title.includes(s) || r.related?.id === s));
  const out: RiskInput[] = [];
  for (const o of d.obligations.filter((o) => ["Drafting", "Upcoming"].includes(o.status) && o.due <= addDays(DEMO_TODAY, 45))) {
    const g = d.grants.find((x) => x.id === o.grantId)!;
    if (has(o.id)) continue;
    out.push({ title: `Donor report may be late: ${o.title} (${g.id})`, description: `“${o.title}” for ${g.title} is due ${formatDate(o.due, { day: "numeric", month: "long" })} and is still ${o.status.toLowerCase()}. A late report puts the relationship with the donor at risk.`, area: "Fundraising", category: "Funding", likelihood: o.status === "Upcoming" ? 3 : 2, impact: 4, ownerId: o.ownerId, mitigation: "Agree a drafting schedule now, with M&E figure checks two weeks before the deadline.", reviewDate: addDays(DEMO_TODAY, 7), related: { kind: "obligation", id: o.id, label: o.title }, source: "AI suggestion" });
  }
  for (const i of inds.filter((i) => indicatorHealth(i) === "off" && i.grantIds.length && !i.illustrative)) {
    if (has(i.id) || has(i.name)) continue;
    out.push({ title: `Grant commitment at risk: ${i.name} (${i.code})`, description: `${i.name} is at ${fmt(i.current, i.unit)} of ${fmt(i.target, i.unit)} and is committed in ${i.grantIds.join(", ")}. Missing it would weaken the next donor reports.`, area: i.program === "SU" ? "School Upskilling" : "Future Builders", category: "Program delivery", likelihood: 3, impact: 3, ownerId: i.ownerId, mitigation: "Agree a recovery plan with the owner and tell the donor early if the target will move.", reviewDate: addDays(DEMO_TODAY, 14), related: { kind: "indicator", id: i.id, label: `${i.code} ${i.name}` }, source: "AI suggestion" });
  }
  for (const o of d.opportunities.filter((o) => ["Identified", "Qualifying"].includes(o.stage) && o.deadline <= addDays(DEMO_TODAY, 100))) {
    if (has(o.id)) continue;
    out.push({ title: `Not enough time to apply: ${o.title}`, description: `${o.funder} closes on ${formatDate(o.deadline, { day: "numeric", month: "long", year: "numeric" })}; the opportunity is still at ${o.stage.toLowerCase()}.`, area: "Fundraising", category: "Funding", likelihood: 2, impact: 3, ownerId: o.ownerId, mitigation: "Take the go / no-go decision this month so drafting can start.", reviewDate: addDays(DEMO_TODAY, 10), related: { kind: "opportunity", id: o.id, label: o.title }, source: "AI suggestion" });
  }
  return out;
}

export function Risks() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const [sp, setSp] = useSearchParams();
  const [f, setF] = useState<"open" | "high" | "escalated" | "mine" | "resolved" | "all">("open");
  const [cell, setCell] = useState<[number, number] | null>(null);
  const [edit, setEdit] = useState<RiskInput>();
  const [picked, setPicked] = useState<number[]>([]);
  const selId = sp.get("r");
  const sel = d.risks.find((r) => r.id === selId);
  const canManage = persona.role === "exec";
  const list = d.risks.filter((r) => (f === "open" ? riskOpen(r) : f === "high" ? riskOpen(r) && riskScore(r) >= 10 : f === "escalated" ? r.status === "Escalated" : f === "mine" ? riskOpen(r) && r.ownerId === persona.staffId : f === "resolved" ? !riskOpen(r) : true) && (!cell || (r.likelihood === cell[0] && r.impact === cell[1]))).sort((a, b) => riskScore(b) - riskScore(a));
  const open = d.risks.filter(riskOpen);
  const blank: RiskInput = { title: "", area: "Organization", category: "Program delivery", likelihood: 3, impact: 3, ownerId: persona.staffId ?? "s-rana", mitigation: "", reviewDate: addDays(DEMO_TODAY, 14), source: "Manual" };
  return (
    <Workspace area="executive" title="Risks & issues" description="What could stop CodeBrave from delivering, how serious it is, who owns it and what we are doing about it. Open a risk to update, escalate or resolve it."
      actions={canManage && <Button onClick={() => setEdit(blank)}><Plus /> Add risk</Button>}>
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Card><CardHeader title="Heat map" subtitle="Open risks · click a cell to filter" /><CardBody>
            <div className="flex gap-2">
              <div className="flex flex-col justify-between py-1 text-[10.5px] text-muted [writing-mode:vertical-rl] rotate-180">Likelihood →</div>
              <div className="flex-1">
                <div className="grid grid-cols-5 gap-1">{[5, 4, 3, 2, 1].flatMap((l) => [1, 2, 3, 4, 5].map((i) => { const n = open.filter((r) => r.likelihood === l && r.impact === i).length; const sc = l * i; const on = cell?.[0] === l && cell?.[1] === i; return (
                  <button key={`${l}${i}`} onClick={() => setCell(on ? null : [l, i])} aria-label={`Likelihood ${l}, impact ${i}: ${n} risk${n === 1 ? "" : "s"}`} className={cn("flex aspect-square items-center justify-center rounded text-[12px] font-semibold", sc >= 15 ? "bg-red-200" : sc >= 10 ? "bg-red-100" : sc >= 5 ? "bg-amber-100" : "bg-emerald-50", n ? "text-fg" : "text-transparent", on && "ring-2 ring-brand-600")}>{n || "·"}</button>
                ); }))}</div>
                <p className="mt-1 text-center text-[10.5px] text-muted">Impact →</p>
              </div>
            </div>
            <ul className="mt-3 space-y-1 text-[11.5px] text-muted"><li><span className="me-1.5 inline-block size-2.5 rounded-sm bg-red-200 align-middle" />Critical 15+ · <span className="mx-1 inline-block size-2.5 rounded-sm bg-red-100 align-middle" />High 10–14</li><li><span className="me-1.5 inline-block size-2.5 rounded-sm bg-amber-100 align-middle" />Medium 5–9 · <span className="mx-1 inline-block size-2.5 rounded-sm bg-emerald-50 align-middle ring-1 ring-emerald-200" />Low 1–4</li></ul>
            {cell && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setCell(null)}>Clear cell filter</Button>}
          </CardBody></Card>
          <Card className="p-4 text-[13px]"><p className="font-semibold">Summary</p><ul className="mt-1.5 space-y-1 text-muted"><li>{open.length} open · {open.filter((r) => riskScore(r) >= 10).length} high or critical</li><li>{open.filter((r) => r.status === "Escalated").length} escalated · {open.filter((r) => r.reviewDate && r.reviewDate < DEMO_TODAY).length} overdue for review</li><li>{d.risks.filter((r) => !riskOpen(r)).length} resolved</li></ul></Card>
        </div>
        <div className="space-y-4">
          <Chips value={f} onChange={setF} options={[{ value: "open", label: "Open", count: open.length }, { value: "high", label: "High & critical", count: open.filter((r) => riskScore(r) >= 10).length }, { value: "escalated", label: "Escalated", count: open.filter((r) => r.status === "Escalated").length }, { value: "mine", label: "I own" }, { value: "resolved", label: "Resolved", count: d.risks.length - open.length }, { value: "all", label: "All" }]} />
          <Card className="overflow-hidden">
            {list.length === 0 ? <div className="p-6"><EmptyState icon={<ShieldAlert />} title="No risks match" body="Change the filter, or add a risk." /></div> : (
              <ul className="divide-y divide-line">{list.map((r) => (
                <li key={r.id}><button onClick={() => setSp({ r: r.id })} className="flex w-full flex-wrap items-start gap-3 px-4 py-3 text-left hover:bg-canvas/60">
                  <ScoreChip r={r} />
                  <span className="min-w-0 flex-1"><span className="block font-medium">{r.title}</span><span className="mt-0.5 block text-[12.5px] text-muted">{r.category ?? r.area} · owner {L.person(r.ownerId)}{r.reviewDate ? ` · review ${relativeDay(r.reviewDate)}` : ""}{r.related ? ` · ${r.related.label}` : ""}</span><span className="mt-0.5 block truncate text-[12.5px] text-muted">Mitigation: {r.mitigation}</span></span>
                  <span className="flex items-center gap-1.5">{r.source === "AI suggestion" && <Badge tone="ai">AI</Badge>}<StatusPill status={riskStatusLabel(r.status)} /></span>
                </button></li>
              ))}</ul>
            )}
          </Card>
          {canManage && (
            <AgentRunner agent="Risk Analysis Agent" purpose="Looks at donor deadlines, off-track indicators and funding deadlines for risks not yet in the register." steps={["Reading donor obligations", "Reading indicators committed to grants", "Reading funding deadlines", "Checking the register for duplicates"]} startLabel="Suggest risks"
              run={() => { setPicked([]); return suggestRisks(d, inds); }}
              render={(xs) => xs.length ? (
                <div className="space-y-2">
                  <p className="text-[13px] text-muted">{xs.length} possible risk{xs.length > 1 ? "s" : ""} found. Select the ones to add; you can edit them afterwards.</p>
                  {xs.map((x, i) => (
                    <label key={x.title} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3", picked.includes(i) ? "border-brand-300 bg-brand-50/50" : "border-line bg-surface")}>
                      <input type="checkbox" className="mt-1 accent-brand-600" checked={picked.includes(i)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, i] : p.filter((y) => y !== i)))} />
                      <span className="min-w-0 flex-1 text-[13px]"><span className="flex flex-wrap items-center gap-2 font-medium">{x.title}<ScoreChip r={x} /></span><span className="mt-0.5 block text-muted">{x.description}</span><span className="mt-0.5 block text-muted">Suggested owner {L.person(x.ownerId)} · mitigation: {x.mitigation}</span></span>
                    </label>
                  ))}
                </div>
              ) : <p className="text-[13.5px]">No new risks found: everything relevant is already in the register.</p>}
              applyLabel="Add selected to the register" onApply={(xs) => { xs.filter((_, i) => picked.includes(i)).forEach((x) => saveRisk(x)); }} />
          )}
        </div>
      </div>
      <RDialog.Root open={!!sel} onOpenChange={(o) => !o && setSp({})}>{sel && <RiskPanel r={sel} onClose={() => setSp({})} onEdit={() => setEdit({ ...sel })} />}</RDialog.Root>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(undefined)}>{edit && <RiskEditor initial={edit} onClose={() => setEdit(undefined)} />}</Dialog>
    </Workspace>
  );
}
