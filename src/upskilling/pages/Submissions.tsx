import * as React from "react";
import { Link } from "react-router";
import { Check, ClipboardCheck, ClipboardPen, Lock, Unlock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { Dialog, DialogContent } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { assessmentFor, masteryOf, scoreOf, submissionsOf, submitAssessment } from "../assessments";
import { Ring } from "../dash";
import { fmtDate, useT, tt } from "../i18n";
import { TODAY } from "../seed";
import { notify, upUpdate, useUpData, useUpLookup } from "../store";
import type { Assessment, Klass } from "../types";
import { Empty, Panel, Seg } from "../ui";

/* Who has submitted an assessment, and what the class knows. One view for the teacher, the trainer and the Project
   Manager; only the teacher opens it for students or records a paper answer sheet. Results guide teaching: the page
   shows ideas first, and scores without ranking or colour judgement. */

export function ClassAssessments({ k, canRun }: { k: Klass; canRun?: boolean }) {
  const d = useUpData();
  const [kind, setKind] = React.useState<Assessment["kind"]>("pre");
  const post = assessmentFor(d, k, "post");
  return (
    <div className="space-y-4">
      <Seg value={kind} onChange={setKind} options={[{ value: "pre", label: tt("Pre-assessment") }, { value: "post", label: tt("Post-assessment") }]} />
      {kind === "post" && post?.status !== "approved" ? <Empty>{tt("The curriculum team is still preparing the post-assessment. It is given at the end of the curriculum.")}</Empty> : <SubmissionsPanel k={k} kind={kind} canRun={canRun} />}
    </div>
  );
}

export function SubmissionsPanel({ k, kind, canRun }: { k: Klass; kind: Assessment["kind"]; canRun?: boolean }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [paper, setPaper] = React.useState<string | null>(null);
  const s = submissionsOf(d, k, kind);
  const a = s.assessment;
  if (!a) return <Empty>{kind === "pre" ? tt("There is no pre-assessment for Grade {g} yet.", { g: k.grade }) : tt("There is no post-assessment for Grade {g} yet.", { g: k.grade })}</Empty>;
  const toggle = () => {
    upUpdate((dd) => { const c = dd.classes.find((x) => x.id === k.id)!; c.openAssessmentId = s.open ? undefined : a.id; });
    notify(s.open ? tt("Assessment closed") : tt("Assessment opened"), s.open ? tt("Answers already sent are kept.") : tt("Students see it on their home page and answer one at a time."));
  };
  const ideas = masteryOf(d, s.results);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-sky-50 p-5 ring-1 ring-sky-200">
        <Ring part={s.total ? s.done / s.total : 0} tone="sky" size={84}><span className="text-[18px]">{s.done}/{s.total}</span></Ring>
        <div className="min-w-[200px] flex-1">
          <h3 className="text-[19px] font-bold text-sky-950">{a.title}</h3>
          <p className="text-[14px] text-sky-950/75">{tt("{n} of {total} students submitted", { n: s.done, total: s.total })}{s.average !== null ? ` · ${tt("{p}% right on average", { p: s.average })}` : ""} · {tt("{n} questions", { n: a.questions.length })}</p>
        </div>
        {s.open && <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[13px] font-semibold text-sky-900"><span className="size-2 animate-pulse rounded-full bg-sky-500" />{tt("Open for students now")}</span>}
        {canRun && a.status === "approved" && <Button variant={s.open ? "secondary" : "primary"} onClick={toggle}>{s.open ? <><Lock />{tt("Close it")}</> : <><Unlock />{tt("Open for students")}</>}</Button>}
      </div>

      {s.waiting.length > 0 && (
        <Panel title={tt("Not submitted yet ({n})", { n: s.waiting.length })} sub={canRun ? tt("They answer on the laptop. If somebody answered on paper, record it here.") : undefined} icon={<ClipboardPen />}>
          <ul className="flex flex-wrap gap-2">
            {s.waiting.map((id) => <li key={id} className="inline-flex items-center gap-2 rounded-full bg-canvas py-1 pe-1.5 ps-1 text-[13.5px]"><Avatar name={lk.student(id)?.name ?? id} size={26} />{lk.student(id)?.name}{canRun && a.status === "approved" && <button onClick={() => setPaper(id)} className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-cb-impact ring-1 ring-line hover:ring-cb-green">{tt("Record")}</button>}</li>)}
          </ul>
        </Panel>
      )}

      {s.results.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
          <Panel title={tt("What they know already")} sub={tt("Ideas to spend more time on come first")} icon={<ClipboardCheck />}>
            <ul className="space-y-3">{ideas.map((r) => <li key={r.concept}><div className="flex justify-between text-[14px]"><span className="font-medium">{tt(r.concept)}</span><span className="tabular">{r.pct}%</span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden><div className="h-full rounded-full bg-sky-500" style={{ width: `${r.pct}%` }} /></div></li>)}</ul>
          </Panel>
          <Panel title={tt("Submissions")} sub={tt("In class list order. Not a grade.")} bodyClass="max-h-[460px] overflow-auto p-0">
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 bg-canvas text-muted"><tr><th className="px-3 py-2 text-start font-medium">{tt("Student")}</th>{a.questions.map((q, i) => <th key={q.id} title={`${q.concept}: ${q.q}`} className="px-1 py-2 text-center font-medium">{i + 1}</th>)}<th className="px-3 py-2 text-end font-medium">{tt("Right")}</th><th className="px-3 py-2 text-end font-medium">{tt("Sent")}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {k.studentIds.map((id) => s.results.find((r) => r.studentId === id)).filter((r) => !!r).map((r) => (
                  <tr key={r.studentId} className={cn(r.date === TODAY && "bg-cb-mint/30")}>
                    <td className="whitespace-nowrap px-3 py-1.5 font-medium">{lk.student(r.studentId)?.name}{r.date === TODAY && <span className="ms-1.5 rounded-full bg-cb-green px-1.5 text-[11px] font-bold text-cb-deep">{tt("new")}</span>}</td>
                    {r.byQuestion.map((ok, i) => <td key={i} className="px-1 py-1.5 text-center">{ok ? <Check className="mx-auto size-4 text-emerald-600" aria-label="right" /> : <X className="mx-auto size-4 text-slate-400" aria-label={tt("not yet")} />}</td>)}
                    <td className="px-3 py-1.5 text-end tabular" title={`${scoreOf(r)}%`}>{r.byQuestion.filter(Boolean).length}/{r.byQuestion.length}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-end text-muted">{fmtDate(r.date, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      )}
      {paper && <PaperDialog a={a} studentId={paper} name={lk.student(paper)?.name ?? ""} onClose={() => setPaper(null)} />}
    </div>
  );
}

function PaperDialog({ a, studentId, name, onClose }: { a: Assessment; studentId: string; name: string; onClose: () => void }) {
  const [picks, setPicks] = React.useState<(number | undefined)[]>(() => a.questions.map(() => undefined));
  const ready = picks.every((p) => p !== undefined);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide title={tt("Record {name}'s answers", { name })} description={tt("Copy the paper sheet. The platform marks it.")}
        footer={<><Button variant="ghost" onClick={onClose}>{tt("Cancel")}</Button><Button disabled={!ready} onClick={() => { let ok = false; upUpdate((d) => { ok = submitAssessment(d, studentId, a.id, picks as number[], TODAY); }); notify(ok ? tt("{name}'s answers are recorded", { name }) : tt("Already submitted"), undefined, ok ? "success" : "warning"); onClose(); }}><Check />{tt("Save answers")}</Button></>}>
        <ol className="space-y-4">
          {a.questions.map((q, i) => (
            <li key={q.id}><p className="text-[14px] font-medium">{i + 1}. {q.q}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">{q.options.map((o, n) => <button key={o} aria-pressed={picks[i] === n} onClick={() => setPicks(picks.map((p, j) => (j === i ? n : p)))} className={cn("rounded-full border px-3 py-1 text-[13px]", picks[i] === n ? "border-cb-deep bg-cb-deep text-white" : "border-line hover:border-cb-green")}>{o}</button>)}</div>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}

/** One line per class: how many submitted. For home pages. */
export function SubmissionsList({ classes, to, kind = "pre" }: { classes: Klass[]; to: (k: Klass) => string; kind?: Assessment["kind"] }) {
  const d = useUpData();
  const lk = useUpLookup();
  return (
    <ul className="space-y-1">
      {classes.map((k) => {
        const s = submissionsOf(d, k, kind);
        return (
          <li key={k.id}><Link to={to(k)} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-canvas">
            <Ring part={s.total ? s.done / s.total : 0} tone="sky" size={42}><span className="text-[11px]">{s.done}</span></Ring>
            <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{tt("Grade {k}", { k: `${k.grade}${k.section}` })} <span className="font-normal text-muted">· {lk.teacher(k.teacherId)?.name}</span></span><span className="block text-[12.5px] text-muted">{s.done === 0 ? tt("Not started") : s.waiting.length ? tt("{n} still to submit", { n: s.waiting.length }) : tt("Everybody submitted")}{s.average !== null ? ` · ${s.average}% right` : ""}</span></span>
            {s.open && s.waiting.length > 0 && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[12px] font-semibold text-sky-900">{tt("Open now")}</span>}
          </Link></li>
        );
      })}
    </ul>
  );
}
