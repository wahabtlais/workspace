/* Contextual AI inside a page (used where the staff side panel is not available, e.g. teacher portal and lesson pages).
   Same engine and permissions as the AI Workspace; every answer is logged. Simulated AI. */
import { useEffect, useState } from "react";
import { Check, FileText, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import type { AIResponse } from "@/ai/types";
import { logAI, respond } from "@/ai/engine";
import { BarList } from "@/ai/AIMessage";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useData, usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";

export function InlineAI({ title = "AI support", subtitle, context, prompts, className }: { title?: string; subtitle?: string; context?: string; prompts: { label: string; prompt?: string }[]; className?: string }) {
  const d = useData();
  const persona = usePersona();
  const [active, setActive] = useState<string | null>(null);
  const [res, setRes] = useState<AIResponse | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!res || step >= res.steps.length) return;
    const t = window.setTimeout(() => setStep((s) => s + 1), 380);
    return () => window.clearTimeout(t);
  }, [res, step]);

  const ask = (label: string, prompt: string) => {
    const r = respond(prompt, persona, d, { context });
    logAI(persona, prompt, context ?? title);
    setActive(label); setRes(r); setStep(0);
  };
  const ready = res && step >= res.steps.length;

  return (
    <Card className={cn("border-ai-200", className)}>
      <CardHeader icon={<Sparkles className="text-ai-600" />} title={title} subtitle={subtitle ?? "Uses only what you are allowed to see. Drafts and suggestions; you decide."} action={<Badge tone="ai">Simulated AI</Badge>} />
      <CardBody className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {prompts.map((x) => <button key={x.label} onClick={() => ask(x.label, x.prompt ?? x.label)} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-medium transition", active === x.label ? "border-ai-400 bg-ai-50 text-ai-700" : "border-ai-200 text-ai-700 hover:bg-ai-50")}>{x.label}</button>)}
        </div>
        {res && (
          <div className="space-y-3 rounded-xl border border-line bg-canvas/50 p-3.5">
            <ul className="space-y-1 text-[12px] text-muted">{res.steps.map((s, i) => <li key={s} className={cn("flex items-center gap-1.5", i >= step && i > step && "opacity-40")}>{i < step ? <Check className="size-3.5 text-emerald-600" /> : i === step ? <Loader2 className="size-3.5 animate-spin" /> : <span className="size-3.5" />}{s}</li>)}</ul>
            {ready && <Blocks r={res} />}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function Blocks({ r }: { r: AIResponse }) {
  return (
    <div className="space-y-3 text-[13.5px]">
      {r.blocks.map((b, i) => {
        if (b.kind === "text") return <p key={i}>{b.text}</p>;
        if (b.kind === "bullets") return <div key={i}>{b.title && <p className="font-semibold">{b.title}</p>}<ul className="mt-1 list-disc space-y-1 pl-5">{b.items.map((x) => <li key={x}>{x}</li>)}</ul></div>;
        if (b.kind === "table") return (
          <div key={i} className="overflow-x-auto">{b.title && <p className="mb-1 font-semibold">{b.title}</p>}
            <table className="w-full text-[12.5px]"><thead><tr>{b.head.map((h) => <th key={h} className="border-b border-line py-1.5 pr-3 text-left font-medium text-muted">{h}</th>)}</tr></thead>
              <tbody>{b.rows.map((row, j) => <tr key={j} className="border-b border-line last:border-0">{row.map((c, k) => <td key={k} className="py-1.5 pr-3 align-top">{c}</td>)}</tr>)}</tbody></table></div>
        );
        if (b.kind === "chart") return <div key={i}><p className="mb-1 font-semibold">{b.title}</p><BarList data={b.data} unit={b.unit} /></div>;
        if (b.kind === "doc") return <div key={i} className="rounded-lg border border-line bg-surface p-3"><p className="flex items-center gap-1.5 text-[12px] font-semibold text-muted"><FileText className="size-3.5" />{b.title} · {b.docType ?? "Draft"}</p><pre className="mt-2 whitespace-pre-wrap font-sans text-[13px]">{b.body}</pre></div>;
        return <p key={i} className={cn("flex gap-2 rounded-lg px-3 py-2 text-[12.5px]", b.tone === "governance" ? "bg-ai-50 text-ai-700" : b.tone === "warning" ? "bg-amber-50 text-amber-900" : "bg-brand-50 text-brand-700")}><ShieldCheck className="mt-0.5 size-3.5 shrink-0" />{b.text}</p>;
      })}
      {r.reasoning && <p className="text-[11.5px] text-subtle">How I got this: {r.reasoning}</p>}
    </div>
  );
}
