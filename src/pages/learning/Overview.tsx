/* Learning & Programs: the front page of CodeBrave's learning management system inside the one Workspace.
   It explains how the section fits together (the eight-stage lifecycle and its areas), shows aggregated learning
   indicators and role shortcuts. Personal tasks stay on the Overview ("/"), so this page is not a second home. */
import { Link } from "react-router";
import { ArrowRight, BookOpen, Compass, Rocket } from "lucide-react";
import type { Persona } from "@/data/types";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { InlineAI } from "@/components/lms/InlineAI";
import { access, ACCESS_LABEL } from "@/config/access";
import { findNav, visibleNav } from "@/config/navigation";
import { useData, usePersona } from "@/store/hooks";
import { LearningIndicators, Lifecycle, responsibility } from "@/pages/staff/home/learningWork";

/** What each area of Learning & Programs is for. */
const AREA_DESC: Record<string, string> = {
  "/school-upskilling": "Schools, classes, Teaching Fellows, visits and follow-up",
  "/future-builders": "Admissions, cohorts, students, projects and internships",
  "/curriculum": "One library for both programs: design, review, publish, where it’s used",
  "/learning/courses": "Courses, lessons and teaching, grading, certificates",
  "/assessments": "Forms, pupil assessment administration, live tracker, responses",
  "/learning/analytics": "Delivery, understanding and assessment results, aggregated to your access",
};

const GO_TO: Partial<Record<Persona["role"], { label: string; desc: string; to: string }[]>> = {
  curriculum: [{ label: "Lesson library", desc: "Program → grade or pathway → lessons", to: "/curriculum/lesson-plans" }, { label: "Where it’s used", desc: "Versions by school and cohort, adaptations", to: "/curriculum/adoption" }, { label: "Reviews & publishing", desc: "Move versions through approval", to: "/curriculum/reviews" }, { label: "Flagship lesson", desc: "How the web works: learner preview", to: "/curriculum/lessons/cur-web/les-how-the-web-works" }],
  su_pm: [{ label: "Assessment completion", desc: "By school; coordinate follow-up", to: "/assessments/administration" }, { label: "Schools", desc: "Profiles, classes, curriculum, visits", to: "/school-upskilling/schools" }, { label: "Learning analytics", desc: "Delivery, ratings, completion", to: "/learning/analytics" }, { label: "Teaching Fellows", desc: "Training and certification", to: "/school-upskilling/teaching-fellows" }],
  su_trainer: [{ label: "Pupil assessment admin", desc: "Verify IDs, chase missing forms", to: "/assessments/administration" }, { label: "My schools", desc: "Classes, teachers, visits", to: "/school-upskilling/schools" }, { label: "Lesson library", desc: "What teachers are teaching", to: "/curriculum/lesson-plans" }, { label: "Lessons & teaching", desc: "Teaching Fellow training course", to: "/learning/teach" }],
  su_po: [{ label: "Visits & observations", desc: "Plan and record visits", to: "/school-upskilling/visits" }, { label: "Field mode", desc: "Offline forms on your phone", to: "/field" }, { label: "Pupil assessments", desc: "Completion in your schools", to: "/assessments/administration" }],
  fb_pm: [{ label: "Cohorts & sessions", desc: "Live sessions and attendance", to: "/future-builders/cohorts" }, { label: "Lessons & teaching", desc: "Pathways, modules, assignments", to: "/learning/teach" }, { label: "Learning analytics", desc: "Pathway progress and understanding", to: "/learning/analytics" }, { label: "Students", desc: "Profiles, consent, support", to: "/future-builders/students" }],
  fb_trainer: [{ label: "My lessons", desc: "Prepare, present, see class insight", to: "/learning/teach" }, { label: "Grading queue", desc: "Feedback on submissions", to: "/learning/grading" }, { label: "Students", desc: "Your pathway group", to: "/future-builders/students" }],
  fb_po: [{ label: "Attendance", desc: "Absence follow-ups", to: "/future-builders/attendance" }, { label: "Mentorship", desc: "Sessions and notes", to: "/future-builders/mentorship" }, { label: "Internships", desc: "Openings and placements", to: "/future-builders/internships" }],
};
const DEFAULT_GO = [{ label: "Learning analytics", desc: "Both programs, aggregated", to: "/learning/analytics" }, { label: "Schools", desc: "School profiles and curriculum", to: "/school-upskilling/schools" }, { label: "Future Builders", desc: "Cohorts and pathways", to: "/future-builders" }, { label: "Curriculum", desc: "Library and where it’s used", to: "/curriculum" }];

const AI_PROMPTS: Partial<Record<Persona["role"], { label: string; prompt: string }[]>> = {
  curriculum: [{ label: "Generate activities for How the web works", prompt: "Generate activities for how the web works" }, { label: "Analyze feedback themes", prompt: "Analyze teacher and trainer feedback themes" }],
  su_pm: [{ label: "School implementation summary", prompt: "Summarize school-level implementation" }, { label: "Class-level difficulties", prompt: "Summarize class-level learning difficulties" }],
  su_trainer: [{ label: "Missing submissions", prompt: "Identify missing submissions" }, { label: "Class-level difficulties", prompt: "Summarize class-level learning difficulties" }],
  su_po: [{ label: "Missing submissions", prompt: "Identify missing submissions" }],
  fb_trainer: [{ label: "Alternative explanations", prompt: "Suggest an alternative explanation for how the web works" }, { label: "Practice exercises", prompt: "Generate extra exercises for how the web works" }],
  fb_pm: [{ label: "Students who need support", prompt: "Draft feedback for students who need more practice on how the web works" }],
};

export default function LearningOverview() {
  const p = usePersona();
  const d = useData();
  const areas = (visibleNav(p).find((g) => g.label === "Learning & Programs")?.items ?? []).filter((i) => !i.overview);
  const go = (GO_TO[p.role] ?? DEFAULT_GO).filter((g) => { const n = findNav(g.to, p); return !n || access(p, n.item.area) !== "none"; });
  return (
    <>
      <PageHeader crumbs={[{ label: "Learning & Programs" }, { label: "Learning overview" }]} title="Learning overview"
        description={<>How CodeBrave designs, delivers and evaluates learning across School Upskilling and Future Builders. {responsibility(p, d)} Your own tasks are on your <Link to="/" className="text-brand-700 hover:underline">Overview</Link>.</>}
        meta={<Badge tone="outline">{p.title}</Badge>} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <Lifecycle p={p} />
          <section className="space-y-2">
            <h2 className="text-[15px] font-semibold">Learning & Programs areas</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {areas.map((a) => {
                const lvl = access(p, a.area);
                return (
                  <Link key={a.path} to={a.path} className="group">
                    <Card className="flex h-full items-start gap-3 p-4 transition group-hover:border-brand-300">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><a.icon className="size-4" /></span>
                      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">{a.label}{lvl !== "full" && <Badge tone="outline">{ACCESS_LABEL[lvl]}</Badge>}</span><span className="mt-0.5 block text-[12.5px] text-muted">{AREA_DESC[a.path] ?? ""}</span></span>
                      <ArrowRight className="mt-1 size-4 text-subtle group-hover:text-fg" />
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
          <LearningIndicators p={p} title="Learning at a glance" />
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Shortcuts for your role" />
            <ul className="divide-y divide-line border-t border-line">{go.map((g) => <li key={g.to}><Link to={g.to} className="group flex items-center gap-3 px-5 py-2.5 hover:bg-canvas"><span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium">{g.label}</span><span className="block text-[12px] text-muted">{g.desc}</span></span><ArrowRight className="size-4 text-subtle group-hover:text-fg" /></Link></li>)}</ul>
          </Card>
          <InlineAI title="AI for your learning work" context="Learning overview" prompts={AI_PROMPTS[p.role] ?? [{ label: "Learning insights", prompt: "Give me learning insights" }]} />
          <Card className="p-4 text-[12.5px] text-muted">
            <p className="font-medium text-fg">Where learners and teachers work</p>
            <p className="mt-1">Students, class teachers and Teaching Fellows use their own portals. The portals use the same curriculum, records and permissions as this Workspace.</p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1"><span className="inline-flex items-center gap-1"><Compass className="size-3.5" />Student Portal</span><span className="inline-flex items-center gap-1"><BookOpen className="size-3.5" />Teacher portal</span><span className="inline-flex items-center gap-1"><Rocket className="size-3.5" />TF portal</span></p>
          </Card>
        </div>
      </div>
    </>
  );
}
