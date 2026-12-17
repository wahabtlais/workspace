/* Interactive browser ↔ DNS ↔ server simulation for “How the web works”.
   Learners send a request, step through the journey and inspect what travels at each step. */
import { useEffect, useRef, useState } from "react";
import { BookUser, ChevronRight, Globe, Lock, Monitor, Pause, Play, RotateCcw, Send, Server, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STEPS, type Actor, type ScenarioId } from "@/lib/webLesson";

const POS: Record<Actor, { x: number; y: number }> = { browser: { x: 15, y: 66 }, dns: { x: 50, y: 22 }, server: { x: 85, y: 66 } };
const NODE: Record<Actor, { label: string; sub: string; icon: typeof Monitor; tone: string }> = {
  browser: { label: "Browser", sub: "asks and draws", icon: Monitor, tone: "text-brand-700 bg-brand-50 border-brand-200" },
  dns: { label: "DNS", sub: "names → numbers", icon: BookUser, tone: "text-ai-700 bg-ai-50 border-ai-200" },
  server: { label: "Web server", sub: "203.0.113.42", icon: Server, tone: "text-fb bg-fb-50 border-fb/30" },
};

/** Diagram used in Learn, Explore and the teacher guide; highlights one helper and can show a moving packet. */
export function JourneyDiagram({ active, packet, failed, className }: { active?: Actor | null; packet?: { x: number; y: number } | null; failed?: Actor | null; className?: string }) {
  return (
    <div className={cn("relative aspect-[16/7] min-h-[200px] w-full rounded-xl border border-line bg-[radial-gradient(circle_at_1px_1px,#e3e6eb_1px,transparent_0)] [background-size:18px_18px]", className)} role="img" aria-label="Diagram: the browser asks DNS for the server’s number, then sends a request to the web server, which sends a response back.">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <line x1={POS.browser.x} y1={POS.browser.y} x2={POS.dns.x} y2={POS.dns.y} stroke="#b5cdf0" strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" strokeWidth={2} />
        <line x1={POS.browser.x} y1={POS.browser.y} x2={POS.server.x} y2={POS.server.y} stroke="#cfd4dc" vectorEffect="non-scaling-stroke" strokeWidth={2} />
      </svg>
      <span className="absolute -translate-x-1/2 rounded bg-surface px-1.5 text-[10.5px] text-subtle" style={{ left: "30%", top: "34%" }}>1 · look up</span>
      <span className="absolute -translate-x-1/2 rounded bg-surface px-1.5 text-[10.5px] text-subtle" style={{ left: "50%", top: "71%" }}>2 · request → ← 3 · response</span>
      {(Object.keys(POS) as Actor[]).map((a) => {
        const N = NODE[a];
        return (
          <div key={a} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${POS[a].x}%`, top: `${POS[a].y}%` }}>
            <div className={cn("flex min-w-[92px] flex-col items-center rounded-xl border px-3 py-2 text-center shadow-card transition duration-300", N.tone, active === a && "scale-110 ring-2 ring-brand-300 ring-offset-2", failed === a && "border-red-300 bg-red-50 text-red-700")}>
              {failed === a ? <XCircle className="size-5" /> : <N.icon className="size-5" />}
              <span className="mt-0.5 text-[12.5px] font-semibold">{N.label}</span>
              <span className="text-[10.5px] opacity-80">{N.sub}</span>
            </div>
          </div>
        );
      })}
      {packet && <span className="pointer-events-none absolute z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500 shadow-[0_0_0_5px_rgba(236,148,32,0.25)] transition-all duration-700 ease-in-out" style={{ left: `${packet.x}%`, top: `${packet.y}%` }} />}
    </div>
  );
}

function classify(url: string): ScenarioId {
  const m = url.trim().replace(/^https?:\/\//, "").toLowerCase();
  const [host, ...rest] = m.split("/");
  const path = "/" + rest.join("/");
  if (host !== "bakery.example" && host !== "www.bakery.example") return "nodns";
  return ["/", "/menu", "/about", "/menu/"].includes(path) ? "ok" : "notfound";
}

/** Where the packet sits during each step (phase 0 = leaving, 1 = arriving, 2 = settled). */
function packetAt(stepId: string, phase: number, scenario: ScenarioId) {
  if (stepId === "dns") return phase === 0 ? POS.browser : phase === 1 || scenario === "nodns" ? POS.dns : POS.browser;
  if (stepId === "req") return phase === 0 ? POS.browser : POS.server;
  if (stepId === "res") return phase === 0 ? POS.server : POS.browser;
  return null;
}

export function ExploreSim({ onScenarioDone, onStep }: { onScenarioDone: (s: ScenarioId) => void; onStep?: (n: number) => void }) {
  const [url, setUrl] = useState("https://bakery.example/menu");
  const [scenario, setScenario] = useState<ScenarioId>("ok");
  const [step, setStep] = useState(-1);
  const [phase, setPhase] = useState(0);
  const [auto, setAuto] = useState(false);
  const timers = useRef<number[]>([]);
  const lastIndex = scenario === "nodns" ? 1 : STEPS.length - 1;
  const cur = step >= 0 ? STEPS[step] : undefined;
  const finished = step === lastIndex && phase >= 2;

  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => clear, []);

  const runPhases = () => { clear(); setPhase(0); timers.current.push(window.setTimeout(() => setPhase(1), 80), window.setTimeout(() => setPhase(2), 1000)); };
  const go = (i: number) => { setStep(i); runPhases(); onStep?.(i + 1); };
  const send = () => { setScenario(classify(url)); setAuto(false); go(0); };
  const next = () => { if (step < lastIndex) go(step + 1); };

  useEffect(() => { if (finished) onScenarioDone(scenario); }, [finished, scenario, onScenarioDone]);

  useEffect(() => {
    if (!auto || step < 0) return;
    if (step >= lastIndex) { if (phase >= 2) setAuto(false); return; }
    if (phase < 2) return;
    const t = window.setTimeout(() => go(step + 1), 700);
    return () => window.clearTimeout(t);
  }, [auto, step, phase, lastIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = cur ? packetAt(cur.id, phase, scenario) : null;
  const host = url.replace(/^https?:\/\//, "").split("/")[0];
  const path = "/" + url.replace(/^https?:\/\//, "").split("/").slice(1).join("/");
  const code = cur?.id === "dns" ? (scenario === "nodns" ? `${host}  →  no record found` : `${host}  →  203.0.113.42`)
    : cur?.id === "req" ? `GET ${path} HTTP/1.1\nHost: ${host}`
      : cur?.id === "res" ? (scenario === "notfound" ? "HTTP/1.1 404 Not Found\nContent-Type: text/html\n\n<h1>Page not found</h1>" : "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Today’s bread</h1> …")
        : cur?.id === "type" ? url : undefined;
  const failedNode = scenario === "nodns" && cur?.id === "dns" && phase >= 2 ? "dns" : null;
  const activeNode: Actor | null = !cur ? null : cur.id === "dns" ? (phase === 1 || failedNode ? "dns" : "browser") : cur.id === "req" ? (phase >= 1 ? "server" : "browser") : cur.id === "res" ? (phase >= 1 ? "browser" : "server") : "browser";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          <span className="flex gap-1" aria-hidden><span className="size-2.5 rounded-full bg-red-300" /><span className="size-2.5 rounded-full bg-amber-300" /><span className="size-2.5 rounded-full bg-emerald-300" /></span>
          <form className="flex min-w-0 flex-1 items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-canvas px-3">
              <Lock className="size-3.5 shrink-0 text-emerald-700" /><span className="sr-only">Web address</span>
              <input value={url} onChange={(e) => { setUrl(e.target.value); setStep(-1); setAuto(false); }} className="w-full min-w-0 bg-transparent font-mono text-[13px] outline-none" spellCheck={false} />
            </label>
            <Button type="submit" size="sm"><Send /> Send request</Button>
          </form>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 text-[12px]">
          <span className="text-muted">Try:</span>
          {[["https://bakery.example/menu", "a page that exists"], ["https://bakery.example/old-offers", "a removed page"], ["https://bakeryy.example", "a typo in the name"]].map(([u, l]) => (
            <button key={u} onClick={() => { setUrl(u); setStep(-1); setAuto(false); }} className={cn("rounded-full border px-2.5 py-0.5", url === u ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line text-muted hover:text-fg")}>{l}</button>
          ))}
          <span className="ml-auto text-subtle">You can also edit the address.</span>
        </div>
      </div>

      <JourneyDiagram active={activeNode} packet={pos} failed={failedNode} />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface p-4" aria-live="polite">
          {!cur ? <p className="text-[13.5px] text-muted">Press <b>Send request</b> to start. You move one step at a time and see exactly what travels between the computers.</p> : (
            <>
              <div className="flex flex-wrap items-center gap-2"><Badge tone="info">Step {step + 1} of {scenario === "nodns" ? "5 (stopped at 2)" : STEPS.length}</Badge>{failedNode && <Badge tone="danger">DNS: name not found</Badge>}{cur.id === "res" && scenario === "notfound" && <Badge tone="warning">Status 404</Badge>}{cur.id === "res" && scenario === "ok" && <Badge tone="success">Status 200</Badge>}</div>
              <p className="mt-2 font-semibold">{cur.title}</p>
              <p className="mt-1 text-[13.5px] text-muted">{failedNode ? "DNS has no number for this name (look closely at the spelling). Without a number the browser can’t find any server, so the journey stops here." : cur.id === "res" && scenario === "notfound" ? "The server is working and answered, but nothing lives at this path. 404 means “not found”." : cur.detail}</p>
              {code && <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-ink-900 p-3 font-mono text-[12px] leading-relaxed text-emerald-200">{code}</pre>}
              <div className="mt-3 flex flex-wrap gap-2">
                {!finished && <Button size="sm" onClick={next} disabled={phase < 2 || step >= lastIndex}>Next step <ChevronRight /></Button>}
                {!finished && step < lastIndex && <Button size="sm" variant="secondary" onClick={() => setAuto((a) => !a)}>{auto ? <Pause /> : <Play />}{auto ? "Pause" : "Play the rest"}</Button>}
                {finished && <Button size="sm" variant="secondary" onClick={send}><RotateCcw /> Replay</Button>}
              </div>
            </>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <p className="flex items-center gap-1.5 truncate border-b border-line bg-canvas px-3 py-1.5 font-mono text-[11.5px] text-muted"><Globe className="size-3.5 shrink-0" />{url}</p>
          <div className="flex min-h-[160px] items-center justify-center p-4 text-center">
            {!finished ? <p className="text-[13px] text-subtle">{cur ? "Waiting for the page…" : "The page appears here at the end of the journey."}</p>
              : scenario === "ok" ? (
                <div className="w-full text-left"><p className="text-[18px] font-semibold text-fb">Cedar Crumb Bakery</p><p className="text-[12px] text-muted">Today’s bread · fresh at 7:00</p><ul className="mt-2 grid grid-cols-2 gap-1.5 text-[12.5px]">{["Thyme manakish", "Sourdough loaf", "Olive bread", "Cinnamon rolls"].map((x) => <li key={x} className="rounded-md bg-fb-50 px-2 py-1">{x}</li>)}</ul></div>
              ) : scenario === "notfound" ? (
                <div><p className="text-[30px] font-semibold text-muted">404</p><p className="text-[13px]">Page not found on bakery.example</p><p className="mt-1 text-[12px] text-subtle">The server answered; this page doesn’t exist.</p></div>
              ) : (
                <div><XCircle className="mx-auto size-7 text-red-500" /><p className="mt-1 text-[13px] font-medium">This site can’t be reached</p><p className="text-[12px] text-subtle">The server IP address for {host} could not be found.</p></div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
