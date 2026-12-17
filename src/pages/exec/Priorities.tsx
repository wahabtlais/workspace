import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import type { KeyResult, Priority } from "@/data/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Progress, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { savePriority, newId } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { cn, formatDate } from "@/lib/utils";
import { DEPARTMENTS, HEALTH_LABEL, priorityProgress, projectState, type Health } from "@/lib/exec";
import { AgentRunner, Chips, Field, HealthBadge, PROGRESS_TONE, selectCls, StaffSelect, StatusPill } from "./ui";

function Editor({ initial, onClose }: { initial: Priority; onClose: () => void }) {
  const d = useData();
  const [p, setP] = useState<Priority>(initial);
  const setKr = (i: number, kr: Partial<KeyResult>) => setP((x) => ({ ...x, keyResults: x.keyResults.map((k, j) => (j === i ? { ...k, ...kr } : k)) }));
  const ok = p.objective.trim() && p.keyResults.length && p.keyResults.every((k) => k.text.trim() && (k.indicatorId || (k.target ?? 0) > 0));
  return (
    <DialogContent wide title={initial.objective ? "Edit objective" : "New objective"} description="Link key results to indicators wherever one exists, so progress updates by itself."
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!ok} onClick={() => { savePriority(p, initial.objective ? "Objective edited" : "Objective created"); onClose(); }}>Save objective</Button></>}>
      <div className="space-y-3">
        <Field label="Objective"><Input value={p.objective} onChange={(e) => setP({ ...p, objective: e.target.value })} placeholder="What the organization wants to achieve" /></Field>
        <Field label="Description"><Textarea rows={2} value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Accountable co-founder"><StaffSelect value={p.ownerId} onChange={(v) => setP({ ...p, ownerId: v })} filter={(dep) => dep === "Executive"} /></Field>
          <Field label="Lead team"><select className={selectCls} value={p.department ?? ""} onChange={(e) => setP({ ...p, department: e.target.value as Priority["department"] })}>{DEPARTMENTS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Deadline"><Input type="date" value={p.deadline ?? ""} onChange={(e) => setP({ ...p, deadline: e.target.value })} /></Field>
        </div>
        <Field label="Contributing team members" hint="They contribute updates; direction and final decisions stay with the co-founders.">
          <div className="grid max-h-32 grid-cols-2 gap-1 overflow-y-auto rounded-lg border border-line p-2 scrollbar-thin">{d.staff.filter((s) => s.department !== "Executive").map((s) => <label key={s.id} className="flex items-center gap-2 text-[13px] font-normal"><input type="checkbox" checked={p.contributors?.includes(s.id) ?? false} onChange={(e) => setP({ ...p, contributors: e.target.checked ? [...(p.contributors ?? []), s.id] : (p.contributors ?? []).filter((x) => x !== s.id) })} />{s.name}</label>)}</div>
        </Field>
        <div>
          <p className="text-[13px] font-medium">Key results</p>
          <div className="mt-1 space-y-2">{p.keyResults.map((k, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-line p-2.5 sm:grid-cols-[1fr_200px_auto]">
              <Input value={k.text} onChange={(e) => setKr(i, { text: e.target.value })} placeholder="Key result, e.g. 12 internship placements" />
              <select className={selectCls} value={k.indicatorId ?? ""} onChange={(e) => setKr(i, { indicatorId: e.target.value || undefined })}><option value="">Tracked manually</option>{d.indicators.map((x) => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select>
              <Button size="icon-sm" variant="ghost" aria-label="Remove key result" onClick={() => setP({ ...p, keyResults: p.keyResults.filter((_, j) => j !== i) })}><Trash2 /></Button>
              {!k.indicatorId && <div className="flex flex-wrap items-center gap-2 sm:col-span-3 text-[12.5px]">Current <Input type="number" className="w-20" value={k.current ?? 0} onChange={(e) => setKr(i, { current: Number(e.target.value) })} /> of target <Input type="number" className="w-20" value={k.target ?? 1} onChange={(e) => setKr(i, { target: Number(e.target.value) })} /><Input className="w-40" placeholder="unit (optional)" value={k.unit ?? ""} onChange={(e) => setKr(i, { unit: e.target.value })} /></div>}
            </div>
          ))}</div>
          <Button size="sm" variant="ghost" className="mt-1" onClick={() => setP({ ...p, keyResults: [...p.keyResults, { text: "", progress: 0, current: 0, target: 1 }] })}><Plus /> Add key result</Button>
        </div>
        <Field label="Related initiatives (projects)"><div className="flex flex-wrap gap-1.5">{d.orgProjects.map((x) => { const on = p.initiativeIds?.includes(x.id); return <button key={x.id} type="button" onClick={() => setP({ ...p, initiativeIds: on ? p.initiativeIds!.filter((y) => y !== x.id) : [...(p.initiativeIds ?? []), x.id] })} className={cn("rounded-full border px-2.5 py-0.5 text-[12px] font-normal", on ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line text-muted")}>{x.name}</button>; })}</div></Field>
      </div>
    </DialogContent>
  );
}

export function Priorities() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const [sp] = useSearchParams();
  const [f, setF] = useState<"all" | Health>("all");
  const [edit, setEdit] = useState<Priority>();
  const canEdit = persona.role === "exec";
  const rows = d.priorities.map((p) => ({ p, pr: priorityProgress(p, inds) }));
  const focus = sp.get("p");
  useEffect(() => { if (focus) document.getElementById(focus)?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [focus]);
  const blank = (): Priority => ({ id: newId("pri"), objective: "", ownerId: persona.staffId ?? "s-rana", department: "Executive", deadline: "2027-06-30", keyResults: [{ text: "", progress: 0, current: 0, target: 1 }], contributors: [], initiativeIds: [] });
  return (
    <Workspace area="executive" title="Strategic priorities" description="The organization’s objectives for 2026–27. Key results linked to an indicator update automatically from live records; teams contribute, the co-founders set direction."
      actions={canEdit && <Button onClick={() => setEdit(blank())}><Plus /> New objective</Button>}>
      <div className="flex flex-wrap items-center gap-3">
        <Chips value={f} onChange={setF} options={[{ value: "all", label: "All objectives", count: rows.length }, ...(["on", "risk", "off"] as Health[]).map((h) => ({ value: h, label: HEALTH_LABEL[h], count: rows.filter((r) => r.pr.health === h).length }))]} />
        <p className="ms-auto text-[12px] text-subtle">An objective is as healthy as its weakest key result.</p>
      </div>
      <div className="space-y-4">
        {rows.filter((r) => f === "all" || r.pr.health === f).map(({ p, pr }) => (
          <Card key={p.id} id={p.id} className={cn("scroll-mt-20 p-5", focus === p.id && "ring-2 ring-brand-200")}>
            <div className="flex flex-wrap items-start gap-3">
              <span className="mt-0.5 flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Target className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-[16px] font-semibold">{p.objective}</h2><HealthBadge health={pr.health} /></div>
                {p.description && <p className="mt-1 text-[13.5px] text-muted">{p.description}</p>}
                <p className="mt-1.5 text-[12.5px] text-muted">Accountable: <span className="font-medium text-fg">{L.person(p.ownerId)}</span> · Lead team: {p.department ?? "Executive"}{p.deadline ? ` · by ${formatDate(p.deadline, { month: "long", year: "numeric" })}` : ""}{p.contributors?.length ? ` · Contributors: ${p.contributors.map((c) => L.person(c).split(" ")[0]).join(", ")}` : ""}</p>
              </div>
              <div className="w-40 shrink-0"><p className="text-right text-[22px] font-semibold tabular">{pr.pct}%</p><Progress value={pr.pct} tone={PROGRESS_TONE[pr.health]} className="mt-1" /><p className="mt-1 text-right text-[11px] text-subtle">average of key results</p></div>
              {canEdit && <Button size="sm" variant="ghost" onClick={() => setEdit(p)}><Pencil /> Edit</Button>}
            </div>
            <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
              {p.keyResults.map((k, i) => { const v = pr.vals[i]; return (
                <li key={i} className="grid items-center gap-2 px-3 py-2.5 text-[13px] sm:grid-cols-[1fr_150px_170px_110px]">
                  <span>{k.text}</span>
                  <span className="tabular font-medium">{v.label}</span>
                  <span className="flex items-center gap-2"><Progress value={v.pct} tone={PROGRESS_TONE[v.health]} /><span className="w-9 text-right tabular text-muted">{v.pct}%</span></span>
                  <span className="text-[11.5px] text-muted">{v.code ? <Link to={`/results/${k.indicatorId}`} className="text-brand-700 hover:underline">{v.code}</Link> : null}{v.code ? " · " : ""}{v.illustrative ? "illustrative" : v.code ? "live" : "manual"}</span>
                </li>
              ); })}
            </ul>
            {!!p.initiativeIds?.length && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px]"><span className="text-muted">Initiatives:</span>{p.initiativeIds.map((id) => { const op = d.orgProjects.find((x) => x.id === id); return op ? <Link key={id} to={`/executive/projects/${id}`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 hover:bg-canvas">{op.name}<StatusPill status={projectState(op, d).health} /></Link> : null; })}</div>
            )}
          </Card>
        ))}
      </div>
      <AgentRunner agent="Priorities review" purpose="Identifies objectives at risk and explains what is driving their progress." steps={["Reading key results", "Reading linked indicators", "Checking initiatives and risks", "Summarising"]} startLabel="Identify objectives at risk"
        run={() => rows.filter((r) => r.pr.health !== "on")}
        render={(xs) => xs.length ? (
          <ul className="space-y-2 text-[13.5px]">{xs.map(({ p, pr }) => { const worst = p.keyResults.map((k, i) => ({ k, v: pr.vals[i] })).sort((a, b) => a.v.pct - b.v.pct)[0]; const ini = (p.initiativeIds ?? []).map((id) => d.orgProjects.find((x) => x.id === id)).filter(Boolean).filter((x) => projectState(x!, d).health !== "On track"); return (
            <li key={p.id}><span className="font-semibold">{p.objective}</span>: {HEALTH_LABEL[pr.health].toLowerCase()}, mainly because “{worst.k.text}” is at {worst.v.label} ({worst.v.pct}%).{ini.length ? ` Related initiative${ini.length > 1 ? "s" : ""} ${ini.map((x) => `“${x!.name}”`).join(", ")} ${ini.length > 1 ? "are" : "is"} also at risk.` : ""}{worst.v.illustrative ? " This figure is illustrative; confirm it with the owner." : ""}</li>
          ); })}</ul>
        ) : <p className="text-[13.5px]">All objectives are on track.</p>} />
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(undefined)}>{edit && <Editor initial={edit} onClose={() => setEdit(undefined)} />}</Dialog>
    </Workspace>
  );
}
