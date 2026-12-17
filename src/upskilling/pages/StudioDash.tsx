import { Link } from "react-router";
import { BookOpen, ClipboardCheck, Languages, MessageSquare, Plus, Rocket, Send, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { masteryOf, resultsOf } from "../assessments";
import { Band, MoreLink, Part, Ring, Stat, Stats } from "../dash";
import { MethodBadge, methodsOf } from "../methods";
import { newId, notify, upUpdate, useUpData } from "../store";
import type { Assessment, Stage, StrategyKey, UpData } from "../types";
import { pendingVersion } from "./Studio";
import { tt } from "../i18n";

/* What the Curriculum Manager needs when she opens the platform: where every lesson is, what is waiting for her, how
   the curricula are covered by assessments, and what classrooms say. Everything is counted from the records. */

const stagesOf = (d: UpData): Stage[] => [d.stage, ...d.otherStages];
const lessonsOf = (d: UpData, st: Stage) => d.lessons.filter((l) => l.stageId === st.id);
const gradesOf = (st: Stage) => (st.grades.length ? st.grades : []);
const same = (a: string, b: string) => { const x = a.toLowerCase().replace(/[^a-z]/g, ""), y = b.toLowerCase().replace(/[^a-z]/g, ""); return !!x && !!y && (x.slice(0, 5) === y.slice(0, 5) || x.includes(y) || y.includes(x)); };

/** The ideas a curriculum's lessons teach, and which of them an assessment asks about. */
export function coverage(d: UpData, a: Assessment | undefined, st: Stage) {
  const ideas = [...new Set(lessonsOf(d, st).flatMap((l) => l.concepts))];
  const tested = [...new Set((a?.questions ?? []).map((q) => q.concept).filter(Boolean))];
  return { ideas, tested, missing: ideas.filter((i) => !tested.some((t) => same(i, t))) };
}
export const assessmentOf = (d: UpData, st: Stage, grade: number, kind: Assessment["kind"]) =>
  d.assessments.find((a) => a.stageId === st.id && a.kind === kind && a.grade === grade) ?? d.assessments.find((a) => a.stageId === st.id && a.kind === kind && a.grade === undefined);

/** Makes a draft assessment for one grade. A post-assessment starts from the same grade's pre-assessment, so the two
    can be compared; a pre-assessment starts empty: the questions are written by the Curriculum Manager. */
export function addAssessment(d: UpData, st: Stage, grade: number, kind: Assessment["kind"], id: string): Assessment {
  const pre = kind === "post" ? d.assessments.find((a) => a.stageId === st.id && a.kind === "pre" && a.grade === grade) : undefined;
  const a: Assessment = { id, title: `${st.title.split(":")[0]} · Grade ${grade} ${kind}-assessment`, kind, stageId: st.id, grade, status: "draft", questions: (pre?.questions ?? []).map((q) => ({ ...q, id: newId("q") })) };
  d.assessments.push(a);
  return a;
}

export function createAssessment(st: Stage, grade: number, kind: Assessment["kind"]): string {
  const id = newId("as");
  upUpdate((d) => { addAssessment(d, st, grade, kind, id); });
  notify(kind === "pre" ? tt("Grade {g} pre-assessment created", { g: grade }) : tt("Grade {g} post-assessment created", { g: grade }), kind === "post" ? tt("It starts with the pre-assessment's questions, so the two can be compared.") : tt("Add the questions, then approve it."));
  return id;
}

/** One card per curriculum and grade: its pre- and post-assessment, and what they cover. */
export function CurriculumAssessments({ open }: { open: (assessmentId: string) => void }) {
  const d = useUpData();
  return (
    <div className="space-y-6">
      {stagesOf(d).filter((st) => gradesOf(st).length).map((st) => (
        <section key={st.id}>
          <div className="mb-2.5 flex items-end gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-sky-600 text-white"><ClipboardCheck className="size-5" /></span><div><h2 className="text-[18px] font-bold leading-tight">{st.title}</h2><p className="text-[13px] text-muted">{lessonsOf(d, st).length} lessons · one pre- and one post-assessment for each grade</p></div></div>
          <div className="grid gap-3 md:grid-cols-2">
            {gradesOf(st).map((g) => (
              <div key={g} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <p className="text-[16px] font-bold">{tt("Grade {k}", { k: g })}</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {(["pre", "post"] as const).map((kind) => {
                    const a = assessmentOf(d, st, g, kind);
                    const cov = coverage(d, a, st);
                    const res = a ? d.results.filter((r) => r.assessmentId === a.id).length : 0;
                    return (
                      <div key={kind} className={cn("flex flex-col rounded-xl p-3 ring-1", !a ? "bg-slate-50 ring-slate-200" : a.status === "approved" ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200")}>
                        <p className="flex items-center justify-between text-[13.5px] font-semibold">{kind === "pre" ? tt("Pre-assessment") : tt("Post-assessment")}<span className={cn("rounded-full px-2 py-0.5 text-[11.5px]", !a ? "bg-slate-200 text-slate-800" : a.status === "approved" ? "bg-emerald-600 text-white" : "bg-amber-400 text-amber-950")}>{!a ? tt("Missing") : a.status === "approved" ? tt("Approved") : tt("Draft")}</span></p>
                        {a ? <>
                          <p className="mt-1 text-[12.5px] text-muted">{tt("{n} questions · {m} answered", { n: a.questions.length, m: res })}</p>
                          <p className="mt-1.5 text-[12px]">{cov.tested.length === 1 ? tt("Tests 1 idea") : tt("Tests {n} ideas", { n: cov.tested.length })}{cov.missing.length ? <span className="text-amber-900"> · {tt("not tested: {ideas}", { ideas: cov.missing.slice(0, 3).map((x) => tt(x)).join(", ") })}{cov.missing.length > 3 ? "…" : ""}</span> : <span className="text-emerald-800"> · {tt("covers every lesson idea")}</span>}</p>
                          <Button size="sm" variant="secondary" className="mt-2.5 self-start" onClick={() => open(a.id)}>{a.status === "approved" ? tt("Open") : tt("Edit")}</Button>
                        </> : <>
                          <p className="mt-1 text-[12.5px] text-muted">{kind === "post" ? tt("Starts from the pre-assessment's questions.") : tt("Write it from this grade's lesson ideas.")}</p>
                          <Button size="sm" className="mt-2.5 self-start" onClick={() => open(createAssessment(st, g, kind))}><Plus />{tt("Create")}</Button>
                        </>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The top of the Curriculum Manager's home page. */
export function StudioDashTop() {
  const d = useUpData();
  const st1 = lessonsOf(d, d.stage);
  const published = st1.filter((l) => l.releases?.length).length;
  const review = d.lessons.filter((l) => ["in_review", "approved"].includes(pendingVersion(l)?.status ?? ""));
  const newFb = d.lessonFeedback.filter((f) => f.status === "new");
  const tr = d.lessons.flatMap((l) => (["ar", "fr"] as const).filter((x) => l.translations[x] === "ai_draft" || l.translations[x] === "in_review"));
  const slots = stagesOf(d).flatMap((st) => gradesOf(st).flatMap((g) => (["pre", "post"] as const).map((k) => assessmentOf(d, st, g, k))));
  const ready = slots.filter((a) => a?.status === "approved").length;
  // What the pre-assessment says the classes need, across every class: ideas to give more time in the lessons.
  const preIds = new Set(d.assessments.filter((a) => a.kind === "pre" && a.stageId === d.stage.id).map((a) => a.id));
  const results = resultsOf(d, "pre", d.classes.flatMap((c) => c.studentIds)).filter((r) => preIds.has(r.assessmentId));
  const weak = masteryOf(d, results).slice(0, 3);
  const methods = (["live", "primm", "pair"] as StrategyKey[]).map((m) => ({ m, n: st1.filter((l) => methodsOf(l).some((x) => x.key === m)).length }));
  return (
    <>
      <Band kicker={tt("Curriculum Manager")} title={tt("Good morning, Yasmin")}
        sub={`${tt("{n} of {total} Stage 1 lessons are published.", { n: published, total: st1.length })} ${review.length ? tt("{n} waiting for review or publishing.", { n: review.length }) : tt("Nothing waiting for review.")}`}
        side={<div className="flex gap-5">
          <div className="flex flex-col items-center gap-1.5 text-center"><Ring part={st1.length ? published / st1.length : 0} onDark size={76}><span className="text-[15px] text-white">{published}/{st1.length}</span></Ring><span className="text-[12px] text-white/75">{tt("Lessons published")}</span></div>
          <div className="flex flex-col items-center gap-1.5 text-center"><Ring part={slots.length ? ready / slots.length : 0} onDark size={76}><span className="text-[15px] text-white">{ready}/{slots.length}</span></Ring><span className="text-[12px] text-white/75">{tt("Assessments ready")}</span></div>
        </div>}>
        <Button asChild className="bg-cb-green text-cb-deep hover:bg-cb-green/90"><Link to="/studio/new"><Plus />{tt("Create a lesson")}</Link></Button>
        <Button asChild variant="secondary"><Link to="/studio/assign"><Send />{tt("Assign lessons")}</Link></Button>
        <Button asChild variant="secondary"><Link to="/studio/assessments?tab=curricula"><ClipboardCheck />{tt("Assessments")}</Link></Button>
      </Band>
      <Stats>
        <Stat icon={<Rocket />} tone="green" label={tt("To review or publish")} value={review.length} sub={review.slice(0, 2).map((l) => l.title).join(", ") || tt("All up to date")} to={review[0] ? `/studio/lessons/${review[0].id}?step=review` : undefined} />
        <Stat icon={<MessageSquare />} tone="orange" label={tt("From classrooms")} value={newFb.length} sub={tt("new notes from teachers and trainers")} to="/studio/insights" />
        <Stat icon={<ClipboardCheck />} tone="sky" label={tt("Assessments approved")} value={`${ready}/${slots.length}`} part={slots.length ? ready / slots.length : 0} sub={tt("pre and post, for each grade")} to="/studio/assessments?tab=curricula" />
        <Stat icon={<Languages />} tone="violet" label={tt("Translations to check")} value={tr.length} sub={tt("Arabic and French drafts")} to="/studio/translations" />
      </Stats>
      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <Part title={tt("Curricula")} action={<MoreLink to="/studio/assessments?tab=curricula">{tt("Assessments by grade")}</MoreLink>}>
          <div className="space-y-2.5">
            {stagesOf(d).map((st) => { const ls = lessonsOf(d, st); const pub = ls.filter((l) => l.releases?.length).length; return (
              <div key={st.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"><BookOpen className="size-5" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-[14.5px] font-bold">{st.title}</p><p className="text-[12.5px] text-muted">{st.grades.length ? tt("Grades {g}", { g: st.grades.join(" & ") }) : tt("Any grade")} · {tt("{n}/{total} published", { n: pub, total: ls.length })} · {d.curriculumAssignments.filter((a) => a.stageId === st.id).reduce((n, a) => n + a.classIds.length, 0)} {tt("classes")}</p></div>
                <span className="flex gap-1">{gradesOf(st).map((g) => (["pre", "post"] as const).map((k) => { const a = assessmentOf(d, st, g, k); return <span key={`${g}${k}`} title={`${tt("Grade {k}", { k: g })} · ${k === "pre" ? tt("Pre-assessment") : tt("Post-assessment")}: ${!a ? tt("Missing") : a.status === "approved" ? tt("Approved") : tt("Draft")}`} className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", !a ? "bg-slate-100 text-slate-500" : a.status === "approved" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900")}>{g}·{k === "pre" ? tt("pre") : tt("post")}</span>; }))}</span>
              </div>
            ); })}
          </div>
        </Part>
        <Part title={tt("What classrooms tell you")}>
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-200">
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-sky-950"><Users className="size-4" />{tt("Ideas students knew least before Stage 1")}</p>
              {weak.length ? <ul className="mt-2 space-y-1.5">{weak.map((r) => <li key={r.concept} className="flex items-center gap-2 text-[13.5px]"><span className="w-28 font-medium">{tt(r.concept)}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-sky-500" style={{ width: `${r.pct}%` }} /></span><span className="w-10 text-end tabular">{r.pct}%</span></li>)}</ul> : <p className="mt-1 text-[13px] text-muted">{tt("No pre-assessment answers yet.")}</p>}
              <p className="mt-2 text-[12px] text-sky-950/70">{tt("From {n} students' pre-assessments. Give these ideas more time in the lessons that teach them.", { n: results.length })}</p>
            </div>
            <div className="rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-200">
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-violet-950"><Sparkles className="size-4" />{tt("Our teaching methods in Stage 1")}</p>
              <ul className="mt-2 flex flex-wrap gap-2">{methods.map(({ m, n }) => <li key={m} className="flex items-center gap-1.5 text-[13px]"><MethodBadge m={m} size="sm" /><b>{n}</b>/{st1.length} {tt("lessons")}</li>)}</ul>
              <p className="mt-2 text-[12px] text-violet-950/70">{tt("Every lesson shows its methods to teachers and students. Choose them per activity in the Lesson Studio.")}</p>
            </div>
          </div>
        </Part>
      </div>
    </>
  );
}

