/* Co-founder Home: a personal, customisable dashboard. Edit mode is explicit (like the iPhone Control Center):
   outside edit mode widgets are plain, clickable cards; inside it they can be added, removed, reordered and resized. */
import { useState, type DragEvent } from "react";
import { Link } from "react-router";
import { ArrowDown, ArrowUp, Check, CircleAlert, GripVertical, LayoutGrid, Plus, RotateCcw, X } from "lucide-react";
import type { DashboardWidget } from "@/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { useDemo } from "@/store/demoStore";
import { useData, useInbox, usePersona } from "@/store/hooks";
import { toast } from "@/store/uiStore";
import { useLiveIndicators } from "@/lib/indicators";
import { addDays, cn, DEMO_TODAY, formatDate } from "@/lib/utils";
import { indicatorHealth, rankDecisions, RESPONSIBILITY, riskOpen, riskScore } from "@/lib/exec";
import { defaultLayout, WIDGETS, widgetDef, type WidgetDef } from "./widgets";

const SPAN: Record<DashboardWidget["size"], string> = { s: "xl:col-span-1", m: "md:col-span-1 xl:col-span-2", l: "md:col-span-2 xl:col-span-4" };
const SIZE_LABEL: Record<DashboardWidget["size"], string> = { s: "Small", m: "Medium", l: "Wide" };

function Preview({ kind }: { kind: WidgetDef["preview"] }) {
  const bar = "rounded-sm bg-slate-200";
  return (
    <div className="flex h-16 flex-col justify-center gap-1.5 rounded-lg bg-canvas p-2.5" aria-hidden>
      {kind === "kpis" && <div className="grid grid-cols-3 gap-1.5">{[70, 45, 90].map((w) => <div key={w} className="rounded bg-surface p-1.5 ring-1 ring-line"><div className={cn(bar, "h-1.5 w-2/3")} /><div className="mt-1.5 h-1 rounded-full bg-slate-100"><div className="h-1 rounded-full bg-brand-400" style={{ width: `${w}%` }} /></div></div>)}</div>}
      {kind === "list" && [80, 65, 72].map((w) => <div key={w} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-200" /><div className={cn(bar, "h-1.5")} style={{ width: `${w}%` }} /></div>)}
      {kind === "chart" && <div className="flex h-10 items-end gap-1.5">{[40, 70, 55, 85, 60, 75].map((h, i) => <div key={i} className="flex-1 rounded-t-sm bg-brand-300" style={{ height: `${h}%` }} />)}</div>}
      {kind === "text" && [95, 80, 88, 60].map((w) => <div key={w} className={cn("h-1.5 rounded-sm bg-ai-200")} style={{ width: `${w}%` }} />)}
      {kind === "tiles" && <div className="grid grid-cols-4 gap-1.5">{[1, 2, 3, 4].map((i) => <div key={i} className="h-8 rounded bg-surface ring-1 ring-line" />)}</div>}
    </div>
  );
}

function Library({ layout, onAdd }: { layout: DashboardWidget[]; onAdd: (w: WidgetDef) => void }) {
  return (
    <DialogContent wide title="Add a widget" description="Widgets show live information from the workspace. You can resize or remove them later."
      footer={<DialogClose asChild><Button>Done</Button></DialogClose>}>
      <div className="grid gap-3 sm:grid-cols-2">
        {WIDGETS.map((w) => { const added = layout.some((x) => x.id === w.id); return (
          <div key={w.id} className={cn("flex flex-col rounded-xl border p-3", added ? "border-line bg-canvas/50" : "border-line hover:border-brand-300")}>
            <Preview kind={w.preview} />
            <div className="mt-2.5 flex items-start gap-2"><span className="mt-0.5 text-muted [&_svg]:size-4">{w.icon}</span><div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{w.name}</p><p className="text-[12.5px] text-muted">{w.description}</p><p className="mt-1 text-[11.5px] text-subtle">Sizes: {w.sizes.map((s) => SIZE_LABEL[s]).join(", ")}</p></div></div>
            <div className="mt-3">{added ? <Badge tone="success"><Check />On your dashboard</Badge> : <Button size="sm" variant="secondary" onClick={() => onAdd(w)}><Plus /> Add</Button>}</div>
          </div>
        ); })}
      </div>
    </DialogContent>
  );
}

function Greeting({ editing, onEdit }: { editing: boolean; onEdit: () => void }) {
  const d = useData();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const inbox = useInbox().filter((i) => i.status === "open");
  const pending = rankDecisions(d.decisions);
  const week = pending.filter((x) => x.due <= addDays(DEMO_TODAY, 7));
  const off = inds.filter((i) => indicatorHealth(i) === "off");
  const high = d.risks.filter((r) => riskOpen(r) && riskScore(r) >= 12);
  const donor = d.obligations.filter((o) => !["Submitted", "Approved"].includes(o.status) && o.due <= addDays(DEMO_TODAY, 30));
  const unread = inbox.filter((i) => !i.read).length;
  const chips = [
    { n: week.length, label: `decision${week.length === 1 ? "" : "s"} due this week`, to: "/executive/decisions", tone: "danger" as const },
    { n: off.length, label: `indicator${off.length === 1 ? "" : "s"} off track`, to: "/results", tone: "warning" as const },
    { n: high.length, label: `high risk${high.length === 1 ? "" : "s"}`, to: "/executive/risks", tone: "danger" as const },
    { n: donor.length, label: `donor deadline${donor.length === 1 ? "" : "s"} in 30 days`, to: "/fundraising/obligations", tone: "warning" as const },
  ].filter((c) => c.n > 0);
  const healthy = inds.filter((i) => indicatorHealth(i) === "on").length;
  return (
    <header className="mb-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">{formatDate(DEMO_TODAY, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          <h1 className="mt-0.5 text-[26px] font-semibold leading-tight">Good morning, {persona.name.split(" ")[0]}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13.5px] text-muted"><Badge tone="outline">{persona.title}</Badge><span>{RESPONSIBILITY[persona.staffId ?? ""] ?? persona.summary}</span></p>
        </div>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onEdit}><LayoutGrid /> Edit dashboard</Button>
          </div>
        )}
      </div>
      <div className="mt-4 rounded-xl border border-line bg-surface p-4 shadow-card">
        <p className="text-[14px]"><span className="font-semibold">Organization status: </span>{healthy} of {inds.length} indicators on track{pending.length ? `, ${pending.length} decision${pending.length === 1 ? "" : "s"} waiting` : ""}{high.length ? `, ${high.length} high risk${high.length === 1 ? "" : "s"} open` : ""}.</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {chips.map((c) => <Link key={c.label} to={c.to} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium ring-1 ring-inset hover:brightness-95", c.tone === "danger" ? "bg-red-50 text-red-800 ring-red-200" : "bg-amber-50 text-amber-900 ring-amber-200")}><CircleAlert className="size-3.5" /><span className="tabular">{c.n}</span> {c.label}</Link>)}
          <Link to="/inbox" className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-fg ring-1 ring-inset ring-line hover:bg-slate-100"><span className="tabular">{inbox.length}</span> open in Inbox{unread ? ` · ${unread} unread` : ""}</Link>
        </div>
      </div>
    </header>
  );
}

export function ExecDashboard() {
  const persona = usePersona();
  const saved = useDemo((s) => s.layouts[persona.id]);
  const setLayout = useDemo((s) => s.setLayout);
  const layout = saved ?? defaultLayout(persona.id);
  const [draft, setDraft] = useState<DashboardWidget[] | null>(null);
  const [lib, setLib] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const editing = draft !== null;
  const view = (draft ?? layout).filter((w) => widgetDef(w.id));
  const first = persona.name.split(" ")[0];

  const move = (from: number, to: number) => setDraft((xs) => { if (!xs || to < 0 || to >= xs.length) return xs; const out = [...xs]; const [it] = out.splice(from, 1); out.splice(to, 0, it); return out; });
  const onDrop = (e: DragEvent, to: number) => { e.preventDefault(); if (drag !== null && drag !== to) move(drag, to); setDrag(null); setOver(null); };
  const done = () => { setLayout(persona.id, draft); setDraft(null); toast({ tone: "success", title: "Dashboard saved", body: `Saved for ${first} only, in this browser session.` }); };
  const restore = () => { setDraft(defaultLayout(persona.id)); toast({ tone: "info", title: "Default layout restored", body: "Choose Done to keep it." }); };

  return (
    <>
      <Greeting editing={editing} onEdit={() => setDraft(layout)} />
      {editing && (
        <div className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/95 px-4 py-3 shadow-card backdrop-blur">
          <LayoutGrid className="size-4 text-brand-700" />
          <p className="min-w-0 flex-1 text-[13.5px] text-brand-900"><span className="font-semibold">Editing {first}’s dashboard.</span> Drag a widget by its handle or use the arrows. Choose a size, or remove widgets you don’t need.</p>
          <Button size="sm" variant="secondary" onClick={() => setLib(true)}><Plus /> Add widget</Button>
          <Button size="sm" variant="ghost" onClick={restore}><RotateCcw /> Restore default</Button>
          <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          <Button size="sm" onClick={done}><Check /> Done</Button>
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-4">
        {view.map((w, i) => {
          const def = widgetDef(w.id)!;
          const size = def.sizes.includes(w.size) ? w.size : def.sizes[def.sizes.length - 1];
          if (!editing) return <section key={w.id} className={cn("min-w-0", SPAN[size])} aria-label={def.name}>{def.render(size)}</section>;
          return (
            <section key={w.id} aria-label={`${def.name} (editing)`} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDrop={(e) => onDrop(e, i)} onDragLeave={() => setOver((o) => (o === i ? null : o))}
              className={cn("min-w-0 rounded-2xl border-2 border-dashed p-1.5 transition", SPAN[size], over === i && drag !== i ? "border-brand-500 bg-brand-50" : "border-brand-200 bg-brand-50/40", drag === i && "opacity-50")}>
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5 px-1">
                <span draggable onDragStart={() => setDrag(i)} onDragEnd={() => { setDrag(null); setOver(null); }} className="cursor-grab rounded-md p-1 text-brand-700 hover:bg-brand-100 active:cursor-grabbing" title="Drag to move" aria-hidden><GripVertical className="size-4" /></span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-brand-900">{def.name}</span>
                {def.sizes.length > 1 && <div className="inline-flex rounded-md border border-brand-200 bg-surface p-0.5" role="group" aria-label="Size">{def.sizes.map((s) => <button key={s} onClick={() => setDraft((xs) => xs!.map((x, j) => (j === i ? { ...x, size: s } : x)))} aria-pressed={size === s} className={cn("rounded px-2 py-0.5 text-[11.5px] font-medium", size === s ? "bg-brand-600 text-white" : "text-muted hover:text-fg")}>{SIZE_LABEL[s]}</button>)}</div>}
                <Button size="icon-sm" variant="ghost" aria-label={`Move ${def.name} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp /></Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Move ${def.name} later`} disabled={i === view.length - 1} onClick={() => move(i, i + 1)}><ArrowDown /></Button>
                <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" aria-label={`Remove ${def.name}`} onClick={() => setDraft((xs) => xs!.filter((_, j) => j !== i))}><X /></Button>
              </div>
              <div className="pointer-events-none select-none opacity-90" aria-hidden>{def.render(size)}</div>
            </section>
          );
        })}
        {editing && (
          <button onClick={() => setLib(true)} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 text-brand-700 hover:bg-brand-50 md:col-span-1 xl:col-span-2">
            <Plus className="size-5" /><span className="text-[14px] font-medium">Add a widget</span><span className="text-[12px] text-muted">{WIDGETS.length - view.length} more available</span>
          </button>
        )}
      </div>
      {!editing && view.length === 0 && (
        <div className="rounded-xl border border-dashed border-line-strong p-10 text-center"><p className="font-medium">Your dashboard is empty</p><p className="mt-1 text-[13px] text-muted">Add the widgets you want to see first.</p><Button className="mt-4" onClick={() => { setDraft([]); setLib(true); }}><Plus /> Add widgets</Button></div>
      )}
      <p className="mt-6 text-[12px] text-subtle">{saved ? "Your customised layout" : "Default layout for your role"} · Customisations are saved for {first} in this browser session only (prototype).</p>
      <Dialog open={lib} onOpenChange={setLib}>{lib && <Library layout={draft ?? layout} onAdd={(w) => { setDraft((xs) => [...(xs ?? layout), { id: w.id, size: w.sizes.includes("m") ? "m" : w.sizes[0] }]); toast({ tone: "success", title: `${w.name} added`, body: "Placed at the end. Move it where you want it." }); }} />}</Dialog>
    </>
  );
}
