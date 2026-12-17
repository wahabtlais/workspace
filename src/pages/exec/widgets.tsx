/* Home dashboard widgets for the co-founders. Each widget reads live demo data and links to the screen that owns it. */
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Activity, BarChart3, BriefcaseBusiness, CalendarClock, CalendarDays, CircleAlert, ClipboardCheck, FolderKanban, Gauge, GraduationCap, HandCoins, RefreshCw, School, ShieldAlert, Sparkles, Target, Users } from "lucide-react";
import type { DashboardWidget, DemoData } from "@/data/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress, Avatar } from "@/components/ui/misc";
import { EmptyState } from "@/components/common/EmptyState";
import { BarList } from "@/ai/AIMessage";
import { observationGainLink } from "@/ai/contextual";
import { useData, useInbox, useLookup, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { addDays, cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import {
  attentionItems, departmentCapacity, dueLabel, fmt, indicatorHealth, k, pctOf, pipelineSummary, priorityProgress, projectState,
  rankDecisions, riskLevel, riskOpen, riskScore, schoolSummaries, type AttentionItem, type LiveIndicator,
} from "@/lib/exec";
import { HealthBadge, KpiCard, MoreLink, PROGRESS_TONE, StatusPill } from "./ui";
import { AskOwnerButton } from "./AskOwner";
import { IndicatorRows, LifecycleStages } from "@/pages/staff/home/learningWork";
import { adminSummary } from "@/ai/learning";

export type WidgetId = "performance" | "programs" | "attention" | "briefing" | "upcoming" | "activity" | "decisions" | "risks" | "priorities" | "pipeline" | "meetings" | "deadlines" | "teams" | "projects" | "schools" | "results" | "learning";
type Size = DashboardWidget["size"];

/* ---------------- Frame ---------------- */

export function WidgetFrame({ icon, title, sub, action, children, className }: { icon: ReactNode; title: string; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn("flex h-full flex-col", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div className="flex min-w-0 items-start gap-2.5"><span className="mt-0.5 text-muted [&_svg]:size-4">{icon}</span><div className="min-w-0"><h3 className="text-[15px] font-semibold text-fg">{title}</h3>{sub && <p className="mt-0.5 text-[12.5px] text-muted">{sub}</p>}</div></div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 px-5 pb-5">{children}</div>
    </Card>
  );
}

/* ---------------- Shared data ---------------- */

const PROGRAM_KPIS = ["ind-su-reach", "ind-su-att", "ind-su-gain", "ind-su-cert", "ind-fb-active", "ind-fb-att", "ind-fb-intern", "ind-fb-client"];

export function upcoming(d: DemoData, days = 30) {
  const end = addDays(DEMO_TODAY, days);
  const inRange = (x: string) => x >= DEMO_TODAY && x <= end;
  const items: { date: string; time?: string; title: string; kind: string; to: string }[] = [
    ...d.meetings.filter((m) => m.status === "Upcoming" && inRange(m.date)).map((m) => ({ date: m.date, time: m.start, title: m.title, kind: m.kind === "Board" ? "Board" : "Meeting", to: `/executive/meetings/${m.id}` })),
    ...d.obligations.filter((o) => o.status !== "Submitted" && inRange(o.due)).map((o) => ({ date: o.due, title: `${o.title} (${d.grants.find((g) => g.id === o.grantId)?.title})`, kind: "Donor deadline", to: `/fundraising/grants/${o.grantId}` })),
    ...rankDecisions(d.decisions).filter((x) => inRange(x.due)).map((x) => ({ date: x.due, title: `Decision due: ${x.title}`, kind: "Decision", to: `/executive/decisions/${x.id}` })),
    ...d.orgProjects.flatMap((p) => p.milestones.filter((m) => m.status !== "Done" && !m.decisionId && !m.obligationId && inRange(m.due)).map((m) => ({ date: m.due, title: `${m.title} · ${p.name.split(":")[0]}`, kind: "Milestone", to: `/executive/projects/${p.id}` }))),
    ...(inRange("2026-12-16") ? [{ date: "2026-12-16", title: "Future Builders Demo Day", kind: "Program event", to: "/future-builders/projects" }] : []),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
}
const KIND_TONE: Record<string, "info" | "warning" | "danger" | "neutral"> = { Meeting: "info", Board: "info", "Donor deadline": "warning", Decision: "danger", Milestone: "neutral", "Program event": "neutral" };

/* ---------------- Widgets ---------------- */

function Performance({ size }: { size: Size }) {
  const inds = useLiveIndicators();
  const pick = PROGRAM_KPIS.map((id) => inds.find((i) => i.id === id)!).filter(Boolean);
  const shown = size === "l" ? pick : [...pick].sort((a, b) => pctOf(a) - pctOf(b)).slice(0, 4);
  const below = inds.filter((i) => indicatorHealth(i) !== "on");
  const count = (h: string) => inds.filter((i) => indicatorHealth(i) === h).length;
  return (
    <WidgetFrame icon={<Gauge />} title="Organizational performance" sub={`${inds.length} indicators · ${count("on")} on track · ${count("risk")} at risk · ${count("off")} off track`} action={<MoreLink to="/results">All indicators</MoreLink>}>
      <div className={cn("grid gap-3", size === "l" ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-2")}>{shown.map((i) => <KpiCard key={i.id} i={i} compact={size !== "l"} />)}</div>
      {below.some((i) => !shown.includes(i)) && <p className="mt-3 text-[12.5px] text-muted">Also below target: {below.filter((i) => !shown.includes(i)).map((i) => <Link key={i.id} to={`/results/${i.id}`} className="me-2 text-brand-700 hover:underline">{i.code} {i.name.split(" (")[0]}</Link>)}</p>}
      <p className="mt-3 text-[11.5px] text-subtle">On track = at least 95% of target · At risk = 80–95% · Off track = below 80%.</p>
    </WidgetFrame>
  );
}

function Programs() {
  const inds = useLiveIndicators();
  const rows = (["SU", "FB"] as const).map((p) => ({ p, name: p === "SU" ? "School Upskilling" : "Future Builders", xs: inds.filter((i) => i.program === p) }));
  return (
    <WidgetFrame icon={<BarChart3 />} title="Program performance" sub="Every indicator below target is listed; none are hidden" action={<MoreLink to="/executive/programs">Programs & impact</MoreLink>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {rows.map((r) => { const ex = r.xs.filter((i) => indicatorHealth(i) !== "on"); return (
          <div key={r.p} className="rounded-lg border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{r.name}</p><HealthBadge health={ex.some((i) => indicatorHealth(i) === "off") ? "off" : ex.length ? "risk" : "on"} label={ex.length ? `${ex.length} of ${r.xs.length} below target` : "All on track"} /></div>
            <ul className="mt-2 space-y-2">{(ex.length ? ex : r.xs.slice(0, 2)).map((i) => (
              <li key={i.id}><Link to={`/results/${i.id}`} className="block rounded-md hover:bg-canvas"><div className="flex justify-between gap-2 text-[12.5px]"><span className="truncate">{i.name}{i.illustrative && <span className="text-subtle"> (illustrative)</span>}</span><span className="shrink-0 tabular font-medium">{fmt(i.current, i.unit)} / {fmt(i.target, i.unit)}</span></div><Progress value={pctOf(i)} tone={PROGRESS_TONE[indicatorHealth(i)]} className="mt-1" /></Link></li>
            ))}</ul>
          </div>
        ); })}
      </div>
    </WidgetFrame>
  );
}

const ATT_ICON: Record<AttentionItem["kind"], ReactNode> = { Decision: <ClipboardCheck />, "Off track": <Target />, Risk: <ShieldAlert />, "Donor deadline": <CalendarClock />, Alert: <CircleAlert /> };
const ATT_TONE: Record<AttentionItem["kind"], "danger" | "warning" | "info" | "neutral"> = { Decision: "info", "Off track": "warning", Risk: "danger", "Donor deadline": "warning", Alert: "danger" };

export function AttentionRow({ a }: { a: AttentionItem }) {
  const L = useLookup();
  const nav = useNavigate();
  const due = a.due ? dueLabel(a.due) : undefined;
  return (
    <li className="rounded-lg border border-line p-3 transition hover:border-line-strong">
      <div className="flex items-start gap-2">
        <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md [&_svg]:size-3.5", a.tone === "danger" ? "bg-red-50 text-red-600" : a.tone === "warning" ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700")}>{ATT_ICON[a.kind]}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5"><Badge tone={ATT_TONE[a.kind]}>{a.kind}</Badge>{due && <Badge tone={due.tone}>{due.text}</Badge>}</div>
          <p className="mt-1 font-medium leading-snug">{a.title}</p>
          <p className="mt-0.5 text-[12.5px] text-muted">{a.what}</p>
          <p className="mt-1 text-[12.5px] text-fg/80"><span className="font-medium">Why it matters: </span>{a.why}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 ps-9">
        <Button size="sm" variant={a.kind === "Decision" ? "primary" : "secondary"} onClick={() => nav(a.link)}>{a.kind === "Decision" ? "Review and decide" : a.kind === "Risk" ? "Open risk" : a.kind === "Off track" ? "See the evidence" : a.kind === "Donor deadline" ? "Open grant" : "Open"}</Button>
        {a.kind !== "Decision" && a.kind !== "Alert" && a.ownerId && <AskOwnerButton variant="ghost" topic={a.kind === "Off track" ? `${a.title.split(":")[0]} below target` : a.kind === "Risk" ? `Update on risk: ${a.title}` : a.title} ownerId={a.ownerId} link={a.link} question={a.kind === "Off track" ? "This indicator is below target. What is the recovery plan, and what do you need from leadership?" : a.kind === "Risk" ? "Can you share the latest on this risk and whether the mitigation is working?" : "Is this on track for the deadline? Anything you need from me?"} label={`Ask ${L.person(a.ownerId).split(" ")[0]}`} />}
        {a.kind === "Decision" && a.evidence && <Button asChild size="sm" variant="ghost"><Link to={a.evidence}>See evidence</Link></Button>}
      </div>
    </li>
  );
}

function Attention({ size }: { size: Size }) {
  const d = useData();
  const inds = useLiveIndicators();
  const inbox = useInbox();
  const [all, setAll] = useState(false);
  const items = attentionItems(d, inds);
  const alerts = inbox.filter((i) => i.status === "open" && i.kind === "alert" && !items.some((x) => x.id === i.ref));
  const list: AttentionItem[] = [...items, ...alerts.map((i) => ({ id: i.id, kind: "Alert" as const, title: i.title, what: `${i.source} · ${relativeDay(i.createdAt)}`, why: i.detail, action: "Open", link: i.link, score: 40, tone: "danger" as const }))].sort((a, b) => b.score - a.score);
  const base = size === "l" ? 6 : 4;
  return (
    <WidgetFrame icon={<CircleAlert />} title="Needs your attention" sub={`${list.length} items, most urgent first`}>
      {list.length === 0 ? <EmptyState title="Nothing needs leadership right now" body="Decisions, off-track indicators, high risks and near donor deadlines will appear here." /> : (
        <>
          <ul className={cn("grid gap-2.5", size === "l" && "lg:grid-cols-2")}>{list.slice(0, all ? list.length : base).map((a) => <AttentionRow key={a.kind + a.id} a={a} />)}</ul>
          {list.length > base && <button onClick={() => setAll(!all)} className="mt-3 text-[13px] font-medium text-brand-700 hover:underline">{all ? "Show fewer" : `Show all ${list.length}`}</button>}
        </>
      )}
    </WidgetFrame>
  );
}

export function leadershipBriefing(d: DemoData, inds: LiveIndicator[], staffId?: string) {
  const since = addDays(DEMO_TODAY, -7);
  const recent = d.activity.filter((a) => a.at.slice(0, 10) >= since);
  const decided = d.decisions.filter((x) => x.decidedAt && x.decidedAt >= since);
  const good = inds.filter((i) => i.live && i.current > i.target).sort((a, b) => b.current / b.target - a.current / a.target).slice(0, 3);
  const attention = attentionItems(d, inds).filter((a) => a.kind !== "Decision").slice(0, 3);
  const deadlines = upcoming(d, 14).filter((u) => u.kind === "Donor deadline" || u.kind === "Board");
  const pending = rankDecisions(d.decisions);
  const mine = pending.filter((x) => x.ownerId === staffId);
  return [
    { label: "What changed", text: `${recent.length} updates in the last 7 days${decided.length ? `, including ${decided.length} decision${decided.length > 1 ? "s" : ""} recorded` : ""}. Latest: ${recent[0] ? `${recent[0].actor} ${recent[0].text}` : "no new activity"}.`, link: recent[0]?.link ?? "/executive" },
    { label: "Going well", text: good.length ? good.map((i) => `${i.name} at ${fmt(i.current, i.unit)} (target ${fmt(i.target, i.unit)})`).join("; ") + "." : "No live indicator is above target yet.", link: good[0] ? `/results/${good[0].id}` : "/results" },
    { label: "Needs attention", text: attention.length ? attention.map((a) => a.title).join("; ") + "." : "Nothing beyond the decisions below.", link: attention[0]?.link ?? "/results" },
    { label: "Deadlines", text: deadlines.length ? deadlines.map((u) => `${u.title}, ${formatDate(u.date)}`).join("; ") + "." : "No donor or board deadline in the next 14 days.", link: "/fundraising/obligations" },
    { label: "Decisions", text: pending.length ? `${pending.length} waiting. Most urgent: “${pending[0].title}” (${dueLabel(pending[0].due).text.toLowerCase()}).${mine.length ? ` ${mine.length} ${mine.length === 1 ? "is" : "are"} in your area.` : ""}` : "None waiting.", link: pending[0] ? `/executive/decisions/${pending[0].id}` : "/executive/decisions" },
  ];
}

function Briefing() {
  const d = useData();
  const inds = useLiveIndicators();
  const persona = usePersona();
  const nav = useNavigate();
  const [at, setAt] = useState("08:00");
  const [spin, setSpin] = useState(false);
  const rows = leadershipBriefing(d, inds, persona.staffId);
  return (
    <WidgetFrame className="border-ai-200" icon={<Sparkles className="text-ai-600" />} title="AI briefing" sub={<span className="inline-flex flex-wrap items-center gap-1.5"><Badge tone="ai">AI-generated</Badge>From live records at {at} · simulated AI</span>}
      action={<Button size="icon-sm" variant="ghost" aria-label="Refresh briefing" onClick={() => { setSpin(true); window.setTimeout(() => { setSpin(false); setAt(new Date().toTimeString().slice(0, 5)); }, 700); }}><RefreshCw className={cn(spin && "animate-spin")} /></Button>}>
      <dl className="space-y-3">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ai-700">{r.label}</dt>
            <dd className="mt-0.5 text-[13.5px] leading-relaxed">{r.text} <Link to={r.link} className="whitespace-nowrap text-[12px] font-medium text-brand-700 hover:underline">Evidence →</Link></dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
        <Button size="sm" variant="ai" onClick={() => nav("/ai", { state: { prompt: "Give me this week's executive briefing", context: "Executive" } })}><Sparkles /> Discuss in AI Workspace</Button>
        <Button size="sm" variant="ghost" onClick={() => nav("/ai", { state: { prompt: "What are our top risks and opportunities?", context: "Executive" } })}>Top risks and opportunities</Button>
      </div>
    </WidgetFrame>
  );
}

function Upcoming({ size }: { size: Size }) {
  const d = useData();
  const list = upcoming(d, 30);
  return (
    <WidgetFrame icon={<CalendarDays />} title="Upcoming events" sub="Next 30 days" action={<MoreLink to="/calendar">Calendar</MoreLink>}>
      {list.length === 0 ? <EmptyState title="Nothing in the next 30 days" /> : (
        <ul className="-mx-2">{list.slice(0, size === "s" ? 5 : 7).map((u) => (
          <li key={u.kind + u.title + u.date}><Link to={u.to} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-canvas">
            <span className="w-11 shrink-0 text-center"><span className="block text-[10.5px] uppercase text-muted">{formatDate(u.date, { month: "short" })}</span><span className="block text-[16px] font-semibold leading-tight tabular">{Number(u.date.slice(8))}</span></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{u.title}</span><span className="block text-[12px] text-muted">{relativeDay(u.date)}{u.time ? ` · ${u.time}` : ""}</span></span>
            {size !== "s" && <Badge tone={KIND_TONE[u.kind] ?? "neutral"}>{u.kind}</Badge>}
          </Link></li>
        ))}</ul>
      )}
    </WidgetFrame>
  );
}

const MINOR = /register|marked|attendance correction|synced/i;
function RecentActivity() {
  const d = useData();
  const list = d.activity.filter((a) => !MINOR.test(a.text)).slice(0, 6);
  return (
    <WidgetFrame icon={<Activity />} title="Recent activity" sub="Important changes only; routine updates stay in each workspace">
      <ol className="space-y-3">{list.map((a) => (
        <li key={a.id} className="flex gap-3 text-[13px]">
          <Avatar name={a.actor.replace("AI assistant (for ", "AI ")} size={26} />
          <span className="min-w-0 flex-1"><span className="font-medium">{a.actor}</span> <span className="text-muted">{a.text}</span><span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-subtle"><Badge tone="outline" className="px-1.5 py-0 text-[10.5px]">{a.area}</Badge>{relativeDay(a.at)}</span></span>
          {a.link && <Link to={a.link} className="shrink-0 self-center text-[12px] text-brand-700 hover:underline">Open</Link>}
        </li>
      ))}</ol>
    </WidgetFrame>
  );
}

function Decisions() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const list = rankDecisions(d.decisions);
  return (
    <WidgetFrame icon={<ClipboardCheck />} title="Decisions awaiting action" sub={`${list.length} waiting · ${list.filter((x) => x.ownerId === persona.staffId).length} in your area`} action={<MoreLink to="/executive/decisions">All decisions</MoreLink>}>
      {list.length === 0 ? <EmptyState title="No decisions waiting" /> : <ul className="-mx-2">{list.slice(0, 5).map((x) => { const due = dueLabel(x.due); return (
        <li key={x.id}><Link to={`/executive/decisions/${x.id}`} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-canvas">
          <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium">{x.title}</span><span className="block text-[12px] text-muted">{x.category ?? "Decision"} · from {L.person(x.requestedBy)}{x.ownerId ? ` · ${x.ownerId === persona.staffId ? "your area" : `${L.person(x.ownerId).split(" ")[0]}’s area`}` : ""}</span></span>
          <Badge tone={due.tone}>{due.text}</Badge>
        </Link></li>
      ); })}</ul>}
    </WidgetFrame>
  );
}

function Risks() {
  const d = useData();
  const L = useLookup();
  const open = d.risks.filter(riskOpen).sort((a, b) => riskScore(b) - riskScore(a));
  return (
    <WidgetFrame icon={<ShieldAlert />} title="Risks & alerts" sub={`${open.length} open · ${open.filter((r) => riskScore(r) >= 10).length} high or critical · ${open.filter((r) => r.status === "Escalated").length} escalated`} action={<MoreLink to="/executive/risks">Risk register</MoreLink>}>
      <ul className="-mx-2">{open.slice(0, 5).map((r) => { const lv = riskLevel(riskScore(r)); return (
        <li key={r.id}><Link to={`/executive/risks?r=${r.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-canvas">
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md text-[12px] font-semibold tabular", lv.tone === "danger" ? "bg-red-50 text-red-700" : lv.tone === "warning" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800")} aria-label={`Score ${riskScore(r)}`}>{riskScore(r)}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{r.title}</span><span className="block text-[12px] text-muted">{lv.label} · {L.person(r.ownerId)}{r.reviewDate ? ` · review ${relativeDay(r.reviewDate)}` : ""}</span></span>
          {r.status !== "Open" && <StatusPill status={r.status} />}
        </Link></li>
      ); })}</ul>
    </WidgetFrame>
  );
}

function Priorities() {
  const d = useData();
  const inds = useLiveIndicators();
  return (
    <WidgetFrame icon={<Target />} title="Strategic priorities" sub="Progress comes from the linked indicators" action={<MoreLink to="/executive/priorities">Priorities</MoreLink>}>
      <ul className="space-y-3">{d.priorities.map((p) => { const pr = priorityProgress(p, inds); return (
        <li key={p.id}><Link to={`/executive/priorities?p=${p.id}`} className="block rounded-md hover:bg-canvas">
          <div className="flex items-start justify-between gap-3"><p className="text-[13.5px] font-medium leading-snug">{p.objective}</p><HealthBadge health={pr.health} /></div>
          <div className="mt-1.5 flex items-center gap-2"><Progress value={pr.pct} tone={PROGRESS_TONE[pr.health]} /><span className="w-10 text-right text-[12px] tabular text-muted">{pr.pct}%</span></div>
        </Link></li>
      ); })}</ul>
    </WidgetFrame>
  );
}

function Pipeline() {
  const d = useData();
  const p = pipelineSummary(d);
  const tiles = [p.potential, p.preparing, p.submitted, p.awarded];
  return (
    <WidgetFrame icon={<HandCoins />} title="Fundraising pipeline" sub="Each stage shown separately; stages are never added together" action={<MoreLink to="/fundraising">Fundraising</MoreLink>}>
      <div className="grid grid-cols-2 gap-2">{tiles.map((t) => (
        <Link key={t.label} to="/fundraising/opportunities" className="rounded-lg bg-canvas p-3 hover:ring-1 hover:ring-line-strong"><p className="text-[12px] text-muted">{t.label}</p><p className="mt-0.5 text-[19px] font-semibold tabular">USD {k(t.amount)}</p><p className="text-[11.5px] text-subtle">{t.n} opportunit{t.n === 1 ? "y" : "ies"} · {t.help}</p></Link>
      ))}</div>
      <p className="mt-3 text-[12.5px] text-muted">Active grants: <span className="font-medium text-fg">USD {k(p.activeGrants.usd)} + EUR {k(p.activeGrants.eur)}</span> in award value across {p.activeGrants.n} grants. Funds received and spending are held by Finance and are not in the prototype.</p>
    </WidgetFrame>
  );
}

function Meetings() {
  const d = useData();
  const list = d.meetings.filter((m) => m.status === "Upcoming" && m.date >= DEMO_TODAY).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <WidgetFrame icon={<Users />} title="Upcoming meetings" action={<MoreLink to="/executive/meetings">Meetings</MoreLink>}>
      <ul className="-mx-2">{list.slice(0, 4).map((m) => (
        <li key={m.id}><Link to={`/executive/meetings/${m.id}`} className="block rounded-lg px-2 py-2 hover:bg-canvas"><span className="block text-[13.5px] font-medium">{m.title}</span><span className="block text-[12px] text-muted">{formatDate(m.date, { weekday: "short", day: "numeric", month: "short" })}{m.start ? ` · ${m.start}` : ""} · {m.agenda.length ? `${m.agenda.length} agenda items` : "agenda not ready"}</span></Link></li>
      ))}</ul>
    </WidgetFrame>
  );
}

function Deadlines() {
  const d = useData();
  const list = upcoming(d, 45).filter((u) => !["Meeting", "Board", "Program event"].includes(u.kind));
  return (
    <WidgetFrame icon={<CalendarClock />} title="Upcoming deadlines" sub="Next 45 days">
      <ul className="-mx-2">{list.slice(0, 6).map((u) => (
        <li key={u.title + u.date}><Link to={u.to} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-canvas"><span className="w-12 shrink-0 text-[12px] tabular text-muted">{formatDate(u.date)}</span><span className="min-w-0 flex-1 truncate text-[13px]">{u.title}</span></Link></li>
      ))}</ul>
    </WidgetFrame>
  );
}

function Teams() {
  const d = useData();
  const rows = departmentCapacity(d).filter((r) => r.dep !== "Executive");
  return (
    <WidgetFrame icon={<BriefcaseBusiness />} title="Team overview" sub="Open work per team, counted from platform records" action={<MoreLink to="/executive/teams">Teams & workload</MoreLink>}>
      <ul className="divide-y divide-line">{rows.map((r) => (
        <li key={r.dep}><Link to={`/executive/teams?t=${encodeURIComponent(r.dep)}`} className="flex items-center gap-3 py-2 text-[13px] hover:bg-canvas">
          <span className="min-w-0 flex-1"><span className="block font-medium">{r.dep}</span><span className="block text-[12px] text-muted">{r.people.length} people · {r.followUps.length + r.inbox.length + r.approvals.length} open items · {r.projects.length} project{r.projects.length === 1 ? "" : "s"}</span></span>
          {r.concern ? <Badge tone="warning"><CircleAlert />May need support</Badge> : <Badge tone="success">No concerns</Badge>}
        </Link></li>
      ))}</ul>
    </WidgetFrame>
  );
}

const HEALTH_ORDER = ["Delayed", "At risk", "On track", "Completed"];
function Projects() {
  const d = useData();
  const rows = d.orgProjects.map((p) => ({ p, st: projectState(p, d) })).sort((a, b) => HEALTH_ORDER.indexOf(a.st.health) - HEALTH_ORDER.indexOf(b.st.health));
  return (
    <WidgetFrame icon={<FolderKanban />} title="Project portfolio" sub={`${rows.length} projects · ${rows.filter((r) => r.st.health === "At risk" || r.st.health === "Delayed").length} need attention`} action={<MoreLink to="/executive/projects">Portfolio</MoreLink>}>
      <ul className="space-y-2.5">{rows.slice(0, 5).map(({ p, st }) => (
        <li key={p.id}><Link to={`/executive/projects/${p.id}`} className="block rounded-md hover:bg-canvas">
          <div className="flex items-center justify-between gap-2"><span className="truncate text-[13.5px] font-medium">{p.name}</span><StatusPill status={st.health} /></div>
          <div className="mt-1 flex items-center gap-2"><Progress value={st.pct} tone={st.health === "On track" || st.health === "Completed" ? "success" : st.health === "At risk" ? "warning" : "danger"} /><span className="w-24 shrink-0 text-right text-[11.5px] text-muted">{st.done}/{st.ms.length} milestones</span></div>
        </Link></li>
      ))}</ul>
    </WidgetFrame>
  );
}

function Schools() {
  const d = useData();
  const rows = schoolSummaries(d).filter((r) => r.s.status === "Active" && (r.alerts.length || r.risks.length)).sort((a, b) => b.score - a.score);
  return (
    <WidgetFrame icon={<School />} title="Schools needing attention" sub={`${rows.length} of ${d.schools.filter((s) => s.status === "Active").length} active schools have an alert · aggregated figures only`} action={<MoreLink to="/school-upskilling/schools">All schools</MoreLink>}>
      {rows.length === 0 ? <EmptyState title="No school alerts" /> : <ul className="-mx-2">{rows.slice(0, 5).map((r) => (
        <li key={r.s.id}><Link to={`/school-upskilling/schools/${r.s.id}`} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-canvas">
          <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium">{r.s.name}</span><span className="block text-[12px] text-muted">{[...r.alerts.map((a) => a.text), ...r.risks.map(() => "open leadership risk")].slice(0, 2).join(" · ")}</span></span>
          <HealthBadge health={r.health} label={r.health === "off" ? "Act now" : "Watch"} />
        </Link></li>
      ))}</ul>}
    </WidgetFrame>
  );
}

function Results() {
  const d = useData();
  const link = observationGainLink(d);
  return (
    <WidgetFrame icon={<BarChart3 />} title="Results & impact" sub="Learning gain 2025–26 by school, with observation quality" action={<MoreLink to="/results/annual">Annual results</MoreLink>}>
      <p className="text-[13px]">Schools averaging 3.0+ in classroom observations gained <span className="font-semibold">+{link.hiGain}</span> points, against <span className="font-semibold">+{link.loGain}</span> in the others. This is a relationship, not proof of cause.</p>
      <div className="mt-3"><BarList data={link.rows.slice(0, 6).map((r) => ({ label: r.s.name.split(" ").slice(0, 2).join(" "), value: r.gain, flag: r.obs < 3 }))} /></div>
      <p className="mt-1 text-[11.5px] text-muted">Learning gain in points. ▲ = observation average below 3.0.</p>
    </WidgetFrame>
  );
}

/* ---------------- Registry ---------------- */

export interface WidgetDef { id: WidgetId; name: string; description: string; sizes: Size[]; icon: ReactNode; preview: "kpis" | "list" | "chart" | "text" | "tiles"; render: (size: Size) => ReactNode }

export const WIDGETS: WidgetDef[] = [
  { id: "performance", name: "Organizational performance", description: "Key indicators with target, progress, trend and status.", sizes: ["m", "l"], icon: <Gauge />, preview: "kpis", render: (s) => <Performance size={s} /> },
  { id: "attention", name: "Needs your attention", description: "Decisions, off-track indicators, high risks and donor deadlines, most urgent first.", sizes: ["m", "l"], icon: <CircleAlert />, preview: "list", render: (s) => <Attention size={s} /> },
  { id: "briefing", name: "AI briefing", description: "What changed, what is going well and what needs attention, with evidence links.", sizes: ["m", "l"], icon: <Sparkles />, preview: "text", render: () => <Briefing /> },
  { id: "programs", name: "Program performance", description: "School Upskilling and Future Builders side by side, with every exception visible.", sizes: ["m", "l"], icon: <BarChart3 />, preview: "chart", render: () => <Programs /> },
  { id: "upcoming", name: "Upcoming events", description: "Meetings, donor deadlines, decisions and milestones in the next 30 days.", sizes: ["s", "m"], icon: <CalendarDays />, preview: "list", render: (s) => <Upcoming size={s} /> },
  { id: "activity", name: "Recent activity", description: "Important organizational changes, who made them and when.", sizes: ["s", "m"], icon: <Activity />, preview: "list", render: () => <RecentActivity /> },
  { id: "decisions", name: "Decisions awaiting action", description: "Open decisions by due date, marked when they sit in your area.", sizes: ["s", "m"], icon: <ClipboardCheck />, preview: "list", render: () => <Decisions /> },
  { id: "risks", name: "Risks & alerts", description: "The highest open risks with owner and review date.", sizes: ["s", "m"], icon: <ShieldAlert />, preview: "list", render: () => <Risks /> },
  { id: "priorities", name: "Strategic priorities", description: "Objectives and their status, calculated from linked indicators.", sizes: ["s", "m"], icon: <Target />, preview: "chart", render: () => <Priorities /> },
  { id: "pipeline", name: "Fundraising pipeline", description: "Potential, in-progress, submitted and awarded funding, kept separate.", sizes: ["m"], icon: <HandCoins />, preview: "tiles", render: () => <Pipeline /> },
  { id: "meetings", name: "Upcoming meetings", description: "Your next leadership meetings and whether the agenda is ready.", sizes: ["s", "m"], icon: <Users />, preview: "list", render: () => <Meetings /> },
  { id: "deadlines", name: "Upcoming deadlines", description: "Donor, decision and project deadlines in the next 45 days.", sizes: ["s", "m"], icon: <CalendarClock />, preview: "list", render: () => <Deadlines /> },
  { id: "teams", name: "Team overview", description: "Open work per team and where support may be needed.", sizes: ["s", "m"], icon: <BriefcaseBusiness />, preview: "list", render: () => <Teams /> },
  { id: "projects", name: "Project portfolio", description: "Leadership projects with status and milestone progress.", sizes: ["s", "m"], icon: <FolderKanban />, preview: "chart", render: () => <Projects /> },
  { id: "schools", name: "Schools needing attention", description: "Partner schools with attendance, observation or follow-up alerts.", sizes: ["s", "m"], icon: <School />, preview: "list", render: () => <Schools /> },
  { id: "learning", name: "Learning outcomes", description: "Aggregated learning across both programs: lifecycle, assessment completion and outcomes.", sizes: ["m", "l"], icon: <GraduationCap />, preview: "kpis", render: () => <Learning /> },
  { id: "results", name: "Results & impact", description: "Learning gain by school and its link to classroom observation quality.", sizes: ["m"], icon: <BarChart3 />, preview: "chart", render: () => <Results /> },
];
/** Aggregated learning for co-founders: outcomes, the lifecycle at a glance, and open assessment completion.
    No pupil or student records: groups under 5 learners are hidden. */
function Learning() {
  const d = useData();
  const p = usePersona();
  const open = d.assessmentSessions.filter((s) => s.audience === "pupils" && (s.status === "Live" || s.status === "Reconciling")).map((s) => adminSummary(d, s.id));
  const exp = open.reduce((n, x) => n + x.expected.length, 0);
  const ver = open.reduce((n, x) => n + x.verified, 0);
  return (
    <WidgetFrame icon={<GraduationCap />} title="Learning outcomes" sub="Both programs, aggregated · groups under 5 learners hidden" action={<MoreLink to="/learning">Learning overview</MoreLink>}>
      <LifecycleStages p={p} compact />
      {exp > 0 && <p className="mt-3 text-[12.5px] text-muted">Pupil pre-assessments are open in {open.length} classes: <span className="font-medium text-fg">{Math.round((ver / exp) * 100)}% verified</span>. <Link to="/assessments/administration" className="text-brand-700 hover:underline">Completion by school</Link></p>}
      <div className="mt-2"><IndicatorRows /></div>
    </WidgetFrame>
  );
}

export const widgetDef = (id: string) => WIDGETS.find((w) => w.id === id);

/** Default dashboards: one per co-founder, matching their responsibilities. */
export const DEFAULT_LAYOUTS: Record<string, DashboardWidget[]> = {
  "p-exec": [{ id: "performance", size: "l" }, { id: "attention", size: "m" }, { id: "learning", size: "m" }, { id: "briefing", size: "m" }, { id: "pipeline", size: "m" }, { id: "priorities", size: "m" }, { id: "upcoming", size: "m" }, { id: "activity", size: "m" }],
  "p-exec-2": [{ id: "performance", size: "l" }, { id: "attention", size: "m" }, { id: "learning", size: "m" }, { id: "briefing", size: "m" }, { id: "schools", size: "m" }, { id: "projects", size: "m" }, { id: "teams", size: "m" }, { id: "upcoming", size: "m" }],
};
export const defaultLayout = (personaId: string) => DEFAULT_LAYOUTS[personaId] ?? DEFAULT_LAYOUTS["p-exec"];
