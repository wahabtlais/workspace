import * as React from "react";
import { Eye, Lock, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { upUpdate } from "../store";
import { latestRelease } from "../versions";
import { BALLERINA_CONTENT, BLOCK_LABEL, MOMENT_PARTS, liveScenes, momentContent, type BlockKey, type LiveContent, type LiveMomentContent, type LiveQuestion } from "../learn/live/content";
import { ACTIVITY, LIVE_FLOW } from "../learn/live/model";
import { LiveSessionProvider, liveActions, useLiveSession } from "../learn/live/state";
import { MomentPreview } from "../learn/live/Live";
import type { FlowActivity, Lesson } from "../types";
import { Panel, Pill } from "../ui";
import { markEdited, pendingVersion } from "./Studio";

/* Curriculum Manager: the content of a specialised Student Portal lesson (Dancing Ballerina), with a live
   preview of the real student screen built from the working draft. Every change is saved to the draft
   (a new version for review); classes keep the release they are taught until the Project Manager moves them.
   Only what makes sense to author is editable: words, questions, answers, feedback, steps, challenge ideas and
   goals. The Scratch stage, blocks and scripts, the order and kind of moments, and buttons stay in code. */

type Sel = { kind: "lesson" } | { kind: "scene"; id: string } | { kind: "moment"; id: string };
const PART_LABEL: Record<string, string> = { heading: "Heading", lead: "Introduction", outro: "After the last point" };

export function LiveContentEditor({ l, onFlow }: { l: Lesson; onFlow: (activityId: string, p: Partial<FlowActivity>, summary: string) => void }) {
  const c = l.experience?.runtime === "scratch-live" ? l.experience.content : undefined;
  const [sel, setSel] = React.useState<Sel>({ kind: "moment", id: "s2.2" });
  if (!c) return null;
  const scenes = liveScenes(c);
  const edit = (summary: string, fn: (c: LiveContent) => void) => upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === l.id)!;
    if (x.experience?.runtime !== "scratch-live") return;
    fn(x.experience.content);
    markEdited(x, `Lesson content: ${summary}`);
  });
  /** Edits one moment's content (created from the built-in draft if the lesson has none yet). */
  const editMoment = (id: string, summary: string, fn: (m: LiveMomentContent) => void) => edit(summary, (cc) => { fn(cc.moments[id] ??= JSON.parse(JSON.stringify(momentContent(BALLERINA_CONTENT, id)))); });
  const previewId = sel.kind === "moment" ? sel.id : sel.kind === "scene" ? scenes.find((s) => s.id === sel.id)?.moments[0]?.id ?? "s1.1" : "s1.1";
  const pending = pendingVersion(l);
  const released = latestRelease(l)?.version;

  return (
    <div className="space-y-4">
      <Panel title="Lesson content" sub="What students read and answer in this lesson. Edits save to the draft; the live preview shows the draft as students will see it.">
        <div className="grid gap-3 text-[12.5px] md:grid-cols-3">
          <div className="rounded-lg bg-cb-mint/30 px-3 py-2"><p className="font-semibold text-cb-deep"><Pencil className="me-1 inline size-3" />Editable here</p><p className="text-muted">Lesson title, mission, introduction and goals; scene titles and goals; moment titles and guide lines; instructions and steps; questions, options, right answers, hints and explanations; challenge ideas; reflection statements; teacher guidance and student instructions.</p></div>
          <div className="rounded-lg bg-amber-50 px-3 py-2"><p className="font-semibold text-amber-900"><Lock className="me-1 inline size-3" />Fixed in code</p><p className="text-muted">The Scratch stage and blocks, the scripts each moment shows, the order and kind of moments, how a challenge idea is recognised, and button labels. Changing these needs a developer.</p></div>
          <div className="rounded-lg bg-sky-50 px-3 py-2"><p className="font-semibold text-sky-900">Versions</p><p className="text-muted">Published: v{released ?? "none"}.{pending ? ` Your changes are in v${pending.version.replace("-draft", "")} (${pending.status.replace("_", " ")}). Classes see them only once it is published, and classes already teaching the lesson only when they are moved to it.` : " Any change opens a new version for review."}</p></div>
        </div>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_minmax(360px,430px)]">
        <nav aria-label="Lesson content" className="space-y-1 self-start rounded-xl bg-surface p-2 text-[13px] shadow-card ring-1 ring-line xl:sticky xl:top-6">
          <NavItem on={sel.kind === "lesson"} onClick={() => setSel({ kind: "lesson" })}>Lesson</NavItem>
          {scenes.map((s, i) => (
            <div key={s.id} className="pt-1">
              <NavItem on={sel.kind === "scene" && sel.id === s.id} onClick={() => setSel({ kind: "scene", id: s.id })} strong>Scene {i + 1} · {s.title}</NavItem>
              {s.moments.map((m) => <NavItem key={m.id} on={sel.kind === "moment" && sel.id === m.id} onClick={() => setSel({ kind: "moment", id: m.id })} indent>{m.title}</NavItem>)}
            </div>
          ))}
        </nav>

        <div className="min-w-0 space-y-3">
          {sel.kind === "lesson" && (
            <Panel title="Lesson">
              <div className="space-y-3">
                <TextF label="Lesson title" value={c.title} onSave={(v) => edit("lesson title", (cc) => { cc.title = v; })} />
                <TextF label="Mission (one line)" value={c.line} onSave={(v) => edit("mission", (cc) => { cc.line = v; })} />
                <TextF label="Introduction" long value={c.intro} onSave={(v) => edit("introduction", (cc) => { cc.intro = v; })} />
                <ListF label="Learning goals (shown to students)" items={c.learn} onSave={(xs) => edit("learning goals", (cc) => { cc.learn = xs; })} addLabel="Add a goal" />
              </div>
            </Panel>
          )}
          {sel.kind === "scene" && (() => {
            const s = c.scenes.find((x) => x.id === sel.id) ?? BALLERINA_CONTENT.scenes.find((x) => x.id === sel.id)!;
            const upd = (label: string, fn: (x: { title: string; goal: string }) => void) => edit(`scene ${label}`, (cc) => { const x = cc.scenes.find((y) => y.id === sel.id); if (x) fn(x); else { const n = { ...s }; fn(n); cc.scenes.push(n); } });
            return (
              <Panel title={`Scene ${scenes.findIndex((x) => x.id === sel.id) + 1}`}>
                <div className="space-y-3">
                  <TextF label="Scene title" value={s.title} onSave={(v) => upd("title", (x) => { x.title = v; })} />
                  <TextF label="Learning goal" value={s.goal} onSave={(v) => upd("goal", (x) => { x.goal = v; })} />
                </div>
              </Panel>
            );
          })()}
          {sel.kind === "moment" && <MomentForm key={sel.id} id={sel.id} l={l} c={c} editMoment={editMoment} onFlow={onFlow} />}
        </div>

        <div className="min-w-0 space-y-2 self-start xl:sticky xl:top-6">
          <LiveSessionProvider preview={l}>
            <PreviewHeader />
            <div className="max-h-[calc(100dvh-140px)] overflow-y-auto rounded-[28px] bg-[#f6f8fb] p-3 ring-1 ring-line">
              <MomentPreview id={previewId} />
            </div>
          </LiveSessionProvider>
        </div>
      </div>
    </div>
  );
}

function PreviewHeader() {
  const { key } = useLiveSession();
  return (
    <div className="flex items-center gap-2 px-1 text-[12.5px]">
      <Eye className="size-4 text-cb-impact" /><span className="font-semibold">Live preview · draft</span>
      <span className="text-muted">Nothing here is saved.</span>
      <button onClick={() => liveActions(key).reset()} className="ms-auto inline-flex items-center gap-1 font-semibold text-cb-impact hover:underline"><RotateCcw className="size-3.5" />Start again</button>
    </div>
  );
}

function NavItem({ on, onClick, children, indent, strong }: { on: boolean; onClick: () => void; children: React.ReactNode; indent?: boolean; strong?: boolean }) {
  return <button onClick={onClick} aria-current={on ? "true" : undefined} className={cn("block w-full truncate rounded-md px-2 py-1 text-start", indent && "ps-5", strong && "font-semibold", on ? "bg-cb-deep text-white" : "hover:bg-canvas")}>{children}</button>;
}

/* ---------------- one moment ---------------- */

function MomentForm({ id, l, c, editMoment, onFlow }: {
  id: string; l: Lesson; c: LiveContent;
  editMoment: (id: string, summary: string, fn: (m: LiveMomentContent) => void) => void;
  onFlow: (activityId: string, p: Partial<FlowActivity>, summary: string) => void;
}) {
  const m = momentContent(c, id);
  const parts = MOMENT_PARTS[id] ?? [];
  const a = l.flow?.find((x) => x.moments?.includes(id));
  const kind = LIVE_FLOW.find((f) => f.m.id === id)?.m.act;
  const set = (summary: string, fn: (mm: LiveMomentContent) => void) => editMoment(id, `${m.title}, ${summary}`, fn);
  return (
    <>
      <Panel title={m.title} sub={kind ? ACTIVITY[kind].label : undefined}>
        <div className="space-y-3">
          <TextF label="Moment title" value={m.title} onSave={(v) => set("title", (x) => { x.title = v; })} />
          <TextF label="Guide line under the moment" hint="Empty: the guide stays quiet." value={m.guide ?? ""} onSave={(v) => set("guide line", (x) => { if (v.trim()) x.guide = v; else delete x.guide; })} />
          {parts.filter((p) => p === "heading" || p === "lead" || p === "outro").map((p) => (
            <TextF key={p} label={PART_LABEL[p]} long={p !== "heading"} value={(m[p] as string | undefined) ?? ""} onSave={(v) => set(PART_LABEL[p].toLowerCase(), (x) => { (x as unknown as Record<string, unknown>)[p] = v; })} />
          ))}
          {parts.includes("points") && <ListF label="The teacher's points, one at a time" items={m.points ?? []} fixed onSave={(xs) => set("demonstration points", (x) => { x.points = xs; })} />}
          {parts.includes("done") && m.done && <PairF label="When the student has flipped through the costumes" value={m.done} onSave={(v) => set("feedback", (x) => { x.done = v; })} />}
        </div>
      </Panel>

      {parts.includes("poll") && m.poll && (
        <Panel title="Question with no right answer" sub="Students choose an idea and share it. Answers are kept for the teacher, never marked right or wrong.">
          <div className="space-y-3">
            <TextF label="Question" value={m.poll.prompt} onSave={(v) => set("question", (x) => { x.poll!.prompt = v; })} />
            <TextF label="Note under the question" value={m.poll.note ?? ""} onSave={(v) => set("note", (x) => { x.poll!.note = v; })} />
            {m.poll.options.map((o, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-line p-2.5">
                <div className="flex items-end gap-2"><div className="flex-1"><TextF label={`Option ${i + 1}`} value={o.label} onSave={(v) => set(`option ${i + 1}`, (x) => { x.poll!.options[i].label = v; })} /></div>
                  {m.poll!.options.length > 2 && <RemoveBtn onClick={() => set(`option ${i + 1} removed`, (x) => { x.poll!.options.splice(i, 1); })} />}</div>
                <TextF label="Reply when chosen" value={o.reply} onSave={(v) => set(`reply ${i + 1}`, (x) => { x.poll!.options[i].reply = v; })} />
              </div>
            ))}
            {m.poll.options.length < 4 && <Button size="sm" variant="secondary" onClick={() => set("option added", (x) => { x.poll!.options.push({ label: "New idea", reply: "" }); })}><Plus />Add an option</Button>}
          </div>
        </Panel>
      )}

      {parts.includes("question") && m.question && (
        <Panel title="Question" sub="One right answer: answers are checked automatically. The first answer is what the teacher sees as right or wrong.">
          <QuestionF q={m.question} onChange={(summary, fn) => set(summary, (x) => fn(x.question!))} />
        </Panel>
      )}
      {parts.includes("reveal") && m.reveal && <Panel title="After the question"><PairF label="The teacher's idea" value={m.reveal} onSave={(v) => set("teacher's idea", (x) => { x.reveal = v; })} /></Panel>}

      {parts.includes("steps") && (
        <Panel title="Code-along steps" sub="Students tick each step when it's done in Scratch. A step can point to a block with Show me.">
          <StepsF steps={m.steps ?? []} onSave={(xs) => set("steps", (x) => { x.steps = xs; })} />
        </Panel>
      )}

      {parts.includes("ideas") && (
        <Panel title="Challenge ideas" sub="Ideas the dance sandbox recognises when students try them. Hints never give the answer.">
          <div className="space-y-2.5">
            {(m.ideas ?? []).map((idea, i) => (
              <div key={idea.id} className={cn("space-y-2 rounded-lg border p-2.5", idea.off ? "border-dashed border-line opacity-70" : "border-line")}>
                <label className="flex items-center gap-2 text-[12.5px] font-medium"><input type="checkbox" checked={!idea.off} onChange={(e) => set(`idea ${idea.id} ${e.target.checked ? "on" : "off"}`, (x) => { if (e.target.checked) delete x.ideas![i].off; else x.ideas![i].off = true; })} />Offer this idea</label>
                <TextF label="Challenge" value={idea.title} onSave={(v) => set("challenge", (x) => { x.ideas![i].title = v; })} />
                <TextF label="Hint" value={idea.hint} onSave={(v) => set("challenge hint", (x) => { x.ideas![i].hint = v; })} />
              </div>
            ))}
          </div>
        </Panel>
      )}

      {parts.includes("likes") && <Panel title="What students can like in a friend's dance"><ListF label="Options" items={m.likes ?? []} onSave={(xs) => set("likes", (x) => { x.likes = xs; })} addLabel="Add an option" /></Panel>}

      {parts.includes("reflect") && m.reflect && (
        <Panel title="Reflection" sub="Self-ratings are kept for the teacher to read; they are never scored. The block question is checked automatically.">
          <div className="space-y-3">
            <ListF label="“I can…” statements" items={m.reflect.can} onSave={(xs) => set("I can statements", (x) => { x.reflect!.can = xs; })} addLabel="Add a statement" />
            <ListF label="Self-rating labels (lowest first)" items={m.reflect.scale} fixed onSave={(xs) => set("rating labels", (x) => { x.reflect!.scale = xs; })} />
            <p className="pt-1 text-[12.5px] font-semibold">Block question</p>
            <QuestionF q={m.reflect.block} locked onChange={(summary, fn) => set(`block question ${summary}`, (x) => fn(x.reflect!.block))} />
          </div>
        </Panel>
      )}

      {a && (
        <Panel title="Activity in the lesson flow" sub={`${a.title}. Also in the Lesson flow tab and the Teacher Portal run sheet.`}>
          <div className="space-y-3">
            <TextF label="Teacher guidance (run sheet)" long value={a.teacher} onSave={(v) => onFlow(a.id, { teacher: v }, `Teacher guidance edited: ${a.title}`)} />
            <TextF label="Student instruction (shown on the student's screen)" long value={a.studentText ?? ""} onSave={(v) => onFlow(a.id, { studentText: v, studentStatus: "proposed" }, `Student instruction edited: ${a.title}`)} />
          </div>
        </Panel>
      )}
    </>
  );
}

/* ---------------- fields ---------------- */

function QuestionF({ q, onChange, locked }: { q: LiveQuestion; onChange: (summary: string, fn: (q: LiveQuestion) => void) => void; locked?: boolean }) {
  const remove = (i: number) => onChange(`option ${i + 1} removed`, (x) => {
    x.options.splice(i, 1);
    if (x.answer > i) x.answer -= 1; else if (x.answer === i) x.answer = 0;
  });
  return (
    <div className="space-y-3">
      <TextF label="Question" long value={q.prompt} onSave={(v) => onChange("question", (x) => { x.prompt = v; })} />
      <fieldset className="space-y-2">
        <legend className="text-[12.5px] font-medium">Options{locked ? " (the blocks: fixed)" : ": mark the right answer"}</legend>
        {q.options.map((o, i) => (
          <div key={i} className={cn("space-y-2 rounded-lg border p-2.5", q.answer === i ? "border-cb-green bg-cb-mint/20" : "border-line")}>
            <div className="flex items-end gap-2">
              <label className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium"><input type="radio" checked={q.answer === i} disabled={locked} onChange={() => onChange("right answer", (x) => { x.answer = i; })} className="accent-[#0c3b28]" />Right</label>
              <div className="flex-1">{locked ? <p className="pb-2 text-[13px] font-medium">{o.label}</p> : <TextF label={`Option ${i + 1}`} value={o.label} onSave={(v) => onChange(`option ${i + 1}`, (x) => { x.options[i].label = v; })} />}</div>
              {!locked && q.options.length > 2 && <RemoveBtn onClick={() => remove(i)} />}
            </div>
            {q.answer !== i && <TextF label="Feedback when chosen" value={o.why ?? ""} onSave={(v) => onChange(`feedback ${i + 1}`, (x) => { x.options[i].why = v; })} />}
          </div>
        ))}
        {!locked && q.options.length < 4 && <Button size="sm" variant="secondary" onClick={() => onChange("option added", (x) => { x.options.push({ label: "New option", why: "" }); })}><Plus />Add an option</Button>}
      </fieldset>
      <TextF label="Explanation after the right answer" long value={q.explain} onSave={(v) => onChange("explanation", (x) => { x.explain = v; })} />
      {!locked && <TextF label="Hint after a wrong answer" value={q.hint ?? ""} onSave={(v) => onChange("hint", (x) => { x.hint = v; })} />}
      {!locked && <TextF label="Then (shown once answered)" hint="Optional, e.g. what to check on the stage." value={q.after ?? ""} onSave={(v) => onChange("follow-up", (x) => { if (v.trim()) x.after = v; else delete x.after; })} />}
      <TextF label="Concept (for class insights)" value={q.concept ?? ""} onSave={(v) => onChange("concept", (x) => { x.concept = v; })} />
    </div>
  );
}

function StepsF({ steps, onSave }: { steps: { text: string; block?: BlockKey }[]; onSave: (xs: { text: string; block?: BlockKey }[]) => void }) {
  return (
    <div className="space-y-2">
      {steps.map((s, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 rounded-lg border border-line p-2.5">
          <div className="min-w-[220px] flex-1"><TextF label={`Step ${i + 1}`} value={s.text} onSave={(v) => onSave(steps.map((x, k) => (k === i ? { ...x, text: v } : x)))} /></div>
          <label className="text-[12px] font-medium">Show me points to
            <select value={s.block ?? ""} onChange={(e) => onSave(steps.map((x, k) => (k === i ? { text: x.text, ...(e.target.value ? { block: e.target.value as BlockKey } : {}) } : x)))} className="mt-1 block h-9 rounded-md border border-line bg-surface px-2 text-[12.5px]">
              <option value="">No block</option>
              {(Object.keys(BLOCK_LABEL) as BlockKey[]).map((b) => <option key={b} value={b}>{BLOCK_LABEL[b]}</option>)}
            </select>
          </label>
          {steps.length > 1 && <RemoveBtn onClick={() => onSave(steps.filter((_, k) => k !== i))} />}
        </div>
      ))}
      <Button size="sm" variant="secondary" onClick={() => onSave([...steps, { text: "New step" }])}><Plus />Add a step</Button>
    </div>
  );
}

function PairF({ label, value, onSave }: { label: string; value: { title: string; text: string }; onSave: (v: { title: string; text: string }) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-[12.5px] font-medium">{label}</p>
      <TextF label="Title" value={value.title} onSave={(v) => onSave({ ...value, title: v })} />
      <TextF label="Text" long value={value.text} onSave={(v) => onSave({ ...value, text: v })} />
    </div>
  );
}

/** A list of short texts. `fixed`: the number of items can't change. */
function ListF({ label, items, onSave, addLabel, fixed }: { label: string; items: string[]; onSave: (xs: string[]) => void; addLabel?: string; fixed?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[12.5px] font-medium">{label}</p>
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1"><TextF label="" ariaLabel={`${label}, item ${i + 1}`} value={it} onSave={(v) => onSave(items.map((x, k) => (k === i ? v : x)))} /></div>
          {!fixed && items.length > 1 && <RemoveBtn onClick={() => onSave(items.filter((_, k) => k !== i))} />}
        </div>
      ))}
      {!fixed && <Button size="sm" variant="ghost" onClick={() => onSave([...items, ""])}><Plus />{addLabel ?? "Add"}</Button>}
    </div>
  );
}

/** A text field saved when it loses focus (one draft change per edit, not per key). **bold** marks emphasis. */
function TextF({ label, ariaLabel, value, onSave, long, hint }: { label: string; ariaLabel?: string; value: string; onSave: (v: string) => void; long?: boolean; hint?: string }) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => { setV(value); }, [value]);
  const commit = () => { if (v !== value) onSave(v); };
  return (
    <label className="block text-[12.5px] font-medium">
      {label && <span className="flex items-center gap-2">{label}{v !== value && <Pill tone="amber">Not saved yet</Pill>}</span>}
      {long
        ? <Textarea rows={2} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} aria-label={ariaLabel} className={cn(label && "mt-1")} />
        : <Input value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} aria-label={ariaLabel} className={cn(label && "mt-1")} />}
      {hint && <span className="mt-0.5 block text-[11.5px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label="Remove" className="mb-1.5 rounded-md p-1.5 text-subtle hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>;
}
