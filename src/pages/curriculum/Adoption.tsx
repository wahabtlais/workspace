/* Curriculum › Where it's used: which schools and cohorts teach which version, and controlled local adaptations.
   One shared curriculum per program; a school or cohort may adapt a single lesson with a reason and the Curriculum Manager's approval. */
import { Link } from "react-router";
import { GitBranch, MapPin, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Workspace } from "@/components/common/Workspace";
import { decideAdaptation } from "@/store/lmsActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { DEMO_TODAY, formatDate } from "@/lib/utils";
import { useCollection, V_TONE } from "./CurriculumPages";

export default function Adoption() {
  const d = useData();
  const L = useLookup();
  const p = usePersona();
  const { c, switcher } = useCollection();
  const owner = p.role === "curriculum";
  const curs = d.curricula.filter((x) => x.collection === c);
  const pending = d.adoptions.flatMap((a) => a.adaptations.filter((x) => x.status === "Requested").map((x) => ({ a, x }))).filter(({ a }) => curs.some((k) => k.id === a.curriculumId));
  const target = (t: { kind: "school" | "cohort"; id: string }) => (t.kind === "school" ? d.schools.find((s) => s.id === t.id)?.name : d.fbCohorts.find((x) => x.id === t.id)?.name ?? d.tfCohorts.find((x) => x.id === t.id)?.name) ?? t.id;
  return (
    <Workspace area="curriculum" title="Where it’s used" description="One shared curriculum per program, never copied per school. See which schools and cohorts teach which version, and any approved local adaptation." meta={switcher}>
      {pending.length > 0 && (
        <Card className="border-amber-200"><CardHeader icon={<GitBranch className="text-amber-600" />} title="Local adaptations waiting for a decision" subtitle="An adaptation changes one lesson for one school or cohort. The shared version stays the same." /><CardBody className="space-y-2">
          {pending.map(({ a, x }) => (
            <div key={x.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-line p-3 text-[13.5px]">
              <div className="min-w-0 flex-1"><p className="font-medium">{target(a.target)} · “{x.lessonTitle}”</p><p className="mt-0.5">{x.change}</p><p className="mt-0.5 text-[12.5px] text-muted">Why: {x.reason} · requested by {L.person(x.requestedBy)}</p></div>
              {owner ? <span className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => decideAdaptation(a.id, x.id, false)}>Decline</Button><Button size="sm" onClick={() => decideAdaptation(a.id, x.id, true)}>Approve for this school</Button></span> : <Badge tone="warning">Waiting for the Curriculum Manager</Badge>}
            </div>
          ))}
        </CardBody></Card>
      )}
      {curs.map((cur) => {
        const ads = d.adoptions.filter((a) => a.curriculumId === cur.id);
        const latest = cur.versions[cur.versions.length - 1];
        return (
          <Card key={cur.id}>
            <CardHeader title={<Link to={`/curriculum/${cur.id}`} className="hover:underline">{cur.title}</Link>} subtitle={cur.audience} action={<span className="flex flex-wrap gap-1">{cur.versions.map((v) => <Badge key={v.id} tone={V_TONE[v.status]}>{v.label}</Badge>)}</span>} />
            <CardBody>
              {ads.length === 0 ? <p className="text-[13px] text-muted">Not in use yet. {latest.label} is {latest.status.replace("_", " ")}{latest.status === "approved" ? " and can be published to a cohort" : ""}.</p> : (
                <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-[13px]">
                  <thead><tr className="text-left text-[12px] text-muted">{["School or cohort", "Version", "Since", "Local adaptations"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
                  <tbody>{ads.map((a) => {
                    const v = cur.versions.find((x) => x.id === a.versionId);
                    const newer = cur.versions.filter((x) => (x.status === "published" || x.status === "approved") && x.createdAt > (v?.createdAt ?? "")).pop();
                    return (
                      <tr key={a.id} className="border-t border-line align-top">
                        <td className="py-2.5 pr-3 font-medium"><span className="flex items-center gap-1.5">{a.target.kind === "school" ? <MapPin className="size-3.5 text-muted" /> : <Users className="size-3.5 text-muted" />}{a.target.kind === "school" ? <Link to={`/school-upskilling/schools/${a.target.id}?tab=curriculum`} className="hover:underline">{target(a.target)}</Link> : target(a.target)}</span></td>
                        <td className="whitespace-nowrap pr-3"><Badge tone={V_TONE[v?.status ?? "draft"]} dot>{v?.label}</Badge>{newer && <span className="ml-1 text-[11.5px] text-amber-700">{newer.label} {newer.status}</span>}</td>
                        <td className="whitespace-nowrap pr-3 text-muted">{a.since > DEMO_TODAY ? `From ${formatDate(a.since)}` : formatDate(a.since, { month: "short", year: "numeric" })}</td>
                        <td className="space-y-1">{a.adaptations.length === 0 ? <span className="text-muted">None: standard lessons</span> : a.adaptations.map((x) => <p key={x.id} className="text-[12.5px]"><Badge tone={x.status === "Approved" ? "success" : x.status === "Declined" ? "neutral" : "warning"}>{x.status}</Badge> <b className="font-medium">{x.lessonTitle}:</b> {x.change}</p>)}</td>
                      </tr>
                    );
                  })}</tbody>
                </table></div>
              )}
            </CardBody>
          </Card>
        );
      })}
      <p className="text-[12.5px] text-muted">When a new version is published, schools and cohorts move to it at a clear point (a new term or cohort), so classes never switch mid-unit. Approved adaptations are reviewed again with each new version.</p>
    </Workspace>
  );
}
