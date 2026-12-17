import * as React from "react";
import { Link } from "react-router";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import { assessmentFor, assessmentToDo, submitAssessment } from "../assessments";
import { firstName } from "../pairs";
import { useMyStudent } from "../progress";
import { TODAY } from "../seed";
import { upUpdate, useUpData } from "../store";
import type { Assessment } from "../types";
import { GuidePortrait, StudentAvatar } from "./art";
import { Btn, Choice } from "./kit";
import { tt } from "../i18n";

/* The pre- or post-assessment a teacher opened for the class. Lessons are done in pairs; this is done alone, so the
   page first asks who is answering. One question at a time, no right or wrong shown, and the teacher sees the result. */

const HOME = "/learn-next";

export function StudentAssessment() {
  const d = useUpData();
  const { present, classId } = useMyStudent();
  const k = d.classes.find((c) => c.id === classId);
  const a = d.assessments.find((x) => x.id === k?.openAssessmentId) ?? (k && assessmentFor(d, k, "pre"));
  const [who, setWho] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState<string | null>(null);
  const name = (id: string) => firstName(d.students.find((s) => s.id === id)?.name ?? "");
  const todo = present.filter((id) => assessmentToDo(d, id));
  if (!a) return <Shell><p className="text-[17px]">{tt("There is no assessment for your class yet.")}</p></Shell>;

  if (sent) {
    const next = todo.find((id) => id !== sent);
    return (
      <Shell>
        <div className="text-center animate-pop-in">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-cb-green text-cb-deep"><PartyPopper className="size-10" /></span>
          <h1 className="mt-4 text-[30px] font-bold">{tt("Thank you, {name}!", { name: name(sent) })}</h1>
          <p className="mx-auto mt-2 max-w-md text-[17px] text-muted">{tt("Your answers went to your teacher. You'll learn all of this in your lessons.")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {next ? <Btn tone="go" size="lg" onClick={() => { setSent(null); setWho(next); }}>{tt("Now {name}", { name: name(next) })}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
              : <Link to={HOME} className="inline-flex items-center gap-2 rounded-2xl bg-cb-green px-7 py-3.5 text-[17px] font-semibold text-cb-deep hover:bg-cb-green-dark">{tt("Go to my lessons")}<ArrowRight className="size-5 rtl:rotate-180" /></Link>}
          </div>
        </div>
      </Shell>
    );
  }
  if (who) return <Questions key={who} a={a} name={name(who)} onSend={(answers) => {
    let ok = false;
    upUpdate((dd) => { ok = submitAssessment(dd, who, a.id, answers, TODAY); });
    if (ok) setSent(who);
    setWho(null);
  }} onBack={() => setWho(null)} />;

  return (
    <Shell>
      <div className="flex items-start gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white"><ClipboardCheck className="size-7" /></span>
        <div><h1 className="text-[28px] font-bold leading-tight">{a.kind === "pre" ? tt("What do you know already?") : tt("What can you do now?")}</h1>
          <p className="mt-1 text-[16px] text-muted">{a.questions.length} questions, about 10 minutes. It is not a grade. “I don't know” is fine: pick the answer that feels closest.</p></div>
      </div>
      <h2 className="mt-7 text-[18px] font-bold">{tt("Who is answering?")}</h2>
      <p className="text-[15px] text-muted">{tt("This one you do alone. The other person looks away.")}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {present.map((id) => {
          const done = !todo.includes(id);
          return (
            <li key={id}>
              <button disabled={done} onClick={() => setWho(id)} className={cn("flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-start ring-2 transition", done ? "opacity-70 ring-line" : "ring-line hover:ring-sky-500")}>
                <StudentAvatar name={d.students.find((s) => s.id === id)?.name ?? ""} size={48} />
                <span className="flex-1 text-[19px] font-bold">{name(id)}</span>
                {done ? <span className="inline-flex items-center gap-1 rounded-full bg-cb-mint px-2.5 py-1 text-[13px] font-bold text-cb-deep"><Check className="size-3.5" />{d.results.some((r) => r.assessmentId === a.id && r.studentId === id) ? tt("Sent") : tt("Not open")}</span> : <ArrowRight className="size-5 text-sky-700 rtl:rotate-180" />}
              </button>
            </li>
          );
        })}
      </ul>
      {!todo.length && <Link to={HOME} className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-cb-green px-6 py-3 text-[16px] font-semibold text-cb-deep">{tt("Go to my lessons")}<ArrowRight className="size-5 rtl:rotate-180" /></Link>}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <Link to={HOME} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[15px] font-semibold text-muted hover:bg-white hover:text-fg"><ArrowLeft className="size-4 rtl:rotate-180" />{tt("My learning")}</Link>
      <div className="mt-3 rounded-[28px] bg-white p-6 shadow-card ring-1 ring-line sm:p-8">{children}</div>
    </div>
  );
}

function Questions({ a, name, onSend, onBack }: { a: Assessment; name: string; onSend: (answers: number[]) => void; onBack: () => void }) {
  const [i, setI] = React.useState(0);
  const [picks, setPicks] = React.useState<(number | undefined)[]>([]);
  const q = a.questions[i];
  const last = i === a.questions.length - 1;
  const h = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => { h.current?.focus(); }, [i]);
  return (
    <Shell>
      <div className="flex items-center gap-3">
        <StudentAvatar name={name} size={36} /><p className="text-[15px] font-semibold">{name}</p>
        <p className="ms-auto text-[14px] text-muted tabular">{tt("Question {n} of {total}", { n: i + 1, total: a.questions.length })}</p>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>{a.questions.map((x, n) => <span key={x.id} className={cn("h-2 flex-1 rounded-full transition-colors", n < i ? "bg-sky-600" : n === i ? "bg-sky-400" : "bg-black/10")} />)}</div>
      <div key={q.id} className="animate-fade-in">
        <h1 ref={h} tabIndex={-1} className="mt-7 text-[24px] font-bold leading-snug outline-none sm:text-[28px]">{q.q}</h1>
        <div className="mt-5 grid gap-2.5">
          {q.options.map((o, n) => (
            <Choice key={o} state={picks[i] === n ? "picked" : "idle"} onClick={() => setPicks(Object.assign([...picks], { [i]: n }))} className="text-[17px]">
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl text-[14px] font-bold", picks[i] === n ? "bg-cb-deep text-white" : "bg-sky-100 text-sky-900")}>{tt("ABCD")[n]}</span>{o}
            </Choice>
          ))}
        </div>
      </div>
      <div className="mt-7 flex items-center gap-3">
        <Btn tone="ghost" onClick={() => (i ? setI(i - 1) : onBack())}><ArrowLeft className="size-4 rtl:rotate-180" />{tt("Back")}</Btn>
        {i === 0 && <span className="hidden items-center gap-2 text-[14px] text-muted sm:flex"><GuidePortrait size={32} />{tt("Take your time.")}</span>}
        <Btn tone="go" size="lg" className="ms-auto" disabled={picks[i] === undefined} onClick={() => (last ? onSend(picks as number[]) : setI(i + 1))}>{last ? tt("Send my answers") : tt("Next")}{last ? <Check className="size-5" /> : <ArrowRight className="size-5 rtl:rotate-180" />}</Btn>
      </div>
    </Shell>
  );
}
