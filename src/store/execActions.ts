import type { Decision, DemoData, ExecReport, InfoRequest, KBArticle, Meeting, MeetingFollowUp, Priority, RecordLink, Risk, RoleKey } from "@/data/types";
import { getPersona } from "@/config/personas";
import { addDays, DEMO_TODAY, uid } from "@/lib/utils";
import { cofounderPersona, otherCofounder } from "@/lib/exec";
import { nowIso, useDemo } from "./demoStore";
import { decideRequest } from "./opsActions";
import { personaForStaff } from "./calendarActions";
import { toast } from "./uiStore";

const S = () => useDemo.getState();
const me = () => getPersona(S().personaId);
const meId = () => me().staffId ?? "s-rana";
const nameOf = (id?: string) => S().data.staff.find((s) => s.id === id)?.name ?? "the owner";
const first = (id?: string) => nameOf(id).split(" ")[0];
/** Inbox address for a staff member: their persona if they have one, otherwise their role. */
const addressOf = (staffId: string) => { const p = personaForStaff(staffId); return p ? { toPersona: p.id } : { toRole: (S().data.staff.find((s) => s.id === staffId)?.role ?? "exec") as RoleKey }; };

/* ================= Decisions ================= */

const VERB: Record<Decision["status"], string> = { Approved: "approved", Declined: "declined", Deferred: "deferred", Pending: "reopened", "Info requested": "asked for more information on" };

/** Applies a decision to the records it governs. Shared by the Decisions page, the Inbox and synced requests. */
function applyDecision(d: DemoData, id: string, status: Decision["status"], by: string, rationale?: string) {
  const x = d.decisions.find((y) => y.id === id);
  if (!x) return;
  const approve = status === "Approved";
  x.status = status;
  if (status !== "Pending" && status !== "Info requested") { x.decidedBy = by; x.decidedAt = DEMO_TODAY; }
  if (rationale?.trim()) x.rationale = rationale.trim();
  (x.history ??= []).push({ at: nowIso(), by, text: `${status}${rationale?.trim() ? `: “${rationale.trim()}”` : ""}` });
  if (status === "Info requested") return;
  // Close every Inbox approval about this decision, for both co-founders.
  d.inbox.forEach((i) => { if (i.status === "open" && (i.ref === id || (x.requestId && i.kind === "approval" && i.detail.includes(x.requestId) && i.toRole === "exec"))) { i.status = "done"; i.read = true; } });
  if (status === "Deferred" || status === "Pending") return;
  if (x.obligationId) { const o = d.obligations.find((y) => y.id === x.obligationId); if (o) o.status = approve ? "Approved" : "Drafting"; }
  if (x.opportunityId) { const o = d.opportunities.find((y) => y.id === x.opportunityId); if (o) o.stage = approve ? "Drafting" : "Declined"; }
  const rep = x.obligationId ? d.reports.find((r) => r.obligationId === x.obligationId) : undefined;
  if (rep && rep.status === "Under review") { rep.status = approve ? "Approved" : "Draft"; rep.updatedAt = DEMO_TODAY; rep.history.push({ at: nowIso(), by, text: approve ? `Approved through decision ${id}` : `Returned to draft through decision ${id}` }); }
  d.activity.unshift({ id: uid("ac"), at: nowIso(), actor: d.staff.find((s) => s.id === by)?.name ?? "A co-founder", text: `${VERB[status]} decision: ${x.title}`, area: "Executive", link: `/executive/decisions/${id}` });
}

/** Record a decision. Either co-founder may decide; the responsible co-founder is informed when it was not theirs. */
export function decideDecision(id: string, status: Decision["status"], rationale?: string) {
  const dec = S().data.decisions.find((x) => x.id === id);
  if (!dec) return;
  const by = meId();
  const approve = status === "Approved";
  S().update((d) => applyDecision(d, id, status, by, rationale));
  if (dec.requestId && (status === "Approved" || status === "Declined")) {
    const req = S().data.requests.find((r) => r.id === dec.requestId);
    if (req?.chain.some((c) => c.status === "pending" && c.role === "exec")) decideRequest(dec.requestId, approve, { silent: true });
  }
  if (status === "Approved" || status === "Declined") {
    S().addInbox({ ...addressOf(dec.requestedBy), kind: "task", title: `${approve ? "Act on approved decision" : "Decision declined"}: ${dec.title}`, detail: rationale?.trim() ? `Rationale: ${rationale.trim()}` : approve ? "Follow-up created from the co-founder decision" : "See the decision record for context", link: `/executive/decisions/${id}`, source: "Executive", ref: `${id}-follow` });
  }
  S().notify({ ...addressOf(dec.requestedBy), text: `${me().name} ${VERB[status]} decision: ${dec.title}`, link: `/executive/decisions/${id}`, tone: approve ? "success" : "info" });
  if (dec.ownerId && dec.ownerId !== by) S().notify({ toPersona: cofounderPersona(dec.ownerId), text: `${me().name} ${VERB[status]} “${dec.title}” (your decision area)`, link: `/executive/decisions/${id}`, tone: "info" });
  toast({ tone: approve ? "success" : "info", title: `Decision ${status === "Pending" ? "reopened" : status.toLowerCase()}`, body: dec.obligationId && approve ? "The report and the donor obligation are now approved." : dec.requestId && approve ? `${dec.requestId} is approved in Operations too.` : dec.opportunityId && approve ? "The opportunity moved to Drafting." : `${first(dec.requestedBy)} has been informed.` });
}

/** Called when a request with a linked decision is approved or rejected in Operations or the Inbox, so both records agree. */
export function syncDecisionFromRequest(d: DemoData, requestId: string, approve: boolean, by: string) {
  const dec = d.decisions.find((x) => x.requestId === requestId && (x.status === "Pending" || x.status === "Info requested"));
  if (dec) applyDecision(d, dec.id, approve ? "Approved" : "Declined", by, approve ? "Approved at the request’s executive approval step" : "Rejected at the request’s executive approval step");
}

export function createDecision(input: Omit<Decision, "id" | "status">) {
  const id = uid("dec");
  S().update((d) => { d.decisions.unshift({ priority: "Medium", ...input, id, status: "Pending", history: [{ at: nowIso(), by: input.requestedBy, text: "Requested" }] }); });
  S().addInbox({ toRole: "exec", kind: "approval", title: input.title, detail: input.context, link: `/executive/decisions/${id}`, source: getPersona(S().personaId).name, ref: id, priority: "high" });
  return id;
}

/** Ask someone (requester, owner or the other co-founder) for information before deciding. */
export function requestDecisionInfo(id: string, toId: string, question: string) {
  const dec = S().data.decisions.find((x) => x.id === id);
  if (!dec) return;
  const kind: InfoRequest["kind"] = toId === otherCofounder(meId()) ? "Co-founder input" : "Information";
  createInfoRequest({ kind, topic: dec.title, question, toId, link: `/executive/decisions/${id}` }, { silent: true });
  if (kind === "Information") S().update((d) => applyDecision(d, id, "Info requested", meId()));
  else S().update((d) => { (d.decisions.find((x) => x.id === id)!.history ??= []).push({ at: nowIso(), by: meId(), text: `Asked ${first(toId)} for input` }); });
  toast({ tone: "success", title: `Question sent to ${first(toId)}`, body: "It is in their Inbox, and you can track it in My requests." });
}

/* ================= Leadership requests ================= */

export function createInfoRequest(input: { kind: InfoRequest["kind"]; topic: string; question: string; toId: string; link: string; due?: string; related?: RecordLink }, opts: { silent?: boolean } = {}) {
  const id = uid("irq");
  const from = meId();
  const due = input.due ?? addDays(DEMO_TODAY, 5);
  S().update((d) => { d.infoRequests.unshift({ id, ...input, fromId: from, createdAt: DEMO_TODAY, due, status: "Open", thread: [{ at: nowIso(), by: from, text: input.question }] }); });
  S().addInbox({ ...addressOf(input.toId), kind: "task", priority: "high", title: `${input.kind === "Co-founder input" ? "Your input" : input.kind}: ${input.topic}`, detail: `From ${me().name}: “${input.question.slice(0, 90)}${input.question.length > 90 ? "…" : ""}”`, link: "/requests", source: "Executive", ref: id, due });
  S().notify({ ...addressOf(input.toId), text: `${me().name} asked you: ${input.topic}`, link: "/requests", tone: "warning" });
  if (!opts.silent) toast({ tone: "success", title: `Sent to ${nameOf(input.toId)}`, body: "They have an Inbox task. Track the answer in My requests." });
  return id;
}

export function replyInfoRequest(id: string, text: string, close?: boolean) {
  const by = meId();
  let to: string | undefined; let topic = "";
  S().update((d) => {
    const r = d.infoRequests.find((x) => x.id === id);
    if (!r) return;
    if (text.trim()) r.thread.push({ at: nowIso(), by, text: text.trim() });
    if (close) { r.status = "Closed"; r.thread.push({ at: nowIso(), by, text: "Closed the request" }); } else if (by === r.toId) r.status = "Answered";
    to = by === r.fromId ? r.toId : r.fromId; topic = r.topic;
    if (by === r.toId || close) d.inbox.forEach((i) => { if (i.ref === id && i.status === "open") { i.status = "done"; i.read = true; } });
  });
  if (to) S().notify({ ...addressOf(to), text: `${me().name} ${close ? "closed" : "replied to"}: ${topic}`, link: "/requests", tone: "info" });
  toast({ tone: "success", title: close ? "Request closed" : "Reply sent" });
}

export function remindInfoRequest(id: string) {
  const r = S().data.infoRequests.find((x) => x.id === id);
  if (!r) return;
  S().update((d) => { d.infoRequests.find((x) => x.id === id)!.thread.push({ at: nowIso(), by: meId(), text: "Sent a reminder" }); });
  S().notify({ ...addressOf(r.toId), text: `Reminder from ${me().name}: ${r.topic}`, link: "/requests", tone: "warning" });
  toast({ tone: "info", title: `Reminder sent to ${first(r.toId)}` });
}

/* ================= Risks ================= */

export type RiskInput = Omit<Risk, "id" | "history" | "status"> & { id?: string; status?: Risk["status"] };

export function saveRisk(input: RiskInput, note?: string) {
  const by = meId();
  let id = input.id;
  S().update((d) => {
    if (id) {
      const r = d.risks.find((x) => x.id === id);
      if (!r) return;
      const changes: string[] = [];
      if (r.likelihood !== input.likelihood || r.impact !== input.impact) changes.push(`score ${r.likelihood}×${r.impact} → ${input.likelihood}×${input.impact}`);
      if (r.ownerId !== input.ownerId) changes.push(`owner → ${d.staff.find((s) => s.id === input.ownerId)?.name}`);
      if (r.mitigation !== input.mitigation) changes.push("mitigation updated");
      const { status, history: _h, id: _i, ...rest } = input as Risk;
      Object.assign(r, rest, status ? { status } : {});
      (r.history ??= []).push({ at: nowIso(), by, text: note ?? (changes.join(" · ") || "Details updated") });
    } else {
      id = uid("rsk");
      d.risks.unshift({ ...input, id, status: input.status ?? "Open", history: [{ at: nowIso(), by, text: input.source === "AI suggestion" ? "Added from an AI suggestion, reviewed and confirmed" : "Risk added" }] });
    }
  });
  if (input.ownerId !== by) S().notify({ ...addressOf(input.ownerId), text: `${me().name} ${input.id ? "updated" : "assigned you"} a risk: ${input.title}`, link: `/executive/risks?r=${id}`, tone: "warning" });
  toast({ tone: "success", title: input.id ? "Risk updated" : "Risk added to the register", body: input.id ? undefined : `${first(input.ownerId)} is the owner and was notified.` });
  return id!;
}

export function setRiskStatus(id: string, status: Risk["status"], note?: string) {
  const by = meId();
  const r = S().data.risks.find((x) => x.id === id);
  if (!r) return;
  S().update((d) => {
    const x = d.risks.find((y) => y.id === id)!;
    const label = status === "Closed" ? "Resolved" : status === "Open" && r.status === "Closed" ? "Reopened" : status;
    x.status = status;
    (x.history ??= []).push({ at: nowIso(), by, text: `${label}${note ? `: ${note}` : ""}` });
    if (status === "Escalated") {
      const next = d.meetings.filter((m) => m.status === "Upcoming" && m.kind !== "Board" && m.date >= DEMO_TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
      if (next && !next.agenda.some((a) => a.item.includes(r.title))) next.agenda.push({ item: `Escalated risk: ${r.title}`, source: "Risks", link: `/executive/risks?r=${id}`, minutes: 10 });
    }
  });
  if (status === "Escalated") {
    S().notify({ toPersona: cofounderPersona(otherCofounder(by)), text: `${me().name} escalated a risk: ${r.title}`, link: `/executive/risks?r=${id}`, tone: "danger" });
    if (r.ownerId !== by) S().notify({ ...addressOf(r.ownerId), text: `Your risk was escalated to leadership: ${r.title}`, link: `/executive/risks?r=${id}`, tone: "danger" });
  }
  toast({ tone: status === "Escalated" ? "warning" : "success", title: status === "Closed" ? "Risk resolved" : status === "Escalated" ? "Risk escalated" : status === "Open" ? "Risk reopened" : "Risk updated", body: status === "Escalated" ? "Added to the next leadership meeting agenda. The other co-founder and the owner were notified." : undefined });
}

/* ================= Strategic priorities ================= */

export function savePriority(p: Priority, note = "Objective updated") {
  const by = meId();
  S().update((d) => {
    const i = d.priorities.findIndex((x) => x.id === p.id);
    const rec = { ...p, history: [...(p.history ?? []), { at: nowIso(), by, text: i < 0 ? "Objective created" : note }] };
    if (i < 0) d.priorities.push(rec); else d.priorities[i] = rec;
  });
  toast({ tone: "success", title: "Strategic priorities saved" });
}

/* ================= Meetings ================= */

export function saveMeeting(m: Omit<Meeting, "id"> & { id?: string }) {
  const id = m.id ?? uid("mt");
  const isNew = !m.id;
  S().update((d) => {
    const rec = { ...m, id, createdBy: m.createdBy ?? meId() } as Meeting;
    const i = d.meetings.findIndex((x) => x.id === id);
    if (i < 0) d.meetings.unshift(rec); else d.meetings[i] = rec;
    // The meeting is also an event on the shared calendar.
    const ev = { id: `ev-${id}`, title: m.title, type: "Meeting" as const, date: m.date, start: m.start, end: m.end, location: m.location, online: m.online, organizerId: rec.createdBy!, participantIds: m.attendees, agenda: m.agenda.map((a) => a.item).join("\n") || undefined, description: m.purpose, related: { kind: "department" as const, id: "Executive", label: "Executive" } };
    const j = d.events.findIndex((e) => e.id === ev.id);
    if (j < 0) d.events.push(ev); else d.events[j] = ev;
  });
  toast({ tone: "success", title: isNew ? "Meeting created" : "Meeting saved", body: isNew ? "It is on the Calendar. Nobody is invited until you choose “Send invitations”." : undefined });
  return id;
}

export function sendInvitations(id: string) {
  const m = S().data.meetings.find((x) => x.id === id);
  if (!m) return;
  let n = 0;
  for (const a of m.attendees) if (a !== meId()) { n += 1; const p = personaForStaff(a); if (p) S().notify({ toPersona: p.id, text: `Invitation: ${m.title}, ${m.date}${m.start ? ` at ${m.start}` : ""}`, link: `/executive/meetings/${id}`, tone: "info" }); }
  S().update((d) => { const x = d.meetings.find((y) => y.id === id)!; x.notes = x.notes ?? ""; });
  toast({ tone: "success", title: "Invitations sent", body: `${n} participant${n === 1 ? "" : "s"} notified in the platform. Google Calendar invitations are simulated.` });
}

export function addMeetingFollowUp(meetingId: string, f: { text: string; ownerId: string; due?: string }) {
  const m = S().data.meetings.find((x) => x.id === meetingId);
  if (!m) return;
  const id = uid("mfu");
  S().addInbox({ ...addressOf(f.ownerId), kind: "task", title: `Follow-up from ${m.title}: ${f.text}`, detail: `Assigned by ${me().name}${f.due ? ` · due ${f.due}` : ""}`, link: `/executive/meetings/${meetingId}`, source: "Meetings", ref: id, due: f.due });
  S().update((d) => { d.meetings.find((x) => x.id === meetingId)!.followUps.push({ ...f, id, done: false } satisfies MeetingFollowUp); });
  S().notify({ ...addressOf(f.ownerId), text: `New follow-up from ${m.title}: ${f.text}`, link: `/executive/meetings/${meetingId}`, tone: "info" });
  toast({ tone: "success", title: `Follow-up assigned to ${first(f.ownerId)}`, body: "It is in their Inbox." });
}

export function toggleFollowUp(meetingId: string, idx: number) {
  S().update((d) => {
    const f = d.meetings.find((x) => x.id === meetingId)!.followUps[idx];
    f.done = !f.done;
    const ib = d.inbox.find((i) => f.id && i.ref === f.id);
    if (ib) ib.status = f.done ? "done" : "open";
  });
}

/** Records a decision taken in the meeting and adds it to the decision log. */
export function recordMeetingDecision(meetingId: string, title: string, ownerId: string) {
  const id = uid("dec");
  const by = meId();
  S().update((d) => {
    const m = d.meetings.find((x) => x.id === meetingId)!;
    m.decisions.push(title);
    (m.decisionIds ??= []).push(id);
    d.decisions.unshift({ id, title, context: `Decided in ${m.title} (${m.date})`, requestedBy: by, due: m.date, status: "Approved", decidedBy: by, decidedAt: m.date, ownerId, meetingId, category: "Strategy", priority: "Medium", rationale: "Agreed in the meeting.", link: `/executive/meetings/${meetingId}`, history: [{ at: nowIso(), by, text: `Recorded in ${m.title}` }] });
  });
  toast({ tone: "success", title: "Decision recorded", body: "It is in the decision log, linked to this meeting." });
}

/* ================= Reports ================= */

export type ReportInput = Omit<ExecReport, "id" | "history" | "updatedAt"> & { id?: string; history?: ExecReport["history"] };

export function saveReport(r: ReportInput, note?: string) {
  const id = r.id ?? uid("rp");
  const by = meId();
  S().update((d) => {
    const i = d.reports.findIndex((x) => x.id === id);
    const history = [...(r.history ?? []), { at: nowIso(), by, text: note ?? (i < 0 ? (r.createdWith === "AI" ? "Draft created with the Reporting Agent and reviewed" : "Draft created") : "Edited") }];
    const rec = { ...r, id, updatedAt: DEMO_TODAY, history } as ExecReport;
    if (i < 0) d.reports.unshift(rec); else d.reports[i] = rec;
  });
  return id;
}

const REPORT_NEXT = {
  submit: { status: "Under review", text: "Sent for review" }, approve: { status: "Approved", text: "Approved" }, changes: { status: "Draft", text: "Changes requested" },
  publish: { status: "Published", text: "Published" }, archive: { status: "Archived", text: "Archived" }, restore: { status: "Draft", text: "Restored to draft" },
} as const satisfies Record<string, { status: ExecReport["status"]; text: string }>;
export type ReportAction = keyof typeof REPORT_NEXT;

export function moveReport(id: string, action: ReportAction, reviewerId?: string) {
  const r = S().data.reports.find((x) => x.id === id);
  if (!r) return;
  const by = meId();
  const next = REPORT_NEXT[action];
  S().update((d) => {
    const x = d.reports.find((y) => y.id === id)!;
    x.status = next.status; x.updatedAt = DEMO_TODAY;
    if (reviewerId) x.reviewerId = reviewerId;
    x.history.push({ at: nowIso(), by, text: `${next.text}${reviewerId ? ` (reviewer: ${d.staff.find((s) => s.id === reviewerId)?.name})` : ""}` });
    if (action !== "submit") d.inbox.forEach((i) => { if (i.ref === id && i.status === "open") i.status = "done"; });
    // A report tied to a pending decision keeps that decision in step.
    if (x.obligationId && (action === "approve" || action === "changes")) {
      const dec = d.decisions.find((y) => y.obligationId === x.obligationId && (y.status === "Pending" || y.status === "Info requested"));
      if (dec) applyDecision(d, dec.id, action === "approve" ? "Approved" : "Declined", by, action === "approve" ? "Report approved in Reports" : "Changes requested in Reports");
      const o = d.obligations.find((y) => y.id === x.obligationId);
      if (o && action === "approve") o.status = "Approved";
    }
  });
  const rv = reviewerId ?? r.reviewerId;
  if (action === "submit" && rv) S().addInbox({ ...addressOf(rv), kind: "review", title: `Review report: ${r.title}`, detail: `${r.type} · ${r.period}`, link: `/executive/reports/${id}`, source: me().name, ref: id });
  if ((action === "approve" || action === "changes") && r.ownerId !== by) S().notify({ ...addressOf(r.ownerId), text: `${me().name}: ${next.text.toLowerCase()} on ${r.title}`, link: `/executive/reports/${id}`, tone: action === "approve" ? "success" : "warning" });
  toast({ tone: "success", title: `Report: ${next.text.toLowerCase()}`, body: action === "publish" ? "Published reports are read-only. Simulated: nothing is sent outside the platform." : action === "submit" && rv ? `${first(rv)} has a review task in the Inbox.` : undefined });
}

/* ================= Knowledge ================= */

export function saveArticle(a: KBArticle, note: string) {
  const by = meId();
  S().update((d) => {
    const i = d.kb.findIndex((x) => x.id === a.id);
    const rec: KBArticle = { ...a, updatedAt: DEMO_TODAY };
    if (i < 0) d.kb.unshift({ ...rec, status: "Draft", versions: [{ version: 0, at: DEMO_TODAY, by, note }] });
    else if (a.status === "Published") {
      // Editing a published document records a new version straight away and keeps it readable.
      const v = Math.max(0, ...(a.versions ?? []).map((x) => x.version)) + 1;
      d.kb[i] = { ...rec, versions: [...(a.versions ?? []), { version: v, at: DEMO_TODAY, by, note: note || `Version ${v}` }] };
    } else d.kb[i] = { ...rec, versions: [...(a.versions ?? [])] };
  });
  toast({ tone: "success", title: a.status === "Published" ? "Changes published" : "Draft saved", body: a.status === "Published" ? "A new version was recorded in the document history." : "Drafts are visible to editors only until you publish." });
}

export function publishArticle(id: string, note: string) {
  const by = meId();
  S().update((d) => {
    const a = d.kb.find((x) => x.id === id);
    if (!a) return;
    const v = Math.max(0, ...(a.versions ?? []).map((x) => x.version)) + 1;
    a.status = "Published"; a.updatedAt = DEMO_TODAY;
    a.versions = [...(a.versions ?? []).filter((x) => x.version > 0), { version: v, at: DEMO_TODAY, by, note: note || `Version ${v}` }];
    d.activity.unshift({ id: uid("ac"), at: nowIso(), actor: me().name, text: `published “${a.title}” (version ${v})`, area: "Knowledge", link: `/knowledge/${id}` });
  });
  toast({ tone: "success", title: "Published", body: "Readers in the document’s audience can now see it, and AI search can cite it." });
}

export const newId = (p: string) => uid(p);
