/* Leadership oversight view of a Teaching Fellow.
   Shown to staff who can see School Upskilling but do not hold the learner-PII grant (co-founders, M&E, Operations…).
   Field boundaries follow the data classes:
   - standard (oversight): name, cohort, stage, school assignment, classes, certification status, criteria met / not met,
     lesson completion, readiness, open issues, classroom observation summary;
   - learner-PII (program team only): baseline and post-assessment scores, exact training attendance, email,
     personal background, application details and coaching visit notes. */
import { Link } from "react-router";
import { Award, CheckCircle2, Circle, Eye, Lock, School as SchoolIcon, XCircle } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { useData, useLookup } from "@/store/hooks";
import { certificationCriteria, isEligible } from "@/lib/certification";
import { attendeeRate, TF_ATTENDANCE_THRESHOLD } from "@/lib/metrics";
import { cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { StatusPill } from "@/pages/exec/ui";
import { AskOwnerButton } from "@/pages/exec/AskOwner";

const LIFE = ["Applied", "Screening", "Interview", "Offer", "Onboarding", "In training", "Certified", "Deployed"];
const LESSONS = 12;

/** Readiness in plain words, from criteria and stage (no scores). */
export function tfReadiness(stage: string, crit: ReturnType<typeof certificationCriteria>) {
  if (stage === "Deployed") return { label: "Deployed and teaching", tone: "success" as const };
  if (stage === "Certified") return { label: "Certified, ready to deploy", tone: "success" as const };
  if (stage === "Alumni") return { label: "Alumni", tone: "neutral" as const };
  if (stage !== "In training") return { label: "In recruitment or onboarding", tone: "neutral" as const };
  if (isEligible(crit)) return { label: "Ready for certification", tone: "success" as const };
  if (crit.some((c) => c.met === false)) return { label: "Needs support to certify", tone: "danger" as const };
  return { label: "On track, criteria still open", tone: "info" as const };
}

export function TFOversight({ id }: { id: string }) {
  const d = useData();
  const L = useLookup();
  const tf = d.tfs.find((t) => t.id === id);
  if (!tf) return <Workspace area="su" title="Teaching Fellow not found"><p>Unknown record.</p></Workspace>;
  const cohort = d.tfCohorts.find((c) => c.id === tf.cohortId);
  const crit = certificationCriteria(d, tf);
  const ready = tfReadiness(tf.stage, crit);
  const school = tf.schoolId ? d.schools.find((s) => s.id === tf.schoolId) : undefined;
  const classes = d.classes.filter((c) => c.teacherId === tf.id);
  const lessons = d.progress.find((x) => x.learnerId === tf.id)?.completedLessonIds.length;
  const regs = d.registers.filter((r) => r.kind === "tf" && r.attendeeIds.includes(tf.id));
  const attOk = regs.length ? attendeeRate(regs, tf.id) >= TF_ATTENDANCE_THRESHOLD : undefined;
  const obs = d.visits.filter((v) => v.tfId === tf.id && v.score !== undefined).sort((a, b) => b.date.localeCompare(a.date));
  const avg = obs.length ? Math.round((obs.reduce((a, v) => a + v.score!, 0) / obs.length) * 10) / 10 : undefined;
  const trend = obs.length >= 2 ? Math.round((obs[0].score! - obs[obs.length - 1].score!) * 10) / 10 : undefined;
  const followUps = d.followUps.filter((f) => f.tfId === tf.id && f.status !== "Done");
  const stageIdx = LIFE.indexOf(tf.stage === "Alumni" ? "Deployed" : tf.stage);
  const issues = [
    ...(attOk === false ? [`Training attendance is below the ${TF_ATTENDANCE_THRESHOLD}% certification threshold`] : []),
    ...crit.filter((c) => c.met === false && c.key !== "att").map((c) => `Certification criterion not met: ${c.label.replace(/ ≥.*/, "")}`),
    ...(avg !== undefined && avg < 3 ? [`Classroom observation average ${avg} is below the 3.0 target`] : []),
    ...followUps.map((f) => `${f.title} (${L.person(f.ownerId)}, due ${relativeDay(f.due)}${f.due < DEMO_TODAY ? ", overdue" : ""})`),
  ];
  const owner = tf.stage === "In training" ? (cohort?.trainerIds[0] ?? "s-maya") : "s-maya";
  return (
    <Workspace area="su" hideSubnav title={tf.name} description={`Teaching Fellow · ${cohort?.name ?? ""} · School Upskilling`}
      crumbs={[{ label: "School Upskilling", to: "/school-upskilling" }, { label: "Teaching Fellows", to: "/school-upskilling/teaching-fellows/directory" }, { label: tf.name }]}
      meta={<><StatusPill status={tf.stage === "Deployed" || tf.stage === "Certified" ? "Done" : tf.stage === "In training" ? "In progress" : "Not started"} label={tf.stage} /><Badge tone={ready.tone}>{ready.label}</Badge><Badge tone="outline"><Eye className="size-3" /> Leadership view</Badge></>}
      actions={<AskOwnerButton topic={`Teaching Fellow: ${tf.name}`} ownerId={owner} link={`/school-upskilling/teaching-fellows/${tf.id}`} question={`Could you share how ${tf.name.split(" ")[0]} is doing and whether any support is needed?`} label={`Ask ${L.person(owner).split(" ")[0]} for an update`} />}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4"><p className="text-[12.5px] text-muted">Current assignment</p>{school ? <Link to={`/school-upskilling/schools/${school.id}?tab=tfs`} className="mt-1 flex items-center gap-1.5 text-[16px] font-semibold hover:underline"><SchoolIcon className="size-4 text-muted" />{school.name}</Link> : <p className="mt-1 text-[16px] font-semibold">{tf.stage === "In training" ? "In training" : "Not assigned yet"}</p>}<p className="mt-0.5 text-[12px] text-muted">{classes.length ? `${classes.length} class${classes.length > 1 ? "es" : ""} · ${classes.reduce((a, c) => a + c.pupilIds.length, 0)} pupils` : "No classes yet"}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-muted">Certification</p><p className="mt-1 flex items-center gap-1.5 text-[16px] font-semibold"><Award className="size-4 text-muted" />{tf.certifiedAt ? "Certified" : isEligible(crit) ? "Eligible" : "Not yet"}</p><p className="mt-0.5 text-[12px] text-muted">{tf.certifiedAt ? `On ${formatDate(tf.certifiedAt, { day: "numeric", month: "short", year: "numeric" })}` : `${crit.filter((c) => c.met === true).length} of ${crit.length} criteria met`}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-muted">Training completion</p><p className="mt-1 text-[16px] font-semibold">{tf.certifiedAt ? "Completed" : lessons !== undefined ? `${lessons} of ${LESSONS} lessons` : "Not started"}</p>{!tf.certifiedAt && lessons !== undefined && <Progress value={(lessons / LESSONS) * 100} className="mt-2" />}<p className="mt-1 text-[12px] text-muted">{attOk === undefined ? "No training sessions recorded" : attOk ? "Attendance meets the threshold" : "Attendance below the threshold"}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-muted">Classroom performance</p><p className="mt-1 text-[16px] font-semibold">{avg !== undefined ? `${avg} / 4 average` : "Not observed yet"}</p><p className="mt-0.5 text-[12px] text-muted">{obs.length ? `${obs.length} observation${obs.length > 1 ? "s" : ""} · latest ${obs[0].score} on ${formatDate(obs[0].date)}${trend ? ` · ${trend > 0 ? "up" : "down"} ${Math.abs(trend)} since first` : ""}` : "Target 3.0"}</p></Card>
      </div>
      <Card><CardHeader title="Lifecycle" /><CardBody><ol className="flex flex-wrap gap-1.5">{LIFE.map((s, i) => <li key={s} className={cn("rounded-full px-3 py-1 text-[12px] font-medium", i < stageIdx ? "bg-su-50 text-su" : i === stageIdx ? "bg-su text-white" : "bg-slate-100 text-subtle")}>{s}</li>)}</ol></CardBody></Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader icon={<Award />} title="Certification criteria" subtitle="Met or not met; the underlying scores stay with the program team" /><CardBody>
          <ul className="divide-y divide-line">{crit.map((c) => <li key={c.key} className="flex items-center gap-3 py-2.5">{c.met === true ? <CheckCircle2 className="size-5 text-emerald-600" /> : c.met === false ? <XCircle className="size-5 text-red-600" /> : <Circle className="size-5 text-line-strong" />}<span className="flex-1 text-[14px]">{c.label}</span><span className={cn("text-[13px]", c.met === false ? "font-medium text-red-700" : "text-muted")}>{c.met === true ? "Met" : c.met === false ? "Not met" : "Pending"}</span></li>)}</ul>
        </CardBody></Card>
        <Card className={cn(issues.length && "border-amber-200")}><CardHeader title="Issues and support needs" subtitle={issues.length ? `${issues.length} to follow` : "Nothing open"} /><CardBody>
          {issues.length ? <ul className="space-y-1.5 text-[13.5px]">{issues.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" />{x}</li>)}</ul> : <p className="text-[13.5px] text-muted">No open issues, follow-ups or unmet criteria.</p>}
        </CardBody></Card>
      </div>
      {obs.length > 0 && (
        <Card><CardHeader title="Observation summary" subtitle="Scores on the 1–4 classroom rubric; coaching notes stay with the Project Officer and trainer" /><CardBody>
          <ul className="flex flex-wrap gap-2">{obs.map((v) => <li key={v.id} className="rounded-lg border border-line px-3 py-2 text-[13px]"><span className="font-medium tabular">{v.score} / 4</span><span className="block text-[12px] text-muted">{formatDate(v.date)} · {L.schools.get(v.schoolId)?.name.split(" ")[0]} · {L.person(v.officerId)}</span></li>)}</ul>
        </CardBody></Card>
      )}
      <Card className="flex items-start gap-3 bg-canvas/60 p-4 text-[13px]">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted" />
        <div><p className="font-medium">Kept with the program team</p><p className="mt-0.5 text-muted">Individual assessment scores (baseline and post-training), exact training attendance, contact details, personal background and application details, and coaching notes. Visible to the School Upskilling Project Manager and trainers, who hold the learner-data permission. Ask {L.person(owner).split(" ")[0]} if you need more detail.</p></div>
      </Card>
    </Workspace>
  );
}
