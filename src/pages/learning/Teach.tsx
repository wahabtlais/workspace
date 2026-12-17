/* Learning Hub › Teach: the lessons a teacher delivers, organised Program → Pathway → Module → Lesson → Activities & assignments,
   and the teaching page for one lesson (teacher guide, materials, class insight). */
import { Link, useParams } from "react-router";
import { BookOpen, ChevronRight, ClipboardList, Compass, Presentation, Sparkles } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { AIMenu } from "@/components/shell/AskPanel";
import { TeachingGuide } from "@/components/lms/TeachingGuide";
import { LessonKit } from "@/components/lms/LessonKit";
import { InlineAI } from "@/components/lms/InlineAI";
import { access, individualResults } from "@/config/access";
import { PATHWAY_LABEL } from "@/data/seed/fb";
import { useData, usePersona } from "@/store/hooks";
import { findLesson } from "@/store/curriculumLoop";

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const teachPath = (curId: string, title: string) => `/learning/teach/${curId}/${slug(title)}`;

/** Courses a persona teaches: their pathway for FB teachers, the TF course for SU trainers, everything for managers. */
function useMyCourses() {
  const d = useData();
  const p = usePersona();
  const staff = d.staff.find((s) => s.id === p.staffId);
  if (p.role === "fb_trainer") {
    const pw = staff?.title.includes("Web") ? "web" : staff?.title.includes("AI") ? "ai" : undefined;
    return d.courses.filter((c) => c.env === "FB" && (!pw || c.pathway === pw));
  }
  if (p.role === "su_trainer") return d.courses.filter((c) => c.env === "TF");
  return d.courses;
}

export function TeachList() {
  const d = useData();
  const p = usePersona();
  const courses = useMyCourses();
  return (
    <Workspace area="learning" title={p.role === "fb_trainer" ? "My lessons" : "Lessons & teaching"} description="Program → Pathway → Module → Lesson → Activities and assignments. Open a lesson to prepare, present and see how your group is doing."
      aiActions={<AIMenu context="Learning Hub" items={[{ label: "Suggest teaching strategies", prompt: "Suggest teaching strategies" }, { label: "Generate practice exercises", prompt: "Generate practice exercises" }]} />}>
      {courses.map((k) => {
        const cur = d.curricula.find((c) => c.id === k.curriculumId)!;
        const v = cur.versions.find((x) => x.id === k.versionId)!;
        const learners = d.progress.filter((x) => x.courseId === k.id);
        return (
          <Card key={k.id}>
            <CardHeader icon={<BookOpen />} title={`${k.env === "FB" ? "Future Builders" : "Teaching Fellow training"} › ${k.pathway ? `${PATHWAY_LABEL[k.pathway]} pathway` : k.title}`} subtitle={`${cur.title} ${v.label} · ${k.cohortIds.map((id) => d.fbCohorts.find((c) => c.id === id)?.name ?? d.tfCohorts.find((c) => c.id === id)?.name).join(", ")} · ${learners.length} learners`} />
            <CardBody className="space-y-3">
              {v.modules.map((m, mi) => (
                <div key={m.id} className="overflow-hidden rounded-xl border border-line">
                  <p className="border-b border-line bg-canvas/60 px-3 py-2 text-[13px] font-semibold">Module {mi + 1} · {m.title}</p>
                  <ul className="divide-y divide-line">
                    {m.lessons.map((l) => {
                      const done = learners.filter((x) => x.completedLessonIds.includes(l.id)).length;
                      const asg = d.lmsAssignments.filter((a) => a.lessonTitle === l.title);
                      const interactive = l.title === "How the web works";
                      return (
                        <li key={l.id}>
                          <Link to={teachPath(cur.id, l.title)} className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-[13.5px] hover:bg-canvas">
                            {interactive ? <Compass className="size-4 text-fb" /> : <Presentation className="size-4 text-muted" />}
                            <span className="min-w-0 flex-1"><span className="font-medium">{l.title}</span>
                              <span className="mt-0.5 flex flex-wrap gap-1.5">{interactive && <Badge tone="fb">Interactive lesson</Badge>}<Badge tone="outline">Plan · slides · activities</Badge>{asg.map((a) => <Badge key={a.id} tone="info"><ClipboardList className="size-3" />{a.title}</Badge>)}</span></span>
                            <span className="flex w-36 items-center gap-2 text-[12px] text-muted"><Progress value={learners.length ? (done / learners.length) * 100 : 0} className="flex-1" />{done}/{learners.length}</span>
                            <ChevronRight className="size-4 text-subtle" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </CardBody>
          </Card>
        );
      })}
    </Workspace>
  );
}

export function TeachLesson() {
  const { curId, lessonKey } = useParams();
  const d = useData();
  const p = usePersona();
  const cur = d.curricula.find((c) => c.id === curId);
  const found = cur && lessonKey ? findLesson(cur, lessonKey) : undefined;
  if (!cur || !found) return <Workspace area="learning" title="Lesson not found"><p>Unknown lesson.</p></Workspace>;
  const { ver, mod, lesson } = found;
  const web = lesson.title === "How the web works";
  const course = d.courses.find((k) => k.curriculumId === cur.id);
  const learners = d.students.filter((s) => s.status === "Active" && course?.cohortIds.includes(s.cohortId) && (!course?.pathway || s.pathway === course.pathway)).map((s) => s.id);
  const aggregate = access(p, "learning") === "aggregate";
  return (
    <Workspace area="learning" hideSubnav title={lesson.title}
      crumbs={[{ label: "Learning Hub", to: "/learning/courses" }, { label: "Lessons & teaching", to: "/learning/teach" }, { label: lesson.title }]}
      description={`${cur.collection === "FB" ? "Future Builders" : "School Upskilling"} › ${cur.title.replace(" Pathway", " pathway")} › ${mod.title} · ${cur.title} ${ver.label}`}
      meta={<><Badge tone="outline">{lesson.minutes} min</Badge>{web && <Badge tone="fb"><Sparkles className="size-3" /> Interactive lesson</Badge>}</>}
      actions={access(p, "curriculum") !== "none" ? <Button asChild variant="secondary" size="sm"><Link to={`/curriculum/lessons/${cur.id}/les-${slug(lesson.title)}`}>Open in Curriculum</Link></Button> : undefined}>
      {aggregate && <Card className="p-4 text-[13px] text-muted">You see the teaching materials and class-level results. Individual students are visible to their teachers and the program team.</Card>}
      {web ? <TeachingGuide learnerIds={learners} showIndividuals={!aggregate && individualResults(p, "fb")} groupLabel={`${course?.pathway ? PATHWAY_LABEL[course.pathway] : ""} · ${d.fbCohorts.find((c) => course?.cohortIds.includes(c.id))?.name ?? ""}`} />
        : <div className="grid gap-5 xl:grid-cols-[1fr_360px]"><div className="min-w-0"><LessonKit cur={cur} lesson={lesson} /></div><InlineAI context={`Lesson: ${lesson.title}`} prompts={[{ label: "Teaching strategies", prompt: "Suggest teaching strategies" }, { label: "Generate activities", prompt: "Generate activities for this lesson" }]} /></div>}
    </Workspace>
  );
}
