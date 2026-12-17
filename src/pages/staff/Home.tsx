/* The Overview: every staff member's landing page in the one CodeBrave Workspace. It connects the organization's
   operations with its educational mission for each role: one attention list (learning work + approvals, requests
   and alerts), the person's part of the learning lifecycle, their role panel, and their own requests. */
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Send, Sparkles } from "lucide-react";
import type { RoleKey } from "@/data/types";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useData, useInbox, usePersona } from "@/store/hooks";
import { DEMO_TODAY, formatDate } from "@/lib/utils";
import { SuPmPanel, SuPoPanel, SuTrainerPanel } from "./home/panelsSU";
import { AtRiskCard, FbPmPanel, FbPoPanel } from "./home/panelsFB";
import { CurriculumPanel, FbTrainerPanel } from "./home/panelsLearning";
import { FbTeacherPanel } from "./home/panelsLMS";
import { FundraisingPanel, OpsPanel } from "./home/panelsOrg";
import { AdminPanel, MePanel, SafeguardingPanel } from "./home/panelsOther";
import { ActivityFeed } from "./home/widgets";
import { AttentionCard, attentionFor, LearningIndicators, Lifecycle, LEARNING_ROLES, responsibility } from "./home/learningWork";
import { ExecDashboard } from "@/pages/exec/Dashboard";
import { DiscoveryCard } from "@/pages/ai/AIPages";
import { discoveries } from "@/ai/discovery";

const PANELS: Partial<Record<RoleKey, () => ReactNode>> = {
  su_pm: SuPmPanel, su_po: SuPoPanel, su_trainer: SuTrainerPanel,
  fb_pm: FbPmPanel, fb_po: FbPoPanel, fb_trainer: FbTrainerPanel, curriculum: CurriculumPanel,
  ops_hr: OpsPanel, fundraising: FundraisingPanel, me: MePanel, admin: AdminPanel, safeguarding_lead: SafeguardingPanel,
};

/** Organization roles that use learning results in their own work (reporting to donors, owning indicators). */
const USES_LEARNING_RESULTS: RoleKey[] = ["me", "fundraising"];

function MyRequests() {
  const p = usePersona();
  const mine = useData().requests.filter((r) => r.requesterId === p.staffId).slice(0, 4);
  return (
    <Card>
      <CardHeader icon={<Send />} title="My requests" subtitle="Equipment, leave, budget and curriculum requests you raised" action={<Link to="/requests" className="text-[13px] text-brand-700 hover:underline">All</Link>} />
      <CardBody className="pt-0">
        {mine.length ? <ul className="divide-y divide-line">{mine.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]"><span className="min-w-0 flex-1 truncate">{r.title}</span><StatusBadge status={r.status} /></li>)}</ul> : <p className="text-[13px] text-muted">No requests raised yet.</p>}
      </CardBody>
    </Card>
  );
}

export default function Home() {
  const persona = usePersona();
  const open = useInbox().filter((i) => i.status === "open");
  const d = useData();
  // Co-founders get their own customisable leadership dashboard (it includes aggregated learning outcomes).
  if (persona.role === "exec") return <ExecDashboard />;
  const found = discoveries(persona, d).slice(0, 2);
  const Panel = persona.id === "p-fb-teacher" ? FbTeacherPanel : PANELS[persona.role];
  const first = persona.name.split(" ")[0];
  const learningRole = LEARNING_ROLES.includes(persona.role);
  return (
    <>
      <PageHeader
        title={`Good morning, ${first}`}
        description={`${formatDate(DEMO_TODAY, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${responsibility(persona, d)}`}
        meta={<Badge tone="outline">{persona.title}</Badge>}
        actions={<Button asChild variant="secondary"><Link to="/ai/discover"><Sparkles className="text-ai-600" /> What can AI do for me?</Link></Button>}
      />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <AttentionCard items={attentionFor(persona, d, open)} total={open.length} />
          {learningRole && <Lifecycle p={persona} compact />}
          {found.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-end justify-between gap-2"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold"><Sparkles className="size-4 text-ai-600" /> AI found something useful in your work</h2><Link to="/ai/discover" className="shrink-0 text-[13px] text-ai-700 hover:underline">Discover more</Link></div>
              <div className="grid gap-3 md:grid-cols-2">{found.map((x) => <DiscoveryCard key={x.id} x={x} />)}</div>
            </section>
          )}
          {Panel ? <Panel /> : null}
        </div>
        <div className="space-y-5">
          {USES_LEARNING_RESULTS.includes(persona.role) && <LearningIndicators p={persona} title="Learning outcomes" />}
          {persona.role === "fb_pm" && <AtRiskCard />}
          <MyRequests />
          <ActivityFeed />
        </div>
      </div>
    </>
  );
}
