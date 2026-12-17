import * as React from "react";
import { Link, useNavigate } from "react-router";
import { Check, CheckCircle2, Eye, FileText, Layers, Plus, Quote, Rocket, Scale, Sparkles, Trash2, Upload, Waypoints, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { conceptMastery, newId, notify, stage1Lessons, studioPortal, upUpdate, useUpData, useUpLookup } from "../store";
import { CHECK_CONCEPTS, TODAY } from "../seed";
import type { AlignmentSuggestion, Assessment, CodeLine, CurriculumDoc, Lesson, LessonFeedback, LessonResource, LiveCodingDemo, MCQ, PairActivity, PrimmActivity, Stage, StrategyKey, Tx } from "../types";
import { AIChip, AIDraftCard, Empty, Field, Figure, FilterSelect, Meter, PageTitle, Panel, Pill, Seg, selectCls, TabStrip, useAIRun, type AIResult, type PillTone } from "../ui";
import { assessmentInsight } from "../assist";
import { STRATEGY_INFO } from "../content/strategies";
import { LiveCodingCard, PairCard, PrimmCard } from "../strategyViews";
import { addRelease } from "../versions";
import { CurriculumAssessments } from "./StudioDash";
import { masteryOf } from "../assessments";
import { completePlan, publishBlock, setSessions } from "../signature";

/* Curriculum Manager studio: versions and approval, strategies, resources, knowledge checks and
   reflection, frameworks and stages, pre/post assessments, and alignment with uploaded documents. */

export const CM_NAME = "Yasmin Awad";
const toLines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);
const T = (en: string): Tx => ({ en });
/** Keep existing translations for lines whose English did not change. */
const fromLines = (v: string, prev: Tx[] = []): Tx[] => toLines(v).map((en, i) => (prev[i]?.en === en ? prev[i] : { en }));
const linesOf = (arr: Tx[] = []) => arr.map((t) => t.en).join("\n");

/* ================================================================== */
/* Versions: draft → in review → approved → published */

export const STATUS_LABEL: Record<Lesson["status"], { label: string; tone: PillTone }> = {
  draft: { label: "Draft", tone: "grey" }, in_review: { label: "In review", tone: "blue" }, approved: { label: "Approved", tone: "mint" }, published: { label: "Published", tone: "green" },
};

/** The version being worked on: a newer entry than the live one, or the lesson itself if never published. */
export function pendingVersion(l: Lesson) {
  const newer = [...l.history].reverse().find((h) => h.status !== "published" && h.version !== l.version);
  if (newer) return newer;
  return l.status !== "published" ? l.history.find((h) => h.version === l.version) : undefined;
}

/** Call inside upUpdate after changing a lesson: opens (or reopens) a version for review. */
export function markEdited(x: Lesson, summary: string) {
  x.updatedAt = TODAY;
  const p = pendingVersion(x);
  if (p) {
    if (!p.summary.includes(summary)) p.summary = `${p.summary}; ${summary}`;
    if (p.status !== "draft") { p.status = "draft"; delete p.reviewer; delete p.reviewNote; if (x.status !== "published") x.status = "draft"; }
    return;
  }
  if (x.status !== "published") { x.history.push({ version: x.version, date: TODAY, by: CM_NAME, summary, status: "draft" }); return; }
  const [maj, min] = x.version.split("-")[0].split(".").map(Number);
  x.history.push({ version: `${maj}.${(min || 0) + 1}-draft`, date: TODAY, by: CM_NAME, summary, status: "draft" });
}
const updL = (id: string, fn: (x: Lesson) => void, summary: string) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === id)!; fn(x); markEdited(x, summary); });

export function StatusPill({ l }: { l: Lesson }) {
  const p = pendingVersion(l);
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Pill tone={STATUS_LABEL[l.status].tone} dot>{STATUS_LABEL[l.status].label}{l.status === "published" ? ` v${l.version}` : ""}</Pill>
      {p && l.status === "published" && <Pill tone={STATUS_LABEL[p.status].tone}>v{p.version.replace("-draft", "")} {STATUS_LABEL[p.status].label.toLowerCase()}</Pill>}
    </span>
  );
}

/** Publishes a lesson's approved version. The structure is checked here, where it happens: a lesson with an empty part
    is never published, whatever the screen shows. Returns the reason when it can't be. */
export function publishApproved(id: string): string | undefined {
  let why: string | undefined;
  upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === id);
    const h = x && pendingVersion(x);
    if (!x || h?.status !== "approved") { why = "Only an approved version can be published."; return; }
    why = publishBlock(x);
    if (why) return;
    completePlan(x);
    h.version = h.version.replace("-draft", ""); h.status = "published"; h.date = TODAY;
    x.version = h.version; x.status = "published"; x.updatedAt = TODAY;
    addRelease(x, h.version, TODAY, CM_NAME);
  });
  return why;
}

export function VersionWorkflow({ l, blocked }: { l: Lesson; blocked: boolean }) {
  const { lang } = useT();
  const p = pendingVersion(l);
  const setP = (fn: (x: Lesson, h: Lesson["history"][number]) => void, msg: string, body?: string) => {
    upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; const h = pendingVersion(x)!; fn(x, h); });
    notify(msg, body);
  };
  return (
    <div className="mt-5 space-y-4 border-t border-line pt-4">
      {!p ? <p className="text-[14px] text-muted">Version {l.version} is live for teachers and students. Any edit opens a new version for review; classes already teaching this lesson stay on their version until the Project Manager moves them.</p> : (
        <div className="rounded-lg border border-line p-3">
          <div className="flex flex-wrap items-center gap-2"><span className="text-[14px] font-semibold">Version {p.version.replace("-draft", "")}</span><Pill tone={STATUS_LABEL[p.status].tone}>{STATUS_LABEL[p.status].label}</Pill><span className="text-[12px] text-muted">{p.by} · {fmtDate(p.date, lang)}</span></div>
          <p className="mt-1 text-[13px]">{p.summary}</p>
          {p.reviewer && <p className="mt-2 rounded-lg bg-canvas px-2.5 py-1.5 text-[13px]"><span className="font-medium">{p.reviewer}:</span> {p.reviewNote}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {p.status === "draft" && <Button onClick={() => setP((x, h) => { h.status = "in_review"; if (x.status !== "published") x.status = "in_review"; }, "Submitted for review")}>Submit for review</Button>}
            {p.status === "in_review" && <><Button onClick={() => setP((x, h) => { h.status = "approved"; if (x.status !== "published") x.status = "approved"; }, "Version approved")}><Check />Approve</Button><Button variant="ghost" onClick={() => setP((x, h) => { h.status = "draft"; if (x.status !== "published") x.status = "draft"; }, "Back to draft")}>Back to draft</Button></>}
            {p.status === "approved" && <Button disabled={blocked} title={blocked ? "Fix the blocking checks first" : undefined} onClick={() => { const why = publishApproved(l.id); if (why) notify("Not published", why, "warning"); else notify(`${l.title} published`, "The Project Manager can assign it to classes."); }}><Rocket />Publish v{p.version.replace("-draft", "")}</Button>}
          </div>
        </div>
      )}
      <div>
        <p className="kicker text-muted">Version history</p>
        <ol className="mt-2 space-y-2 border-s border-line ps-4">{[...l.history].reverse().map((h, i) => (
          <li key={h.version + i} className="relative text-[13px]"><span className={cn("absolute -start-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-white", h.status === "published" ? "bg-cb-green" : "bg-slate-300")} />
            <span className="font-medium">v{h.version}</span> <Pill tone={STATUS_LABEL[h.status].tone}>{STATUS_LABEL[h.status].label}</Pill> <span className="text-muted">· {h.by} · {fmtDate(h.date, lang)}</span>
            <p className="text-muted">{h.summary}</p>
          </li>
        ))}</ol>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Competencies a lesson develops (CodeBrave framework) */

export function CompetencyPicker({ l }: { l: Lesson }) {
  const d = useUpData();
  const fw = d.frameworks.find((f) => f.kind === "internal");
  if (!fw) return null;
  return (
    <Panel title="Competencies" sub={`${fw.name}. Select what this lesson develops.`} icon={<Waypoints />}>
      <div className="flex flex-wrap gap-1.5">{fw.competencies.map((c) => { const on = l.competencies.includes(c.id); return (
        <button key={c.id} title={c.strand} onClick={() => updL(l.id, (x) => { x.competencies = on ? x.competencies.filter((k) => k !== c.id) : [...x.competencies, c.id]; }, "Competencies updated")} className={cn("rounded-full border px-2.5 py-1 text-start text-[12px]", on ? "border-cb-impact bg-cb-mint/50 text-cb-deep" : "border-line text-muted hover:bg-canvas")}>{on && <Check className="me-1 inline size-3" />}{c.text}</button>
      ); })}</div>
    </Panel>
  );
}

/* ================================================================== */
/* Knowledge check and reflection builder */

export function CheckBuilder({ l }: { l: Lesson }) {
  const c = l.student.en!;
  const [reflect, setReflect] = React.useState((c.reflect ?? []).join("\n"));
  const updQ = (i: number, fn: (q: MCQ) => void) => updL(l.id, (x) => { fn(x.student.en!.check![i]); }, "Knowledge check edited");
  return (
    <Panel title="Knowledge check & reflection" sub="Optional. Turn on what fits the lesson. Results are informal and help improve the lesson." icon={<CheckCircle2 />}>
      <div className="space-y-4">
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="size-4 accent-[#0c3b28]" checked={l.checkEnabled} onChange={(e) => upUpdate((d) => { d.lessons.find((y) => y.id === l.id)!.checkEnabled = e.target.checked; })} />Knowledge check ({c.check?.length ?? 0} questions)</label>
        {l.checkEnabled && (
          <div className="space-y-3 ps-6">
            {(c.check ?? []).map((q, i) => (
              <div key={i} className="rounded-lg border border-line p-3">
                <div className="flex gap-2"><span className="mt-2 w-5 font-mono text-[13px] text-cb-impact">{i + 1}</span><Input value={q.q} onChange={(e) => updQ(i, (x) => { x.q = e.target.value; })} className="font-medium" /><button aria-label="Remove question" onClick={() => updL(l.id, (x) => { x.student.en!.check!.splice(i, 1); }, "Knowledge check edited")} className="p-1 text-subtle hover:text-red-600"><Trash2 className="size-4" /></button></div>
                <div className="mt-2 space-y-1.5 ps-7">
                  {q.options.map((o, k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={`ans-${l.id}-${i}`} checked={q.answer === k} onChange={() => updQ(i, (x) => { x.answer = k; })} className="accent-[#0c3b28]" aria-label="Correct answer" /><Input value={o} onChange={(e) => updQ(i, (x) => { x.options[k] = e.target.value; })} className="h-8 text-[13px]" /><button aria-label="Remove option" disabled={q.options.length <= 2} onClick={() => updQ(i, (x) => { x.options.splice(k, 1); if (x.answer >= x.options.length) x.answer = 0; })} className="p-1 text-subtle hover:text-red-600 disabled:opacity-30"><X className="size-3.5" /></button></label>)}
                  <div className="flex flex-wrap items-center gap-2 pt-1"><Button size="sm" variant="ghost" onClick={() => updQ(i, (x) => { x.options.push(""); })}><Plus />Option</Button><Input value={q.concept ?? ""} onChange={(e) => updQ(i, (x) => { x.concept = e.target.value; })} placeholder="Concept tested (for results analysis)" className="h-8 max-w-xs text-[12px]" /><Input value={q.explain} onChange={(e) => updQ(i, (x) => { x.explain = e.target.value; })} placeholder="Explanation shown after answering" className="h-8 min-w-48 flex-1 text-[12px]" /></div>
                </div>
              </div>
            ))}
            <Button size="sm" variant="secondary" onClick={() => updL(l.id, (x) => { const s = x.student.en!; s.check = [...(s.check ?? []), { q: "New question", options: ["", ""], answer: 0, explain: "" }]; }, "Knowledge check edited")}><Plus />Add question</Button>
          </div>
        )}
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="size-4 accent-[#0c3b28]" checked={l.reflectEnabled} onChange={(e) => upUpdate((d) => { d.lessons.find((y) => y.id === l.id)!.reflectEnabled = e.target.checked; })} />Reflection prompts ({c.reflect?.length ?? 0})</label>
        {l.reflectEnabled && <div className="ps-6"><Textarea rows={3} value={reflect} onChange={(e) => setReflect(e.target.value)} onBlur={() => updL(l.id, (x) => { x.student.en!.reflect = toLines(reflect); }, "Reflection prompts edited")} placeholder="One prompt per line, e.g. What was the hardest part today?" /><p className="mt-1 text-[12px] text-muted">Saved when you leave the box. Students answer in their own words.</p></div>}
      </div>
    </Panel>
  );
}

/* ================================================================== */
/* Teaching strategies: choose per lesson, edit the activity, preview it as students see it */

const TEMPLATE: { primm: () => PrimmActivity; pair: () => PairActivity; live: () => LiveCodingDemo } = {
  primm: () => ({ focus: T("What does this program do?"), code: [{ text: "on button A pressed", kind: "event" }, { text: "show string \"Hi\"", kind: "basic", indent: 1 }], predict: { q: T("What will the micro:bit show when you press A?"), options: [T("Hi"), T("Nothing"), T("A heart")], answer: 0, why: T("The block inside “on button A pressed” runs when A is pressed.") }, run: { trigger: "A", frames: [{ show: "text:Hi" }] }, investigate: [T("Which block makes it happen?")], modify: [T("Change the message.")], make: T("Make your own program that reacts to button B.") }),
  pair: () => ({ task: T("Build the project together."), driver: [T("Uses the mouse and places the blocks")], navigator: [T("Reads the steps aloud and checks each block")], switchMinutes: 5, talk: [T("What should happen next?")] }),
  live: () => ({ title: T("Live demo"), steps: [{ say: T("I start with an event block, so the program waits for a button.") }], extend: T("What could we add next?") }),
};
const KIND_OF = (t: string): CodeLine["kind"] => /^(on |when |forever)/i.test(t) ? "event" : /^(repeat|while|for )/i.test(t) ? "loop" : /^(if|else)/i.test(t) ? "logic" : /^(set |change )/i.test(t) ? "var" : /pin|servo|digital|analog/i.test(t) ? "pin" : /read|temperature|acceleration|button .* is pressed/i.test(t) ? "input" : "basic";
const codeToText = (c: CodeLine[]) => c.map((x) => `${"  ".repeat(x.indent ?? 0)}${x.text}`).join("\n");
const textToCode = (v: string): CodeLine[] => v.split("\n").filter((x) => x.trim()).map((line) => { const indent = Math.floor((line.length - line.trimStart().length) / 2); const text = line.trim(); return { text, kind: KIND_OF(text), ...(indent ? { indent } : {}) }; });

/** Textarea that keeps local text and saves on blur (so typing new lines is not interrupted). */
function LinesField({ label, value, onSave, rows = 3, hint, mono }: { label: string; value: string; onSave: (v: string) => void; rows?: number; hint?: string; mono?: boolean }) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => setV(value), [value]);
  return <Field label={label} hint={hint}><Textarea rows={rows} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onSave(v)} className={cn(mono && "font-mono text-[12px]")} /></Field>;
}
function TxField({ label, value, onSave }: { label: string; value?: Tx; onSave: (t: Tx) => void }) {
  const [v, setV] = React.useState(value?.en ?? "");
  React.useEffect(() => setV(value?.en ?? ""), [value?.en]);
  return <Field label={label}><Input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (value?.en ?? "") && onSave(v === value?.en ? value : { en: v })} /></Field>;
}

export function StrategyEditor({ l }: { l: Lesson }) {
  const [preview, setPreview] = React.useState<StrategyKey | null>(null);
  const sc = l.strategyContent;
  const upd = (fn: (x: Lesson) => void) => updL(l.id, fn, "Teaching strategies edited");
  return (
    <div className="space-y-4">
      <Panel title="Strategies used in this lesson" sub="Not every lesson needs every strategy. Students and teachers only see the ones selected here." icon={<Layers />}>
        <div className="grid gap-2 md:grid-cols-2">{(["primm", "pair", "live", "explore"] as StrategyKey[]).map((k) => { const on = l.strategies.includes(k); return (
          <label key={k} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3", on ? "border-cb-impact bg-cb-mint/20" : "border-line")}>
            <input type="checkbox" checked={on} className="mt-1 size-4 accent-[#0c3b28]" onChange={() => upd((x) => { x.strategies = on ? x.strategies.filter((s) => s !== k) : [...x.strategies, k]; if (!on && k === "primm" && !x.strategyContent.primm) x.strategyContent.primm = TEMPLATE.primm(); if (!on && k === "pair" && !x.strategyContent.pair) x.strategyContent.pair = TEMPLATE.pair(); if (!on && k === "live" && !x.strategyContent.live) x.strategyContent.live = TEMPLATE.live(); })} />
            <span><span className="block text-[14px] font-medium">{STRATEGY_INFO[k].label}</span><span className="block text-[12px] text-muted">{STRATEGY_INFO[k].what}</span></span>
          </label>
        ); })}</div>
      </Panel>
      {l.strategies.map((k) => (
        <Panel key={k} title={STRATEGY_INFO[k].label} sub={STRATEGY_INFO[k].short} action={k !== "explore" && <Button size="sm" variant={preview === k ? "primary" : "secondary"} onClick={() => setPreview(preview === k ? null : k)}><Eye />{preview === k ? "Back to editing" : "Preview"}</Button>}>
          <div className="space-y-3">
            <LinesField label="Why this strategy here (shown to teachers)" rows={2} value={sc.rationale[k] ?? ""} onSave={(v) => upd((x) => { x.strategyContent.rationale[k] = v.trim(); })} />
            {k === "explore" && <p className="text-[13px] text-muted">Interactive explorations are chosen in the Student experience tab (Understand section).</p>}
            {k === "primm" && sc.primm && (preview === "primm" ? <PrimmCard a={sc.primm} /> : (
              <div className="grid gap-3 md:grid-cols-2">
                <TxField label="Focus question" value={sc.primm.focus} onSave={(t) => upd((x) => { x.strategyContent.primm!.focus = t; })} />
                <Field label="Run with"><select className={selectCls} value={sc.primm.run.trigger} onChange={(e) => upd((x) => { x.strategyContent.primm!.run.trigger = e.target.value as PrimmActivity["run"]["trigger"]; })}><option value="A">Button A</option><option value="B">Button B</option><option value="shake">Shake</option><option value="start">On start</option></select></Field>
                <LinesField label="Code (one block per line, two spaces to nest)" mono rows={5} value={codeToText(sc.primm.code)} onSave={(v) => upd((x) => { x.strategyContent.primm!.code = textToCode(v); })} />
                <LinesField label="What the micro:bit shows (one per line: icon name or text:…)" mono rows={5} value={sc.primm.run.frames.map((f) => f.show).join("\n")} onSave={(v) => upd((x) => { x.strategyContent.primm!.run.frames = toLines(v).map((show, i) => ({ ...x.strategyContent.primm!.run.frames[i], show })); })} />
                <TxField label="Predict: question" value={sc.primm.predict.q} onSave={(t) => upd((x) => { x.strategyContent.primm!.predict.q = t; })} />
                <LinesField label="Predict: options (one per line)" rows={3} value={linesOf(sc.primm.predict.options)} onSave={(v) => upd((x) => { const p = x.strategyContent.primm!.predict; p.options = fromLines(v, p.options); if (p.answer >= p.options.length) p.answer = 0; })} />
                <Field label="Correct option"><select className={selectCls} value={sc.primm.predict.answer} onChange={(e) => upd((x) => { x.strategyContent.primm!.predict.answer = Number(e.target.value); })}>{sc.primm.predict.options.map((o, i) => <option key={i} value={i}>{i + 1}. {o.en}</option>)}</select></Field>
                <TxField label="Why (shown after running)" value={sc.primm.predict.why} onSave={(t) => upd((x) => { x.strategyContent.primm!.predict.why = t; })} />
                <LinesField label="Investigate questions" value={linesOf(sc.primm.investigate)} onSave={(v) => upd((x) => { x.strategyContent.primm!.investigate = fromLines(v, x.strategyContent.primm!.investigate); })} />
                <LinesField label="Modify tasks" value={linesOf(sc.primm.modify)} onSave={(v) => upd((x) => { x.strategyContent.primm!.modify = fromLines(v, x.strategyContent.primm!.modify); })} />
                <div className="md:col-span-2"><TxField label="Make: open task" value={sc.primm.make} onSave={(t) => upd((x) => { x.strategyContent.primm!.make = t; })} /></div>
              </div>
            ))}
            {k === "pair" && sc.pair && (preview === "pair" ? <PairCard a={sc.pair} /> : (
              <div className="grid gap-3 md:grid-cols-2">
                <TxField label="Pair task" value={sc.pair.task} onSave={(t) => upd((x) => { x.strategyContent.pair!.task = t; })} />
                <Field label="Switch roles every (minutes)"><Input type="number" min={2} max={20} value={sc.pair.switchMinutes} onChange={(e) => upd((x) => { x.strategyContent.pair!.switchMinutes = Number(e.target.value) || 5; })} /></Field>
                <LinesField label="Driver does" value={linesOf(sc.pair.driver)} onSave={(v) => upd((x) => { x.strategyContent.pair!.driver = fromLines(v, x.strategyContent.pair!.driver); })} />
                <LinesField label="Navigator does" value={linesOf(sc.pair.navigator)} onSave={(v) => upd((x) => { x.strategyContent.pair!.navigator = fromLines(v, x.strategyContent.pair!.navigator); })} />
                <div className="md:col-span-2"><LinesField label="Talk prompts" value={linesOf(sc.pair.talk)} onSave={(v) => upd((x) => { x.strategyContent.pair!.talk = fromLines(v, x.strategyContent.pair!.talk); })} /></div>
              </div>
            ))}
            {k === "live" && sc.live && (preview === "live" ? <LiveCodingCard a={sc.live} /> : (
              <div className="space-y-3">
                <TxField label="Demo title" value={sc.live.title} onSave={(t) => upd((x) => { x.strategyContent.live!.title = t; })} />
                {sc.live.steps.map((s, i) => (
                  <div key={i} className="grid gap-2 rounded-lg border border-line p-3 md:grid-cols-3">
                    <TxField label={`Step ${i + 1}: teacher says`} value={s.say} onSave={(t) => upd((x) => { x.strategyContent.live!.steps[i].say = t; })} />
                    <TxField label="Ask the class (optional)" value={s.ask} onSave={(t) => upd((x) => { x.strategyContent.live!.steps[i].ask = t.en ? t : undefined; })} />
                    <TxField label="Planned mistake (optional)" value={s.mistake} onSave={(t) => upd((x) => { x.strategyContent.live!.steps[i].mistake = t.en ? t : undefined; })} />
                  </div>
                ))}
                <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => upd((x) => { x.strategyContent.live!.steps.push({ say: T("Next, I…") }); })}><Plus />Add step</Button>{sc.live.steps.length > 1 && <Button size="sm" variant="ghost" onClick={() => upd((x) => { x.strategyContent.live!.steps.pop(); })}>Remove last step</Button>}</div>
                <TxField label="Extension question" value={sc.live.extend} onSave={(t) => upd((x) => { x.strategyContent.live!.extend = t; })} />
              </div>
            ))}
          </div>
        </Panel>
      ))}
      <p className="text-[12px] text-muted">You edit the English source. Arabic and French versions of changed lines fall back to English until they are translated.</p>
    </div>
  );
}

/* ================================================================== */
/* Resources */

export function ResourcesTab({ l }: { l: Lesson }) {
  const { lang } = useT();
  const [form, setForm] = React.useState<Omit<LessonResource, "id" | "addedBy" | "date">>({ label: "", kind: "document", url: "", audience: "teacher" });
  const groups: LessonResource["audience"][] = ["teacher", "student", "trainer"];
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">{groups.map((g) => { const list = l.resources.filter((r) => r.audience === g); return (
        <Panel key={g} title={`For ${g}s`} bodyClass="p-0">
          {list.length ? <ul className="divide-y divide-line">{list.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]"><Pill tone={r.kind === "makecode" ? "mint" : r.kind === "slides" ? "blue" : "grey"}>{r.kind}</Pill>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="flex-1 font-medium text-cb-impact hover:underline">{r.label}</a> : <span className="flex-1 font-medium">{r.label}</span>}<span className="text-[12px] text-muted">{r.addedBy} · {fmtDate(r.date, lang)}</span><button aria-label={`Remove ${r.label}`} onClick={() => updL(l.id, (x) => { x.resources = x.resources.filter((y) => y.id !== r.id); }, "Resources updated")} className="p-1 text-subtle hover:text-red-600"><Trash2 className="size-4" /></button></li>)}</ul> : <div className="p-4"><Empty>None yet.</Empty></div>}
        </Panel>
      ); })}</div>
      <Panel title="Add a resource" icon={<Upload />} className="self-start">
        <div className="space-y-3">
          <Field label="Label"><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="e.g. Worksheet: predict the output" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className={selectCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as LessonResource["kind"] })}>{(["document", "slides", "worksheet", "makecode", "video", "kit"] as const).map((k) => <option key={k}>{k}</option>)}</select></Field>
            <Field label="For"><select className={selectCls} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as LessonResource["audience"] })}>{groups.map((k) => <option key={k} value={k}>{k}s</option>)}</select></Field>
          </div>
          <Field label="Link (optional)"><Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" /></Field>
          <Button disabled={!form.label.trim()} onClick={() => { updL(l.id, (x) => { x.resources.push({ id: newId("res"), ...form, label: form.label.trim(), url: form.url?.trim() || undefined, addedBy: CM_NAME, date: TODAY }); }, "Resources updated"); setForm({ ...form, label: "", url: "" }); notify("Resource added"); }}><Plus />Add</Button>
        </div>
      </Panel>
    </div>
  );
}

/* ================================================================== */
/* Feedback response (closes the loop with teachers, trainers and the SUM) */

export function FeedbackResponse({ f }: { f: LessonFeedback }) {
  const [v, setV] = React.useState(f.response ?? "");
  const [open, setOpen] = React.useState(false);
  if (!open) return <div className="mt-1 text-[13px]">{f.response ? <p className="rounded-lg bg-canvas px-2 py-1"><span className="font-medium">Your response:</span> {f.response} <button onClick={() => setOpen(true)} className="ms-1 text-[12px] text-cb-impact hover:underline">Edit</button></p> : <button onClick={() => setOpen(true)} className="text-[12px] font-medium text-cb-impact hover:underline">Respond</button>}</div>;
  return <div className="mt-2 flex gap-2"><Input value={v} onChange={(e) => setV(e.target.value)} placeholder="What you will do, or why not" className="h-8 text-[13px]" /><Button size="sm" disabled={!v.trim()} onClick={() => { upUpdate((d) => { const x = d.lessonFeedback.find((y) => y.id === f.id)!; x.response = v.trim(); if (x.status === "new") x.status = "planned"; }); setOpen(false); notify("Response saved", "The sender sees it with their feedback."); }}><Check /></Button></div>;
}

/* ================================================================== */
/* Lesson creation */

/** An empty lesson: the CodeBrave structure with nothing in it yet. Not saved anywhere. */
export function emptyLesson(id: string, title: string, sessions = 1, at: Pick<Lesson, "number" | "partId" | "stageId"> = { number: 0, partId: "", stageId: "" }): Lesson {
  const l: Lesson = {
    id, ...at, title, sessions: 1, focus: "", concepts: [], competencies: [], hardware: ["micro:bit"],
    plan: { overview: "", outcomes: [], materials: [], warmUp: { title: "Warm up", items: [] }, activities: [], wrapUp: { title: "Wrap up", items: [] } },
    sessionPlan: [{ n: 1, title: sessions > 1 ? "" : title, covers: [] }], slides: [], status: "draft", version: "0.1", updatedAt: TODAY,
    student: { en: { title, tagline: "", discover: { hook: "", story: [{ emoji: "💡", text: "" }], question: "" }, understand: { concepts: [{ name: "Concept", idea: "", example: "" }], interactives: [] }, build: { project: title, intro: "", steps: [""], links: [] } } },
    translations: { ar: "missing", fr: "missing" }, checkEnabled: false, reflectEnabled: false, strategies: [], strategyContent: { rationale: {} }, resources: [],
    history: [{ version: "0.1", date: TODAY, by: CM_NAME, summary: "Draft created in the Lesson Studio", status: "draft" }], source: "Created in studio", portal: studioPortal(id), flow: [],
  };
  if (sessions > 1) setSessions(l, sessions);
  return l;
}

export function createLesson(stageId: string, title: string, sessions = 1): string {
  const id = newId("l");
  upUpdate((d) => {
    const st = [d.stage, ...d.otherStages].find((s) => s.id === stageId)!;
    const number = d.lessons.filter((l) => l.stageId === stageId).length + 1;
    d.lessons.push(emptyLesson(id, title, sessions, { number, partId: st.parts[0]?.id ?? "", stageId }));
    st.lessonIds.push(id);
  });
  notify("Lesson created", "It is a draft: nobody else sees it until it is published.");
  return id;
}

/* ================================================================== */
/* Frameworks & stages */

export function StudioFrameworks() {
  const d = useUpData();
  const navigate = useNavigate();
  const [tab, setTab] = React.useState<"frameworks" | "stages">("frameworks");
  const [comp, setComp] = React.useState({ strand: "", text: "" });
  const [stageForm, setStageForm] = React.useState({ title: "", grades: "6, 7", sessions: 8 });
  const [newTitle, setNewTitle] = React.useState<Record<string, string>>({});
  const stages: Stage[] = [d.stage, ...d.otherStages];
  const lessonsOf = (s: Stage) => d.lessons.filter((l) => l.stageId === s.id).sort((a, b) => a.number - b.number);
  return (
    <div>
      <PageTitle title="Frameworks & stages" sub="The competencies CodeBrave teaches, how lessons map to them, and the stages of the curriculum." />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "frameworks", label: "Frameworks", count: d.frameworks.length }, { value: "stages", label: "Stages", count: stages.length }]} />
      {tab === "frameworks" && <div className="space-y-5">{d.frameworks.map((fw) => (
        <Panel key={fw.id} title={fw.name} sub={`${fw.owner} · ${fw.note}`} icon={fw.kind === "internal" ? <Waypoints /> : <Scale />} bodyClass={fw.competencies.length ? "p-0" : undefined}>
          {fw.kind === "external" && !fw.competencies.length ? (
            <div className="space-y-2 text-[13px]"><p>No official standards are stored in the platform, and the assistant does not invent them.</p><Button size="sm" variant="secondary" asChild><Link to="/studio/alignment"><Upload />Upload curriculum documents</Link></Button></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-canvas text-muted"><tr><th className="px-4 py-2 text-start font-medium">Strand</th><th className="px-4 py-2 text-start font-medium">Competency</th>{stages.flatMap(lessonsOf).map((l) => <th key={l.id} title={l.title} className="px-2 py-2 text-center font-medium">{l.stageId === d.stage.id ? "" : "S2 "}L{l.number}</th>)}</tr></thead>
                  <tbody className="divide-y divide-line">{fw.competencies.map((c) => (
                    <tr key={c.id}><td className="px-4 py-2 text-muted">{c.strand}</td><td className="px-4 py-2">{c.text}</td>
                      {stages.flatMap(lessonsOf).map((l) => { const on = l.competencies.includes(c.id); return <td key={l.id} className="px-2 py-2 text-center"><button aria-label={`${on ? "Unmap" : "Map"} ${l.title}`} onClick={() => updL(l.id, (x) => { x.competencies = on ? x.competencies.filter((k) => k !== c.id) : [...x.competencies, c.id]; }, "Competencies updated")} className={cn("inline-flex size-6 items-center justify-center rounded", on ? "bg-cb-impact text-white" : "border border-line text-transparent hover:border-cb-green")}><Check className="size-3.5" /></button></td>; })}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {fw.kind === "internal" && <div className="flex flex-wrap gap-2 border-t border-line p-3"><Input value={comp.strand} onChange={(e) => setComp({ ...comp, strand: e.target.value })} placeholder="Strand" className="h-8 w-44 text-[13px]" /><Input value={comp.text} onChange={(e) => setComp({ ...comp, text: e.target.value })} placeholder="Competency" className="h-8 min-w-60 flex-1 text-[13px]" /><Button size="sm" disabled={!comp.strand.trim() || !comp.text.trim()} onClick={() => { upUpdate((dd) => { const f = dd.frameworks.find((x) => x.id === fw.id)!; f.competencies.push({ id: `ct-${f.competencies.length + 1}-${newId("c").slice(-3)}`, strand: comp.strand.trim(), text: comp.text.trim() }); }); setComp({ strand: "", text: "" }); notify("Competency added"); }}><Plus />Add competency</Button></div>}
            </>
          )}
        </Panel>
      ))}</div>}
      {tab === "stages" && (
        <div className="space-y-4">
          {stages.map((s) => (
            <Panel key={s.id} title={s.title} sub={`${s.grades.length ? `Grades ${s.grades.join(" & ")}` : "Grades to confirm"} · ${s.sessions} session${s.sessions > 1 ? "s" : ""} · ${s.parts.map((p) => p.title).join(" · ")}`} action={<Pill tone={s.status === "implementing" ? "green" : "amber"} dot>{s.status === "implementing" ? "Being taught" : "In development"}</Pill>} bodyClass="p-0">
              <ul className="divide-y divide-line">{lessonsOf(s).map((l) => <li key={l.id}><Link to={`/studio/lessons/${l.id}`} className="flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-canvas"><span className="flex size-7 items-center justify-center rounded-md bg-cb-deep font-mono text-[12px] font-bold text-cb-green">{l.number}</span><span className="flex-1 text-[14px] font-medium">{l.title}</span><span className="text-[12px] text-muted">{l.sessions} session(s) · {l.strategies.map((k) => STRATEGY_INFO[k].label).join(", ") || "no strategy yet"}</span><StatusPill l={l} /></Link></li>)}</ul>
              {s.status === "in_development" ? (
                <div className="flex gap-2 border-t border-line p-3"><Input value={newTitle[s.id] ?? ""} onChange={(e) => setNewTitle({ ...newTitle, [s.id]: e.target.value })} placeholder="New lesson title" className="h-8 max-w-sm text-[13px]" /><Button size="sm" disabled={!newTitle[s.id]?.trim()} onClick={() => { const id = createLesson(s.id, newTitle[s.id].trim()); navigate(`/studio/lessons/${id}`); }}><Plus />New lesson</Button></div>
              ) : <p className="border-t border-line px-4 py-2 text-[12px] text-muted">This stage is being taught in schools. New lessons go into a stage in development.</p>}
            </Panel>
          ))}
          <Panel title="New stage" icon={<Plus />}>
            <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto]">
              <Input value={stageForm.title} onChange={(e) => setStageForm({ ...stageForm, title: e.target.value })} placeholder="e.g. Stage 3: Networks & communication" />
              <Input value={stageForm.grades} onChange={(e) => setStageForm({ ...stageForm, grades: e.target.value })} placeholder="Grades, e.g. 7, 8" />
              <Input type="number" value={stageForm.sessions} onChange={(e) => setStageForm({ ...stageForm, sessions: Number(e.target.value) })} />
              <Button disabled={!stageForm.title.trim()} onClick={() => { const id = newId("stage"); upUpdate((dd) => { dd.otherStages.push({ id, title: stageForm.title.trim(), sessions: stageForm.sessions || 1, grades: stageForm.grades.split(",").map((g) => Number(g.trim())).filter(Boolean), status: "in_development", frameworkId: dd.frameworks.find((f) => f.kind === "internal")?.id ?? "", parts: [{ id: `${id}-p1`, title: "Part 1", kit: "micro:bit" }], lessonIds: [] }); }); setStageForm({ title: "", grades: "6, 7", sessions: 8 }); notify("Stage created", "Add its first lesson."); }}><Plus />Create</Button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Assessments: pre/post builders and results analysis */

function ConceptBars({ rows }: { rows: { concept: string; pct: number; n: number }[] }) {
  if (!rows.length) return <Empty>No results yet.</Empty>;
  return <ul className="space-y-2">{rows.map((r) => <li key={r.concept}><div className="flex justify-between text-[13px]"><span>{tt(r.concept)}</span><span className="tabular text-muted">{r.pct}% · {tt("{n} answers", { n: r.n })}</span></div><Meter value={r.pct} tone={r.pct < 40 ? "amber" : "green"} className="mt-1" /></li>)}</ul>;
}

function AssessmentBuilder({ a }: { a: Assessment }) {
  const locked = a.status === "approved";
  const upd = (fn: (x: Assessment) => void) => upUpdate((d) => fn(d.assessments.find((y) => y.id === a.id)!));
  const ready = a.questions.length >= 4 && a.questions.every((q) => q.q.trim() && q.concept.trim() && q.options.filter((o) => o.trim()).length >= 2);
  return (
    <Panel title={a.title} sub={locked ? `Approved by ${a.approvedBy ?? "the Curriculum Manager"}. Locked so results stay comparable.` : "Draft. Each question needs a concept so results can be analysed."} action={locked ? <Pill tone="green" dot>Approved</Pill> : <Button size="sm" disabled={!ready} title={!ready ? "At least 4 complete questions, each with a concept" : undefined} onClick={() => { upd((x) => { x.status = "approved"; x.approvedBy = CM_NAME; }); notify("Assessment approved", "Teachers can give it at the end of the stage."); }}><Check />Approve for use</Button>}>
      <ol className="space-y-3">{a.questions.map((q, i) => (
        <li key={q.id} className="rounded-lg border border-line p-3">
          {locked ? (<><p className="text-[14px] font-medium">{i + 1}. {q.q}</p><p className="mt-1 text-[12px] text-muted">{q.options.map((o, k) => <span key={k} className={cn("me-3", k === q.answer && "font-semibold text-cb-impact")}>{k === q.answer ? "✓ " : ""}{o}</span>)}</p><Pill className="mt-1">{q.concept}</Pill></>) : (
            <div className="space-y-2">
              <div className="flex gap-2"><span className="mt-2 w-5 font-mono text-[13px] text-cb-impact">{i + 1}</span><Input value={q.q} onChange={(e) => upd((x) => { x.questions[i].q = e.target.value; })} placeholder="Question" /><button aria-label="Remove question" onClick={() => upd((x) => { x.questions.splice(i, 1); })} className="p-1 text-subtle hover:text-red-600"><Trash2 className="size-4" /></button></div>
              <div className="grid gap-1.5 ps-7 md:grid-cols-2">{q.options.map((o, k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={`${a.id}-${q.id}`} checked={q.answer === k} onChange={() => upd((x) => { x.questions[i].answer = k; })} className="accent-[#0c3b28]" aria-label="Correct answer" /><Input value={o} onChange={(e) => upd((x) => { x.questions[i].options[k] = e.target.value; })} className="h-8 text-[13px]" placeholder={`Option ${k + 1}`} /></label>)}</div>
              <div className="flex gap-2 ps-7"><Input value={q.concept} onChange={(e) => upd((x) => { x.questions[i].concept = e.target.value; })} placeholder="Concept tested" className="h-8 max-w-xs text-[12px]" />{q.options.length < 4 && <Button size="sm" variant="ghost" onClick={() => upd((x) => { x.questions[i].options.push(""); })}><Plus />Option</Button>}</div>
            </div>
          )}
        </li>
      ))}</ol>
      {!locked && <Button size="sm" variant="secondary" className="mt-3" onClick={() => upd((x) => { x.questions.push({ id: newId("q"), q: "", options: ["", "", ""], answer: 0, concept: "" }); })}><Plus />Add question</Button>}
    </Panel>
  );
}

export function StudioAssessments() {
  const d = useUpData();
  const lk = useUpLookup();
  const ai = useAIRun();
  const [tab, setTab] = React.useState<string>(new URLSearchParams(window.location.search).get("tab") ?? "curricula");
  const [draft, setDraft] = React.useState<AIResult | null>(null);
  const [kept, setKept] = React.useState<string[]>([]);
  const pre = d.assessments.find((a) => a.kind === "pre");
  // Every grade's pre-assessment counts: each result is read with its own grade's questions.
  const preIds = new Set(d.assessments.filter((a) => a.kind === "pre" && a.stageId === d.stage.id).map((a) => a.id));
  const preRes = d.results.filter((r) => preIds.has(r.assessmentId));
  const [school, setSchool] = React.useState("all");
  const filtered = preRes.filter((r) => school === "all" || lk.klass(lk.student(r.studentId)?.classId ?? "")?.schoolId === school);
  return (
    <div>
      <PageTitle title={tt("Assessments")} sub={tt("A pre- and a post-assessment for each curriculum and grade, and what approved results say about the lessons. Results are indicators for improving lessons, not grades.")} />
      <TabStrip value={tab} onChange={setTab} tabs={[{ value: "curricula", label: tt("By curriculum and grade") }, { value: "results", label: tt("Results analysis") }, ...(d.assessments.some((a) => a.id === tab) ? [{ value: tab, label: d.assessments.find((a) => a.id === tab)!.title }] : [])]} />
      {tab === "curricula" ? <CurriculumAssessments open={setTab} /> : tab === "results" ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-5">
            <Panel title={tt("Pre-assessment by concept")} sub={tt("{n} students · approved results only", { n: filtered.length })} action={<FilterSelect label={tt("School")} value={school} onChange={setSchool} options={[{ value: "all", label: tt("All schools") }, ...d.schools.map((s) => ({ value: s.id, label: s.name }))]} />}>
              {pre ? <ConceptBars rows={masteryOf(d, filtered)} /> : <Empty>{tt("No pre-assessment.")}</Empty>}
            </Panel>
            <Panel title={tt("Knowledge checks after each lesson")} sub={tt("Informal, from students who completed the check")}>
              <div className="space-y-4">{stage1Lessons(d).map((l) => { const res = d.results.filter((r) => r.assessmentId === `check:${l.id}`); return <div key={l.id}><p className="mb-1 text-[13px] font-semibold"><Link to={`/studio/lessons/${l.id}`} className="hover:underline">L{l.number} · {l.title}</Link> <span className="font-normal text-muted">({tt("{n} students", { n: res.length })})</span></p>{res.length ? <ConceptBars rows={conceptMastery((CHECK_CONCEPTS[l.id] ?? []).map((concept) => ({ concept })), res)} /> : <p className="text-[12px] text-muted">{tt("Not taught yet.")}</p>}</div>; })}</div>
            </Panel>
          </div>
          <div className="space-y-4">
            <Panel title={tt("What the results suggest")} icon={<Sparkles />}>
              {draft ? <AIDraftCard result={draft} acceptLabel={tt("Keep as notes")} onDiscard={() => setDraft(null)} onAccept={(items) => { setKept((k) => [...items, ...k]); setDraft(null); }} />
                : <AIChip busy={ai.busy === "as"} onClick={() => ai.run("as", () => assessmentInsight(d), setDraft)}>{tt("Analyse approved results")}</AIChip>}
              {kept.length > 0 && <ul className="mt-3 list-disc space-y-1 ps-4 text-[13px]">{kept.map((k) => <li key={k}>{k}</li>)}</ul>}
            </Panel>
            <div className="grid grid-cols-2 gap-3"><Figure label={tt("Pre-assessment")} value={pre?.status === "approved" ? tt("Approved") : tt("Draft")} sub={`${preRes.length} results`} /><Figure label={tt("Post-assessment")} value={d.assessments.find((a) => a.kind === "post")?.status === "approved" ? tt("Approved") : tt("Draft")} sub={tt("End of the stage")} /></div>
          </div>
        </div>
      ) : (() => { const a = d.assessments.find((x) => x.id === tab); return a ? <AssessmentBuilder a={a} /> : <Empty>{tt("Not found.")}</Empty>; })()}
    </div>
  );
}

/* ================================================================== */
/* Alignment: compare lessons with uploaded curriculum documents. Suggestions quote the document;
   nothing is invented, and every suggestion needs a decision by the Curriculum Manager. */

const PRACTICE_TEXT = `PRACTICE TEXT written for this prototype. It is NOT an official Lebanese curriculum document.
Grade 5 · Technology: Students identify the input, processing and output parts of everyday devices.
Grade 5 · Technology: Students follow and write a sequence of instructions to complete a task.
Grade 5 · Science: Students measure temperature with an instrument and record the readings.
Grade 6 · Technology: Students use repetition to make a set of instructions shorter.
Grade 6 · Technology: Students store and update information using a variable in a simple program.
Grade 6 · Science: Students explain how sensors detect changes in the environment.
Grade 6 · Mathematics: Students multiply a number of steps by a step length to estimate a distance.`;

const STOP = new Set(["the", "and", "that", "with", "their", "they", "this", "from", "will", "students", "student", "about", "using", "into", "have", "each", "other", "make", "more", "than", "them", "your", "able", "understand", "learn", "simple", "basic", "grade"]);
const words = (s: string) => [...new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))];
const stemHit = (a: string, b: string) => a.slice(0, 5) === b.slice(0, 5);

function suggestAlignment(doc: CurriculumDoc, l: Lesson): AlignmentSuggestion[] {
  const lines = (doc.text ?? "").split(/\r?\n/).map((t, i) => ({ t: t.trim(), n: i + 1 })).filter((x) => x.t.length > 15 && !/^practice text/i.test(x.t));
  const outcomes = l.plan.outcomes.length ? l.plan.outcomes : [l.focus];
  return outcomes.map((o) => {
    const kw = words(`${o} ${l.concepts.join(" ")}`);
    const scored = lines.map((x) => { const lw = words(x.t); const hits = kw.filter((k) => lw.some((w) => stemHit(k, w))); return { ...x, hits }; }).sort((a, b) => b.hits.length - a.hits.length);
    const best = scored[0];
    const base = { id: newId("al"), lessonId: l.id, docId: doc.id, outcome: o, subject: doc.subject, grade: doc.grades.join("/"), status: "pending" as const };
    if (best && best.hits.length >= 2) return { ...base, kind: "alignment" as const, excerpt: best.t, line: best.n, reasoning: `The outcome and line ${best.n} share the terms: ${best.hits.join(", ")}. Matching words is a starting point, not proof of alignment.`, suggestion: `Map “${o}” to line ${best.n} of “${doc.title}”. Check the official wording before using it in reports.` };
    return { ...base, kind: "complementary" as const, reasoning: `No line in “${doc.title}” shares two or more key terms with this outcome (looked for: ${kw.slice(0, 5).join(", ")}).`, suggestion: "Treat this outcome as complementary to the document, or check the document manually. Nothing has been assumed." };
  });
}

export function StudioAlignment() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [form, setForm] = React.useState({ title: "", kind: "national" as CurriculumDoc["kind"], subject: "Technology", grades: "5, 6", text: "" });
  const [file, setFile] = React.useState<{ name: string; size: string; text?: string } | null>(null);
  const [docId, setDocId] = React.useState(d.docs[0]?.id ?? "");
  const [lessonId, setLessonId] = React.useState(stage1Lessons(d)[0]?.id ?? "");
  const [status, setStatus] = React.useState<"pending" | "approved" | "rejected">("pending");
  const [editing, setEditing] = React.useState<Record<string, string>>({});
  const doc = d.docs.find((x) => x.id === docId);
  const addDoc = (x: Omit<CurriculumDoc, "id" | "uploadedBy" | "date">) => { const id = newId("doc"); upUpdate((dd) => { dd.docs.push({ id, ...x, uploadedBy: CM_NAME, date: TODAY }); }); setDocId(id); return id; };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const readable = /\.(txt|md)$/i.test(f.name);
    setFile({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB`, text: readable ? await f.text() : undefined });
    if (!form.title) setForm((s) => ({ ...s, title: f.name.replace(/\.[^.]+$/, "") }));
  };
  const list = d.alignment.filter((a) => a.status === status && (!docId || a.docId === docId));
  return (
    <div>
      <PageTitle title="Curriculum alignment" sub="Compare CodeBrave lessons with official curriculum documents that you upload. The assistant only quotes the documents. It never writes standards of its own." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <Panel title="Documents" icon={<FileText />} bodyClass="p-0">
            {d.docs.length ? <ul className="divide-y divide-line">{d.docs.map((x) => (
              <li key={x.id}><button onClick={() => setDocId(x.id)} className={cn("flex w-full flex-wrap items-center gap-2 px-4 py-2.5 text-start text-[13px] hover:bg-canvas", docId === x.id && "bg-cb-mint/30")}>
                <span className="min-w-0 flex-1"><span className="block font-medium">{x.title}</span><span className="block text-[12px] text-muted">{x.kind} · {x.subject} · Grades {x.grades.join(", ")} · {x.fileName} · {x.size} · {fmtDate(x.date, lang)}</span></span>
                {x.practice && <Pill tone="amber">Practice text</Pill>}{!x.text && <Pill tone="red">No text</Pill>}
              </button></li>
            ))}</ul> : <div className="p-4"><Empty>No documents yet. Upload the official curriculum documents you have, or paste the relevant sections.</Empty></div>}
          </Panel>
          <Panel title="Add a document" icon={<Upload />}>
            <div className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-line-strong px-4 py-4 text-center text-[13px] text-muted hover:bg-canvas">
                <Upload className="size-5" />{file ? <span className="text-fg">{file.name} · {file.size}{!file.text && " · text not extracted"}</span> : "Choose a file (.txt or .md are read; PDF/Word are stored without text)"}
                <input type="file" accept=".txt,.md,.pdf,.doc,.docx" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label="Type"><select className={selectCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as CurriculumDoc["kind"] })}><option value="national">National curriculum</option><option value="framework">Framework</option><option value="reference">Reference</option></select></Field>
                <Field label="Subject"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
                <Field label="Grades"><Input value={form.grades} onChange={(e) => setForm({ ...form, grades: e.target.value })} /></Field>
              </div>
              <Field label="Or paste the relevant sections" hint="The assistant can only cite text it can read."><Textarea rows={4} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></Field>
              <div className="flex flex-wrap gap-2">
                <Button disabled={!form.title.trim() || (!file && !form.text.trim())} onClick={() => { addDoc({ title: form.title.trim(), kind: form.kind, subject: form.subject, grades: form.grades.split(",").map((g) => Number(g.trim())).filter(Boolean), fileName: file?.name ?? "pasted text", size: file?.size ?? `${Math.max(1, Math.round(form.text.length / 1024))} KB`, text: (file?.text ?? form.text).trim() || undefined }); setFile(null); setForm({ ...form, title: "", text: "" }); notify("Document added"); }}><Plus />Add document</Button>
                {!d.docs.some((x) => x.practice) && <Button variant="ghost" onClick={() => { addDoc({ title: "Practice document (not official)", kind: "reference", subject: "Technology & Science", grades: [5, 6], fileName: "practice.txt", size: "1 KB", text: PRACTICE_TEXT, practice: true }); notify("Practice text added", "Clearly labelled. Replace it with the official documents.", "info"); }}>Try with a labelled practice text</Button>}
              </div>
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Suggest alignment" icon={<Scale />}>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Document"><select className={selectCls} value={docId} onChange={(e) => setDocId(e.target.value)}><option value="">Choose…</option>{d.docs.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
              <Field label="Lesson"><select className={selectCls} value={lessonId} onChange={(e) => setLessonId(e.target.value)}>{d.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></Field>
              <Button disabled={!doc?.text} onClick={() => { const l = d.lessons.find((x) => x.id === lessonId)!; const s = suggestAlignment(doc!, l); upUpdate((dd) => { dd.alignment = dd.alignment.filter((a) => !(a.docId === doc!.id && a.lessonId === l.id && a.status === "pending")); dd.alignment.push(...s); }); setStatus("pending"); notify(`${s.length} suggestions to review`, `${s.filter((x) => x.kind === "alignment").length} quote the document; the rest found no match.`, "ai"); }}><Sparkles />Suggest</Button>
            </div>
            {doc && !doc.text && <p className="mt-2 text-[13px] text-red-800">This document has no readable text, so no suggestions can be made. Paste the relevant sections to use it.</p>}
            {doc?.practice && <p className="mt-2 text-[12px] text-amber-800">You are using the practice text. Suggestions from it are for trying the workflow only.</p>}
          </Panel>
          <TabStrip value={status} onChange={setStatus} tabs={(["pending", "approved", "rejected"] as const).map((s) => ({ value: s, label: s === "pending" ? "To review" : s === "approved" ? "Approved" : "Rejected", count: d.alignment.filter((a) => a.status === s && (!docId || a.docId === docId)).length }))} />
          {list.length ? <div className="space-y-3">{list.map((a) => (
            <div key={a.id} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-center gap-2 text-[12px]"><Pill tone={a.kind === "alignment" ? "green" : a.kind === "gap" ? "red" : "grey"}>{a.kind}</Pill><Link to={`/studio/lessons/${a.lessonId}`} className="font-medium hover:underline">{lk.lesson(a.lessonId)?.title}</Link><span className="text-muted">· {d.docs.find((x) => x.id === a.docId)?.title} · {a.subject} · Grade {a.grade}</span>{a.edited && <Pill tone="blue">edited</Pill>}</div>
              <p className="mt-2 text-[14px]"><span className="text-muted">Outcome:</span> {a.outcome}</p>
              {a.excerpt && <blockquote className="mt-2 flex gap-2 rounded-lg bg-canvas px-3 py-2 text-[13px]"><Quote className="mt-0.5 size-4 shrink-0 text-cb-impact" /><span>{a.excerpt} <span className="text-muted">(line {a.line})</span></span></blockquote>}
              <p className="mt-2 text-[12px] text-muted"><b>Why:</b> {a.reasoning}</p>
              {editing[a.id] !== undefined ? <div className="mt-2 flex gap-2"><Input value={editing[a.id]} onChange={(e) => setEditing({ ...editing, [a.id]: e.target.value })} className="h-8 text-[13px]" /><Button size="sm" onClick={() => { upUpdate((dd) => { const x = dd.alignment.find((y) => y.id === a.id)!; x.suggestion = editing[a.id]; x.edited = true; }); const n = { ...editing }; delete n[a.id]; setEditing(n); }}><Check /></Button></div> : <p className="mt-1 text-[13px]">{a.suggestion}</p>}
              {a.status === "pending" ? <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => { upUpdate((dd) => { const x = dd.alignment.find((y) => y.id === a.id)!; x.status = "approved"; x.decidedBy = CM_NAME; }); notify("Alignment approved"); }}><Check />Approve</Button>
                <Button size="sm" variant="secondary" onClick={() => setEditing({ ...editing, [a.id]: a.suggestion })}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => { upUpdate((dd) => { const x = dd.alignment.find((y) => y.id === a.id)!; x.status = "rejected"; x.decidedBy = CM_NAME; }); notify("Rejected"); }}><X />Reject</Button>
              </div> : <p className="mt-2 text-[12px] text-muted">{a.status === "approved" ? "Approved" : "Rejected"} by {a.decidedBy}</p>}
            </div>
          ))}</div> : <Empty>{status === "pending" ? "Choose a document and a lesson, then ask for suggestions." : "Nothing here yet."}</Empty>}
        </div>
      </div>
    </div>
  );
}

/** Small stage switcher used on the studio home. */
export function StageSeg({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const d = useUpData();
  return <Seg value={value} onChange={onChange} options={[d.stage, ...d.otherStages].map((s) => ({ value: s.id, label: s.title.split(":")[0] }))} />;
}
