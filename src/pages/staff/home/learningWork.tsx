/* Learning work shared by the role dashboard ("/") and the Learning overview ("/learning"): what needs a person's
   attention, the eight-stage learning lifecycle, and aggregated learning indicators. Everything is computed from
   the same records as the rest of the Workspace and respects the viewer's access. */
import { Link } from "react-router";
import { AlertTriangle, BookOpen, ChevronRight, ClipboardCheck, Lightbulb, Lock, PenLine, Send, Users, Wrench } from "lucide-react";
import type { DemoData, InboxItem, Persona } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { access } from "@/config/access";
import { adminSummary, suScope } from "@/ai/learning";
import { lessonFeedbackFlags } from "@/ai/discovery";
import { useData } from "@/store/hooks";
import { CONCEPT_LABEL, classInsight } from "@/lib/webLesson";
import { tooSmall } from "@/lib/metrics";
import { DEMO_TODAY, cn, formatDate } from "@/lib/utils";

export type AttentionItem = { tone: "danger" | "warning" | "info"; title: string; detail: string; to: string };

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Roles whose daily work is designing, delivering or following up learning. */
export const LEARNING_ROLES: Persona["role"][] = ["curriculum", "su_pm", "su_po", "su_trainer", "fb_pm", "fb_po", "fb_trainer"];

/** One sentence: what this person is responsible for. */
export function responsibility(p: Persona, d: DemoData) {
  const n = suScope(d, p).length;
  switch (p.role) {
    case "exec": return "Learning across both programs, aggregated. Individual pupil and student records stay with the program teams.";
    case "curriculum": return "You maintain one curriculum library for both programs: design, review, publish, and improve it from classroom evidence.";
    case "su_pm": return `You oversee School Upskilling in ${d.schools.filter((s) => s.status === "Active").length} active schools and coordinate the Teacher Trainers.`;
    case "su_trainer": return `You support teachers in ${n} schools, run pupil assessments and help train Teaching Fellows.`;
    case "su_po": return `You visit ${n} schools, observe classes and follow up with teachers.`;
    case "fb_pm": return "You run Future Builders: cohorts, pathways, teachers, projects and placements.";
    case "fb_trainer": return p.id === "p-fb-teacher" ? "You teach the Web Development pathway: lessons, live sessions, assignments and feedback." : "You teach and mentor the AI pathway: lessons, team projects and feedback.";
    case "fb_po": return "You follow up attendance, mentoring and internships for your cohort.";
    case "ops_hr": return "You run people, equipment and internal requests for the program and organization teams.";
    case "fundraising": return "You manage donors, proposals and obligations, using program results as evidence.";
    case "me": return "You own indicators, targets and evidence across both programs, using aggregated learning results.";
    case "admin": return "You manage users, roles, integrations and data protection for the Workspace.";
    case "safeguarding_lead": return "You receive and manage safeguarding concerns across both programs.";
    default: return "";
  }
}

/** Learning work that needs this person, computed from the shared records (assessments, deliveries, lessons, follow-ups). */
export function learningAttention(p: Persona, d: DemoData): AttentionItem[] {
  const out: AttentionItem[] = [];
  const pupilOpen = d.assessmentSessions.filter((s) => s.audience === "pupils" && (s.status === "Live" || s.status === "Reconciling"));
  if (p.role === "curriculum") {
    d.lessonInsights.filter((i) => i.status === "Monitoring" || i.status === "Recommendation ready").forEach((i) => out.push({ tone: "warning", title: `“${i.lessonTitle}”: ${i.status === "Monitoring" ? `${i.evidence.length} pieces of new classroom evidence` : "AI recommendation ready to review"}`, detail: "It passed review, but teachers and observers report the same difficulty.", to: `/curriculum/lessons/${i.curriculumId}/les-${slug(i.lessonTitle)}` }));
    d.adoptions.flatMap((a) => a.adaptations.filter((x) => x.status === "Requested").map((x) => ({ a, x }))).forEach(({ a, x }) => out.push({ tone: "info", title: `Adaptation request: “${x.lessonTitle}” at ${d.schools.find((s) => s.id === a.target.id)?.name ?? "a cohort"}`, detail: x.change, to: "/curriculum/adoption" }));
  }
  if (p.role === "su_trainer" || p.role === "su_po") {
    const scope = suScope(d, p);
    pupilOpen.filter((s) => scope.includes(s.schoolId ?? "")).forEach((s) => {
      const a = adminSummary(d, s.id);
      const c = d.classes.find((x) => x.id === s.classId)!;
      if (a.checks.length || a.missing.length) out.push({ tone: a.checks.length ? "warning" : "info", title: `${d.schools.find((x) => x.id === s.schoolId)?.name.split(" ")[0]} Grade ${c.grade}-${c.section}: ${a.checks.length ? `${a.checks.length} records to check, ` : ""}${a.missing.length} missing`, detail: `Pupil pre-assessment · ${a.verified} of ${a.expected.length} verified`, to: `/assessments/administration?session=${s.id}` });
    });
    d.followUps.filter((f) => f.ownerId === p.staffId && f.status !== "Done").slice(0, 3).forEach((f) => out.push({ tone: f.due < DEMO_TODAY ? "danger" : "info", title: f.title, detail: `Due ${formatDate(f.due)} · ${f.source}`, to: "/school-upskilling/follow-ups" }));
  }
  if (p.role === "su_pm") {
    const schools = d.schools.filter((s) => pupilOpen.some((x) => x.schoolId === s.id)).map((s) => {
      const ss = pupilOpen.filter((x) => x.schoolId === s.id).map((x) => adminSummary(d, x.id));
      const e = ss.reduce((n, x) => n + x.expected.length, 0);
      const v = ss.reduce((n, x) => n + x.verified, 0);
      return { s, pct: e ? Math.round((v / e) * 100) : 100, missing: ss.reduce((n, x) => n + x.missing.length, 0) };
    }).filter((x) => x.pct < 80).sort((a, b) => a.pct - b.pct);
    schools.slice(0, 3).forEach((x) => out.push({ tone: "warning", title: `${x.s.name}: open assessment ${x.pct}% verified`, detail: `${x.missing} expected pupils have no verified record · Teacher Trainer: ${d.staff.find((t) => t.id === x.s.trainerId)?.name}`, to: "/assessments/administration" }));
  }
  if (["su_pm", "me"].includes(p.role) && !d.lessonInsights.some((i) => i.status === "Published")) {
    lessonFeedbackFlags(d).slice(0, 1).forEach((f) => out.push({ tone: "warning", title: `“${f.lesson}” keeps getting difficulty reports`, detail: `${f.n} reports, average ${f.rating} / 5. The curriculum team has the evidence to revise it.`, to: p.role === "me" ? "/learning/analytics" : `/curriculum/lessons/${f.curriculumId}/les-${slug(f.lesson)}` }));
  }
  if (p.role === "fb_trainer" || p.role === "fb_pm") {
    const web = classInsight(d, d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active").map((s) => s.id));
    if ((p.id === "p-fb-teacher" || p.role === "fb_pm") && web.done.length && web.weakest.pct < 60) out.push({ tone: "warning", title: `Web pathway: ${CONCEPT_LABEL[web.weakest.q.concept].split(":")[0]} is the hardest idea (${web.weakest.pct}% first try)`, detail: `${web.done.length} students finished “How the web works” · ${web.notStarted.length + web.inProgress.length} still to finish`, to: "/learning/teach/cur-web/how-the-web-works" });
    const mine = p.id === "p-fb-teacher" ? ["asg-web-0", "asg-web-1", "asg-web-2"] : p.role === "fb_trainer" ? ["asg-ai-1", "asg-ai-2"] : undefined;
    const toGrade = d.submissions.filter((s) => s.status === "Submitted" && /^asg-(web|ai)/.test(s.assignmentId) && (!mine || mine.includes(s.assignmentId))).length;
    if (toGrade) out.push({ tone: "info", title: `${toGrade} submissions waiting for feedback`, detail: "Grade with the rubric; students see your feedback in the Student Portal.", to: "/learning/grading" });
  }
  if (p.role === "fb_pm") {
    const pending = d.students.filter((s) => s.status === "Pending consent").length;
    if (pending) out.push({ tone: "warning", title: `${pending} admitted students waiting for guardian consent`, detail: "Accounts stay inactive until a guardian approves.", to: "/future-builders/students" });
  }
  return out;
}

/** The dashboard's single attention list: computed learning work first, then open Inbox items (approvals, requests,
    alerts) that do not point to the same page. One list, so organizational and learning work are triaged together. */
export function attentionFor(p: Persona, d: DemoData, inbox: InboxItem[], max = 7): AttentionItem[] {
  const computed = learningAttention(p, d);
  const fromInbox = inbox
    .filter((i) => i.status === "open" && !computed.some((x) => x.to === i.link))
    .sort((a, b) => (a.priority === "high" ? 0 : 1) - (b.priority === "high" ? 0 : 1))
    .map((i): AttentionItem => ({ tone: i.priority === "high" ? "warning" : "info", title: i.title, detail: `${i.source} · ${i.detail}`, to: i.link }));
  return [...computed, ...fromInbox].slice(0, max);
}

export function AttentionCard({ items, total }: { items: AttentionItem[]; total: number }) {
  return (
    <Card>
      <CardHeader icon={<AlertTriangle className="text-amber-600" />} title="Needs your attention"
        subtitle={items.length ? "Learning work and Inbox items, most urgent first" : "Nothing waiting on you"}
        action={<Link to="/inbox" className="text-[13px] font-medium text-brand-700 hover:underline">Inbox ({total})</Link>} />
      <CardBody className="pt-0">
        {items.length === 0 ? <p className="text-[13.5px] text-muted">You’re up to date. Assessment gaps, lesson feedback, approvals and requests will appear here.</p> : (
          <ul className="divide-y divide-line">
            {items.map((x, i) => (
              <li key={i}><Link to={x.to} className="group flex items-start gap-3 py-2.5">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", x.tone === "danger" ? "bg-red-500" : x.tone === "warning" ? "bg-amber-500" : "bg-brand-400")} />
                <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium group-hover:underline">{x.title}</span><span className="block truncate text-[12.5px] text-muted">{x.detail}</span></span>
                <ChevronRight className="mt-1 size-4 shrink-0 text-subtle" />
              </Link></li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/* ---------------- The learning lifecycle ---------------- */

const STAGES = [
  { key: "design", label: "Design", icon: PenLine },
  { key: "review", label: "Review", icon: ClipboardCheck },
  { key: "publish", label: "Publish", icon: Send },
  { key: "deliver", label: "Deliver", icon: BookOpen },
  { key: "participate", label: "Participate", icon: Users },
  { key: "assess", label: "Assess", icon: ClipboardCheck },
  { key: "insight", label: "Insight", icon: Lightbulb },
  { key: "improve", label: "Improve", icon: Wrench },
] as const;
type StageKey = (typeof STAGES)[number]["key"];

export const ROLE_STAGES: Partial<Record<Persona["role"], StageKey[]>> = {
  curriculum: ["design", "review", "publish", "improve"],
  su_pm: ["review", "deliver", "assess", "insight"],
  su_trainer: ["deliver", "assess", "insight"],
  su_po: ["deliver", "assess"],
  fb_pm: ["review", "deliver", "participate", "insight"],
  fb_trainer: ["deliver", "participate", "assess"],
  fb_po: ["participate"],
};

function stageValues(p: Persona, d: DemoData): Record<StageKey, { value: string; sub: string; to?: string }> {
  const v = d.curricula.flatMap((c) => c.versions);
  const pupil = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.status !== "Scheduled").map((s) => adminSummary(d, s.id));
  const exp = pupil.reduce((n, x) => n + x.expected.length, 0);
  const ver = pupil.reduce((n, x) => n + x.verified, 0);
  const can = (a: Parameters<typeof access>[1]) => access(p, a) !== "none";
  return {
    design: { value: String(v.filter((x) => x.status === "draft").length), sub: "versions in draft", to: can("curriculum") ? "/curriculum/curricula" : undefined },
    review: { value: String(v.filter((x) => x.status === "in_review").length), sub: "in review", to: can("curriculum") ? "/curriculum/reviews" : undefined },
    publish: { value: String(d.adoptions.length), sub: "schools & cohorts on a version", to: can("curriculum") ? "/curriculum/adoption" : undefined },
    deliver: { value: String(d.deliveries.length), sub: "classroom lessons recorded", to: can("learning") ? "/learning/analytics" : undefined },
    participate: { value: String(d.lessonAttempts.filter((a) => a.completedAt).length), sub: "interactive lessons completed", to: can("learning") ? "/learning/teach/cur-web/how-the-web-works" : undefined },
    assess: { value: `${exp ? Math.round((ver / exp) * 100) : 0}%`, sub: "pupil forms verified", to: can("assessments") ? "/assessments/administration" : undefined },
    insight: { value: String(lessonFeedbackFlags(d).length), sub: "lessons with recurring difficulty", to: can("learning") ? "/learning/analytics" : undefined },
    improve: { value: String(d.lessonInsights.filter((i) => i.status !== "Dismissed" && i.status !== "Published").length), sub: "revision in progress", to: can("curriculum") ? "/curriculum/lessons/cur-cls/les-my-first-animation" : undefined },
  };
}

/** Design → Review → Publish → Deliver → Participate → Assess → Insight → Improve, with live counts.
    `compact` shows one row of all eight stages (for dashboards); the full version adds the worked example. */
export function Lifecycle({ p, compact }: { p: Persona; compact?: boolean }) {
  const d = useData();
  const mine = ROLE_STAGES[p.role];
  const anim = d.deliveries.filter((x) => x.lessonTitle === "My first animation");
  return (
    <Card>
      <CardHeader title={compact ? "Your part of the learning lifecycle" : "The learning lifecycle"}
        subtitle={mine ? "Highlighted: the stages you are responsible for" : "One connected cycle across both programs"}
        action={compact ? <Link to="/learning" className="text-[13px] text-brand-700 hover:underline">Learning overview</Link> : undefined} />
      <CardBody>
        <LifecycleStages p={p} compact={compact} />
        {!compact && <p className="mt-3 text-[12.5px] text-muted">One lesson through every stage: “My first animation” (Grade 6) was published in v2.0, recorded in {new Set(anim.map((x) => x.classId)).size} classes (average {anim.length ? Math.round((anim.reduce((a, x) => a + (x.rating ?? 0), 0) / anim.length) * 10) / 10 : "—"} / 5), linked to the weakest pre-assessment item, and is now being revised.</p>}
      </CardBody>
    </Card>
  );
}

/** The eight stages as a row of linked counts (no card), so dashboards and widgets can embed it. */
export function LifecycleStages({ p, compact }: { p: Persona; compact?: boolean }) {
  const d = useData();
  const stage = stageValues(p, d);
  const mine = ROLE_STAGES[p.role];
  return (
    <ol className={cn("grid gap-2", compact ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-4 xl:grid-cols-8")}>
      {STAGES.map((s, i) => {
        const st = stage[s.key];
        const on = !mine || mine.includes(s.key);
        const inner = compact ? (
          <>
            <span className="block truncate text-[11.5px] font-semibold text-subtle">{i + 1}. {s.label}</span>
            <span className="mt-0.5 flex items-baseline gap-1.5"><span className="text-[16px] font-semibold tabular">{st.value}</span><span className="truncate text-[11.5px] text-muted">{st.sub}</span></span>
          </>
        ) : (
          <>
            <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-subtle"><span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[10.5px]", on ? "bg-brand-600 text-white" : "bg-canvas text-muted")}>{i + 1}</span><span className="truncate">{s.label}</span></span>
            <span className="mt-1.5 block text-[20px] font-semibold tabular">{st.value}</span>
            <span className="block text-[11.5px] leading-snug text-muted">{st.sub}</span>
          </>
        );
        const cls = cn("block h-full rounded-xl border transition", compact ? "p-2" : "p-3", on ? "border-brand-200 bg-brand-50/40" : "border-line opacity-60");
        return <li key={s.key} title={compact ? `${s.label}: ${st.value} ${st.sub}` : undefined}>{st.to ? <Link to={st.to} className={cn(cls, "hover:border-brand-400")}>{inner}</Link> : <div className={cls}>{inner}</div>}</li>;
      })}
    </ol>
  );
}

/* ---------------- Aggregated learning indicators ---------------- */

/** Rows of aggregated learning outcomes: no names, answers or individual scores; groups under 5 learners hidden. */
export function useLearningIndicators(): [string, string, string][] {
  const d = useData();
  const web = classInsight(d, d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active").map((s) => s.id));
  const res = d.pupilResults.filter((r) => r.preAvg !== null && r.postAvg !== null);
  const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)) * 10) / 10;
  const small = tooSmall(web.done.length);
  return [
    ["School Upskilling · pupils pre → post (2025–26)", `${avg(res.map((r) => r.preAvg!))}% → ${avg(res.map((r) => r.postAvg!))}%`, `${res.length} classes`],
    ["School Upskilling · lessons recorded this term", String(d.deliveries.length), `${new Set(d.deliveries.map((x) => x.classId)).size} classes`],
    ["Future Builders · interactive lesson completed", `${web.done.length} of ${web.done.length + web.inProgress.length + web.notStarted.length}`, "Web pathway"],
    ["Future Builders · hardest idea so far", small ? "Hidden (fewer than 5 learners)" : CONCEPT_LABEL[web.weakest.q.concept].split(":")[0], small ? "" : `${web.weakest.pct}% first try`],
  ];
}

export function IndicatorRows() {
  const rows = useLearningIndicators();
  return (
    <>
      <ul className="divide-y divide-line">{rows.map(([l, v, s]) => <li key={l} className="flex flex-wrap items-baseline gap-2 py-2.5 text-[13.5px]"><span className="flex-1 text-muted">{l}</span><span className="font-semibold tabular">{v}</span>{s && <span className="w-24 text-right text-[12px] text-subtle">{s}</span>}</li>)}</ul>
      <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted"><Lock className="size-3.5" /> No pupil names, student answers or individual scores at this level.</p>
    </>
  );
}

export function LearningIndicators({ p, title = "Learning indicators" }: { p: Persona; title?: string }) {
  return (
    <Card>
      <CardHeader title={title} subtitle="Aggregated only. Groups under 5 learners are hidden."
        action={access(p, "learning") !== "none" ? <Link to="/learning/analytics" className="text-[13px] text-brand-700 hover:underline">Learning analytics</Link> : access(p, "results") !== "none" ? <Link to="/results/annual" className="text-[13px] text-brand-700 hover:underline">Annual results</Link> : undefined} />
      <CardBody><IndicatorRows /></CardBody>
    </Card>
  );
}
