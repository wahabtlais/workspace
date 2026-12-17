import { Link } from "react-router";
import { Ban, Bot, CheckCircle2, Hand, Pause, Play, ShieldCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Workspace } from "@/components/common/Workspace";
import { useDemo } from "@/store/demoStore";
import { toast } from "@/store/uiStore";
import { useData, usePersona } from "@/store/hooks";
import { logAI } from "@/ai/engine";
import { cn, formatDate } from "@/lib/utils";

const LEVELS = [
  { n: 1, name: "AI Assistant", text: "You ask; AI answers, drafts, summarises or explains. Nothing changes in the platform." },
  { n: 2, name: "Contextual AI", text: "AI understands the page you are on and the records you are allowed to see." },
  { n: 3, name: "AI Agents", text: "AI does several steps for you and proposes a result. A person reviews before anything consequential changes." },
  { n: 4, name: "Autonomous operations", text: "AI carries out permitted routine operations without asking each time, within limits set here, with a full log and a pause switch." },
];

/** Agents & permissions: who each agent is, what it can see and do, and how to pause it. */
export function AgentsPage() {
  const d = useData();
  const persona = usePersona();
  const update = useDemo((s) => s.update);
  const canManage = persona.role === "exec";
  const runs = d.audit.filter((a) => a.actor.startsWith("AI assistant")).slice(0, 6);
  const toggle = (id: string) => {
    const a = d.agentPolicies.find((x) => x.id === id)!;
    update((x) => { const y = x.agentPolicies.find((z) => z.id === id)!; y.paused = !y.paused; });
    logAI(persona, `${a.paused ? "Resumed" : "Paused"} agent: ${a.name}`, "Agents & permissions");
    toast({ tone: a.paused ? "success" : "warning", title: `${a.name} ${a.paused ? "resumed" : "paused"}`, body: a.paused ? "It can run again within its permissions." : "It will not run until someone resumes it. Recorded in the audit log." });
  };
  return (
    <Workspace area="ask" title="Agents & permissions" description="Every AI agent has a defined purpose, limited data, specific allowed actions, actions that need a person’s approval, and actions it may never take. Agents never have more access than the person they work for.">
      <div className="grid gap-3 md:grid-cols-4">{LEVELS.map((l) => (
        <Card key={l.n} className="p-4"><div className="flex items-center gap-2"><Badge tone="ai">Level {l.n}</Badge><p className="text-[13.5px] font-semibold">{l.name}</p></div><p className="mt-1.5 text-[12.5px] text-muted">{l.text}</p></Card>
      ))}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        {d.agentPolicies.map((a) => (
          <Card key={a.id} className={cn(a.paused && "opacity-75")}>
            <CardHeader icon={<Bot className="text-ai-600" />} title={a.name} subtitle={`${a.workspace} · ${a.purpose}`}
              action={<div className="flex items-center gap-2"><Badge tone={a.level === 4 ? "warning" : "ai"}>Level {a.level}{a.level === 4 ? " · autonomous" : ""}</Badge>{a.paused ? <Badge tone="neutral"><Pause />Paused</Badge> : <Badge tone="success"><Play />Active</Badge>}</div>} />
            <CardBody className="space-y-3 text-[13px]">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><p className="text-[11.5px] font-semibold uppercase tracking-wide text-subtle">Data it can read</p><ul className="mt-1 space-y-0.5">{a.data.map((x) => <li key={x}>• {x}</li>)}</ul></div>
                <div><p className="text-[11.5px] font-semibold uppercase tracking-wide text-subtle">Modules it can use</p><ul className="mt-1 space-y-0.5">{a.modules.map((x) => <li key={x}>• {x}</li>)}</ul></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-emerald-50/60 p-2.5"><p className="flex items-center gap-1 text-[11.5px] font-semibold text-emerald-800"><CheckCircle2 className="size-3.5" />Can do</p><ul className="mt-1 space-y-0.5">{a.canDo.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className="rounded-lg bg-amber-50/70 p-2.5"><p className="flex items-center gap-1 text-[11.5px] font-semibold text-amber-900"><Hand className="size-3.5" />Needs your approval</p><ul className="mt-1 space-y-0.5">{a.needsApproval.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className="rounded-lg bg-red-50/60 p-2.5"><p className="flex items-center gap-1 text-[11.5px] font-semibold text-red-800"><Ban className="size-3.5" />Never</p><ul className="mt-1 space-y-0.5">{a.prohibited.map((x) => <li key={x}>{x}</li>)}</ul></div>
              </div>
              {canManage && <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3"><Button size="sm" variant={a.paused ? "primary" : "secondary"} onClick={() => toggle(a.id)}>{a.paused ? <><Play /> Resume agent</> : <><Pause /> Pause agent</>}</Button><span className="text-[12px] text-muted">Pausing stops the agent immediately for everyone. Every change is logged.</span></div>}
            </CardBody>
          </Card>
        ))}
      </div>
      <Card><CardHeader icon={<ShieldCheck />} title="Recent AI activity" subtitle="Every AI answer and confirmed action is logged" action={<Link to="/ai/trust" className="text-[13px] text-brand-700 hover:underline">AI & your data</Link>} /><CardBody>
        <ul className="divide-y divide-line text-[13px]">{runs.map((r) => <li key={r.id} className="flex flex-wrap gap-2 py-2"><span className="w-28 shrink-0 text-muted">{formatDate(r.at)} {r.at.slice(11, 16)}</span><span className="flex-1">{r.actor}: {r.action}</span><span className="text-muted">{r.target}</span></li>)}</ul>
      </CardBody></Card>
      <p className="text-[12px] text-subtle">Simulated: in the prototype, permissions are shown and pausing is recorded, but agents are scripted. In production these rules are enforced on the server, not in the browser.</p>
    </Workspace>
  );
}
