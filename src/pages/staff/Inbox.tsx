import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Bell, Check, CheckCheck, ExternalLink, Inbox as InboxIcon, MessageSquare, RotateCcw, Search, Sparkles, X } from "lucide-react";
import type { InboxItem } from "@/data/types";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { useDemo } from "@/store/demoStore";
import { useData, useInbox, useLookup, useNotifications, usePersona } from "@/store/hooks";
import { decideRequest } from "@/store/opsActions";
import { decideDecision, replyInfoRequest } from "@/store/execActions";
import { cn, DEMO_TODAY, relativeDay } from "@/lib/utils";
import { KIND_META } from "./home/widgets";

type Category = "Approvals" | "Requests" | "Alerts" | "Tasks" | "Follow-ups" | "Updates" | "AI";
const CATS: { key: "all" | Category; label: string }[] = [
  { key: "all", label: "All" }, { key: "Approvals", label: "Approvals & reviews" }, { key: "Requests", label: "Requests to you" }, { key: "Alerts", label: "Alerts" },
  { key: "Tasks", label: "Tasks" }, { key: "Follow-ups", label: "Follow-ups" }, { key: "Updates", label: "Updates" }, { key: "AI", label: "AI notifications" },
];

/** One row in the Inbox: an actionable item or a notification (update). */
interface Row { id: string; kind: "item" | "note"; cat: Category; title: string; detail: string; link?: string; at: string; due?: string; high: boolean; read: boolean; open: boolean; from: string; item?: InboxItem }

function categorise(i: InboxItem): Category {
  if (i.kind === "approval" || i.kind === "review") return "Approvals";
  if (i.kind === "alert") return "Alerts";
  if (i.ref?.startsWith("irq-")) return "Requests";
  if (i.source === "Meetings" || /^(Follow-up|Act on|Decision declined)/.test(i.title)) return "Follow-ups";
  if (/AI|agent/i.test(i.source)) return "AI";
  if (i.kind === "mention") return "Updates";
  return "Tasks";
}

function ReplyDialog({ reqId, onClose }: { reqId: string; onClose: () => void }) {
  const d = useData();
  const L = useLookup();
  const r = d.infoRequests.find((x) => x.id === reqId);
  const [text, setText] = useState("");
  if (!r) return null;
  return (
    <DialogContent title={`Reply to ${L.person(r.fromId)}`} description={r.topic}
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!text.trim()} onClick={() => { replyInfoRequest(r.id, text); onClose(); }}>Send answer</Button></>}>
      <div className="space-y-2 rounded-lg bg-canvas p-3 text-[13px]">{r.thread.map((t, i) => <p key={i}><span className="font-medium">{L.person(t.by)}: </span>{t.text}</p>)}</div>
      <Textarea className="mt-3" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your answer" />
    </DialogContent>
  );
}

export default function Inbox() {
  const items = useInbox();
  const notes = useNotifications();
  const d = useData();
  const persona = usePersona();
  const nav = useNavigate();
  const complete = useDemo((s) => s.completeInbox);
  const update = useDemo((s) => s.update);
  const markAll = useDemo((s) => s.markNotificationsRead);
  const [cat, setCat] = useState<"all" | Category>("all");
  const [status, setStatus] = useState<"open" | "done">("open");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState<string>();
  const [reply, setReply] = useState<string>();

  const rows: Row[] = useMemo(() => [
    ...items.map((i) => ({ id: i.id, kind: "item" as const, cat: categorise(i), title: i.title, detail: i.detail, link: i.link, at: i.createdAt, due: i.due, high: i.priority === "high", read: !!i.read || i.status === "done", open: i.status === "open", from: i.source, item: i })),
    ...notes.map((n) => ({ id: n.id, kind: "note" as const, cat: (n.tone === "ai" ? "AI" : "Updates") as Category, title: n.text, detail: "", link: n.link, at: n.at, high: n.tone === "danger", read: n.read, open: !n.read, from: "Notification" })),
  ], [items, notes]);
  const visible = rows.filter((r) => (cat === "all" || r.cat === cat) && (status === "open" ? r.open : !r.open) && (!unreadOnly || !r.read) && (!q.trim() || `${r.title} ${r.detail} ${r.from}`.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Number(b.high) - Number(a.high) || (a.due ?? "9999").localeCompare(b.due ?? "9999") || b.at.localeCompare(a.at));
  const count = (c: "all" | Category) => rows.filter((r) => r.open && (c === "all" || r.cat === c)).length;
  const unread = rows.filter((r) => !r.read).length;

  const markRead = (r: Row) => update((x) => {
    if (r.kind === "item") { const i = x.inbox.find((y) => y.id === r.id); if (i) i.read = true; }
    else { const n = x.notifications.find((y) => y.id === r.id); if (n) n.read = true; }
  });
  const openRow = (r: Row) => { markRead(r); if (r.link) nav(r.link); };

  /** Approve/decline from the Inbox updates the original record (decision or request), never a copy. */
  const actions = (r: Row) => {
    const i = r.item;
    if (!i || i.status !== "open") return null;
    const dec = i.ref ? d.decisions.find((x) => x.id === i.ref && (x.status === "Pending" || x.status === "Info requested")) : undefined;
    const rid = (i.title + " " + i.detail).match(/REQ-\d{4}/)?.[0];
    const req = rid ? d.requests.find((x) => x.id === rid) : undefined;
    const myStep = req && req.chain.find((c) => c.status === "pending")?.role === persona.role;
    const irq = i.ref?.startsWith("irq-") ? d.infoRequests.find((x) => x.id === i.ref && x.toId === persona.staffId) : undefined;
    if (i.kind === "approval" && (dec || myStep)) {
      const approve = () => { if (dec) decideDecision(dec.id, "Approved", "Approved from the Inbox"); else decideRequest(rid!, true); setConfirm(undefined); };
      const decline = () => { if (dec) decideDecision(dec.id, "Declined", "Declined from the Inbox"); else decideRequest(rid!, false); setConfirm(undefined); };
      if (confirm === r.id + ":a") return <><Button size="sm" variant="success" onClick={approve}><Check /> Confirm approval</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(undefined)}>Cancel</Button></>;
      if (confirm === r.id + ":d") return <><Button size="sm" variant="danger" onClick={decline}><X /> Confirm decline</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(undefined)}>Cancel</Button></>;
      return <><Button size="sm" variant="success" onClick={() => setConfirm(r.id + ":a")}><Check /> Approve</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(r.id + ":d")}>Decline</Button></>;
    }
    if (irq) return <Button size="sm" variant="subtle" onClick={() => setReply(irq.id)}><MessageSquare /> Reply</Button>;
    return null;
  };
  const related = (i?: InboxItem) => {
    if (!i?.ref) return undefined;
    const dec = d.decisions.find((x) => x.id === i.ref);
    if (dec) return `Decision · ${dec.status}`;
    const rp = d.reports.find((x) => x.id === i.ref);
    if (rp) return `Report · ${rp.status}`;
    const rq = d.infoRequests.find((x) => x.id === i.ref);
    if (rq) return `Request · ${rq.status}`;
    return undefined;
  };

  return (
    <>
      <PageHeader crumbs={[{ label: "My Work" }, { label: "Inbox" }]} title="Inbox"
        description="Everything that needs you, from every part of the Workspace: approvals, requests, alerts, tasks, follow-ups and updates. Most important first. Acting here updates the original record."
        actions={unread > 0 && <Button variant="secondary" onClick={() => { markAll(persona.id, persona.role); const ids = new Set(items.map((y) => y.id)); update((x) => x.inbox.forEach((i) => { if (ids.has(i.id)) i.read = true; })); }}><CheckCheck /> Mark all as read</Button>} />
      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATS.map((f) => (
            <button key={f.key} onClick={() => setCat(f.key)} aria-pressed={cat === f.key} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium", cat === f.key ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line bg-surface text-muted hover:text-fg")}>
              {f.label}<span className="tabular text-[12px] opacity-70">{count(f.key)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative"><Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-subtle" /><Input className="w-64 ps-8" placeholder="Search the Inbox" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="inline-flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="Status">{(["open", "done"] as const).map((s) => <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={cn("rounded-md px-3 py-1.5 text-[13px] font-medium", status === s ? "bg-brand-600 text-white" : "text-muted hover:text-fg")}>{s === "open" ? "To do" : "Done"}</button>)}</div>
          <label className="inline-flex items-center gap-2 text-[13px] text-muted"><input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="size-4 accent-brand-600" /> Unread only</label>
          <span className="ms-auto text-[12.5px] text-muted">{unread} unread</span>
        </div>
      </div>
      <Card>
        {visible.length === 0 ? (
          <div className="p-6"><EmptyState icon={<InboxIcon />} title={status === "done" ? "Nothing completed here yet" : "You’re all caught up"} body="New approvals, requests, alerts and updates from anywhere in the Workspace will appear here." /></div>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((r) => {
              const meta = r.item ? KIND_META[r.item.kind] : undefined;
              const Icon = meta?.icon ?? (r.cat === "AI" ? Sparkles : Bell);
              const overdue = r.due && r.due < DEMO_TODAY && r.open;
              const rel = related(r.item);
              return (
                <li key={r.id} className={cn("flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center", !r.read && "bg-brand-50/30")}>
                  <span className="relative w-fit">
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", r.high ? "bg-red-50 text-red-600" : r.cat === "AI" ? "bg-ai-50 text-ai-600" : "bg-canvas text-muted")}><Icon className="size-4" /></span>
                    {!r.read && <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full border-2 border-surface bg-brand-600" aria-label="Unread" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => openRow(r)} className={cn("text-left text-fg hover:underline", r.read ? "font-medium" : "font-semibold")}>{r.title}</button>
                      <Badge tone={r.cat === "Alerts" ? "danger" : r.cat === "Approvals" ? "info" : r.cat === "AI" ? "ai" : "neutral"}>{r.cat === "AI" ? "AI" : meta?.label ?? "Update"}</Badge>
                      {r.high && <Badge tone="danger">High priority</Badge>}
                      {rel && <Badge tone="outline">{rel}</Badge>}
                    </div>
                    {r.detail && <p className="mt-0.5 text-[13px] text-muted">{r.detail}</p>}
                    <p className="mt-1 text-[12px] text-subtle">From {r.from} · {relativeDay(r.at)}{r.due ? <> · <span className={cn(overdue && "font-medium text-red-700")}>{overdue ? "Overdue, was due" : "Due"} {relativeDay(r.due)}</span></> : ""}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {actions(r)}
                    {r.link && <Button variant="secondary" size="sm" onClick={() => openRow(r)}><ExternalLink /> Open</Button>}
                    {r.kind === "item" && (r.open
                      ? <Button size="sm" variant="ghost" onClick={() => complete(r.id)}><Check /> Mark done</Button>
                      : <Button size="sm" variant="ghost" onClick={() => update((x) => { const y = x.inbox.find((z) => z.id === r.id); if (y) y.status = "open"; })}><RotateCcw /> Reopen</Button>)}
                    {r.kind === "note" && r.open && <Button size="sm" variant="ghost" onClick={() => markRead(r)}><Check /> Mark read</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <p className="mt-3 text-[12px] text-subtle">Approving or declining here records the decision on the original decision or request. <Link to="/requests" className="text-brand-700 hover:underline">Requests you sent</Link> are tracked in My requests.</p>
      <Dialog open={!!reply} onOpenChange={(o) => !o && setReply(undefined)}>{reply && <ReplyDialog reqId={reply} onClose={() => setReply(undefined)} />}</Dialog>
    </>
  );
}
