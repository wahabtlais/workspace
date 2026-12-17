/* Learning Analytics: aggregated learning signals for both programs, scoped to the viewer's remit.
   Never lists individual learners. Co-founders, managers, the curriculum team, M&E and trainers all use the same page. */
import { useState } from "react";
import { Link } from "react-router";
import { BarChart3, BookOpen, CheckCircle2, ClipboardCheck, Compass, Lock, Star } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/misc";
import { Workspace, Segmented } from "@/components/common/Workspace";
import { InlineAI } from "@/components/lms/InlineAI";
import { adminSummary, suScope } from "@/ai/learning";
import { PATHWAY_LABEL } from "@/data/seed/fb";
import { useData, usePersona } from "@/store/hooks";
import { CONCEPT_LABEL, classInsight } from "@/lib/webLesson";
import { cn } from "@/lib/utils";
import { MIN_GROUP, tooSmall } from "@/lib/metrics";

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Bar({ label, value, max = 100, suffix = "%", tone = "brand", note }: { label: React.ReactNode; value: number; max?: number; suffix?: string; tone?: "brand" | "warning" | "success" | "su" | "fb"; note?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{label}</span><span className="shrink-0 font-semibold tabular">{value}{suffix}</span></div>
      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className={cn("h-full rounded-full", { brand: "bg-brand-500", warning: "bg-amber-500", success: "bg-emerald-500", su: "bg-su", fb: "bg-fb" }[tone])} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></div>
      {note && <p className="mt-0.5 text-[11.5px] text-subtle">{note}</p>}
    </div>
  );
}

function Kpi({ label, value, sub, icon }: { label: string; value: React.ReactNode; sub: string; icon: React.ReactNode }) {
  return <Card className="p-4"><p className="flex items-center gap-1.5 text-[12.5px] text-muted [&_svg]:size-3.5">{icon}{label}</p><p className="mt-1 text-[24px] font-semibold tabular">{value}</p><p className="text-[12px] text-muted">{sub}</p></Card>;
}

export default function LearningAnalytics() {
  const p = usePersona();
  const fbOnly = ["fb_pm", "fb_po", "fb_trainer"].includes(p.role);
  const suOnly = ["su_pm", "su_po", "su_trainer"].includes(p.role);
  const [prog, setProg] = useState<"SU" | "FB">(fbOnly ? "FB" : "SU");
  const prompts = p.role === "exec" ? [{ label: "Learning insights for leadership", prompt: "Give me learning insights" }]
    : p.role === "su_trainer" ? [{ label: "Class-level learning difficulties", prompt: "Summarize class-level learning difficulties" }, { label: "Missing submissions", prompt: "Identify missing submissions" }]
      : p.role === "su_pm" ? [{ label: "Summarize school-level implementation", prompt: "Summarize school-level implementation" }, { label: "Class-level learning difficulties", prompt: "Summarize class-level learning difficulties" }]
        : fbOnly ? [{ label: "Alternative explanations for the hardest idea", prompt: "Suggest an alternative explanation for how the web works" }]
          : [{ label: "Learning insights", prompt: "Give me learning insights" }, { label: "Class-level learning difficulties", prompt: "Summarize class-level learning difficulties" }];
  return (
    <Workspace area="learning" title="Learning analytics" description="How teaching and learning are going across both programs. Class-, school- and concept-level figures only."
      meta={<>{!fbOnly && !suOnly && <Segmented value={prog} onChange={setProg} options={[{ value: "SU", label: "School Upskilling" }, { value: "FB", label: "Future Builders" }]} />}<Badge tone="outline"><Lock className="size-3" /> Aggregated</Badge></>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">{prog === "SU" ? <SUAnalytics /> : <FBAnalytics />}</div>
        <div className="space-y-4"><InlineAI title="AI insight" context="Learning analytics" prompts={prompts} />
          <Card className="p-4 text-[12.5px] text-muted"><p className="font-medium text-fg">Where the numbers come from</p><ul className="mt-1.5 list-disc space-y-1 pl-4"><li>Lessons delivered: teachers’ class-level records</li><li>Assessment completion: attendance sheets matched with verified form records</li><li>Pre → post: annual results by class</li><li>Interactive lessons: first-try checks, grouped by concept</li></ul></Card>
        </div>
      </div>
    </Workspace>
  );
}

function SUAnalytics() {
  const d = useData();
  const p = usePersona();
  const scope = suScope(d, p);
  const classes = d.classes.filter((c) => scope.includes(c.schoolId) && d.schools.find((s) => s.id === c.schoolId)?.status === "Active");
  const dl = d.deliveries.filter((x) => classes.some((c) => c.id === x.classId));
  const cur = d.curricula.find((c) => c.id === "cur-cls")!;
  const live = [...cur.versions].reverse().find((v) => v.status === "published")!;
  const sessions = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.schoolId && scope.includes(s.schoolId) && s.status !== "Scheduled");
  const sums = sessions.map((s) => adminSummary(d, s.id));
  const exp = sums.reduce((a, x) => a + x.expected.length, 0);
  const ver = sums.reduce((a, x) => a + x.verified, 0);
  const res = d.pupilResults.filter((r) => scope.includes(r.schoolId) && r.preAvg !== null && r.postAvg !== null);
  const byLesson = [...new Set(dl.map((x) => x.lessonTitle))].map((t) => { const xs = dl.filter((x) => x.lessonTitle === t); const diffs = xs.map((x) => x.difficulty).filter(Boolean) as string[]; const top = [...diffs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]?.[0]; return { t, n: xs.length, r: avg(xs.map((x) => x.rating ?? 0).filter(Boolean)), partly: xs.filter((x) => x.status === "Partly taught").length, top }; }).sort((a, b) => a.r - b.r);
  const schools = d.schools.filter((s) => scope.includes(s.id) && sessions.some((x) => x.schoolId === s.id));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Lessons delivered this term" value={dl.length} sub={`${new Set(dl.map((x) => x.classId)).size} of ${classes.length} classes started`} icon={<BookOpen />} />
        <Kpi label="Average lesson rating" value={`${avg(dl.map((x) => x.rating ?? 0).filter(Boolean))} / 5`} sub="from teachers, per class" icon={<Star />} />
        <Kpi label="Pre-assessment completion" value={`${exp ? Math.round((ver / exp) * 100) : 0}%`} sub={`${ver} of ${exp} expected pupils verified`} icon={<ClipboardCheck />} />
        <Kpi label="Last year: pre → post" value={`${avg(res.map((r) => r.preAvg!))} → ${avg(res.map((r) => r.postAvg!))}`} sub={`average score, ${res.length} classes (2025–26)`} icon={<BarChart3 />} />
      </div>
      <Card><CardHeader title="Curriculum coverage by grade" subtitle={`${cur.title} ${live.label}: lessons delivered per class against the lessons in each grade`} /><CardBody className="space-y-3">
        {[5, 6, 7, 8].map((g) => {
          const cs = classes.filter((c) => c.grade === g);
          const total = live.modules.find((m) => m.grade === g)?.lessons.length ?? 0;
          const per = cs.length ? avg(cs.map((c) => new Set(dl.filter((x) => x.classId === c.id).map((x) => x.lessonTitle)).size)) : 0;
          return cs.length ? <Bar key={g} label={<span><b className="font-medium">Grade {g}</b> <span className="text-muted">· {cs.length} classes</span></span>} value={per} max={total} suffix={` of ${total}`} tone="su" note={`${Math.round((per / Math.max(1, total)) * 100)}% of the grade’s lessons on average`} /> : null;
        })}
      </CardBody></Card>
      <Card><CardHeader title="Lessons teachers find hardest" subtitle="Class-level feedback after each lesson. Lowest rating first." /><CardBody className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px]"><thead><tr className="text-left text-[12px] text-muted">{["Lesson", "Classes", "Avg rating", "Partly taught", "Most reported difficulty"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{byLesson.slice(0, 6).map((x) => <tr key={x.t} className="border-t border-line"><td className="py-2 pr-3 font-medium"><Link to={`/curriculum/lessons/cur-cls/les-${slug(x.t)}`} className="hover:underline">{x.t}</Link></td><td className="pr-3 tabular">{x.n}</td><td className={cn("pr-3 tabular", x.r < 3 && "font-semibold text-amber-700")}>{x.r}</td><td className="pr-3 tabular">{x.partly}</td><td className="text-muted">{x.top ?? "—"}</td></tr>)}</tbody></table>
      </CardBody></Card>
      <Card><CardHeader title="Assessment completion by school" subtitle="Verified records against pupils expected from the attendance sheets" action={<Link to="/assessments/administration" className="text-[13px] text-brand-700 hover:underline">Administration</Link>} /><CardBody className="grid gap-3 md:grid-cols-2">
        {schools.map((s) => { const ss = sessions.filter((x) => x.schoolId === s.id).map((x) => adminSummary(d, x.id)); const e = ss.reduce((a, x) => a + x.expected.length, 0); const v = ss.reduce((a, x) => a + x.verified, 0); const pct = e ? Math.round((v / e) * 100) : 0; return <Bar key={s.id} label={s.name} value={pct} tone={pct < 85 ? "warning" : "success"} note={`${v} of ${e} verified`} />; })}
      </CardBody></Card>
    </>
  );
}

function FBAnalytics() {
  const d = useData();
  const courses = d.courses.filter((c) => c.env === "FB");
  const active = d.students.filter((s) => s.cohortId === "fbc-2" && s.status === "Active");
  const web = classInsight(d, active.filter((s) => s.pathway === "web").map((s) => s.id));
  const asg = d.lmsAssignments.filter((a) => courses.some((c) => c.id === a.courseId));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Active learners" value={active.length} sub="Future Builders 2026–27" icon={<BookOpen />} />
        <Kpi label="Interactive lesson completed" value={`${web.done.length} / ${active.filter((s) => s.pathway === "web").length}`} sub="How the web works (web pathway)" icon={<Compass />} />
        <Kpi label="Hardest idea" value={<span className="text-[16px]">{web.done.length && !tooSmall(web.done.length) ? CONCEPT_LABEL[web.weakest.q.concept].split(":")[0] : "—"}</span>} sub={tooSmall(web.done.length) ? `Hidden: fewer than ${MIN_GROUP} learners` : web.done.length ? `${web.weakest.pct}% right first time` : "No results yet"} icon={<CheckCircle2 />} />
        <Kpi label="Assignments submitted" value={`${Math.round((d.submissions.filter((s) => asg.some((a) => a.id === s.assignmentId)).length / Math.max(1, asg.reduce((n, a) => n + active.filter((s) => d.courses.find((c) => c.id === a.courseId)?.pathway === s.pathway).length, 0))) * 100)}%`} sub="of expected submissions, all pathways" icon={<ClipboardCheck />} />
      </div>
      <Card><CardHeader title="Pathway progress" subtitle="Average share of lessons completed" /><CardBody className="space-y-3">
        {courses.map((k) => { const v = d.curricula.find((c) => c.id === k.curriculumId)!.versions.find((x) => x.id === k.versionId)!; const total = v.modules.reduce((a, m) => a + m.lessons.length, 0); const ps = d.progress.filter((x) => x.courseId === k.id); const pct = ps.length ? Math.round(avg(ps.map((x) => (x.completedLessonIds.length / total) * 100))) : 0; return <Bar key={k.id} label={<span><b className="font-medium">{k.pathway ? PATHWAY_LABEL[k.pathway] : k.title}</b> <span className="text-muted">· {ps.length} learners · {total} lessons</span></span>} value={pct} tone="fb" />; })}
        <p className="text-[12px] text-muted">The Entrepreneurship pathway course is not published yet (v1.0 approved, waiting to publish).</p>
      </CardBody></Card>
      <Card><CardHeader title="How the web works: understanding by concept" subtitle={`${web.done.length} learners finished · first try only`} action={<Link to="/learning/teach/cur-web/how-the-web-works" className="text-[13px] text-brand-700 hover:underline">Teaching view</Link>} /><CardBody className="space-y-3">
        {tooSmall(web.done.length) ? <p className="text-[13px] text-muted">Hidden until at least {MIN_GROUP} learners have finished, so results can’t point to an individual.</p>
          : web.perQuestion.map(({ q, pct }) => <Bar key={q.id} label={CONCEPT_LABEL[q.concept]} value={pct} tone={pct < 50 ? "warning" : "success"} />)}
      </CardBody></Card>
      <Card><CardHeader title="Assignments" subtitle="Submitted and returned with feedback" /><CardBody className="space-y-3">
        {asg.map((a) => { const pw = d.courses.find((c) => c.id === a.courseId)?.pathway; const n = active.filter((s) => s.pathway === pw).length; const subs = d.submissions.filter((s) => s.assignmentId === a.id); return <div key={a.id}><Bar label={<span>{a.title} <span className="text-muted">· {pw ? PATHWAY_LABEL[pw] : ""}</span></span>} value={subs.length} max={n} suffix={` / ${n}`} tone="fb" /><Progress value={subs.length ? (subs.filter((s) => s.status === "Returned").length / subs.length) * 100 : 0} className="mt-1 h-1" tone="success" /><p className="text-[11.5px] text-subtle">{subs.filter((s) => s.status === "Returned").length} returned with feedback</p></div>; })}
      </CardBody></Card>
    </>
  );
}
