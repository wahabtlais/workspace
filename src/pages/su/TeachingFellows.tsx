import { Link, useNavigate, useParams } from "react-router";
import type { TeachingFellow, TFStage } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Board } from "@/components/data/Board";
import { DataTable } from "@/components/data/DataTable";
import { useDemo } from "@/store/demoStore";
import { toast } from "@/store/uiStore";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { TFOversight, tfReadiness } from "./TFOversight";
import { certificationCriteria } from "@/lib/certification";
import { formatDate } from "@/lib/utils";
import TFProfile from "./TFProfile";
import { Certification, Deployment, Training } from "./TFTabs";

const REC: TFStage[] = ["Applied", "Screening", "Interview", "Offer", "Onboarding"];
const TABS = ["recruitment", "onboarding", "training", "certification", "deployment", "directory"] as const;

export default function TeachingFellows() {
  const { sub } = useParams();
  const navigate = useNavigate();
  // Individual training records are learner-PII: without that grant, staff get the leadership oversight view.
  const detail = usePersona().grants.includes("learner-PII");
  if (sub?.startsWith("tf-")) return detail ? <TFProfile id={sub} /> : <TFOversight id={sub} />;
  const tab = (TABS as readonly string[]).includes(sub ?? "") ? sub! : detail ? "recruitment" : "directory";
  return (
    <Workspace area="su" title="Teaching Fellows" description={detail ? "Recruitment → onboarding → training → certification → deployment → ongoing support, in one place." : "Every Teaching Fellow, where they are assigned and how close they are to certification. Individual assessment scores and personal details stay with the program team."}>
      <Tabs value={tab} onValueChange={(v) => navigate(`/school-upskilling/teaching-fellows/${v}`)}>
        <TabsList>{TABS.map((t) => <TabsTrigger key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</TabsTrigger>)}</TabsList>
        <TabsContent value="recruitment" className="mt-4">{detail ? <Recruitment /> : <RecruitmentSummary />}</TabsContent>
        <TabsContent value="onboarding" className="mt-4">{detail ? <Onboarding /> : <OnboardingSummary />}</TabsContent>
        <TabsContent value="training" className="mt-4"><Training detail={detail} /></TabsContent>
        <TabsContent value="certification" className="mt-4"><Certification detail={detail} /></TabsContent>
        <TabsContent value="deployment" className="mt-4"><Deployment /></TabsContent>
        <TabsContent value="directory" className="mt-4"><Directory detail={detail} /></TabsContent>
      </Tabs>
    </Workspace>
  );
}

function Recruitment() {
  const d = useData();
  const update = useDemo((s) => s.update);
  const items = d.tfs.filter((t) => REC.includes(t.stage));
  return (
    <>
      <p className="mb-3 text-[13px] text-muted">TF Cohort 2027–28 · drag a card to move an applicant. The application form and scoring rubric come from the Assessment Hub.</p>
      <Board columns={REC} items={items} getColumn={(t) => t.stage}
        onMove={(t, to) => { update((x) => { const r = x.tfs.find((y) => y.id === t.id); if (r) r.stage = to as TFStage; }); toast({ tone: "success", title: `${t.name} moved to ${to}` }); }}
        renderCard={(t) => (
          <Link to={`/school-upskilling/teaching-fellows/${t.id}`} className="block">
            <p className="font-medium">{t.name}</p>
            <p className="text-[12px] text-muted">{t.background}</p>
            <p className="mt-1.5 text-[11px] text-subtle">Applied {formatDate(t.appliedAt)}</p>
          </Link>
        )} />
    </>
  );
}

function Onboarding() {
  const d = useData();
  const L = useLookup();
  const update = useDemo((s) => s.update);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {d.onboarding.map((o) => {
        const done = o.steps.filter((s) => s.done).length;
        return (
          <Card key={o.id}>
            <CardHeader title={o.personName} subtitle={`${o.kind} · starts ${formatDate(o.startDate, { day: "numeric", month: "short", year: "numeric" })}`} action={<Badge tone={done === o.steps.length ? "success" : "info"}>{done}/{o.steps.length}</Badge>} />
            <CardBody>
              <Progress value={(done / o.steps.length) * 100} className="mb-3" />
              <ul className="space-y-1">
                {o.steps.map((s, i) => (
                  <li key={s.label}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-canvas">
                      <input type="checkbox" checked={s.done} className="size-4 accent-brand-600" onChange={() => update((x) => { const st = x.onboarding.find((y) => y.id === o.id)!.steps[i]; st.done = !st.done; })} />
                      <span className="flex-1 text-[14px]">{s.label}</span><span className="text-[12px] text-muted">{L.person(s.owner)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}

function RecruitmentSummary() {
  const d = useData();
  const items = d.tfs.filter((t) => REC.includes(t.stage));
  return (
    <Card><CardHeader title="Recruitment for the next cohort" subtitle="Candidates at each stage (counts only; applications stay with the program team)" /><CardBody>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{REC.map((st) => <div key={st} className="rounded-lg bg-canvas p-3 text-center"><p className="text-[20px] font-semibold tabular">{items.filter((t) => t.stage === st).length}</p><p className="text-[12px] text-muted">{st}</p></div>)}</div>
    </CardBody></Card>
  );
}

function OnboardingSummary() {
  const d = useData();
  const steps = d.onboarding.flatMap((o) => o.steps);
  return (
    <Card><CardHeader title="Onboarding" subtitle="Progress across everyone currently onboarding (personnel details stay with Operations & HR)" /><CardBody>
      <p className="text-[14px]"><span className="text-[22px] font-semibold tabular">{d.onboarding.length}</span> people onboarding · {steps.filter((s) => s.done).length} of {steps.length} steps done</p>
      <Progress value={steps.length ? (steps.filter((s) => s.done).length / steps.length) * 100 : 0} className="mt-2" />
    </CardBody></Card>
  );
}

function Directory({ detail }: { detail: boolean }) {
  const d = useData();
  const L = useLookup();
  return (
    <DataTable rows={detail ? d.tfs : d.tfs.filter((t) => !REC.includes(t.stage))} search={(t) => `${t.name} ${detail ? t.background : ""}`} rowLink={(t) => `/school-upskilling/teaching-fellows/${t.id}`}
      filters={[{ key: "stage", label: "Stage", options: ["Applied", "Screening", "Interview", "Offer", "Onboarding", "In training", "Certified", "Deployed", "Alumni"], get: (t) => t.stage }, { key: "c", label: "Cohort", options: d.tfCohorts.map((c) => c.name), get: (t) => d.tfCohorts.find((c) => c.id === t.cohortId)!.name }]}
      columns={[
        { key: "n", header: "Name", sort: (t) => t.name, cell: (t) => <span className="font-medium">{t.name}</span> },
        { key: "s", header: "Stage", sort: (t) => t.stage, cell: (t) => <StatusBadge status={t.stage} /> },
        { key: "c", header: "Cohort", cell: (t) => <span className="text-muted">{d.tfCohorts.find((c) => c.id === t.cohortId)?.name}</span>, hideOnMobile: true },
        ...(detail ? [{ key: "b", header: "Background", cell: (t: TeachingFellow) => <span className="text-muted">{t.background}</span>, hideOnMobile: true }] : [
          { key: "cert", header: "Certification", cell: (t: TeachingFellow) => (t.certifiedAt ? <span>Certified {formatDate(t.certifiedAt, { month: "short", year: "numeric" })}</span> : <span className="text-muted">Not yet</span>) },
          { key: "r", header: "Readiness", cell: (t: TeachingFellow) => { const r = tfReadiness(t.stage, certificationCriteria(d, t)); return <Badge tone={r.tone}>{r.label}</Badge>; } },
        ]),
        { key: "sch", header: "School", cell: (t) => (t.schoolId ? <Link to={`/school-upskilling/schools/${t.schoolId}?tab=tfs`} className="hover:underline">{L.schools.get(t.schoolId)?.name}</Link> : "—") },
      ]} />
  );
}
