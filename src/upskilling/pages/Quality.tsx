import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { AlertTriangle, BookOpen, CalendarDays, Check, ChevronLeft, ClipboardList, Eye, FileText, GraduationCap, ListChecks, MessageSquare, Plus, School as SchoolIcon, Send, Settings2, ShieldCheck, Sparkles, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { fmtDate, useT } from "../i18n";
import { newId, notify, stage1Lessons, trainerScope, trainingHours, upUpdate, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import type { FeedbackCategory, LessonFeedback, OnboardingItem, Practice, StrategyKey, SupportAssignment, TrainerOnboarding, TrainingGroup, UpData } from "../types";
import { AIChip, AIDraftCard, AssistantPanel, AttentionList, AttentionRow, CalendarView, count, Empty, Field, Figure, FilterSelect, matches, Meter, PageTitle, Panel, Pill, SearchInput, Seg, selectCls, TabStrip, UpcomingList, useAIRun, type AIResult, type CalEvent, type PillTone } from "../ui";
import { recurringConcerns, strategyTrends, SUM_ACTIONS, sumAssist } from "../assist";
import { STRATEGY_INFO } from "../content/strategies";
import { LessonDetail, LessonsIndex, TeacherProfile } from "./Shared";

/* School Upskilling Manager: trainer onboarding and readiness, training-plan review, supervision,
   teaching quality across schools, and feedback to the Curriculum Manager. Teachers' check-in notes
   and student records are not shown here: the SUM works with trainers, patterns and evidence. */

const SUM_NAME = "Rania Mattar";
const READINESS: Record<TrainerOnboarding["readiness"], { label: string; tone: PillTone }> = {
  onboarding: { label: "Onboarding", tone: "amber" }, review_requested: { label: "Review requested", tone: "blue" },
  ready: { label: "Ready", tone: "green" }, needs_support: { label: "Needs support", tone: "red" },
};
const CATEGORIES: FeedbackCategory[] = ["Too difficult for the grade", "Concept hard to explain", "Activity instructions", "Teaching strategy guidance", "Training materials", "Timing", "Other"];
const toLines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

function trainerStats(d: UpData, id: string) {
  const sc = trainerScope(d, id);
  const pastCi = sc.checkIns.filter((c) => c.date <= TODAY && c.status !== "scheduled");
  const sup = d.supervision.filter((s) => s.trainerId === id);
  return {
    sc,
    ciDone: pastCi.filter((c) => c.status === "done").length, ciTotal: pastCi.length,
    shared: sc.observations.filter((o) => o.status === "shared").length,
    drafts: sc.observations.filter((o) => o.status === "draft").length,
    short: sc.teachers.filter((t) => trainingHours(d, t.id).missed > 0),
    lastSup: sup.filter((s) => s.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0],
    nextSup: sup.filter((s) => s.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date))[0],
    ob: d.onboarding.find((o) => o.trainerId === id),
  };
}

/* ================================================================== */
/* Overview */

export function QualityHome() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const stats = d.trainers.map((t) => ({ t, ...trainerStats(d, t.id) }));
  const submitted = d.groups.filter((g) => g.planStatus === "submitted");
  const onboarding = d.onboarding.filter((o) => o.readiness !== "ready");
  const primm = strategyTrends(d).find((t) => t.strategy === "primm")!;
  const concerns = recurringConcerns(d).slice(0, 3);
  const month = TODAY.slice(0, 7);
  const schoolFlags = d.schools.map((s) => {
    const cls = d.classes.filter((c) => c.schoolId === s.id);
    const ses = d.sessions.filter((x) => cls.some((c) => c.id === x.classId));
    const missed = ses.filter((x) => x.status === "missed").length;
    const flags = [
      !s.scheduleApproved && "Schedule not yet approved by the school",
      ses.some((x) => x.status === "delivered" && !x.attendance) && "Attendance missing for a delivered session",
      missed > 0 && `${count(missed, "session")} missed`,
      ...s.issues.filter((i) => i.status === "open").map((i) => i.text),
    ].filter(Boolean) as string[];
    return { s, flags };
  }).filter((x) => x.flags.length);
  const upcoming: CalEvent[] = [
    ...d.supervision.filter((s) => s.status === "scheduled").map((s) => ({ id: s.id, date: s.date, title: `Supervision: ${lk.staffName(s.trainerId)}`, sub: s.agenda.slice(0, 2).join(" · "), tone: "ai" as const, to: "/quality/supervision" })),
    ...d.supportAssignments.filter((a) => a.status === "planned").map((a) => ({ id: a.id, date: a.date, title: `${a.kind}: ${a.title}`, sub: a.trainerIds.map((t) => lk.staffName(t)).join(", "), tone: "blue" as const, to: "/quality/teaching" })),
  ].filter((e) => e.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div>
      <PageTitle kicker={`School Upskilling Manager · ${fmtDate(TODAY, lang, { weekday: "long", day: "numeric", month: "long" })}`} title="Good morning, Rania" />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Figure label="Trainers" value={d.trainers.length} sub={`${onboarding.length} still onboarding`} to="/quality/trainers" />
        <Figure label="Plans to review" value={submitted.length} tone={submitted.length ? "warn" : undefined} sub="submitted by trainers" to="/quality/plans" />
        <Figure label="PRIMM needs work" value={primm.developing + primm.not_observed} sub={`of ${primm.strong + primm.developing + primm.not_observed} observations rating PRIMM`} to="/quality/teaching" />
        <Figure label="Supervision this month" value={`${d.supervision.filter((s) => s.date.startsWith(month) && s.status === "done").length}/${d.supervision.filter((s) => s.date.startsWith(month)).length}`} sub="held / planned" to="/quality/supervision" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Panel title="Trainers" icon={<Users />} bodyClass="p-0"><TrainerTable brief /></Panel>
          <Panel title="Schools needing attention" icon={<SchoolIcon />} bodyClass="p-0">
            {schoolFlags.length ? <ul className="divide-y divide-line">{schoolFlags.map(({ s, flags }) => (
              <li key={s.id} className="px-4 py-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[14px] font-medium">{s.name}</span><span className="text-[12px] text-muted">Trainer {lk.staffName(s.trainerId)}</span></div>
                <ul className="mt-1 space-y-0.5 text-[13px] text-amber-900">{flags.map((f) => <li key={f}>• {f}</li>)}</ul></li>
            ))}</ul> : <div className="p-4"><Empty>No school needs attention.</Empty></div>}
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Needs attention" bodyClass="px-3 py-2"><AttentionList>
            {submitted.map((g) => <AttentionRow key={g.id} tone="red" icon={<ClipboardList />} title={`Review training plan: ${g.name}`} sub={`Submitted by ${lk.staffName(g.trainerId)} · ${g.plan.reduce((a, s) => a + s.hours, 0)} h planned`} to="/quality/plans" />)}
            {onboarding.map((o) => <AttentionRow key={o.trainerId} icon={<ListChecks />} title={`${lk.staffName(o.trainerId)}: onboarding ${o.items.filter((i) => i.status === "done").length}/${d.onboardingAreas.length}`} sub={`Target ${fmtDate(o.targetDate, lang)} · ${READINESS[o.readiness].label}`} to={`/quality/onboarding?trainer=${o.trainerId}`} />)}
            {stats.filter((x) => x.drafts).map((x) => <AttentionRow key={x.t.id} tone="grey" icon={<Eye />} title={`${x.t.name}: ${count(x.drafts, "observation")} to share`} sub="A teacher is waiting for feedback" to={`/quality/trainers/${x.t.id}`} />)}
            {concerns.map((c) => <AttentionRow key={c.theme} icon={<AlertTriangle />} title={`Recurring: ${c.theme}`} sub={`${count(c.n, "mention")} · ${count(c.teachers.size, "teacher")}`} to="/quality/teaching" />)}
          </AttentionList></Panel>
          <Panel title="Coming up" icon={<CalendarDays />}><UpcomingList events={upcoming} limit={6} /></Panel>
        </div>
      </div>
    </div>
  );
}

/** `brief` (on the overview) keeps what fits beside another panel; the Trainers page shows every column. */
function TrainerTable({ q = "", brief }: { q?: string; brief?: boolean }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const rows = d.trainers.filter((t) => matches(q, t.name, ...t.schoolIds.map((s) => lk.school(s)?.name)));
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-[13px]", !brief && "min-w-[720px]")}>
        <thead className="bg-canvas text-muted"><tr>{["Trainer", ...(brief ? [] : ["Schools"]), "Teachers", "Readiness", "Check-ins held", "Observations", ...(brief ? [] : ["Supervision"])].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{rows.map((t) => {
          const x = trainerStats(d, t.id);
          return (
            <tr key={t.id} className="hover:bg-canvas/60">
              <td className="px-3 py-2.5"><Link to={`/quality/trainers/${t.id}`} className="flex items-center gap-2 font-medium hover:underline"><Avatar name={t.name} size={26} />{t.name}</Link></td>
              {!brief && <td className="px-3 py-2.5 text-muted">{t.schoolIds.map((s) => lk.school(s)?.name.split(" ").slice(0, 2).join(" ")).join(", ")}</td>}
              <td className="px-3 py-2.5">{x.sc.teachers.length}{x.short.length > 0 && <span className="ms-1 text-[11px] text-amber-800">({x.short.length} below hours)</span>}</td>
              <td className="px-3 py-2.5">{x.ob ? <Pill tone={READINESS[x.ob.readiness].tone}>{READINESS[x.ob.readiness].label}</Pill> : "—"}</td>
              <td className="px-3 py-2.5 tabular">{x.ciTotal ? `${x.ciDone}/${x.ciTotal}` : "—"}</td>
              <td className="px-3 py-2.5">{x.shared} shared{x.drafts > 0 && <Pill tone="amber" className="ms-1">{x.drafts} draft</Pill>}</td>
              {!brief && <td className="px-3 py-2.5 text-[12px] text-muted">{x.lastSup ? `Last ${fmtDate(x.lastSup.date, lang)}` : "None yet"}{x.nextSup && ` · next ${fmtDate(x.nextSup.date, lang)}`}</td>}
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

/* ================================================================== */
/* Trainers */

export function QualityTrainers() {
  const [q, setQ] = React.useState("");
  return (
    <div>
      <PageTitle title="Trainers" sub="Readiness, workload and support for every trainer. Open a profile for supervision, development notes and assigned support." />
      <SearchInput value={q} onChange={setQ} placeholder="Search trainers or schools" className="mb-3 max-w-xs" />
      <Panel bodyClass="p-0"><TrainerTable q={q} /></Panel>
    </div>
  );
}

type TrainerTab = "overview" | "teachers" | "supervision" | "development";
export function QualityTrainer() {
  const { trainerId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [tab, setTab] = React.useState<TrainerTab>("overview");
  const [note, setNote] = React.useState("");
  const [kind, setKind] = React.useState<"development" | "strength" | "support">("development");
  const t = lk.trainer(trainerId);
  if (!t) return <Empty>Trainer not found.</Empty>;
  const x = trainerStats(d, t.id);
  const notes = d.trainerNotes.filter((n) => n.trainerId === t.id).sort((a, b) => b.date.localeCompare(a.date));
  const sup = d.supervision.filter((s) => s.trainerId === t.id).sort((a, b) => b.date.localeCompare(a.date));
  const support = d.supportAssignments.filter((a) => a.trainerIds.includes(t.id));
  const strategyRows = (["primm", "pair", "live"] as const).map((k) => {
    const vals = x.sc.observations.map((o) => o.strategyUse?.[k]).filter(Boolean);
    return { k, strong: vals.filter((v) => v === "strong").length, developing: vals.filter((v) => v === "developing").length, none: vals.filter((v) => v === "not_observed").length };
  });
  return (
    <div>
      <Link to="/quality/trainers" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />Trainers</Link>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={t.name} size={56} />
        <div className="min-w-0 flex-1"><h1 className="text-[26px] font-semibold">{t.name}</h1><p className="text-[13px] text-muted">{t.background} · joined {fmtDate(t.joined, lang, { month: "short", year: "numeric" })}</p></div>
        {x.ob && <Pill tone={READINESS[x.ob.readiness].tone} dot>{READINESS[x.ob.readiness].label}</Pill>}
        <Button variant="secondary" asChild><Link to={`/quality/supervision?trainer=${t.id}`}><CalendarDays />Supervision</Link></Button>
      </div>
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Overview" }, { value: "teachers", label: "Teachers", count: x.sc.teachers.length }, { value: "supervision", label: "Supervision", count: sup.length }, { value: "development", label: "Development & support", count: notes.length + support.length }]} />
      {tab === "overview" && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Figure label="Schools" value={x.sc.schoolIds.length} sub={x.sc.schoolIds.map((s) => lk.school(s)?.name).join(", ")} />
            <Figure label="Check-ins held" value={x.ciTotal ? `${Math.round((x.ciDone / x.ciTotal) * 100)}%` : "—"} sub={`${x.ciDone} of ${x.ciTotal} due so far`} />
            <Figure label="Observations shared" value={x.shared} sub={`${x.drafts} draft`} />
            <Figure label="Onboarding" value={x.ob ? `${x.ob.items.filter((i) => i.status === "done").length}/${d.onboardingAreas.length}` : "—"} to={`/quality/onboarding?trainer=${t.id}`} sub="areas completed" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Strategy use in this trainer’s observations" icon={<Eye />}>
              <ul className="space-y-2 text-[13px]">{strategyRows.map((r) => <li key={r.k} className="flex flex-wrap items-center gap-2"><span className="w-36 font-medium">{STRATEGY_INFO[r.k].label}</span><Pill tone="green">{r.strong} strong</Pill><Pill tone="amber">{r.developing} developing</Pill><Pill>{r.none} not seen</Pill></li>)}</ul>
              <p className="mt-2 text-[12px] text-muted">From observation ratings only. Use it as a prompt for supervision, not a score.</p>
            </Panel>
            <Panel title="Training groups" icon={<GraduationCap />} bodyClass="p-0">
              <ul className="divide-y divide-line">{x.sc.groups.map((g) => <li key={g.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]"><span className="flex-1 font-medium">{g.name}</span><span className="text-muted">{g.plan.reduce((a, s) => a + s.hours, 0)}/{g.requiredHours} h</span><PlanPill g={g} /></li>)}</ul>
            </Panel>
          </div>
        </>
      )}
      {tab === "teachers" && (
        <Panel bodyClass="p-0" sub="Check-in counts only. Notes between trainer and teacher are not shown here.">
          <table className="w-full text-[13px]"><thead className="bg-canvas text-muted"><tr>{["Teacher", "School", "Training", "Check-ins held", "Observations"].map((h) => <th key={h} className="px-4 py-2 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{x.sc.teachers.map((te) => { const h = trainingHours(d, te.id); const ci = x.sc.checkIns.filter((c) => c.teacherId === te.id); return <tr key={te.id}><td className="px-4 py-2.5"><Link to={`/quality/teachers/${te.id}`} className="font-medium hover:underline">{te.name}</Link></td><td className="px-4 py-2.5 text-muted">{lk.school(te.schoolId)?.name}</td><td className="px-4 py-2.5"><span className={cn("tabular", h.missed > 0 && "text-amber-800")}>{h.done}/{h.required} h</span></td><td className="px-4 py-2.5 tabular">{ci.filter((c) => c.status === "done").length}/{ci.filter((c) => c.date <= TODAY).length}</td><td className="px-4 py-2.5">{x.sc.observations.filter((o) => o.teacherId === te.id && o.status === "shared").length}</td></tr>; })}</tbody>
          </table>
        </Panel>
      )}
      {tab === "supervision" && (
        <Panel bodyClass="p-0" action={<Button size="sm" variant="secondary" asChild><Link to={`/quality/supervision?trainer=${t.id}`}><Plus />Schedule</Link></Button>}>
          {sup.length ? <ul className="divide-y divide-line">{sup.map((s) => <SupervisionItem key={s.id} id={s.id} />)}</ul> : <div className="p-4"><Empty>No supervision meetings yet.</Empty></div>}
        </Panel>
      )}
      {tab === "development" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Development notes" sub="Visible to you and the trainer" icon={<FileText />}>
            <ul className="space-y-2">{notes.map((n) => <li key={n.id} className="text-[13px]"><span className="text-muted">{fmtDate(n.date, lang)} · </span><Pill tone={n.kind === "strength" ? "green" : n.kind === "support" ? "amber" : "blue"}>{n.kind}</Pill> {n.text}</li>)}</ul>
            {!notes.length && <Empty>No notes yet.</Empty>}
            <div className="mt-3 space-y-2">
              <Seg value={kind} onChange={setKind} options={[{ value: "development", label: "Development" }, { value: "strength", label: "Strength" }, { value: "support", label: "Support need" }]} />
              <div className="flex gap-2"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" /><Button disabled={!note.trim()} onClick={() => { upUpdate((dd) => { dd.trainerNotes.push({ id: newId("tn"), trainerId: t.id, date: TODAY, kind, text: note.trim() }); }); setNote(""); notify("Note added"); }}><Plus /></Button></div>
            </div>
          </Panel>
          <Panel title="Assigned support" icon={<GraduationCap />} action={<Button size="sm" variant="ghost" asChild><Link to="/quality/teaching">Organise</Link></Button>}>
            {support.length ? <ul className="space-y-2">{support.map((a) => <li key={a.id} className="rounded-lg border border-line p-2.5 text-[13px]"><div className="flex flex-wrap items-center gap-2"><Pill tone="blue">{a.kind}</Pill><span className="flex-1 font-medium">{a.title}</span><Pill tone={a.status === "done" ? "green" : "grey"}>{a.status}</Pill></div><p className="mt-1 text-muted">{fmtDate(a.date, lang)} · {a.reason}</p></li>)}</ul> : <Empty>No support assigned.</Empty>}
          </Panel>
        </div>
      )}
    </div>
  );
}

function PlanPill({ g }: { g: TrainingGroup }) {
  if (g.planStatus === "approved") return <Pill tone="green">Approved</Pill>;
  if (g.planStatus === "submitted") return <Pill tone="blue">Awaiting your review</Pill>;
  return <Pill tone={g.reviewNote ? "red" : "amber"}>{g.reviewNote ? "Returned" : "Draft"}</Pill>;
}

export function QualityTeacher() {
  const { teacherId = "" } = useParams();
  const lk = useUpLookup();
  const t = lk.teacher(teacherId);
  const trainerId = t ? lk.school(t.schoolId)?.trainerId : undefined;
  return <TeacherProfile teacherId={teacherId} backTo={trainerId ? `/quality/trainers/${trainerId}` : "/quality/trainers"} privateNotes />;
}

/* ================================================================== */
/* Onboarding: configurable checklist → evidence → readiness decision */

export function QualityOnboarding() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [params] = useSearchParams();
  const ai = useAIRun();
  const [draft, setDraft] = React.useState<AIResult | null>(null);
  const [configure, setConfigure] = React.useState(false);
  const [area, setArea] = React.useState({ title: "", description: "", resources: "" });
  const [tid, setTid] = React.useState(params.get("trainer") ?? d.onboarding.find((o) => o.readiness !== "ready")?.trainerId ?? d.onboarding[0]?.trainerId ?? "");
  const ob = d.onboarding.find((o) => o.trainerId === tid);
  const updOb = (fn: (o: TrainerOnboarding) => void) => upUpdate((dd) => fn(dd.onboarding.find((o) => o.trainerId === tid)!));
  const setItem = (areaId: string, patch: Partial<OnboardingItem>) => updOb((o) => {
    const it = o.items.find((i) => i.areaId === areaId);
    if (it) Object.assign(it, patch); else o.items.push({ areaId, status: "not_started", ...patch });
  });
  const notOnboarded = d.trainers.filter((t) => !d.onboarding.some((o) => o.trainerId === t.id));
  const done = ob ? d.onboardingAreas.filter((a) => ob.items.find((i) => i.areaId === a.id)?.status === "done").length : 0;
  return (
    <div>
      <PageTitle title="Trainer onboarding" sub="Every new trainer works through the same checklist. You review evidence for each area and confirm readiness before they support teachers on their own."
        actions={<Button variant={configure ? "primary" : "secondary"} onClick={() => setConfigure((c) => !c)}><Settings2 />{configure ? "Done configuring" : "Configure checklist"}</Button>} />
      {configure && (
        <Panel title={`Checklist areas (${d.onboardingAreas.length})`} sub="Changes apply to every trainer’s checklist." className="mb-5">
          <ul className="divide-y divide-line">{d.onboardingAreas.map((a, n) => <li key={a.id} className="flex items-start gap-3 py-2 text-[13px]"><span className="w-6 font-mono text-muted">{n + 1}</span><span className="flex-1"><span className="font-medium">{a.title}</span><span className="block text-muted">{a.description}</span></span><button aria-label={`Remove ${a.title}`} onClick={() => { upUpdate((dd) => { dd.onboardingAreas = dd.onboardingAreas.filter((x) => x.id !== a.id); dd.onboarding.forEach((o) => { o.items = o.items.filter((i) => i.areaId !== a.id); }); }); notify("Area removed"); }} className="p-1 text-subtle hover:text-red-600"><Trash2 className="size-4" /></button></li>)}</ul>
          <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1.5fr_1fr_auto]">
            <Input value={area.title} onChange={(e) => setArea({ ...area, title: e.target.value })} placeholder="Area title" />
            <Input value={area.description} onChange={(e) => setArea({ ...area, description: e.target.value })} placeholder="What the trainer should be able to do" />
            <Input value={area.resources} onChange={(e) => setArea({ ...area, resources: e.target.value })} placeholder="Resources (comma-separated)" />
            <Button disabled={!area.title.trim()} onClick={() => { const id = newId("oa"); upUpdate((dd) => { dd.onboardingAreas.push({ id, title: area.title.trim(), description: area.description.trim(), resources: area.resources.split(",").map((r) => r.trim()).filter(Boolean) }); dd.onboarding.forEach((o) => { if (o.readiness !== "ready") o.items.push({ areaId: id, status: "not_started" }); }); }); setArea({ title: "", description: "", resources: "" }); notify("Area added", "Added to the checklist of trainers still onboarding."); }}><Plus />Add area</Button>
          </div>
        </Panel>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TabStrip className="mb-0 flex-1" value={tid} onChange={(v) => { setTid(v); setDraft(null); }} tabs={d.onboarding.map((o) => ({ value: o.trainerId, label: lk.staffName(o.trainerId), count: o.items.filter((i) => i.status === "done").length }))} />
        {notOnboarded.map((t) => <Button key={t.id} size="sm" variant="secondary" onClick={() => { upUpdate((dd) => { dd.onboarding.push({ trainerId: t.id, assignedAt: TODAY, targetDate: TODAY, readiness: "onboarding", items: dd.onboardingAreas.map((a) => ({ areaId: a.id, status: "not_started" as const })) }); }); setTid(t.id); }}><Plus />Start for {t.name}</Button>)}
      </div>
      {!ob ? <Empty>Choose a trainer.</Empty> : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Panel bodyClass="p-0">
            <ul className="divide-y divide-line">{d.onboardingAreas.map((a, n) => {
              const it = ob.items.find((i) => i.areaId === a.id) ?? { areaId: a.id, status: "not_started" as const };
              return (
                <li key={a.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start gap-3">
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold", it.status === "done" ? "bg-cb-impact text-white" : it.status === "in_progress" ? "bg-amber-100 text-amber-900" : "bg-canvas text-muted")}>{it.status === "done" ? <Check className="size-4" /> : n + 1}</span>
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{a.title}</p><p className="text-[12px] text-muted">{a.description}</p>{a.resources.length > 0 && <p className="mt-1 flex flex-wrap gap-1">{a.resources.map((r) => <span key={r} className="rounded bg-canvas px-1.5 py-0.5 text-[11px]">{r}</span>)}</p>}</div>
                    <Seg value={it.status} onChange={(v) => setItem(a.id, { status: v })} options={[{ value: "not_started", label: "Not started" }, { value: "in_progress", label: "In progress" }, { value: "done", label: "Done" }]} />
                  </div>
                  <div className="ms-10 mt-2 grid gap-2 md:grid-cols-2">
                    <Input value={it.evidence ?? ""} onChange={(e) => setItem(a.id, { evidence: e.target.value })} placeholder="Evidence (what you saw or reviewed)" className="h-8 text-[13px]" />
                    <Input value={it.reviewNote ?? ""} onChange={(e) => setItem(a.id, { reviewNote: e.target.value, reviewedAt: TODAY })} placeholder="Your review note" className="h-8 text-[13px]" />
                  </div>
                </li>
              );
            })}</ul>
          </Panel>
          <div className="space-y-4">
            <Panel title="Readiness" icon={<ShieldCheck />}>
              <div className="flex items-center justify-between"><Pill tone={READINESS[ob.readiness].tone} dot>{READINESS[ob.readiness].label}</Pill><span className="text-[13px] text-muted">Target {fmtDate(ob.targetDate, lang)}</span></div>
              <p className="mt-3 text-[24px] font-semibold tabular">{done}<span className="text-[14px] text-muted">/{d.onboardingAreas.length} areas done</span></p>
              <Meter value={done} max={d.onboardingAreas.length} className="mt-1" />
              <Field label="Readiness note"><Textarea rows={3} className="mt-3" value={ob.readinessNote ?? ""} onChange={(e) => updOb((o) => { o.readinessNote = e.target.value; })} placeholder="What the decision is based on" /></Field>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button disabled={done < d.onboardingAreas.length || ob.readiness === "ready"} title={done < d.onboardingAreas.length ? "All areas must be done first" : undefined} onClick={() => { updOb((o) => { o.readiness = "ready"; o.confirmedAt = TODAY; }); notify("Readiness confirmed", `${lk.staffName(ob.trainerId)} can support teachers independently.`); }}><Check />Confirm ready</Button>
                <Button variant="secondary" onClick={() => { updOb((o) => { o.readiness = "needs_support"; }); notify("Marked as needing support", "Plan support from Teaching quality."); }}>Needs more support</Button>
                {ob.readiness !== "onboarding" && ob.readiness !== "ready" && <Button variant="ghost" onClick={() => updOb((o) => { o.readiness = "onboarding"; })}>Back to onboarding</Button>}
              </div>
              {ob.confirmedAt && <p className="mt-2 text-[12px] text-muted">Confirmed {fmtDate(ob.confirmedAt, lang)}.</p>}
            </Panel>
            <Panel title="Onboarding plan" icon={<Sparkles />}>
              {draft ? <AIDraftCard result={draft} acceptLabel="Add to readiness note" onDiscard={() => setDraft(null)} onAccept={(items) => { updOb((o) => { o.readinessNote = [o.readinessNote, ...items].filter(Boolean).join("\n"); }); setDraft(null); notify("Added to the note"); }} />
                : <AIChip busy={ai.busy === "plan"} onClick={() => ai.run("plan", () => sumAssist("onboardingPlan", d, ob.trainerId), setDraft)}>Suggest next steps from the checklist</AIChip>}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Training plans: review, approve or return with a note */

export function QualityPlans() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [status, setStatus] = React.useState<"all" | TrainingGroup["planStatus"]>("submitted");
  const [open, setOpen] = React.useState<string | null>(d.groups.find((g) => g.planStatus === "submitted")?.id ?? null);
  const [note, setNote] = React.useState("");
  const list = d.groups.filter((g) => status === "all" || g.planStatus === status);
  const count = (s: TrainingGroup["planStatus"]) => d.groups.filter((g) => g.planStatus === s).length;
  return (
    <div>
      <PageTitle title="Training plans" sub="Each trainer prepares one plan per group of teachers. Check it against the requirements, then approve it or return it with a note." />
      <TabStrip value={status} onChange={setStatus} tabs={[{ value: "submitted", label: "To review", count: count("submitted") }, { value: "draft", label: "Draft or returned", count: count("draft") }, { value: "approved", label: "Approved", count: count("approved") }, { value: "all", label: "All", count: d.groups.length }]} />
      {!list.length && <Empty>No plans here.</Empty>}
      <div className="space-y-3">{list.map((g) => {
        const planned = g.plan.reduce((a, s) => a + s.hours, 0);
        const lastTraining = [...g.plan].sort((a, b) => b.date.localeCompare(a.date))[0]?.date;
        const checks: [string, boolean][] = [
          [`Meets the ${g.requiredHours} h requirement (${planned} h planned)`, planned >= g.requiredHours],
          [`Fits the group’s available time (${g.availableHours} h)`, planned <= g.availableHours],
          [`Training ends before classes start (${fmtDate(g.implementationStart, lang)})`, !!lastTraining && lastTraining <= g.implementationStart],
          ["Every session has delivery materials", g.plan.every((s) => (s.outline?.length ?? 0) + (s.activities?.length ?? 0) > 0)],
          ["Covers the teaching strategies (PRIMM, pair programming, live coding)", ["primm", "pair", "live"].every((k) => g.plan.some((s) => [...s.topics, ...(s.activities ?? [])].join(" ").toLowerCase().includes(k === "live" ? "live" : k === "pair" ? "pair" : "primm")))],
        ];
        const isOpen = open === g.id;
        return (
          <div key={g.id} className="rounded-xl border border-line bg-surface shadow-card">
            <button onClick={() => { setOpen(isOpen ? null : g.id); setNote(""); }} className="flex w-full flex-wrap items-center gap-3 p-4 text-start">
              <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{g.name}</p><p className="text-[13px] text-muted">{lk.staffName(g.trainerId)} · {g.teacherIds.length} teachers · {g.profile}</p></div>
              <span className="text-[13px] tabular text-muted">{planned}/{g.requiredHours} h</span>
              <PlanPill g={g} />
            </button>
            {isOpen && (
              <div className="grid gap-4 border-t border-line p-4 lg:grid-cols-[1.5fr_1fr]">
                <div>
                  <table className="w-full text-[13px]"><thead className="text-muted"><tr><th className="py-1 text-start font-medium">Date</th><th className="py-1 text-start font-medium">Session</th><th className="py-1 text-start font-medium">Hours</th><th className="py-1 text-start font-medium">Materials</th></tr></thead>
                    <tbody className="divide-y divide-line">{g.plan.map((s) => <tr key={s.id}><td className="py-1.5 font-mono text-[12px] text-muted">{fmtDate(s.date, lang)}</td><td className="py-1.5"><span className="font-medium">{s.title}</span><span className="block text-[12px] text-muted">{s.topics.join(" · ")}</span></td><td className="py-1.5 tabular">{s.hours}</td><td className="py-1.5 text-[12px] text-muted">{s.outline?.length ?? 0} agenda · {s.activities?.length ?? 0} activities · {s.demos?.length ?? 0} demos</td></tr>)}</tbody>
                  </table>
                  {g.constraints.length > 0 && <div className="mt-3"><p className="kicker text-muted">Constraints</p><ul className="mt-1 list-disc ps-4 text-[13px]">{g.constraints.map((c) => <li key={c}>{c}</li>)}</ul></div>}
                </div>
                <div className="space-y-3">
                  <div><p className="kicker text-muted">Checks</p><ul className="mt-1 space-y-1 text-[13px]">{checks.map(([k, ok]) => <li key={k} className="flex items-start gap-2">{ok ? <Check className="mt-0.5 size-4 shrink-0 text-cb-impact" /> : <X className="mt-0.5 size-4 shrink-0 text-red-600" />}<span className={cn(!ok && "text-red-800")}>{k}</span></li>)}</ul></div>
                  {g.reviewNote && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Your earlier note: {g.reviewNote}</p>}
                  {g.planStatus === "submitted" && <>
                    <Field label="Note to the trainer"><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Needed when returning the plan" /></Field>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => { upUpdate((dd) => { const x = dd.groups.find((y) => y.id === g.id)!; x.planStatus = "approved"; delete x.reviewNote; }); notify("Plan approved", `${lk.staffName(g.trainerId)} can start training.`); }}><Check />Approve</Button>
                      <Button variant="secondary" disabled={!note.trim()} onClick={() => { upUpdate((dd) => { const x = dd.groups.find((y) => y.id === g.id)!; x.planStatus = "draft"; x.reviewNote = note.trim(); }); setNote(""); notify("Plan returned", "The trainer sees your note on the plan."); }}>Return with note</Button>
                    </div>
                  </>}
                </div>
              </div>
            )}
          </div>
        );
      })}</div>
    </div>
  );
}

/* ================================================================== */
/* Supervision: meetings with trainers, notes and agreed actions */

function SupervisionItem({ id }: { id: string }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const ai = useAIRun();
  const s = d.supervision.find((x) => x.id === id)!;
  const [recording, setRecording] = React.useState(false);
  const [notes, setNotes] = React.useState("");
  const [actions, setActions] = React.useState("");
  const [agenda, setAgenda] = React.useState<AIResult | null>(null);
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[12px] text-muted">{fmtDate(s.date, lang, { weekday: "short", day: "numeric", month: "short" })}</span>
        <Link to={`/quality/trainers/${s.trainerId}`} className="text-[14px] font-medium hover:underline">{lk.staffName(s.trainerId)}</Link>
        <Pill tone={s.status === "done" ? "green" : "blue"}>{s.status === "done" ? "Held" : "Scheduled"}</Pill>
        {s.status === "scheduled" && !recording && <span className="ms-auto flex gap-2"><AIChip busy={ai.busy === "ag"} onClick={() => ai.run("ag", () => sumAssist("supervision", d, s.trainerId), setAgenda)}>Prepare agenda</AIChip><Button size="sm" onClick={() => setRecording(true)}>Record meeting</Button></span>}
      </div>
      <p className="mt-1 text-[13px]"><span className="text-muted">Agenda: </span>{s.agenda.join(" · ")}</p>
      {agenda && <AIDraftCard className="mt-2" result={agenda} acceptLabel="Use as agenda" onDiscard={() => setAgenda(null)} onAccept={(items) => { upUpdate((dd) => { dd.supervision.find((x) => x.id === s.id)!.agenda = items; }); setAgenda(null); notify("Agenda updated"); }} />}
      {s.notes && <p className="mt-1 text-[13px] text-fg/85">{s.notes}</p>}
      {s.actions?.length ? <p className="mt-0.5 text-[12px] text-muted">→ {s.actions.join(" · ")}</p> : null}
      {recording && (
        <div className="mt-3 grid gap-2 rounded-lg border border-line bg-canvas/50 p-3 md:grid-cols-2">
          <Field label="Notes"><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <Field label="Agreed actions (one per line)"><Textarea rows={3} value={actions} onChange={(e) => setActions(e.target.value)} /></Field>
          <div className="flex gap-2 md:col-span-2"><Button size="sm" disabled={!notes.trim()} onClick={() => { upUpdate((dd) => { const x = dd.supervision.find((y) => y.id === s.id)!; x.status = "done"; x.notes = notes.trim(); x.actions = toLines(actions); }); setRecording(false); notify("Supervision recorded", "The trainer can see the notes and actions."); }}><Check />Save</Button><Button size="sm" variant="ghost" onClick={() => setRecording(false)}>Cancel</Button></div>
        </div>
      )}
    </li>
  );
}

export function QualitySupervision() {
  const d = useUpData();
  const lk = useUpLookup();
  const [params] = useSearchParams();
  const [tab, setTab] = React.useState<"meetings" | "calendar">("meetings");
  const [who, setWho] = React.useState(params.get("trainer") ?? "all");
  const [form, setForm] = React.useState({ trainerId: params.get("trainer") ?? d.trainers[0]?.id ?? "", date: TODAY, agenda: "" });
  const list = d.supervision.filter((s) => who === "all" || s.trainerId === who);
  const upcoming = list.filter((s) => s.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter((s) => s.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  const events: CalEvent[] = [
    ...d.supervision.map((s) => ({ id: s.id, date: s.date, title: `Supervision: ${lk.staffName(s.trainerId)}`, sub: s.agenda.slice(0, 2).join(" · "), tone: (s.status === "done" ? "green" : "ai") as "green" | "ai" })),
    ...d.supportAssignments.map((a) => ({ id: a.id, date: a.date, title: `${a.kind}: ${a.title}`, sub: a.trainerIds.map((t) => lk.staffName(t)).join(", "), tone: "blue" as const, to: "/quality/teaching" })),
    ...d.groups.flatMap((g) => g.plan.map((p) => ({ id: p.id, date: p.date, title: `Training: ${p.title}`, sub: `${lk.staffName(g.trainerId)} · ${g.name.split("·")[0].trim()}`, tone: "grey" as const }))),
  ];
  return (
    <div>
      <PageTitle title="Supervision" sub="Regular meetings with each trainer: how their teachers are doing, what support they need, and agreed actions. Teachers’ check-in notes stay with the trainer." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "meetings", label: "Meetings", count: d.supervision.length }, { value: "calendar", label: "Calendar" }]} />
      {tab === "calendar" ? <CalendarView events={events} today={TODAY} legend={[{ tone: "ai", label: "Supervision (planned)" }, { tone: "green", label: "Supervision (held)" }, { tone: "blue", label: "Trainer support" }, { tone: "grey", label: "Teacher training" }]} /> : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <FilterSelect label="Trainer" value={who} onChange={setWho} options={[{ value: "all", label: "All trainers" }, ...d.trainers.map((t) => ({ value: t.id, label: t.name }))]} />
            <Panel title="Upcoming" bodyClass="p-0">{upcoming.length ? <ul className="divide-y divide-line">{upcoming.map((s) => <SupervisionItem key={s.id} id={s.id} />)}</ul> : <div className="p-4"><Empty>Nothing scheduled.</Empty></div>}</Panel>
            <Panel title="Held" bodyClass="p-0">{past.length ? <ul className="divide-y divide-line">{past.map((s) => <SupervisionItem key={s.id} id={s.id} />)}</ul> : <div className="p-4"><Empty>None yet.</Empty></div>}</Panel>
          </div>
          <Panel title="Schedule a meeting" icon={<Plus />} className="self-start">
            <div className="space-y-3">
              <Field label="Trainer"><select className={selectCls} value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}>{d.trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
              <Field label="Date"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
              <Field label="Agenda (one per line)"><Textarea rows={3} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} placeholder="You can also prepare it later with the assistant" /></Field>
              <Button disabled={!form.trainerId} onClick={() => { upUpdate((dd) => { dd.supervision.push({ id: newId("sv"), trainerId: form.trainerId, date: form.date, status: "scheduled", agenda: toLines(form.agenda).length ? toLines(form.agenda) : ["Check-in on teachers and support needs"] }); }); setForm({ ...form, agenda: "" }); notify("Meeting scheduled"); }}><Check />Schedule</Button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Teaching quality: patterns across observations and check-ins → organise development */

export function QualityTeaching() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const trends = strategyTrends(d);
  const concerns = recurringConcerns(d);
  const [plan, setPlan] = React.useState<Omit<SupportAssignment, "id" | "status"> | null>(null);
  const [practice, setPractice] = React.useState<Omit<Practice, "id" | "date" | "sharedWith"> | null>(null);
  const organise = (title: string, reason: string, trainerIds: string[]) => setPlan({ title, kind: "Workshop", trainerIds, date: TODAY, reason });
  return (
    <div>
      <PageTitle title="Teaching quality" sub="Patterns from observations and check-in themes across all schools. Spot what keeps coming up, organise development, and share good practice." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="How the strategies are being facilitated" sub="From trainers’ observation ratings" icon={<Eye />}>
          <ul className="space-y-3">{trends.map((t) => {
            const total = t.strong + t.developing + t.not_observed;
            return (
              <li key={t.strategy}>
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[14px] font-medium">{STRATEGY_INFO[t.strategy].label}</span><span className="text-[12px] text-muted">{total} observations</span></div>
                <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-canvas">{total > 0 && <><span className="bg-cb-green" style={{ width: `${(t.strong / total) * 100}%` }} /><span className="bg-amber-400" style={{ width: `${(t.developing / total) * 100}%` }} /><span className="bg-slate-300" style={{ width: `${(t.not_observed / total) * 100}%` }} /></>}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted"><span>{t.strong} strong · {t.developing} developing · {t.not_observed} not seen</span>{t.developing + t.not_observed > 0 && <Button size="sm" variant="ghost" className="ms-auto h-7" onClick={() => organise(t.strategy === "primm" ? "Workshop: keeping Predict before Run (PRIMM)" : `Workshop: ${STRATEGY_INFO[t.strategy].label}`, `${t.developing + t.not_observed} observations rate ${STRATEGY_INFO[t.strategy].label} as developing or not seen`, [...t.trainers])}>Organise development</Button>}</div>
              </li>
            );
          })}</ul>
          <p className="mt-3 text-[12px] text-muted"><span className="me-3 inline-flex items-center gap-1"><span className="size-2 rounded-full bg-cb-green" />Strong</span><span className="me-3 inline-flex items-center gap-1"><span className="size-2 rounded-full bg-amber-400" />Developing</span><span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-slate-300" />Not seen</span></p>
        </Panel>
        <Panel title="Recurring themes" sub="From check-in concerns and observation notes. Themes only, no notes." icon={<AlertTriangle />} bodyClass="p-0">
          {concerns.length ? <ul className="divide-y divide-line">{concerns.map((c) => (
            <li key={c.theme} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-2"><span className="flex-1 text-[14px] font-medium">{c.theme}</span><Pill tone="amber">{c.n} mentions</Pill><span className="text-[12px] text-muted">{c.teachers.size} teachers · {c.trainers.size} trainers</span></div>
              <div className="mt-1 flex items-center gap-2"><details className="flex-1 text-[12px] text-muted"><summary className="cursor-pointer">Evidence</summary><ul className="mt-1 space-y-0.5">{c.examples.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul></details><Button size="sm" variant="ghost" className="h-7" onClick={() => organise(`Development: ${c.theme}`, `${c.n} mentions across ${c.teachers.size} teachers`, [...c.trainers])}>Organise development</Button></div>
            </li>
          ))}</ul> : <div className="p-4"><Empty>No recurring themes yet.</Empty></div>}
        </Panel>
      </div>

      {plan && (
        <Panel title="Organise development" className="mt-5" icon={<GraduationCap />} action={<Button size="sm" variant="ghost" onClick={() => setPlan(null)}><X />Close</Button>}>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2"><Field label="Title"><Input value={plan.title} onChange={(e) => setPlan({ ...plan, title: e.target.value })} /></Field></div>
            <Field label="Type"><select className={selectCls} value={plan.kind} onChange={(e) => setPlan({ ...plan, kind: e.target.value as SupportAssignment["kind"] })}>{(["Workshop", "Coaching", "Resource", "Shadowing"] as const).map((k) => <option key={k}>{k}</option>)}</select></Field>
            <Field label="Date"><Input type="date" value={plan.date} onChange={(e) => setPlan({ ...plan, date: e.target.value })} /></Field>
            <div className="md:col-span-2"><Field label="Why (evidence)"><Input value={plan.reason} onChange={(e) => setPlan({ ...plan, reason: e.target.value })} /></Field></div>
            <div className="md:col-span-2"><p className="mb-1 text-[13px] font-medium">Trainers</p><div className="flex flex-wrap gap-3">{d.trainers.map((t) => <label key={t.id} className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" className="size-4 accent-[var(--color-cb-impact)]" checked={plan.trainerIds.includes(t.id)} onChange={(e) => setPlan({ ...plan, trainerIds: e.target.checked ? [...plan.trainerIds, t.id] : plan.trainerIds.filter((x) => x !== t.id) })} />{t.name}</label>)}</div></div>
          </div>
          <Button className="mt-3" disabled={!plan.title.trim() || !plan.trainerIds.length} onClick={() => { upUpdate((dd) => { dd.supportAssignments.push({ id: newId("sa"), ...plan, status: "planned" }); }); setPlan(null); notify("Development planned", "It appears in the trainers’ profiles and your calendar."); }}><Check />Plan it</Button>
        </Panel>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Planned development and support" icon={<GraduationCap />} bodyClass="p-0">
          {d.supportAssignments.length ? <ul className="divide-y divide-line">{[...d.supportAssignments].sort((a, b) => b.date.localeCompare(a.date)).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]">
              <Pill tone="blue">{a.kind}</Pill><span className="min-w-0 flex-1"><span className="block font-medium">{a.title}</span><span className="block text-[12px] text-muted">{fmtDate(a.date, lang)} · {a.trainerIds.map((t) => lk.staffName(t)).join(", ")} · {a.reason}</span></span>
              <button onClick={() => upUpdate((dd) => { const x = dd.supportAssignments.find((y) => y.id === a.id)!; x.status = x.status === "done" ? "planned" : "done"; })}><Pill tone={a.status === "done" ? "green" : "grey"}>{a.status === "done" ? <><Check />Done</> : "Planned"}</Pill></button>
            </li>
          ))}</ul> : <div className="p-4"><Empty>Nothing planned yet.</Empty></div>}
        </Panel>
        <Panel title="Good practice" sub="Short examples from classrooms, shared with trainers and, when useful, teachers" icon={<Sparkles />} action={!practice && <Button size="sm" variant="secondary" onClick={() => setPractice({ title: "", strategy: "primm", from: "", text: "" })}><Plus />Share practice</Button>}>
          {practice && (
            <div className="mb-3 space-y-2 rounded-lg border border-line p-3">
              <div className="grid gap-2 md:grid-cols-2"><Input value={practice.title} onChange={(e) => setPractice({ ...practice, title: e.target.value })} placeholder="Title" /><select className={selectCls} value={practice.strategy} onChange={(e) => setPractice({ ...practice, strategy: e.target.value as StrategyKey | "classroom" })}>{(["primm", "pair", "live", "explore"] as const).map((k) => <option key={k} value={k}>{STRATEGY_INFO[k].label}</option>)}<option value="classroom">Classroom routine</option></select></div>
              <Input value={practice.from} onChange={(e) => setPractice({ ...practice, from: e.target.value })} placeholder="Seen where / by whom (teacher, observed by trainer)" />
              <Textarea rows={2} value={practice.text} onChange={(e) => setPractice({ ...practice, text: e.target.value })} placeholder="What the teacher did and why it worked" />
              <div className="flex gap-2"><Button size="sm" disabled={!practice.title.trim() || !practice.text.trim()} onClick={() => { upUpdate((dd) => { dd.practices.unshift({ id: newId("pr"), ...practice, date: TODAY, sharedWith: ["trainers"] }); }); setPractice(null); notify("Shared with trainers"); }}><Send />Share with trainers</Button><Button size="sm" variant="ghost" onClick={() => setPractice(null)}>Cancel</Button></div>
            </div>
          )}
          <ul className="space-y-3">{d.practices.map((p) => (
            <li key={p.id} className="text-[13px]">
              <div className="flex flex-wrap items-center gap-2"><Pill tone="mint">{p.strategy === "classroom" ? "Classroom" : STRATEGY_INFO[p.strategy].label}</Pill><span className="flex-1 font-medium">{p.title}</span>
                <button onClick={() => upUpdate((dd) => { const x = dd.practices.find((y) => y.id === p.id)!; x.sharedWith = x.sharedWith.includes("teachers") ? ["trainers"] : ["trainers", "teachers"]; })} className="text-[12px] text-cb-impact hover:underline">{p.sharedWith.includes("teachers") ? "Shared with teachers ✓" : "Also share with teachers"}</button></div>
              <p className="mt-0.5">{p.text}</p><p className="text-[12px] text-muted">{p.from} · {fmtDate(p.date, lang)}</p>
            </li>
          ))}</ul>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Feedback to the Curriculum Manager and lesson readiness for training */

type FeedbackTab = "send" | "all" | "readiness";
export function QualityFeedback() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const ai = useAIRun();
  const lessons = [...stage1Lessons(d), ...d.lessons.filter((l) => !stage1Lessons(d).includes(l))];
  const [tab, setTab] = React.useState<FeedbackTab>("send");
  const [draft, setDraft] = React.useState<AIResult | null>(null);
  const [form, setForm] = React.useState<{ lessonId: string; category: FeedbackCategory; text: string; evidence: string }>({ lessonId: lessons[0]?.id ?? "", category: "Teaching strategy guidance", text: "", evidence: "" });
  const [role, setRole] = React.useState<"all" | LessonFeedback["role"]>("all");
  const [q, setQ] = React.useState("");
  const [reviewNote, setReviewNote] = React.useState<Record<string, string>>({});
  const mine = d.lessonFeedback.filter((f) => f.role === "sum").sort((a, b) => b.date.localeCompare(a.date));
  const all = d.lessonFeedback.filter((f) => (role === "all" || f.role === role) && matches(q, f.text, f.category, lk.lesson(f.lessonId)?.title)).sort((a, b) => b.date.localeCompare(a.date));
  const inReview = d.lessons.flatMap((l) => l.history.filter((h) => h.status === "in_review").map((h) => ({ l, h })));
  const statusTone: Record<LessonFeedback["status"], PillTone> = { new: "amber", planned: "blue", done: "green" };
  return (
    <div>
      <PageTitle title="Feedback to the Curriculum Manager" sub="What trainers and teachers find hard in the lessons, backed by evidence. The Curriculum Manager decides what to change." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "send", label: "Send feedback", count: mine.length }, { value: "all", label: "All lesson feedback", count: d.lessonFeedback.length }, { value: "readiness", label: "Lesson readiness", count: inReview.length }]} />
      {tab === "send" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <Panel title="New feedback" icon={<MessageSquare />}>
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Lesson"><select className={selectCls} value={form.lessonId} onChange={(e) => setForm({ ...form, lessonId: e.target.value })}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></Field>
                <Field label="Category"><select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FeedbackCategory })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
              </div>
              {draft ? <AIDraftCard result={draft} acceptLabel="Use as feedback" onDiscard={() => setDraft(null)} onAccept={(items) => { setForm({ ...form, text: items.join("\n"), evidence: form.evidence || (draft.evidence ?? []).slice(0, 3).join("; ") }); setDraft(null); }} />
                : <AIChip busy={ai.busy === "cm"} onClick={() => ai.run("cm", () => sumAssist("cmFeedback", d), setDraft)}>Draft from observation and check-in patterns</AIChip>}
              <Field label="Feedback"><Textarea rows={4} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="What is hard, for whom, and what might help" /></Field>
              <Field label="Evidence" hint="Observation dates, number of teachers, check-in themes. No student or teacher names are needed."><Input value={form.evidence} onChange={(e) => setForm({ ...form, evidence: e.target.value })} /></Field>
              <Button disabled={!form.text.trim()} onClick={() => { upUpdate((dd) => { dd.lessonFeedback.push({ id: newId("lf"), lessonId: form.lessonId, from: STAFF_IDS.sum, role: "sum", date: TODAY, text: form.text.trim(), status: "new", category: form.category, evidence: form.evidence.trim() || undefined }); }); setForm({ ...form, text: "", evidence: "" }); notify("Sent to the Curriculum Manager", "You will see their response here."); }}><Send />Send</Button>
            </div>
          </Panel>
          <Panel title="Sent by you" bodyClass="p-0">{mine.length ? <ul className="divide-y divide-line">{mine.map((f) => <FeedbackRow key={f.id} f={f} tone={statusTone[f.status]} />)}</ul> : <div className="p-4"><Empty>Nothing sent yet.</Empty></div>}</Panel>
        </div>
      )}
      {tab === "all" && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2"><SearchInput value={q} onChange={setQ} placeholder="Search feedback" className="w-60" /><FilterSelect label="From" value={role} onChange={setRole} options={[{ value: "all", label: "Everyone" }, { value: "teacher", label: "Teachers" }, { value: "trainer", label: "Trainers" }, { value: "sum", label: "School Upskilling" }]} /></div>
          <Panel bodyClass="p-0">{all.length ? <ul className="divide-y divide-line">{all.map((f) => <FeedbackRow key={f.id} f={f} tone={statusTone[f.status]} showFrom />)}</ul> : <div className="p-4"><Empty>No feedback matches.</Empty></div>}</Panel>
        </>
      )}
      {tab === "readiness" && (
        <Panel title="Lesson versions in review" sub="Say whether a new version is ready to train teachers on. The Curriculum Manager approves and publishes." bodyClass="p-0">
          {inReview.length ? <ul className="divide-y divide-line">{inReview.map(({ l, h }) => (
            <li key={l.id + h.version} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-2"><Link to={`/quality/lessons/${l.id}`} className="text-[14px] font-medium hover:underline">{l.title}</Link><Pill tone="blue">v{h.version}</Pill><span className="text-[12px] text-muted">{h.by} · {fmtDate(h.date, lang)}</span>{h.reviewer && <Pill tone="green">Reviewed by {h.reviewer}</Pill>}</div>
              <p className="mt-1 text-[13px]">{h.summary}</p>
              {h.reviewNote && <p className="mt-1 text-[12px] text-muted">Your note: {h.reviewNote}</p>}
              <div className="mt-2 flex flex-wrap gap-2"><Input className="h-8 max-w-md text-[13px]" value={reviewNote[l.id] ?? ""} onChange={(e) => setReviewNote({ ...reviewNote, [l.id]: e.target.value })} placeholder="Note for the Curriculum Manager" />
                <Button size="sm" onClick={() => { upUpdate((dd) => { const x = dd.lessons.find((y) => y.id === l.id)!.history.find((y) => y.version === h.version)!; x.reviewer = SUM_NAME; x.reviewNote = `Ready for training. ${reviewNote[l.id] ?? ""}`.trim(); }); notify("Readiness sent", "The Curriculum Manager sees it in the version history."); }}><Check />Ready for training</Button>
                <Button size="sm" variant="secondary" disabled={!reviewNote[l.id]?.trim()} onClick={() => { upUpdate((dd) => { const x = dd.lessons.find((y) => y.id === l.id)!.history.find((y) => y.version === h.version)!; x.reviewer = SUM_NAME; x.reviewNote = `Needs changes before training: ${reviewNote[l.id]}`; }); notify("Sent back with a note"); }}>Needs changes</Button></div>
            </li>
          ))}</ul> : <div className="p-4"><Empty>No lesson versions are waiting for review.</Empty></div>}
        </Panel>
      )}
    </div>
  );
}

function FeedbackRow({ f, tone, showFrom }: { f: LessonFeedback; tone: PillTone; showFrom?: boolean }) {
  const lk = useUpLookup();
  const { lang } = useT();
  return (
    <li className="px-4 py-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2"><Link to={`/quality/lessons/${f.lessonId}`} className="font-medium hover:underline">{lk.lesson(f.lessonId)?.title}</Link>{f.category && <Pill>{f.category}</Pill>}<span className="text-[12px] text-muted">{showFrom ? `${f.role === "sum" ? "School Upskilling" : f.role} · ` : ""}{fmtDate(f.date, lang)}</span><Pill tone={tone} className="ms-auto">{f.status}</Pill></div>
      <p className="mt-1 whitespace-pre-line">{f.text}</p>
      {f.evidence && <p className="mt-0.5 text-[12px] text-muted">Evidence: {f.evidence}</p>}
      {f.response && <p className="mt-1 rounded-lg bg-canvas px-2 py-1"><span className="font-medium">Curriculum Manager:</span> {f.response}</p>}
    </li>
  );
}

/* ================================================================== */
/* Assistant */

export function QualityAssistant() {
  const d = useUpData();
  const lk = useUpLookup();
  const [tid, setTid] = React.useState(d.trainers[0]?.id ?? "");
  const [kept, setKept] = React.useState<{ title: string; items: string[] }[]>([]);
  return (
    <div>
      <PageTitle title="Assistant" sub="Summaries and suggestions from observations, check-in themes, onboarding and training records. Every suggestion shows its evidence and reasoning. You decide what to do with it." />
      <div className="mb-3 flex items-center gap-2 text-[13px]"><span className="text-muted">Trainer for trainer-specific questions:</span><FilterSelect label="Trainer" value={tid} onChange={setTid} options={d.trainers.map((t) => ({ value: t.id, label: t.name }))} /></div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <AssistantPanel title="School Upskilling assistant" context={[`${d.trainers.length} trainers`, `${d.observations.filter((o) => o.status === "shared").length} shared observations`, `${d.checkIns.filter((c) => c.status === "done").length} check-ins`, `Focus: ${lk.staffName(tid)}`]}
          intro="It never changes records, plans or readiness. Drafts stay here until you use them."
          actions={SUM_ACTIONS.map((a) => ({ key: a.key, label: a.label, run: () => sumAssist(a.key, d, tid) }))}
          acceptLabel="Keep" onAccept={(r, items) => { setKept((k) => [{ title: r.title, items }, ...k]); notify("Kept", undefined, "info"); }} />
        <Panel title="Kept" icon={<BookOpen />}>
          {kept.length ? <div className="space-y-3">{kept.map((k, i) => <div key={i} className="rounded-lg border border-line p-3"><p className="text-[13px] font-semibold">{k.title}</p><ul className="mt-1 list-disc space-y-0.5 ps-4 text-[13px]">{k.items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div> : <Empty>Suggestions you keep appear here.</Empty>}
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Lessons (read-only, for readiness reviews and feedback) */

export function QualityLessons() { return <LessonsIndex base="/quality/lessons" title="Lessons" sub="The Stage 1 lessons trainers prepare teachers for." />; }
export function QualityLessonDetail() { return <LessonDetail base="/quality/lessons" />; }
