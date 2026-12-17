import * as React from "react";
import { Link, useParams } from "react-router";
import { ChevronLeft, ClipboardCheck, Lightbulb, Sparkles, Users } from "lucide-react";
import { trainerScope, useUpData, useUpLookup } from "../store";
import { STAFF_IDS, TODAY } from "../seed";
import { activePairs } from "../pairs";
import { Empty, PageTitle, Panel, Pill, Seg } from "../ui";
import { ClassLearning, PairBoard } from "./ClassHub";
import { Part } from "../dash";
import { ClassAdviceCards, PairAdviceList } from "./TeacherAI";
import { ClassAssessments } from "./Submissions";
import { tt } from "../i18n";

/* Trainer view of the classes they support: the same class learning view and pair board teachers use, so
   both read and change the same information. Trainers support; teachers stay responsible for their class. */

export function TrainerClasses() {
  const d = useUpData();
  const lk = useUpLookup();
  const scope = React.useMemo(() => trainerScope(d, STAFF_IDS.trainer), [d]);
  const bySchool = [...new Set(scope.classes.map((c) => c.schoolId))];
  return (
    <div>
      <PageTitle title={tt("Classes")} sub={tt("The classes of the teachers you support: where each class is, what pairs understood, and how pairs are set up.")} />
      {bySchool.map((sid) => (
        <section key={sid} className="mb-6">
          <h2 className="mb-2 text-[16px] font-semibold">{lk.school(sid)?.name}</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {scope.classes.filter((c) => c.schoolId === sid).map((c) => {
              const pairs = activePairs(d, c.id);
              const today = d.sessions.find((s) => s.classId === c.id && s.date === TODAY);
              const answers = d.responses.filter((r) => r.classId === c.id && r.sync === "synced");
              const wrong = answers.filter((r) => r.correct === false).length;
              return (
                <Link key={c.id} to={`/trainer/classes/${c.id}`} className="rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-cb-green">
                  <div className="flex items-start justify-between gap-2">
                    <div><h3 className="text-[17px] font-semibold">{tt("Grade {k}", { k: `${c.grade}${c.section}` })}</h3><p className="text-[13px] text-muted">{lk.teacher(c.teacherId)?.name} · {tt("{n} students", { n: c.studentIds.length })}</p></div>
                    {today && <Pill tone="mint">{tt("Today")}</Pill>}
                  </div>
                  <p className="mt-2 text-[13px]">{pairs.length ? tt("{n} pairs", { n: pairs.length }) : <span className="text-amber-800">{tt("No pairs set up yet")}</span>}{answers.length ? <span className="text-muted"> · {answers.length} answers{wrong ? `, ${wrong} incorrect` : ""}</span> : null}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {!scope.classes.length && <Empty>{tt("No classes in your schools yet.")}</Empty>}
    </div>
  );
}

export function TrainerClass() {
  const { classId = "" } = useParams();
  const d = useUpData();
  const lk = useUpLookup();
  const [view, setView] = React.useState<"learning" | "pairs" | "assessments">(() => (new URLSearchParams(window.location.search).get("view") as "pairs" | null) ?? "learning");
  const scope = React.useMemo(() => trainerScope(d, STAFF_IDS.trainer), [d]);
  const k = scope.classes.find((c) => c.id === classId);
  if (!k) return <Empty>{tt("This class is not in the schools you support.")}</Empty>;
  return (
    <div>
      <Link to="/trainer/classes" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4 rtl:rotate-180" />{tt("Classes")}</Link>
      <PageTitle kicker={lk.school(k.schoolId)?.name} title={tt("Grade {k}", { k: `${k.grade}${k.section}` })} sub={`${lk.teacher(k.teacherId)?.name} · ${tt("{n} students", { n: k.studentIds.length })} · ${tt(k.day)} ${k.time}`} />
      <Seg className="mb-5" value={view} onChange={setView} options={[{ value: "learning", label: <span className="inline-flex items-center gap-1.5"><Lightbulb className="size-4" />{tt("Learning")}</span> }, { value: "pairs", label: <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{tt("Pairs")}</span> }, { value: "assessments", label: <span className="inline-flex items-center gap-1.5"><ClipboardCheck className="size-4" />{tt("Assessments")}</span> }]} />
      {view === "assessments" ? <ClassAssessments k={k} /> : view === "learning" ? <><Part title={<span className="inline-flex items-center gap-2"><Sparkles className="size-5 text-ai-600" />{tt("Suggestions for this class")}</span>} sub={tt("Simulated AI: built from pairs' answers, progress and submissions by fixed rules.")}><ClassAdviceCards k={k} base="/trainer" /></Part><ClassLearning k={k} base="/trainer" /></> : view === "pairs" ? <div className="space-y-5"><PairAdviceList k={k} base="/trainer" /><Panel title={tt("Pairs")} sub={tt("Changes here are the same as the teacher's: work already done stays with the pair that did it.")} icon={<Users />}><PairBoard k={k} base="/trainer" /></Panel></div> : null}
    </div>
  );
}
