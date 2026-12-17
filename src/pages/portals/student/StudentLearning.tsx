import { useState } from "react";
import { BookOpen, CheckCircle2, Circle, Send } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { useDemo } from "@/store/demoStore";
import { toast } from "@/store/uiStore";
import { useData, usePersona } from "@/store/hooks";
import { DEMO_TODAY, formatDate, relativeDay, uid } from "@/lib/utils";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { WebLesson } from "@/components/lms/WebLesson";
import { WEB_LESSON_KEY } from "@/lib/webLesson";

export function useMe() {
  const d = useData();
  const p = usePersona();
  return d.students.find((s) => s.id === p.scope.studentId)!;
}

export function MyLearning() {
  const d = useData();
  const me = useMe();
  const update = useDemo((s) => s.update);
  const mine = d.courses.filter((c) => c.env === "FB" && (!c.pathway || c.pathway === me.pathway) && c.cohortIds.includes(me.cohortId));
  const [sel, setSel] = useState<string | undefined>(undefined);
  const course = mine.find((c) => c.id === sel) ?? mine.find((c) => c.pathway === me.pathway) ?? mine[0];
  if (!course) return <Card className="p-8 text-center text-muted">Your pathway course hasn’t been published yet. Your trainer will share materials in class.</Card>;
  const v = d.curricula.find((c) => c.id === course.curriculumId)!.versions.find((x) => x.id === course.versionId)!;
  const prog = d.progress.find((x) => x.learnerId === me.id && x.courseId === course.id);
  const done = prog?.completedLessonIds ?? [];
  const total = v.modules.reduce((a, m) => a + m.lessons.length, 0);
  const complete = (lid: string) => { update((x) => { let pr = x.progress.find((y) => y.learnerId === me.id && y.courseId === course.id); if (!pr) { pr = { learnerId: me.id, courseId: course.id, completedLessonIds: [] }; x.progress.push(pr); } pr.completedLessonIds.push(lid); }); toast({ tone: "success", title: "Lesson completed", body: "Nice work! Your progress was saved." }); };
  return (
    <div className="space-y-5">
      {mine.length > 1 && <div className="flex flex-wrap gap-2">{mine.map((c) => <button key={c.id} onClick={() => setSel(c.id)} className={`rounded-full border px-3 py-1 text-[13px] ${c.id === course.id ? "border-fb bg-fb-50 font-medium text-fb" : "border-line text-muted"}`}>{c.title}</button>)}</div>}
      <div><h1 className="text-[24px] font-semibold">{course.title}</h1><p className="text-[13px] text-muted">Version {v.label} · {done.length} of {total} lessons complete</p><Progress value={(done.length / total) * 100} className="mt-2 max-w-md" /></div>
      {course.curriculumId === "cur-web" && (() => {
        const att = d.lessonAttempts.find((x) => x.learnerId === me.id && x.lessonKey === WEB_LESSON_KEY);
        return (
          <Card className="overflow-hidden border-fb/30">
            <div className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-fb-50 to-surface p-5">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-fb text-white"><Compass className="size-6" /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-fb">Interactive lesson {att?.completedAt ? <Badge tone="success">Completed</Badge> : att ? <Badge tone="info">In progress</Badge> : <Badge tone="fb">New</Badge>}</p>
                <p className="mt-0.5 text-[18px] font-semibold">How the web works</p>
                <p className="text-[13px] text-muted">Send a request, follow it through DNS and the server, break it on purpose, then check what you understood. About 20 minutes.</p>
              </div>
              <Button asChild size="lg" className="bg-fb hover:bg-fb/90"><Link to="/student/learning/how-the-web-works">{att?.completedAt ? "Review the lesson" : att ? "Continue" : "Start the lesson"} <ArrowRight /></Link></Button>
            </div>
          </Card>
        );
      })()}
      {v.modules.map((m, i) => (
        <Card key={m.id}><CardHeader icon={<BookOpen />} title={`Module ${i + 1}: ${m.title}`} />
          <ul className="divide-y divide-line border-t border-line">{m.lessons.map((l) => { const isDone = done.includes(l.id); return (
            <li key={l.id} className="flex items-center gap-3 px-5 py-3">{isDone ? <CheckCircle2 className="size-5 text-emerald-600" /> : <Circle className="size-5 text-line-strong" />}<span className="flex-1 text-[14px]">{l.title}{l.title === "How the web works" && <Badge tone="fb" className="ml-2"><Sparkles className="size-3" /> Interactive</Badge>}</span><span className="text-[12px] text-muted">{l.minutes} min</span>{l.title === "How the web works" ? <Button asChild size="sm" variant={isDone ? "ghost" : "secondary"}><Link to="/student/learning/how-the-web-works">{isDone ? "Review" : "Open"}</Link></Button> : !isDone && <Button size="sm" variant="secondary" onClick={() => complete(l.id)}>Mark complete</Button>}</li>
          ); })}</ul>
        </Card>
      ))}
    </div>
  );
}

export function MyAssignments() {
  const d = useData();
  const me = useMe();
  const update = useDemo((s) => s.update);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const course = d.courses.find((c) => c.env === "FB" && c.pathway === me.pathway);
  const list = d.lmsAssignments.filter((a) => a.courseId === course?.id);
  const submit = (aid: string) => {
    update((x) => { x.submissions.push({ id: uid("sub"), assignmentId: aid, learnerId: me.id, submittedAt: `${DEMO_TODAY}T15:00:00`, status: "Submitted", content: text || "Link to my project files." }); });
    useDemo.getState().addInbox({ toRole: "fb_trainer", kind: "grading", title: `New submission: ${me.name}`, detail: list.find((a) => a.id === aid)?.title ?? "", link: "/learning/grading", source: "Learning Hub" });
    toast({ tone: "success", title: "Submitted!", body: "Your trainer will grade it and you’ll get feedback here." });
    setOpen(null); setText("");
  };
  return (
    <div className="space-y-4">
      <h1 className="text-[24px] font-semibold">Assignments</h1>
      {list.map((a) => { const sub = d.submissions.find((s) => s.assignmentId === a.id && s.learnerId === me.id); return (
        <Card key={a.id} className="p-4"><div className="flex flex-wrap items-center gap-3"><div className="flex-1"><p className="font-semibold">{a.title}</p><p className="text-[12px] text-muted">Due {relativeDay(a.due)} · {a.points} points · rubric: {a.rubric.map((r) => r.criterion).join(", ")}</p></div>
          {!sub && <Button onClick={() => setOpen(a.id)}><Send /> Submit</Button>}
          {sub?.status === "Submitted" && <Badge tone="info">Submitted {formatDate(sub.submittedAt)} · waiting for feedback</Badge>}
          {sub?.status === "Returned" && <Badge tone="success">Graded: {sub.score}/100</Badge>}</div>
          {sub?.feedback && <p className="mt-2 rounded-lg bg-fb-50 p-3 text-[13px]"><b>Feedback:</b> {sub.feedback}</p>}
        </Card>
      ); })}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>{open && <DialogContent title="Submit your work" footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button onClick={() => submit(open)}>Submit</Button></>}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a link to your work and add a short note for your trainer" /></DialogContent>}</Dialog>
    </div>
  );
}

/** The interactive lesson as a student takes it. Progress and results are saved to the learner's record. */
export function StudentLesson() {
  const me = useMe();
  const d = useData();
  const nav = useNavigate();
  const asg = d.lmsAssignments.find((a) => a.lessonTitle === "How the web works");
  // Read once when the page opens; the lesson then saves as the student goes.
  const [resume] = useState(() => d.lessonAttempts.find((a) => a.learnerId === me.id && a.lessonKey === WEB_LESSON_KEY));
  return (
    <div className="space-y-4">
      <nav className="text-[13px] text-muted"><Link to="/student/learning" className="hover:underline">My learning</Link> › Web Development › Foundations of the web › <span className="text-fg">How the web works</span></nav>
      <WebLesson learnerId={me.id} resume={resume} assignmentDue={asg ? relativeDay(asg.due) : undefined} onExit={() => nav("/student/learning")} />
    </div>
  );
}
