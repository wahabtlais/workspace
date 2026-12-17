/* Home panels for the LMS roles: the Future Builders web teacher, and the Teacher Trainer's school support block. */
import { Link } from "react-router";
import { BookOpen, ClipboardCheck, Compass, FileWarning, GraduationCap, Star, UserX, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/common/StatTile";
import { adminSummary, suScope } from "@/ai/learning";
import { useData, usePersona } from "@/store/hooks";
import { CONCEPT_LABEL, classInsight } from "@/lib/webLesson";
import { DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";

export function FbTeacherPanel() {
  const d = useData();
  const learners = d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active");
  const ins = classInsight(d, learners.map((s) => s.id));
  const asg = d.lmsAssignments.filter((a) => a.courseId === "crs-web");
  const toGrade = d.submissions.filter((s) => s.status === "Submitted" && asg.some((a) => a.id === s.assignmentId)).length;
  const next = d.fbSessions.filter((s) => s.date >= DEMO_TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
  const lessonAsg = asg.find((a) => a.lessonTitle === "How the web works");
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Web pathway students" value={learners.length} sub="Future Builders 2026–27" icon={<Users />} to="/learning/teach" />
        <StatTile label="Interactive lesson" value={`${ins.done.length}/${learners.length}`} sub="completed “How the web works”" icon={<Compass />} to="/learning/teach/cur-web/how-the-web-works" />
        <StatTile label="To grade" value={toGrade} sub="web assignments waiting" tone={toGrade ? "warning" : "success"} icon={<GraduationCap />} to="/learning/grading" />
        <StatTile label="Next session" value={next ? relativeDay(next.date) : "—"} sub={next?.title} icon={<BookOpen />} to="/future-builders/attendance" />
      </div>
      <Card className="border-fb/30">
        <CardHeader icon={<Compass className="text-fb" />} title="This week: How the web works" subtitle="Interactive lesson · Web Development › Foundations of the web" action={<Button asChild size="sm"><Link to="/learning/teach/cur-web/how-the-web-works">Open teaching view</Link></Button>} />
        <CardBody className="grid gap-4 md:grid-cols-3">
          <div><p className="text-[12.5px] text-muted">Completed</p><p className="text-[22px] font-semibold tabular">{ins.done.length} <span className="text-[13px] text-muted">of {learners.length}</span></p><p className="text-[12px] text-muted">{ins.inProgress.length} in progress · {ins.notStarted.length} not started</p></div>
          <div><p className="text-[12.5px] text-muted">Hardest idea</p><p className="font-semibold">{ins.done.length ? CONCEPT_LABEL[ins.weakest.q.concept] : "—"}</p><p className="text-[12px] text-muted">{ins.done.length ? `${ins.weakest.pct}% right first time` : "No results yet"}</p></div>
          <div><p className="text-[12.5px] text-muted">Assignment</p><p className="font-semibold">{lessonAsg?.title}</p><p className="text-[12px] text-muted">{d.submissions.filter((s) => s.assignmentId === lessonAsg?.id).length} of {learners.length} submitted · due {lessonAsg ? formatDate(lessonAsg.due) : "—"}</p></div>
        </CardBody>
      </Card>
    </>
  );
}

/** Teacher Trainer: lesson delivery and pupil assessment administration in their assigned schools. */
export function TrainerSchoolsBlock() {
  const d = useData();
  const p = usePersona();
  const scope = suScope(d, p);
  const open = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.schoolId && scope.includes(s.schoolId) && (s.status === "Live" || s.status === "Reconciling"));
  const sums = open.map((s) => adminSummary(d, s.id));
  const dl = d.deliveries.filter((x) => scope.includes(d.classes.find((c) => c.id === x.classId)?.schoolId ?? ""));
  const low = dl.filter((x) => (x.rating ?? 5) <= 2).length;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Records to check" value={sums.reduce((a, x) => a + x.checks.length, 0)} sub="student ID or school name" tone={sums.some((x) => x.checks.length) ? "warning" : "success"} icon={<FileWarning />} to="/assessments/administration" />
        <StatTile label="Missing submissions" value={sums.reduce((a, x) => a + x.missing.length, 0)} sub={`${open.length} open pupil assessment${open.length === 1 ? "" : "s"}`} tone={sums.some((x) => x.missing.length) ? "warning" : "success"} icon={<UserX />} to="/assessments/administration" />
        <StatTile label="Lessons recorded" value={dl.length} sub={`in your ${scope.length} schools this term`} icon={<ClipboardCheck />} to="/learning/analytics" />
        <StatTile label="Difficult lessons" value={low} sub="rated 2 / 5 or lower by teachers" tone={low ? "warning" : "success"} icon={<Star />} to="/learning/analytics" />
      </div>
      {open.length > 0 && (
        <Card>
          <CardHeader title="Pupil assessments in your schools" subtitle="Verify identity fields, then chase what is missing. Answers are not shown to trainers." action={<Button asChild size="sm"><Link to="/assessments/administration">Open administration</Link></Button>} />
          <CardBody className="space-y-2">
            {open.map((s, i) => { const a = sums[i]; const c = d.classes.find((x) => x.id === s.classId)!; return (
              <Link key={s.id} to={`/assessments/administration?session=${s.id}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px] hover:border-brand-300">
                <span className="flex-1 font-medium">{d.schools.find((x) => x.id === s.schoolId)?.name} · Grade {c.grade}-{c.section}</span>
                <Badge tone={s.status === "Live" ? "info" : "warning"}>{s.status}</Badge>
                <span className="tabular text-muted">{a.verified}/{a.expected.length} verified</span>
                {a.checks.length > 0 && <Badge tone="warning">{a.checks.length} to check</Badge>}
                {a.missing.length > 0 && <Badge tone="danger">{a.missing.length} missing</Badge>}
              </Link>
            ); })}
          </CardBody>
        </Card>
      )}
    </>
  );
}
