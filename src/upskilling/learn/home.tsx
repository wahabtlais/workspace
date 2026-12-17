import * as React from "react";
import { Link } from "react-router";
import { ArrowRight, ClipboardCheck, Lightbulb, RotateCcw, Star } from "lucide-react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { assessmentFor, assessmentToDo } from "../assessments";
import { firstName } from "../pairs";
import { useMyStudent } from "../progress";
import { studentMessages } from "../recommend";
import { notify, upUpdate, useUpData } from "../store";
import { GuidePortrait, StudentAvatar } from "./art";
import { Btn } from "./kit";
import { useLearn } from "./state";
import { andList, tt } from "../i18n";

/* The warm part of the student's home: kind words, the assessment that is waiting, and starting again. */

const LOOK = {
  progress: { card: "bg-[#fff6d8] ring-amber-200", title: "text-amber-800" },
  teacher: { card: "bg-[#ffeee6] ring-orange-200", title: "text-orange-800" },
  idea: { card: "bg-[#e8f3ff] ring-sky-200", title: "text-sky-800" },
} as const;

/** Notes for the pair at this laptop: their progress, their teacher, and one idea from the lessons. */
export function NotesForYou({ done, total, next }: { done: { title: string }[]; total: number; next?: string }) {
  const d = useUpData();
  const { studentId, present } = useMyStudent();
  const notes = studentMessages(d, studentId, present, done, total, next);
  return (
    <section aria-labelledby="notes-h">
      <h2 id="notes-h" className="mb-3 text-[21px] font-bold">{tt("Notes for you")}</h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {notes.map((n, i) => (
          <li key={n.key} className={cn("animate-pop-in rounded-3xl p-4 ring-1", LOOK[n.from].card, notes.length === 4 && i === 0 && "md:col-span-1")} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="flex items-center gap-2.5">
              {n.from === "teacher" ? <StudentAvatar name={n.who} size={40} /> : n.from === "progress" ? <span className="flex size-10 items-center justify-center rounded-2xl bg-amber-300 text-amber-950"><Star className="size-5" /></span> : <GuidePortrait size={40} />}
              <p className={cn("text-[14px] font-bold leading-tight", LOOK[n.from].title)}>{n.from === "teacher" ? tt("From {name}", { name: n.who }) : n.who}</p>
              {n.from === "idea" && <Lightbulb className="ms-auto size-4 text-sky-700" aria-hidden />}
            </div>
            <p className="mt-2.5 text-[16px] font-medium leading-snug text-fg">{n.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The assessment the teacher opened, for each person at the laptop who still has to do it. */
export function AssessmentCard() {
  const d = useUpData();
  const { present } = useMyStudent();
  const waiting = present.map((id) => ({ id, a: assessmentToDo(d, id) })).filter((x) => x.a);
  const a = waiting[0]?.a;
  if (!a) return null;
  const names = waiting.map((x) => firstName(d.students.find((s) => s.id === x.id)?.name ?? ""));
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-[28px] bg-sky-600 p-5 text-white shadow-card sm:p-6">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15"><ClipboardCheck className="size-7" /></span>
      <div className="min-w-[200px] flex-1">
        <h2 className="text-[21px] font-bold leading-tight">{a.kind === "pre" ? tt("What do you know already?") : tt("What can you do now?")}</h2>
        <p className="mt-0.5 text-[15px] text-white/90">{tt("{n} short questions for {names}, one person at a time. It is not a grade.", { n: a.questions.length, names: andList(names) })}</p>
      </div>
      <Link to="/learn-next/assessment" className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-[17px] font-bold text-sky-800 transition hover:bg-sky-50 active:scale-[.98]">{tt("Start")}<ArrowRight className="size-5 rtl:rotate-180" /></Link>
    </section>
  );
}

/** Clears the lessons of the pair at this laptop, and (if asked) their pre-assessment. Nobody else's work is touched. */
export function resetLearning(learnerId: string, people: string[], withAssessment: boolean) {
  upUpdate((d) => {
    const ids = new Set([learnerId, ...people]);
    d.activityProgress = d.activityProgress.filter((p) => !ids.has(p.studentId));
    d.responses = d.responses.filter((r) => !ids.has(r.learnerId));
    d.lessonRuns = (d.lessonRuns ?? []).filter((r) => !ids.has(r.learnerId));
    d.progress = d.progress.filter((p) => !ids.has(p.studentId));
    if (!withAssessment) return;
    const k = d.classes.find((c) => people.some((p) => c.studentIds.includes(p)));
    const a = k && assessmentFor(d, k, "pre");
    if (!k || !a) return;
    d.results = d.results.filter((r) => !(r.assessmentId === a.id && people.includes(r.studentId)));
    if (a.status === "approved") k.openAssessmentId = a.id;
  });
  useLearn.getState().reset();
}

export function StartAgain() {
  const { studentId, present } = useMyStudent();
  const [open, setOpen] = React.useState(false);
  const [pre, setPre] = React.useState(true);
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-2xl border-2 border-line bg-white px-4 py-2 text-[14.5px] font-semibold text-fg transition hover:border-cb-green"><RotateCcw className="size-4" />{tt("Start all lessons again")}</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={tt("Start all lessons again?")} description={tt("For the pair at this laptop. Other pairs keep their work.")}>
          <p className="text-[15px]">{tt("Your progress, answers and badge go back to the beginning.")}</p>
          <label className="mt-3 flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-4" checked={pre} onChange={(e) => setPre(e.target.checked)} />{tt("Also clear the pre-assessment")}</label>
          <div className="mt-5 flex justify-end gap-2">
            <DialogClose asChild><Btn tone="ghost" size="sm">{tt("Keep my work")}</Btn></DialogClose>
            <Btn size="sm" onClick={() => { resetLearning(studentId, present, pre); setOpen(false); notify(tt("Ready to start again"), tt("Every lesson is back at the beginning.")); window.scrollTo({ top: 0, behavior: "smooth" }); }}><RotateCcw className="size-4" />{tt("Start again")}</Btn>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
