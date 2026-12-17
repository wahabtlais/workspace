/* Shared leadership logic. Every executive screen reads these helpers so a decision, indicator,
   risk, project or pipeline figure has one value everywhere. */
import type { Decision, DemoData, Indicator, KeyResult, OrgProject, Priority, Risk } from "@/data/types";
import { addDays, DEMO_TODAY, formatDate } from "./utils";
import { attendanceRate, registerCompletion } from "./metrics";

export type LiveIndicator = Indicator & { current: number; live: boolean; illustrative: boolean };
export type Health = "on" | "risk" | "off";

/* ---------------- Indicators ---------------- */

export const ratio = (i: { current: number; target: number }) => (i.target ? i.current / i.target : 0);
/** On track ≥ 95% of target · At risk 80–95% · Off track below 80%. */
export function indicatorHealth(i: { current: number; target: number }): Health {
  const r = ratio(i);
  return r >= 0.95 ? "on" : r >= 0.8 ? "risk" : "off";
}
export const HEALTH_LABEL: Record<Health, string> = { on: "On track", risk: "At risk", off: "Off track" };
export const fmt = (v: number, unit: Indicator["unit"]) => `${unit === "#" ? v.toLocaleString("en-US") : v}${unit === "%" ? "%" : ""}`;
export const pctOf = (i: { current: number; target: number }) => Math.round(Math.min(1, ratio(i)) * 100);

/** Previous non-zero value in the series (for "vs last month" comparisons). */
export function previousValue(i: LiveIndicator) {
  const vals = i.series.filter((s) => s.value > 0);
  if (vals.length < 2) return undefined;
  return { value: vals[vals.length - 2].value, period: vals[vals.length - 2].period };
}

export const PERIOD: Record<string, string> = {
  "ind-su-reach": "2026–27 to date", "ind-su-gain": "2025–26 (completed)", "ind-su-att": "Term 1, 2026–27", "ind-su-reg": "Term 1, 2026–27", "ind-su-cert": "Cumulative since 2024",
  "ind-su-obs": "Since 1 Sep 2026", "ind-su-visit": "Last 30 days", "ind-fb-active": "Cohort 2026–27", "ind-fb-att": "Cohort 2026–27", "ind-fb-intern": "Academic year 2026–27",
  "ind-fb-client": "Academic year 2026–27", "ind-fb-grad": "6 months after graduation",
};

/* ---------------- Decisions ---------------- */

const PRI = { High: 0, Medium: 1, Low: 2 } as const;
export const isOpenDecision = (x: Decision) => x.status === "Pending" || x.status === "Info requested";
/** Most urgent first: earliest due date, then priority. */
export function rankDecisions(ds: Decision[]) {
  return ds.filter(isOpenDecision).sort((a, b) => a.due.localeCompare(b.due) || PRI[a.priority ?? "Medium"] - PRI[b.priority ?? "Medium"]);
}
export function dueLabel(due: string) {
  const days = Math.round((new Date(due).getTime() - new Date(DEMO_TODAY).getTime()) / 86400000);
  if (days < 0) return { text: `Overdue by ${-days} day${days === -1 ? "" : "s"}`, tone: "danger" as const };
  if (days === 0) return { text: "Due today", tone: "danger" as const };
  if (days <= 3) return { text: `Due in ${days} day${days === 1 ? "" : "s"}`, tone: "warning" as const };
  return { text: `Due ${formatDate(due)}`, tone: "neutral" as const };
}

/* ---------------- Risks ---------------- */

export const riskScore = (r: Risk) => r.likelihood * r.impact;
export const riskOpen = (r: Risk) => r.status !== "Closed";
/** Score 15+ critical · 10–14 high · 5–9 medium · below 5 low. */
export function riskLevel(score: number) {
  return score >= 15 ? { label: "Critical", tone: "danger" as const } : score >= 10 ? { label: "High", tone: "danger" as const } : score >= 5 ? { label: "Medium", tone: "warning" as const } : { label: "Low", tone: "success" as const };
}
export const riskStatusLabel = (s: Risk["status"]) => (s === "Closed" ? "Resolved" : s);

/* ---------------- Strategic priorities ---------------- */

export function keyResultValue(kr: KeyResult, inds: LiveIndicator[]) {
  const i = kr.indicatorId ? inds.find((x) => x.id === kr.indicatorId) : undefined;
  if (i) return { current: i.current, target: i.target, label: `${fmt(i.current, i.unit)} of ${fmt(i.target, i.unit)}`, pct: pctOf(i), source: i.illustrative ? "Illustrative indicator" : "Live indicator", code: i.code, illustrative: i.illustrative, health: indicatorHealth(i) };
  const current = kr.current ?? 0, target = kr.target ?? 1;
  const r = { current, target };
  return { current, target, label: `${current} of ${target}${kr.unit ? ` ${kr.unit}` : ""}`, pct: pctOf(r), source: "Updated by the owner", code: undefined, illustrative: false, health: indicatorHealth(r) };
}
export function priorityProgress(p: Priority, inds: LiveIndicator[]) {
  const vals = p.keyResults.map((k) => keyResultValue(k, inds));
  const pct = vals.length ? Math.round(vals.reduce((a, v) => a + v.pct, 0) / vals.length) : 0;
  const worst: Health = vals.some((v) => v.health === "off") ? "off" : vals.some((v) => v.health === "risk") ? "risk" : "on";
  return { pct, health: worst, vals };
}

/* ---------------- Projects ---------------- */

export function projectMilestones(p: OrgProject, d: DemoData) {
  const fromFb = (p.fbProjectIds ?? []).flatMap((id) => {
    const fp = d.projects.find((x) => x.id === id);
    return (fp?.milestones ?? []).map((m) => ({ title: `${fp!.title.split(" for ")[0]}: ${m.title}`, due: m.due, status: (m.status === "Approved" ? "Done" : m.status === "Not started" ? "Not started" : "In progress") as OrgProject["milestones"][number]["status"] }));
  });
  return [...p.milestones, ...fromFb].map((m) => {
    let status = m.status;
    const dec = "decisionId" in m && m.decisionId ? d.decisions.find((x) => x.id === m.decisionId) : undefined;
    if (dec) status = dec.status === "Approved" ? "Done" : dec.status === "Declined" ? "Late" : "In progress";
    const obl = "obligationId" in m && m.obligationId ? d.obligations.find((x) => x.id === m.obligationId) : undefined;
    if (obl) status = obl.status === "Submitted" ? "Done" : obl.status === "Upcoming" ? "Not started" : "In progress";
    if (p.id === "op-ent" && m.title.startsWith("Publish") && d.curricula.find((c) => c.id === "cur-ent")?.versions.some((v) => v.status === "published")) status = "Done";
    if (status !== "Done" && m.due < DEMO_TODAY) status = "Late";
    return { ...m, status };
  }).sort((a, b) => a.due.localeCompare(b.due));
}
export function projectState(p: OrgProject, d: DemoData) {
  const ms = projectMilestones(p, d);
  const done = ms.filter((m) => m.status === "Done").length;
  const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
  const late = ms.filter((m) => m.status === "Late").length;
  const next = ms.find((m) => m.status !== "Done");
  const openRisks = d.risks.filter((r) => p.riskIds.includes(r.id) && riskOpen(r));
  const health: NonNullable<OrgProject["health"]> = pct === 100 ? "Completed" : late > 0 ? "Delayed" : p.health === "At risk" || openRisks.some((r) => riskScore(r) >= 12) ? "At risk" : "On track";
  return { ms, done, pct, late, next, health, openRisks };
}

/* ---------------- Fundraising ---------------- */

/** Pipeline figures kept separate on purpose: potential, in preparation, submitted and awarded are never summed together. */
export function pipelineSummary(d: DemoData) {
  const sum = (stages: string[]) => d.opportunities.filter((o) => stages.includes(o.stage)).reduce((a, o) => a + o.amount, 0);
  const count = (stages: string[]) => d.opportunities.filter((o) => stages.includes(o.stage)).length;
  const grants = d.grants.filter((g) => g.status !== "Closed");
  return {
    potential: { amount: sum(["Identified", "Qualifying"]), n: count(["Identified", "Qualifying"]), label: "Potential", help: "Identified or being qualified. Not yet applied for." },
    preparing: { amount: sum(["Drafting"]), n: count(["Drafting"]), label: "Applications in progress", help: "Proposal being drafted." },
    submitted: { amount: sum(["Submitted"]), n: count(["Submitted"]), label: "Submitted", help: "Waiting for the funder’s decision." },
    awarded: { amount: sum(["Awarded"]), n: count(["Awarded"]), label: "Awarded this year", help: "Won in 2026; becomes a grant once the agreement is signed." },
    activeGrants: { usd: grants.filter((g) => g.currency === "USD").reduce((a, g) => a + g.amount, 0), eur: grants.filter((g) => g.currency === "EUR").reduce((a, g) => a + g.amount, 0), n: grants.length },
  };
}
export const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

/* ---------------- Attention list ---------------- */

export interface AttentionItem {
  id: string; kind: "Decision" | "Off track" | "Risk" | "Donor deadline" | "Alert";
  title: string; what: string; why: string; action: string; link: string; evidence?: string;
  score: number; due?: string; ownerId?: string; tone: "danger" | "warning" | "info";
}

/** One prioritised list: urgency (days to due) and importance (risk score, distance to target, priority). */
export function attentionItems(d: DemoData, inds: LiveIndicator[]): AttentionItem[] {
  const days = (iso: string) => Math.round((new Date(iso).getTime() - new Date(DEMO_TODAY).getTime()) / 86400000);
  const urgency = (iso?: string) => (iso ? Math.max(0, 40 - Math.max(0, days(iso)) * 2) : 0);
  const out: AttentionItem[] = [];
  for (const x of rankDecisions(d.decisions)) {
    out.push({ id: x.id, kind: "Decision", title: x.title, what: x.status === "Info requested" ? "Waiting for the information you requested" : `Requested by ${d.staff.find((s) => s.id === x.requestedBy)?.name ?? ""}`, why: x.why ?? x.context, action: x.status === "Info requested" ? "Review the answer, then decide" : "Decide", link: `/executive/decisions/${x.id}`, evidence: x.evidence?.[0]?.link ?? x.link, score: 50 + urgency(x.due) + (x.priority === "High" ? 15 : 0), due: x.due, ownerId: x.ownerId, tone: dueLabel(x.due).tone === "danger" ? "danger" : "warning" });
  }
  for (const i of inds.filter((i) => indicatorHealth(i) === "off")) {
    out.push({ id: i.id, kind: "Off track", title: `${i.name}: ${fmt(i.current, i.unit)} of ${fmt(i.target, i.unit)}`, what: `${pctOf(i)}% of target (${i.code})${i.illustrative ? " · illustrative figure" : ""}`, why: `Committed in ${i.grantIds.length} grant${i.grantIds.length === 1 ? "" : "s"}. Owner: ${d.staff.find((s) => s.id === i.ownerId)?.name ?? ""}.`, action: "Ask the owner for a recovery plan", link: `/results/${i.id}`, score: 30 + (100 - pctOf(i)) / 2 + i.grantIds.length * 4 - (i.illustrative ? 15 : 0), ownerId: i.ownerId, tone: "warning" });
  }
  for (const r of d.risks.filter((r) => riskOpen(r) && (riskScore(r) >= 12 || r.status === "Escalated"))) {
    out.push({ id: r.id, kind: "Risk", title: r.title, what: `${riskLevel(riskScore(r)).label} risk · likelihood ${r.likelihood} × impact ${r.impact}${r.status === "Escalated" ? " · escalated" : ""}`, why: r.description ?? r.mitigation, action: "Review the mitigation", link: `/executive/risks?r=${r.id}`, score: 35 + riskScore(r) * 2 + urgency(r.reviewDate) / 2 + (r.status === "Escalated" ? 15 : 0), due: r.reviewDate, ownerId: r.ownerId, tone: "danger" });
  }
  for (const o of d.obligations.filter((o) => !["Submitted", "Approved"].includes(o.status) && o.due <= addDays(DEMO_TODAY, 30))) {
    const g = d.grants.find((x) => x.id === o.grantId);
    out.push({ id: o.id, kind: "Donor deadline", title: `${o.title} (${g?.title ?? o.grantId})`, what: `Status: ${o.status} · owner ${d.staff.find((s) => s.id === o.ownerId)?.name ?? ""}`, why: `Due to ${d.organizations.find((x) => x.id === g?.donorId)?.name ?? "the donor"} on ${formatDate(o.due, { day: "numeric", month: "long" })}.`, action: o.status === "In review" ? "Check it is on track for approval" : "Confirm the draft is on schedule", link: `/fundraising/grants/${o.grantId}`, score: 25 + urgency(o.due), due: o.due, ownerId: o.ownerId, tone: days(o.due) <= 14 ? "danger" : "info" });
  }
  return out.sort((a, b) => b.score - a.score);
}

/* ---------------- Teams ---------------- */

export const DEPARTMENTS = ["School Upskilling", "Future Builders", "Curriculum", "Fundraising", "M&E", "Operations & HR", "Executive"] as const;

/** Counts of real records per department. No scores, no percentages: these are not measured workload. */
export function departmentCapacity(d: DemoData) {
  return DEPARTMENTS.map((dep) => {
    const people = d.staff.filter((s) => s.department === dep || (dep === "Operations & HR" && s.department === "Platform"));
    const ids = people.map((p) => p.id);
    const roles = new Set(people.map((p) => p.role));
    const followUps = d.followUps.filter((f) => ids.includes(f.ownerId) && f.status !== "Done");
    const overdue = followUps.filter((f) => f.due < DEMO_TODAY);
    const inbox = d.inbox.filter((i) => i.status === "open" && i.toRole && roles.has(i.toRole));
    const approvals = d.requests.filter((r) => r.chain.some((c) => c.status === "pending" && roles.has(c.role)));
    const projects = d.orgProjects.filter((p) => p.department === dep);
    const risks = d.risks.filter((r) => riskOpen(r) && ids.includes(r.ownerId));
    const obligations = d.obligations.filter((o) => ids.includes(o.ownerId) && o.status !== "Submitted" && o.due <= addDays(DEMO_TODAY, 45));
    const leave = d.leave.filter((l) => ids.includes(l.staffId) && l.to >= DEMO_TODAY && l.from <= addDays(DEMO_TODAY, 30));
    const perPerson = people.length ? (followUps.length + inbox.length + approvals.length) / people.length : 0;
    const highRisk = risks.some((r) => riskScore(r) >= 12);
    const concern = overdue.length > 0 || perPerson >= 3 || highRisk;
    const reasons = [overdue.length ? `${overdue.length} overdue follow-up${overdue.length > 1 ? "s" : ""}` : "", perPerson >= 3 ? `about ${Math.round(perPerson)} open items per person` : "", highRisk ? "owns a high risk" : ""].filter(Boolean);
    return { dep, people, followUps, overdue, inbox, approvals, projects, risks, obligations, leave, perPerson, concern, reasons };
  }).filter((x) => x.people.length);
}

/* ---------------- Agenda ---------------- */

export function suggestedAgenda(d: DemoData, inds: LiveIndicator[]) {
  const prev = d.meetings.filter((m) => m.status === "Held").sort((a, b) => b.date.localeCompare(a.date))[0];
  return [
    ...(prev?.followUps.filter((f) => !f.done).map((f) => ({ item: `Follow-up from ${formatDate(prev.date)}: ${f.text} (${d.staff.find((s) => s.id === f.ownerId)?.name.split(" ")[0]})`, source: "Previous meeting", minutes: 10 })) ?? []),
    ...rankDecisions(d.decisions).map((x) => ({ item: `Decide: ${x.title}`, source: "Decisions", link: `/executive/decisions/${x.id}`, minutes: 10 })),
    ...d.risks.filter((r) => riskOpen(r) && (riskScore(r) >= 12 || r.status === "Escalated")).map((r) => ({ item: `Risk: ${r.title}`, source: "Risks", link: `/executive/risks?r=${r.id}`, minutes: 10 })),
    ...inds.filter((i) => indicatorHealth(i) === "off" && !i.illustrative).map((i) => ({ item: `Off track: ${i.name}, ${fmt(i.current, i.unit)} of ${fmt(i.target, i.unit)} (${i.code})`, source: "Indicators", link: `/results/${i.id}`, minutes: 5 })),
    ...d.obligations.filter((o) => !["Submitted", "Approved"].includes(o.status) && o.due <= addDays(DEMO_TODAY, 30)).map((o) => ({ item: `Donor deadline ${formatDate(o.due)}: ${o.title}`, source: "Fundraising", link: `/fundraising/grants/${o.grantId}`, minutes: 5 })),
  ];
}

/* ---------------- Co-founders ---------------- */

export const COFOUNDERS = ["s-rana", "s-karim"] as const;
export const otherCofounder = (staffId?: string) => (staffId === "s-karim" ? "s-rana" : "s-karim");
export const cofounderPersona = (staffId: string) => (staffId === "s-karim" ? "p-exec-2" : "p-exec");
export const RESPONSIBILITY: Record<string, string> = { "s-rana": "Direction, performance, funding and finance", "s-karim": "Program delivery, quality, curriculum and program teams" };

/* ---------------- Schools (aggregated only: no individual pupil data) ---------------- */

export function schoolSummaries(d: DemoData) {
  return d.schools.map((s) => {
    const classes = d.classes.filter((c) => c.schoolId === s.id);
    const classIds = new Set(classes.map((c) => c.id));
    const pupils = classes.reduce((a, c) => a + c.pupilIds.length, 0);
    const regs = d.registers.filter((r) => r.kind === "pupil" && classIds.has(r.contextId));
    const att = regs.some((r) => r.status !== "missing") ? attendanceRate(regs) : undefined;
    const early = regs.filter((r) => r.date < "2026-10-20"), late = regs.filter((r) => r.date >= "2026-10-20");
    const attEarly = early.some((r) => r.status !== "missing") ? attendanceRate(early) : undefined;
    const attLate = late.some((r) => r.status !== "missing") ? attendanceRate(late) : undefined;
    const attTrend = attEarly !== undefined && attLate !== undefined ? Math.round((attLate - attEarly) * 10) / 10 : undefined;
    const completion = regs.length ? registerCompletion(regs).rate : undefined;
    const visits = d.visits.filter((v) => v.schoolId === s.id).sort((a, b) => b.date.localeCompare(a.date));
    const scored = visits.filter((v) => v.score !== undefined && v.date >= "2026-09-01");
    const obs = scored.length ? Math.round((scored.reduce((a, v) => a + (v.score ?? 0), 0) / scored.length) * 10) / 10 : undefined;
    const lastVisit = visits.find((v) => v.status !== "Planned" && v.date <= DEMO_TODAY);
    const nextVisit = [...visits].reverse().find((v) => v.date >= DEMO_TODAY && v.status === "Planned");
    const res = d.pupilResults.filter((r) => r.schoolId === s.id && r.academicYear === "2025–26" && r.preAvg !== null && r.postAvg !== null);
    const gain = res.length ? Math.round((res.reduce((a, r) => a + (r.postAvg! - r.preAvg!), 0) / res.length) * 10) / 10 : undefined;
    const tfs = d.tfs.filter((t) => t.schoolId === s.id);
    const followUps = d.followUps.filter((f) => f.schoolId === s.id && f.status !== "Done");
    const risks = d.risks.filter((r) => riskOpen(r) && r.related?.kind === "school" && r.related.id === s.id);
    const alerts: { text: string; tone: "danger" | "warning" }[] = [];
    if (att !== undefined && att < 85) alerts.push({ text: `Attendance ${att}% (below 85%)`, tone: "danger" });
    if (attTrend !== undefined && attTrend <= -4) alerts.push({ text: `Attendance down ${Math.abs(attTrend)} points this term`, tone: "danger" });
    if (obs !== undefined && obs < 3) alerts.push({ text: `Observation average ${obs} (below 3.0)`, tone: "warning" });
    if (completion !== undefined && completion < 90) alerts.push({ text: `Register completion ${completion}%`, tone: "warning" });
    if (s.mouStatus === "Renewal due") alerts.push({ text: `MoU renewal due ${formatDate(s.mouExpires, { month: "short", year: "numeric" })}`, tone: "warning" });
    const overdue = followUps.filter((f) => f.due < DEMO_TODAY);
    if (overdue.length) alerts.push({ text: `${overdue.length} overdue follow-up${overdue.length > 1 ? "s" : ""}`, tone: "warning" });
    const score = alerts.reduce((a, x) => a + (x.tone === "danger" ? 3 : 1), 0) + risks.length * 2;
    const health: Health = s.status !== "Active" ? "on" : alerts.some((a) => a.tone === "danger") || risks.length ? "off" : alerts.length ? "risk" : "on";
    return { s, classes, pupils, att, attTrend, completion, obs, visits, lastVisit, nextVisit, gain, tfs, followUps, risks, alerts, score, health };
  });
}
export type SchoolSummary = ReturnType<typeof schoolSummaries>[number];
