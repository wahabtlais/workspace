import { Link } from "react-router";
import { ArrowRight, BarChart3, BriefcaseBusiness, ClipboardCheck, FileText, FolderKanban, School, ShieldAlert, Target, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Workspace } from "@/components/common/Workspace";
import { AIMenu } from "@/components/shell/AskPanel";
import { useData, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { formatDate } from "@/lib/utils";
import { departmentCapacity, indicatorHealth, priorityProgress, projectState, rankDecisions, riskOpen, riskScore, schoolSummaries } from "@/lib/exec";
import { cn } from "@/lib/utils";

/** The Executive area at a glance: one card per leadership area, each with its live headline. */
export function ExecOverview() {
  const d = useData();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const pending = rankDecisions(d.decisions);
  const risks = d.risks.filter(riskOpen);
  const pri = d.priorities.map((p) => priorityProgress(p, inds));
  const proj = d.orgProjects.map((p) => projectState(p, d));
  const schools = schoolSummaries(d).filter((s) => s.s.status === "Active");
  const teams = departmentCapacity(d);
  const next = d.meetings.filter((m) => m.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date))[0];
  const reports = d.reports.filter((r) => r.status === "Under review" || r.status === "Draft");
  const cards = [
    { to: "/executive/decisions", icon: ClipboardCheck, title: "Decisions", head: `${pending.length} waiting`, sub: pending[0] ? `Most urgent: ${pending[0].title}` : "Nothing waiting", alert: pending.length > 0 },
    { to: "/executive/programs", icon: BarChart3, title: "Programs & impact", head: `${inds.filter((i) => indicatorHealth(i) !== "on").length} of ${inds.length} indicators below target`, sub: "School Upskilling and Future Builders side by side" },
    { to: "/school-upskilling/schools", icon: School, title: "Schools", head: `${schools.filter((s) => s.alerts.length || s.risks.length).length} of ${schools.length} active schools with an alert`, sub: `${d.schools.filter((s) => s.status === "Onboarding").length} schools onboarding`, alert: schools.some((s) => s.health === "off") },
    { to: "/executive/priorities", icon: Target, title: "Strategic priorities", head: `${pri.filter((p) => p.health === "on").length} of ${pri.length} objectives on track`, sub: "Progress from linked indicators", alert: pri.some((p) => p.health === "off") },
    { to: "/executive/teams", icon: BriefcaseBusiness, title: "Teams & workload", head: `${teams.filter((t) => t.concern).length} teams may need support`, sub: "Open work counted from platform records" },
    { to: "/executive/projects", icon: FolderKanban, title: "Projects & milestones", head: `${proj.filter((p) => p.health === "At risk" || p.health === "Delayed").length} of ${proj.length} projects need attention`, sub: "Leadership project portfolio" },
    { to: "/executive/risks", icon: ShieldAlert, title: "Risks & issues", head: `${risks.length} open · ${risks.filter((r) => riskScore(r) >= 10).length} high or critical`, sub: `${risks.filter((r) => r.status === "Escalated").length} escalated`, alert: risks.some((r) => riskScore(r) >= 12) },
    { to: "/executive/meetings", icon: Users, title: "Meetings", head: next ? `Next: ${next.title}` : "No meeting planned", sub: next ? `${formatDate(next.date, { weekday: "long", day: "numeric", month: "long" })} · ${next.agenda.length ? `${next.agenda.length} agenda items` : "agenda not ready"}` : "" },
    { to: "/executive/reports", icon: FileText, title: "Reports", head: `${reports.length} in progress`, sub: `${d.reports.filter((r) => r.status === "Under review").length} under review` },
  ];
  return (
    <Workspace area="executive" title="Executive" description={`Everything ${persona.name.split(" ")[0]} leads, in one place. Each area shows its live headline; open it to act.`}
      aiActions={<AIMenu context="Executive" items={[{ label: "Generate executive briefing", prompt: "Give me this week's executive briefing" }, { label: "Identify risks and opportunities", prompt: "What are our top risks and opportunities?" }, { label: "Suggest strategic actions", prompt: "Suggest strategic actions" }, { label: "Board presentation outline", prompt: "Create a board presentation outline for December" }]} />}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="group block"><Card className="flex h-full items-start gap-3 p-4 transition group-hover:border-brand-300">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", c.alert ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700")}><c.icon className="size-4" /></span>
            <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted">{c.title}<ArrowRight className="size-3.5 opacity-0 transition group-hover:opacity-100" /></span><span className="mt-0.5 block text-[15px] font-semibold leading-snug">{c.head}</span><span className="mt-1 block text-[12.5px] text-muted">{c.sub}</span></span>
          </Card></Link>
        ))}
      </div>
    </Workspace>
  );
}
