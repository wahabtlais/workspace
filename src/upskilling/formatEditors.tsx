import * as React from "react";
import { ArrowDown, ArrowUp, ImagePlus, Info, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { Interaction, InteractionType, SortItem, VisualFrame } from "./types";
import { FORMAT_DEFS } from "./activityFormats";
import { AIChip, Field, selectCls } from "./ui";
import { visualFor } from "./studioAI";

/* Lesson Studio editors for the native activity formats, one per format in FORMAT_DEFS (activityFormats.tsx).
   They edit the format's configuration only; the Student Portal renderer reads the same configuration, so the
   preview next to the editor is what students get. Written for Curriculum Managers: plain labels, one thing
   per field, the student-facing wording marked as such. */

type EditorProps<K extends keyof Interaction> = { it: Interaction; cfg: NonNullable<Interaction[K]>; set: (p: Partial<Interaction>) => void };

const iconBtn = "rounded p-1 text-muted hover:bg-canvas hover:text-fg disabled:opacity-30";
const move = <T,>(xs: T[], i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= xs.length) return xs; const out = [...xs]; [out[i], out[j]] = [out[j], out[i]]; return out; };
const rid = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

/** A short list of lines, each with move up/down and remove: steps, items in order, groups. */
export function ListEditor({ label, hint, items, onChange, placeholder, min = 0, max = 12, numbered, addLabel = "Add" }: {
  label: string; hint?: string; items: string[]; onChange: (xs: string[]) => void; placeholder?: (i: number) => string; min?: number; max?: number; numbered?: boolean; addLabel?: string;
}) {
  return (
    <div>
      <p className="text-[13px] font-medium">{label}</p>
      {hint && <p className="text-[12px] text-muted">{hint}</p>}
      <ol className="mt-1.5 space-y-1.5">
        {items.map((x, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {numbered && <span className="w-5 shrink-0 text-end font-mono text-[12px] text-muted">{i + 1}.</span>}
            <Input value={x} onChange={(e) => onChange(items.map((y, k) => (k === i ? e.target.value : y)))} placeholder={placeholder?.(i)} aria-label={`${label} ${i + 1}`} />
            <button className={iconBtn} disabled={i === 0} onClick={() => onChange(move(items, i, -1))} aria-label="Move up"><ArrowUp className="size-4" /></button>
            <button className={iconBtn} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, 1))} aria-label="Move down"><ArrowDown className="size-4" /></button>
            <button className={cn(iconBtn, "hover:text-red-600")} disabled={items.length <= min} onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="Remove"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ol>
      {items.length < max && <Button size="sm" variant="ghost" className="mt-1" onClick={() => onChange([...items, ""])}><Plus />{addLabel}</Button>}
    </div>
  );
}

function QuizEditor({ cfg: q, set }: EditorProps<"quiz">) {
  const upd = (p: Partial<typeof q>) => set({ quiz: { ...q, ...p } });
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="text-[13px] font-medium">Answers</legend>
        <p className="text-[12px] text-muted">Select the right answer. Students can try again after a wrong one.</p>
        <div className="mt-1.5 space-y-1.5">
          {q.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="quiz-right" checked={q.answer === i} onChange={() => upd({ answer: i })} aria-label={`Answer ${i + 1} is the right one`} className="size-4 accent-[var(--color-cb-impact,#0f766e)]" />
              <Input value={o} onChange={(e) => upd({ options: q.options.map((x, k) => (k === i ? e.target.value : x)) })} placeholder={`Answer ${i + 1}`} aria-label={`Answer ${i + 1}`} className={cn(q.answer === i && "border-cb-impact")} />
              {q.answer === i && <span className="shrink-0 rounded bg-cb-mint px-1.5 text-[11px] font-semibold text-cb-deep">Right</span>}
              {q.options.length > 2 && <button onClick={() => upd({ options: q.options.filter((_, k) => k !== i), answer: q.answer > i ? q.answer - 1 : q.answer === i ? 0 : q.answer })} className={cn(iconBtn, "hover:text-red-600")} aria-label={`Remove answer ${i + 1}`}><Trash2 className="size-4" /></button>}
            </div>
          ))}
        </div>
        {q.options.length < 6 && <Button size="sm" variant="ghost" className="mt-1" onClick={() => upd({ options: [...q.options, ""] })}><Plus />Add an answer</Button>}
      </fieldset>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Feedback after the right answer"><Input value={q.explain} onChange={(e) => upd({ explain: e.target.value })} placeholder="Why it is right, in one sentence" /></Field>
        <Field label="Feedback after a wrong answer (optional)"><Input value={q.retry ?? ""} onChange={(e) => upd({ retry: e.target.value || undefined })} placeholder="A nudge, not the answer" /></Field>
      </div>
      <ConceptField value={q.concept} onChange={(concept) => upd({ concept })} />
    </div>
  );
}

function ConceptField({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  return <Field label="Concept it checks (for teacher insights)" hint="Teachers see results grouped by concept. Not shown to students."><Input value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} placeholder="e.g. Loops" className="max-w-xs" /></Field>;
}

function OrderEditor({ cfg: o, set }: EditorProps<"order">) {
  const upd = (p: Partial<typeof o>) => set({ order: { ...o, ...p } });
  return (
    <div className="space-y-3">
      <ListEditor label="Steps in the right order" hint="Write them in the correct order. Students see them shuffled." items={o.items} onChange={(items) => upd({ items })} numbered min={2} addLabel="Add a step" placeholder={(i) => `Step ${i + 1}`} />
      <Field label="Feedback when the order is right"><Input value={o.explain ?? ""} onChange={(e) => upd({ explain: e.target.value || undefined })} /></Field>
      <ConceptField value={o.concept} onChange={(concept) => upd({ concept })} />
    </div>
  );
}

function SortEditor({ cfg: s, set }: EditorProps<"sort">) {
  const upd = (p: Partial<typeof s>) => set({ sort: { ...s, ...p } });
  const item = (i: number, p: Partial<SortItem>) => upd({ items: s.items.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-3">
      <ListEditor label="Groups" hint="Two or three groups students sort the cards into." items={s.groups} min={2} max={4} addLabel="Add a group" placeholder={(i) => (i === 0 ? "e.g. Computer" : i === 1 ? "e.g. Not a computer" : "Group name")}
        onChange={(groups) => upd({ groups, items: s.items.map((x) => ({ ...x, group: Math.min(x.group, groups.length - 1) })) })} />
      <div>
        <p className="text-[13px] font-medium">Cards</p>
        <p className="text-[12px] text-muted">Each card has a right group. “Why” is shown once a student places it.</p>
        <div className="mt-1.5 space-y-2">
          {s.items.map((x, i) => (
            <div key={x.id} className="rounded-lg border border-line p-2">
              <div className="grid grid-cols-[56px_1fr_minmax(120px,170px)_auto] items-center gap-1.5">
                <Input value={x.emoji ?? ""} onChange={(e) => item(i, { emoji: e.target.value || undefined })} aria-label={`Card ${i + 1} picture (emoji)`} placeholder="🙂" />
                <Input value={x.label} onChange={(e) => item(i, { label: e.target.value })} aria-label={`Card ${i + 1} name`} placeholder="e.g. Washing machine" />
                <select className={selectCls} value={x.group} onChange={(e) => item(i, { group: Number(e.target.value) })} aria-label={`Right group for card ${i + 1}`}>
                  {s.groups.map((g, k) => <option key={k} value={k}>{g.trim() || `Group ${k + 1}`}</option>)}
                </select>
                <button onClick={() => upd({ items: s.items.filter((_, k) => k !== i) })} className={cn(iconBtn, "hover:text-red-600")} aria-label={`Remove card ${i + 1}`}><Trash2 className="size-4" /></button>
              </div>
              <Input value={x.why ?? ""} onChange={(e) => item(i, { why: e.target.value || undefined })} className="mt-1.5" aria-label={`Why card ${i + 1} belongs there`} placeholder="Why it belongs there (shown to students)" />
            </div>
          ))}
        </div>
        <Button size="sm" variant="ghost" className="mt-1" onClick={() => upd({ items: [...s.items, { id: rid("s"), label: "", group: 0 }] })}><Plus />Add a card</Button>
      </div>
      <Field label="Feedback when every card is right"><Input value={s.explain ?? ""} onChange={(e) => upd({ explain: e.target.value || undefined })} /></Field>
      <ConceptField value={s.concept} onChange={(concept) => upd({ concept })} />
    </div>
  );
}

function EventsEditor({ cfg: ev, set }: EditorProps<"events">) {
  const upd = (p: Partial<typeof ev>) => set({ events: { ...ev, ...p } });
  const obj = (i: number, p: Partial<(typeof ev.objects)[number]>) => upd({ objects: ev.objects.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium">Objects students click</p>
      <div className="hidden grid-cols-[56px_1fr_1fr_1.4fr_28px] gap-1.5 text-[11.5px] text-muted sm:grid" aria-hidden><span>Picture</span><span>Name</span><span>Event</span><span>What happens</span><span /></div>
      {ev.objects.map((o, i) => (
        <div key={o.id} className="grid grid-cols-[56px_1fr_28px] items-center gap-1.5 sm:grid-cols-[56px_1fr_1fr_1.4fr_28px]">
          <Input value={o.emoji} onChange={(e) => obj(i, { emoji: e.target.value })} aria-label={`Object ${i + 1} picture (emoji)`} />
          <Input value={o.label} placeholder="Name, e.g. Button A" onChange={(e) => obj(i, { label: e.target.value })} aria-label={`Object ${i + 1} name`} />
          <button onClick={() => upd({ objects: ev.objects.filter((_, k) => k !== i) })} className={cn(iconBtn, "hover:text-red-600 sm:order-last")} aria-label={`Remove object ${i + 1}`}><Trash2 className="size-4" /></button>
          <Input value={o.event} placeholder="Event, e.g. on button A pressed" onChange={(e) => obj(i, { event: e.target.value })} aria-label={`Object ${i + 1} event`} className="col-span-2 sm:col-span-1" />
          <Input value={o.response} placeholder="What happens, e.g. shows a heart" onChange={(e) => obj(i, { response: e.target.value })} aria-label={`Object ${i + 1} response`} className="col-span-3 sm:col-span-1" />
        </div>
      ))}
      <Button size="sm" variant="ghost" onClick={() => upd({ objects: [...ev.objects, { id: rid("o"), emoji: "⭐", label: "", event: "when clicked", response: "" }] })}><Plus />Add an object</Button>
      <Field label="What students should notice (shown after they try them all)"><Input value={ev.takeaway ?? ""} onChange={(e) => upd({ takeaway: e.target.value || undefined })} /></Field>
    </div>
  );
}

function VisualEditor({ it, cfg: v, set }: EditorProps<"visual">) {
  const upd = (p: Partial<typeof v>) => set({ visual: { ...v, ...p } });
  const frame = (i: number, p: Partial<VisualFrame>) => upd({ frames: v.frames.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium">Frames</p>
      <p className="text-[12px] text-muted">One idea per frame: a picture, a short title and a few words. Use an emoji, or link a picture that is already online (with a description).</p>
      {v.frames.map((f, i) => (
        <div key={i} className="space-y-1.5 rounded-lg border border-line p-2">
          <div className="grid grid-cols-[56px_1fr_auto] items-center gap-1.5">
            <Input value={f.emoji} onChange={(e) => frame(i, { emoji: e.target.value })} aria-label={`Frame ${i + 1} picture (emoji)`} />
            <Input value={f.caption} placeholder="Title, e.g. Button A is an input" onChange={(e) => frame(i, { caption: e.target.value })} aria-label={`Frame ${i + 1} title`} />
            <span className="flex">
              <button className={iconBtn} disabled={i === 0} onClick={() => upd({ frames: move(v.frames, i, -1) })} aria-label={`Move frame ${i + 1} up`}><ArrowUp className="size-4" /></button>
              <button className={iconBtn} disabled={i === v.frames.length - 1} onClick={() => upd({ frames: move(v.frames, i, 1) })} aria-label={`Move frame ${i + 1} down`}><ArrowDown className="size-4" /></button>
              <button onClick={() => upd({ frames: v.frames.filter((_, k) => k !== i) })} className={cn(iconBtn, "hover:text-red-600")} aria-label={`Remove frame ${i + 1}`}><Trash2 className="size-4" /></button>
            </span>
          </div>
          <Textarea rows={2} value={f.text ?? ""} onChange={(e) => frame(i, { text: e.target.value || undefined })} placeholder="A few words of explanation or an example (optional)" aria-label={`Frame ${i + 1} words`} />
          {f.image !== undefined ? (
            <div className="grid gap-1.5 sm:grid-cols-2">
              <Field label="Picture link (https://…)"><Input value={f.image} onChange={(e) => frame(i, { image: e.target.value })} placeholder="https://…" /></Field>
              <Field label="Picture description (alt text)" hint="Read aloud by screen readers. Say what the picture shows."><Input value={f.alt ?? ""} onChange={(e) => frame(i, { alt: e.target.value || undefined })} /></Field>
              <button onClick={() => frame(i, { image: undefined, alt: undefined })} className="justify-self-start text-[12px] text-muted hover:text-red-600">Remove the picture link</button>
            </div>
          ) : <button onClick={() => frame(i, { image: "" })} className="inline-flex items-center gap-1 text-[12px] font-medium text-cb-impact hover:underline"><ImagePlus className="size-3.5" />Use a picture link instead of the emoji</button>}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => upd({ frames: [...v.frames, { emoji: "💡", caption: "" }] })}><Plus />Add a frame</Button>
        <AIChip onClick={() => upd({ frames: visualFor(it.prompt) })}>Suggest frames (scripted)</AIChip>
      </div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!v.steps} onChange={(e) => upd({ steps: e.target.checked || undefined })} />Show one frame at a time, like turning the pages of a story</label>
    </div>
  );
}

function CodeEditor({ cfg: c, set }: EditorProps<"code">) {
  const upd = (p: Partial<typeof c>) => set({ code: { ...c, ...p } });
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
        <Field label="Tool"><select className={selectCls} value={c.tool} onChange={(e) => upd({ tool: e.target.value as "makecode" | "scratch" })}><option value="makecode">MakeCode</option><option value="scratch">Scratch</option></select></Field>
        <Field label="Editor or sample project link" hint="Students open this in a new tab."><Input value={c.url} onChange={(e) => upd({ url: e.target.value })} placeholder="https://makecode.microbit.org/…" /></Field>
      </div>
      <ListEditor label="Steps students follow (optional)" hint="Students tick each step in CodeBrave as they build." items={c.steps ?? []} onChange={(steps) => upd({ steps: steps.length ? steps : undefined })} numbered addLabel="Add a step" placeholder={(i) => (i === 0 ? "e.g. Drag “on button A pressed” into the workspace" : `Step ${i + 1}`)} />
      <Field label="Without internet" hint="Only describe an offline option the school has installed and tested."><Input value={c.offline ?? ""} onChange={(e) => upd({ offline: e.target.value || undefined })} placeholder="e.g. Use the MakeCode offline app on the laptop." /></Field>
      <p className="flex items-start gap-2 rounded-lg bg-canvas p-2 text-[12.5px] text-muted"><Info className="mt-0.5 size-4 shrink-0" />CodeBrave opens the link and keeps the ticked steps. It can't see the project students build in {c.tool === "makecode" ? "MakeCode" : "Scratch"}. Use “Done when” to say what students show the teacher.</p>
    </div>
  );
}

const EDITORS: { [K in InteractionType]: (p: { it: Interaction; set: (p: Partial<Interaction>) => void }) => React.ReactNode } = {
  quiz: ({ it, set }) => it.quiz && <QuizEditor it={it} cfg={it.quiz} set={set} />,
  order: ({ it, set }) => it.order && <OrderEditor it={it} cfg={it.order} set={set} />,
  sort: ({ it, set }) => it.sort && <SortEditor it={it} cfg={it.sort} set={set} />,
  events: ({ it, set }) => it.events && <EventsEditor it={it} cfg={it.events} set={set} />,
  visual: ({ it, set }) => it.visual && <VisualEditor it={it} cfg={it.visual} set={set} />,
  code: ({ it, set }) => it.code && <CodeEditor it={it} cfg={it.code} set={set} />,
  open: () => <p className="text-[12.5px] text-muted">Pairs write an answer. It goes to the teacher for review: no score, no right or wrong.</p>,
};

const PROMPT_LABEL: Record<InteractionType, string> = {
  quiz: "Question", order: "What students put in order", sort: "What students sort", events: "What students explore",
  visual: "Heading above the frames (optional)", code: "What students build (optional)", open: "Question students answer in writing",
};

/** The configuration form for an activity's format. */
export function InteractionForm({ it, onChange }: { it: Interaction; onChange: (it: Interaction) => void }) {
  const set = (p: Partial<Interaction>) => onChange({ ...it, ...p });
  const Editor = EDITORS[it.type];
  if (!FORMAT_DEFS[it.type]) return <p className="text-[13px] text-red-700">This activity uses a format the Studio doesn't know (“{it.type}”).</p>;
  return (
    <div className="space-y-3">
      <Field label={PROMPT_LABEL[it.type]} hint="Students read this above the activity."><Textarea rows={2} value={it.prompt} onChange={(e) => set({ prompt: e.target.value })} /></Field>
      <Editor it={it} set={set} />
    </div>
  );
}
