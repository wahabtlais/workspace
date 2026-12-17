import * as React from "react";
import { Link } from "react-router";
import { AlertTriangle, Check, ChevronDown, ChevronRight, Eye, Lock, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { INTERACTIVES } from "../interactives";
import { upUpdate } from "../store";
import { CONFIRM_INFO, ModeBadge, KIND_INFO, MODE_INFO, NO_DONE_STAFF } from "../flowui";
import { lessonPath } from "../PortalSwitcher";
import { groupBySession, screenLine, screenLines } from "../progressui";
import { idsOf, type ItemKind } from "../content/items";
import { hasPortalText, portalFields } from "../learn/portalText";
import type { ConfirmStatus, FlowActivity, InteractiveKey, Lesson, ScreenKind, ScreenRef } from "../types";
import { Panel, Pill } from "../ui";
import { markEdited } from "./Studio";
import { LiveContentEditor } from "./LiveContentEditor";

/* Curriculum Manager: the student experience of each activity of the lesson flow.
   For every activity: its teaching mode, the student instructions (separate from the teacher's run-sheet text),
   how students know they're done, the screens students see and how they interact with them, what is fixed in
   code and what is editable, and what still needs a curriculum decision. Nothing proposed is treated as
   approved: modes, student wording and screens each carry a status the Curriculum Manager confirms.
   - Project-format lessons (Emoji Story!, Step Counter, Classroom Buddy): screens are sections of the lesson's
     student content, chosen here per activity; their wording is edited in "Edit content".
   - Dancing Ballerina: its content (words, questions, answers, steps, challenge ideas) is on the lesson and
     edited in "Lesson content", with a live preview; the Scratch stage and interactions are fixed in code.
   - Name Badge: interactions are built into the portal (fixed in code); the words around them are editable in
     "Portal text". */

const KIND_LABEL: Record<ScreenKind, string> = {
  story: "Story", discuss: "Discussion prompts", interactive: "Interactive", concepts: "Key ideas", predict: "Predict question",
  steps: "Build steps", links: "Links", tip: "Tip", challenge: "Challenge", check: "Knowledge check", reflect: "Reflection",
};
/** How students interact with each kind of screen. */
const INTERACTION: Record<ScreenKind, string> = {
  story: "Read, page by page", discuss: "Talk (no input)", interactive: "Hands-on", concepts: "Read", predict: "Choose an answer",
  steps: "Tick a checklist (saved)", links: "Open a link", tip: "Read", challenge: "Read, then build", check: "Quiz", reflect: "Write (saved)",
};
const KINDS = Object.keys(KIND_LABEL) as ScreenKind[];

// Same statuses and wording as the Teacher Portal run sheet (flowui CONFIRM_INFO).
const STATUS = CONFIRM_INFO;
const st = (x?: ConfirmStatus) => STATUS[x ?? "proposed"];

type Patch = (p: Partial<FlowActivity>, summary: string) => void;

export function StudentScreens({ l }: { l: Lesson }) {
  const flow = l.flow ?? [];
  const fixed = flow.some((a) => a.moments?.length);
  const project = !fixed && flow.some((a) => a.screens);
  const [view, setView] = React.useState<"activities" | "text">("activities");
  const [attention, setAttention] = React.useState(false);
  const save = (next: FlowActivity[], summary: string) => upUpdate((d) => { const x = d.lessons.find((y) => y.id === l.id)!; x.flow = next; markEdited(x, summary); });
  const patch = (id: string, p: Partial<FlowActivity>, summary: string) => save(flow.map((a) => (a.id === id ? { ...a, ...p } : a)), summary);

  if (!l.portal || !flow.length) {
    return (
      <Panel title="Not in the Student Portal yet" icon={<AlertTriangle />}>
        <p className="text-[13.5px] text-muted">{!flow.length ? "This lesson has no lesson flow yet. Add activities in the Lesson flow tab first; each activity then becomes a step in the Student Portal." : "This lesson has no Student Portal lesson yet. Students can't open it until it has one."}</p>
      </Panel>
    );
  }

  const count = (f: (a: FlowActivity) => boolean) => flow.filter(f).length;
  const tally = (key: "modeStatus" | "studentStatus" | "screensStatus") => (["confirmed", "proposed", "to_confirm"] as const).map((k) => ({ k, n: count((a) => (a[key] ?? "proposed") === k) }));
  const issues = auditLesson(l);
  const textFields = hasPortalText(l.id);
  const content = l.experience?.runtime === "scratch-live";

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Panel title="Student experience by activity" sub={content ? "Each activity of the lesson flow and what students are told. The lesson's questions, answers, steps and challenges are edited in Lesson content." : fixed ? "Each activity of the lesson flow, what students are told, and the portal screens that teach it. Interactions are built into the portal; their text is editable in Portal text." : "Each activity of the lesson flow, what students are told, and the screens students see, taken from this lesson's student content."}>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <Pill tone="grey">{l.portal.format} · {l.portal.environment}</Pill>
            {content ? <Pill tone="mint"><Pencil className="me-1 inline size-3" />Content edited here · Scratch stage in code</Pill> : fixed ? <Pill tone="amber"><Lock className="me-1 inline size-3" />Interactions built into the portal</Pill> : <Pill tone="mint"><Pencil className="me-1 inline size-3" />Screens chosen here</Pill>}
            <Link to={l.portal.path} className="inline-flex items-center gap-1 font-semibold text-cb-impact hover:underline"><Eye className="size-3.5" />Preview the student lesson</Link>
          </div>
          <dl className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-3">
            {([["Teaching modes", "modeStatus"], ["Student wording", "studentStatus"], ...(project ? [["Student screens", "screensStatus"]] : [])] as [string, "modeStatus" | "studentStatus" | "screensStatus"][]).map(([label, key]) => (
              <div key={key} className="rounded-lg bg-canvas px-3 py-2">
                <dt className="font-semibold">{label}</dt>
                <dd className="mt-0.5 flex flex-wrap gap-x-2 text-muted">{tally(key).map(({ k, n }) => <span key={k} className={cn(k === "to_confirm" && n > 0 && "font-semibold text-amber-800", k === "confirmed" && n > 0 && "text-cb-impact")}>{n} {STATUS[k].label.toLowerCase()}</span>)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {(textFields || content) && (
              <div className="inline-flex rounded-lg bg-canvas p-0.5 text-[12.5px] font-semibold">
                {(["activities", "text"] as const).map((v) => <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("rounded-md px-3 py-1", view === v ? "bg-surface shadow-card" : "text-muted hover:text-fg")}>{v === "activities" ? "Activities" : content ? "Lesson content" : "Portal text"}</button>)}
              </div>
            )}
            {view === "activities" && <label className="inline-flex items-center gap-2 text-[12.5px]"><input type="checkbox" checked={attention} onChange={(e) => setAttention(e.target.checked)} />Only activities with something missing or to confirm</label>}
          </div>
        </Panel>

        {view === "text" && content ? <LiveContentEditor l={l} onFlow={patch} /> : view === "text" && textFields ? <PortalTextEditor l={l} /> : groupBySession(flow).map((g) => {
          const items = attention ? g.items.filter((a) => missingFor(l, a).length > 0 || [a.modeStatus, a.studentStatus, project ? a.screensStatus : "confirmed"].some((x) => x !== "confirmed")) : g.items;
          if (!items.length) return null;
          return (
            <section key={g.key} className="space-y-2">
              {g.title && <h3 className="border-b border-line pb-1 text-[15px] font-semibold">{g.title}{l.sessionPlan.find((s) => s.n === g.n)?.title ? <span className="font-normal text-muted"> · {l.sessionPlan.find((s) => s.n === g.n)!.title}</span> : null}</h3>}
              {items.map((a) => <ActivityCard key={a.id} l={l} a={a} project={project} onPatch={(p, s) => patch(a.id, p, s)} />)}
            </section>
          );
        })}
      </div>
      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Panel title="Lesson: missing or to confirm" icon={<AlertTriangle />}>
          {issues.length ? <ul className="space-y-2 text-[12.5px]">{issues.map((x, i) => <li key={i} className="rounded-lg bg-canvas px-3 py-2"><b className="font-semibold">{x.title}</b><span className="block text-muted">{x.detail}</span></li>)}</ul> : <p className="text-[12.5px] text-muted">Nothing open.</p>}
        </Panel>
        <Panel title="Who reads what">
          <ul className="space-y-1.5 text-[12.5px] text-muted">
            <li><b className="text-fg">Teacher instructions</b> (Lesson flow tab): how to facilitate. Only the Teacher Portal run sheet shows them.</li>
            <li><b className="text-fg">Student instructions</b> (here): what the student does now and how they know they're done. Shown on the student screen and alongside the run sheet.</li>
            <li><b className="text-fg">Statuses:</b> proposed = drafted from the plan, not yet approved; awaiting confirmation = a known open question; confirmed = approved by curriculum.</li>
            <li>Every change saves as a new draft version (Review &amp; publish).</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ---------------- one activity ---------------- */

function StatusControl({ status, onSet, what }: { status?: ConfirmStatus; onSet: (s: ConfirmStatus) => void; what: string }) {
  const s = st(status);
  return (
    <span className="inline-flex items-center gap-1.5">
      <Pill tone={s.tone}>{s.label}</Pill>
      {status !== "confirmed"
        ? <button onClick={() => onSet("confirmed")} className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-cb-impact hover:underline" aria-label={`Confirm ${what}`}><Check className="size-3.5" />Confirm</button>
        : <button onClick={() => onSet("to_confirm")} className="text-[12px] text-muted hover:underline" aria-label={`Reopen ${what}`}>Reopen</button>}
    </span>
  );
}

function ActivityCard({ l, a, project, onPatch }: { l: Lesson; a: FlowActivity; project: boolean; onPatch: Patch }) {
  const [edit, setEdit] = React.useState<null | "wording" | "screens">(null);
  const lines = screenLines(l, a);
  const missing = missingFor(l, a);
  const doneShown = a.studentDone || (a.mode === "teacher" ? "(default) when the teacher moves the class on" : "");
  return (
    <div id={`scr-${a.id}`} className={cn("rounded-xl border-s-4 bg-surface shadow-card ring-1 ring-line", a.mode === "teacher" ? "border-s-[#ff7a59]" : a.mode === "guided" ? "border-s-cb-green" : "border-s-[#5b7cfa]")}>
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">{a.title}</p>
          <p className="text-[12px] text-muted">{a.stage} · {KIND_INFO[a.kind].label}{a.session ? ` · Session ${a.session}` : ""}</p>
        </div>
        {missing.length > 0 && <Pill tone="amber"><AlertTriangle className="me-0.5 inline" />{missing.length} open</Pill>}
      </div>

      <dl className="divide-y divide-line border-t border-line text-[13px]">
        <Row label="Teaching mode">
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={a.mode} short />
            <span className="text-muted">{MODE_INFO[a.mode].student}</span>
            <span className="ms-auto"><StatusControl status={a.modeStatus} what="teaching mode" onSet={(s) => onPatch({ modeStatus: s }, `Teaching mode of “${a.title}” ${s === "confirmed" ? "confirmed" : "reopened"}`)} /></span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-subtle">Change the mode in the Lesson flow tab.</p>
        </Row>

        <Row label="Student instructions">
          {edit === "wording" ? (
            <WordingForm a={a} onCancel={() => setEdit(null)} onSave={(p) => { onPatch({ ...p, studentStatus: "proposed" }, `Student instructions of “${a.title}” edited`); setEdit(null); }} />
          ) : (
            <div className="space-y-1">
              <div className="flex flex-wrap items-start gap-2">
                <p className="min-w-0 flex-1">{a.studentText ? <>“{a.studentText}”</> : <span className="font-semibold text-amber-800">Missing. Students see only the generic line for the mode.</span>}</p>
                <span className="flex items-center gap-2">
                  <StatusControl status={a.studentStatus} what="student instructions" onSet={(s) => onPatch({ studentStatus: s }, `Student instructions of “${a.title}” ${s === "confirmed" ? "confirmed" : "reopened"}`)} />
                  <button onClick={() => setEdit("wording")} className="rounded p-1 text-muted hover:bg-canvas" aria-label="Edit student instructions"><Pencil className="size-3.5" /></button>
                </span>
              </div>
              <p className="text-[12.5px]"><span className="text-muted">Done when: </span>{doneShown ? <span className={cn(!a.studentDone && "text-muted")}>{doneShown}</span> : <span className="font-semibold text-amber-800">{NO_DONE_STAFF}</span>}</p>
            </div>
          )}
        </Row>

        <Row label="Student screens">
          {edit === "screens" && project ? (
            <ScreensForm l={l} a={a} onCancel={() => setEdit(null)} onSave={(p) => { onPatch(p, `Student screens of “${a.title}” edited`); setEdit(null); }} />
          ) : (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted">{a.moments?.length ? "Built into the portal" : lines.length ? `${lines.length} screen${lines.length > 1 ? "s" : ""}` : "None"}</span>
                {project && (
                  <span className="ms-auto flex items-center gap-2">
                    <StatusControl status={a.screensStatus} what="student screens" onSet={(s) => onPatch({ screensStatus: s }, `Student screens of “${a.title}” ${s === "confirmed" ? "confirmed" : "reopened"}`)} />
                    <button onClick={() => setEdit("screens")} className="rounded p-1 text-muted hover:bg-canvas" aria-label="Edit screens"><Pencil className="size-3.5" /></button>
                  </span>
                )}
              </div>
              <ul className="space-y-1">
                {lines.map((x, k) => {
                  const kind = a.screens?.[k]?.kind;
                  return (
                    <li key={k} className="flex items-start gap-2">
                      <span className={cn("mt-0.5 shrink-0 rounded px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide", x.fixed ? "bg-amber-100 text-amber-900" : "bg-cb-mint/60 text-cb-deep")}>{x.fixed ? "Fixed" : "Editable"}</span>
                      <span className="min-w-0"><b className="font-semibold">{x.label}</b>{x.detail ? <span className="text-muted"> · {x.detail}</span> : null}{kind && <span className="ms-1 whitespace-nowrap text-[11.5px] text-subtle">({INTERACTION[kind]})</span>}{x.fixed && <span className="ms-1 text-[11.5px] text-subtle">(built-in interaction; title editable in Portal text)</span>}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Row>

        {missing.length > 0 && (
          <Row label="Open">
            <ul className="space-y-0.5 text-[12.5px] text-amber-900">{missing.map((m) => <li key={m} className="flex gap-1.5"><span aria-hidden>•</span>{m}</li>)}</ul>
          </Row>
        )}
      </dl>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-2">
        <Link to={lessonPath(l, "student", a.id)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-cb-impact hover:underline">Preview as a student<ChevronRight className="size-3.5 rtl:rotate-180" /></Link>
        <Link to={lessonPath(l, "teacher", a.id)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-cb-impact hover:underline">Teacher run sheet<ChevronRight className="size-3.5 rtl:rotate-180" /></Link>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-2.5 sm:grid-cols-[130px_1fr]">
      <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-muted sm:pt-0.5">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function WordingForm({ a, onSave, onCancel }: { a: FlowActivity; onSave: (p: Partial<FlowActivity>) => void; onCancel: () => void }) {
  const [text, setText] = React.useState(a.studentText ?? "");
  const [done, setDone] = React.useState(a.studentDone ?? "");
  return (
    <div className="space-y-2.5">
      <p className="rounded-lg bg-canvas px-3 py-2 text-[12px] text-muted"><b className="text-fg">For the teacher (not shown to students):</b> {a.students || "none"}</p>
      <label className="block text-[12.5px] font-medium">What the student reads <span className="font-normal text-muted">(short, addressed to the student, fits the {MODE_INFO[a.mode].name.toLowerCase()} mode)</span>
        <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} className="mt-1" />
      </label>
      <label className="block text-[12.5px] font-medium">How they know they're done <span className="font-normal text-muted">(empty: {a.mode === "teacher" ? "“when your teacher moves the class on”" : "“Press Done when you're ready to move on”; listed as awaiting confirmation"})</span>
        <Input value={done} onChange={(e) => setDone(e.target.value)} className="mt-1" />
      </label>
      <p className="text-[11.5px] text-subtle">Saving sets the wording to Proposed until it is confirmed.</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave({ studentText: text.trim() || undefined, studentDone: done.trim() || undefined })}><Check />Save</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

function ScreensForm({ l, a, onSave, onCancel }: { l: Lesson; a: FlowActivity; onSave: (p: Partial<FlowActivity>) => void; onCancel: () => void }) {
  const c = l.student.en!;
  const [screens, setScreens] = React.useState<ScreenRef[]>(a.screens ?? []);
  const [add, setAdd] = React.useState<ScreenKind>("concepts");
  const upd = (k: number, p: Partial<ScreenRef>) => setScreens(screens.map((s, i) => (i === k ? { ...s, ...p } : s)));
  const pool = (kind: ScreenKind): { id: string; label: string }[] | null => {
    if (kind !== "concepts" && kind !== "steps" && kind !== "links") return null;
    const label = (i: number) => kind === "concepts" ? c.understand.concepts[i].name : kind === "steps" ? `Step ${i + 1}` : c.build.links[i].label;
    return idsOf(c, kind).map((id, i) => ({ id, label: label(i) }));
  };
  return (
    <div className="space-y-2">
      <p className="text-[12px] text-muted">Screens, in order. None: students see their instruction and follow the teacher.</p>
      {screens.map((s, k) => {
        const opts = pool(s.kind);
        const order = opts?.map((o) => o.id) ?? [];
        return (
          <div key={k} className="rounded-lg bg-canvas/60 p-2.5 ring-1 ring-line">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold">{KIND_LABEL[s.kind]}</span>
              {s.kind === "interactive" && (
                <select value={s.ref ?? ""} onChange={(e) => upd(k, { ref: e.target.value as InteractiveKey })} aria-label="Interactive" className="h-8 rounded-md border border-line bg-surface px-2 text-[12.5px]">
                  {(Object.keys(INTERACTIVES) as InteractiveKey[]).map((key) => <option key={key} value={key}>{INTERACTIVES[key].label}</option>)}
                </select>
              )}
              <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{screenLine(s, a, l).detail}</span>
              <button onClick={() => setScreens(screens.filter((_, i) => i !== k))} className="rounded p-1 text-muted hover:text-red-700" aria-label="Remove screen"><Trash2 className="size-3.5" /></button>
            </div>
            {opts && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {opts.map((o) => {
                  const on = (s.items ?? []).includes(o.id);
                  const next = on ? (s.items ?? []).filter((x) => x !== o.id) : [...(s.items ?? []), o.id].sort((x, y) => order.indexOf(x) - order.indexOf(y));
                  return <button key={o.id} onClick={() => upd(k, { items: next })} className={cn("rounded-full border px-2 py-0.5 text-[11.5px]", on ? "border-cb-impact bg-cb-mint/50 text-cb-deep" : "border-line text-muted hover:bg-canvas")}>{on && <Check className="me-0.5 inline size-3" />}{o.label}</button>;
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-2">
        <select value={add} onChange={(e) => setAdd(e.target.value as ScreenKind)} aria-label="Screen to add" className="h-8 rounded-md border border-line bg-surface px-2 text-[12.5px]">{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
        <Button size="sm" variant="secondary" onClick={() => setScreens([...screens, { kind: add, ...(add === "interactive" ? { ref: c.understand.interactives[0] ?? "events" } : {}), ...(pool(add) ? { items: [] } : {}) }])}><Plus />Add screen</Button>
        <span className="ms-auto" />
        <Button size="sm" variant="ghost" onClick={onCancel}><X />Cancel</Button>
        <Button size="sm" onClick={() => onSave({ screens, screensStatus: "proposed" })}><Check />Save screens</Button>
      </div>
    </div>
  );
}

/* ---------------- Portal text (Name Badge, Dancing Ballerina) ---------------- */

function PortalTextEditor({ l }: { l: Lesson }) {
  const fields = portalFields(l.id);
  const groups = [...new Set(fields.map((f) => f.group))];
  const [open, setOpen] = React.useState<string | null>("Lesson");
  const setText = (key: string, v: string, label: string) => upUpdate((d) => {
    const x = d.lessons.find((y) => y.id === l.id)!;
    const next = { ...(x.portalText ?? {}) };
    if (v.trim()) next[key] = v.trim(); else delete next[key];
    x.portalText = next;
    markEdited(x, `Portal text edited: ${label}`);
  });
  const changed = Object.keys(l.portalText ?? {}).length;
  return (
    <div className="space-y-3">
      <Panel title="Portal text" sub="The words around this lesson's built-in interactions. Empty = the text built into the portal. Changes save as a new draft version.">
        <div className="grid gap-3 text-[12.5px] md:grid-cols-2">
          <div className="rounded-lg bg-cb-mint/30 px-3 py-2"><p className="font-semibold text-cb-deep"><Pencil className="me-1 inline size-3" />Editable here</p><p className="text-muted">Lesson title, mission and introduction; scene titles, goals and guide lines; completion lines; moment titles{l.id === "l-name-badge" ? " and “why Continue waits” hints" : " and guide lines"}. {changed} changed from the built-in text.</p></div>
          <div className="rounded-lg bg-amber-50 px-3 py-2"><p className="font-semibold text-amber-900"><Lock className="me-1 inline size-3" />Fixed in code</p><p className="text-muted">{l.id === "l-name-badge" ? "The interactions inside each moment (card sort, parts finder, input-process-output cards, PRIMM code, badge builder, quiz questions and answers), per-moment guide remarks and button labels." : "The Scratch stage, blocks and scripts, prediction questions and answers, the dance sandbox, per-moment button labels."} Changing these needs a developer.</p></div>
        </div>
      </Panel>
      {groups.map((g) => {
        const fs = fields.filter((f) => f.group === g);
        const n = fs.filter((f) => l.portalText?.[f.key]).length;
        const isOpen = open === g;
        return (
          <div key={g} className="rounded-xl bg-surface shadow-card ring-1 ring-line">
            <button onClick={() => setOpen(isOpen ? null : g)} aria-expanded={isOpen} className="flex w-full items-center gap-2 px-4 py-3 text-start">
              <span className="min-w-0 flex-1 text-[14px] font-semibold">{fs[0].groupTitle}</span>
              {n > 0 && <Pill tone="mint">{n} changed</Pill>}
              <ChevronDown className={cn("size-4 text-muted transition", isOpen && "rotate-180")} />
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-line px-4 py-3">
                {fs.map((f) => <PortalField key={f.key} label={f.label} long={f.long} builtIn={f.builtIn} value={l.portalText?.[f.key] ?? ""} onSave={(v) => setText(f.key, v, `${fs[0].groupTitle}, ${f.label}`)} />)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PortalField({ label, long, builtIn, value, onSave }: { label: string; long?: boolean; builtIn: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = React.useState(value || builtIn);
  React.useEffect(() => { setV(value || builtIn); }, [value, builtIn]);
  const commit = () => { if (v.trim() !== (value || builtIn)) onSave(v.trim() === builtIn ? "" : v); };
  return (
    <label className="block text-[12.5px] font-medium">
      <span className="flex items-center gap-2">{label}{value && <Pill tone="mint">Changed</Pill>}</span>
      {long ? <Textarea rows={2} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} className="mt-1" /> : <Input value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} className="mt-1" />}
      {value && <span className="mt-1 flex items-center gap-2 text-[11.5px] font-normal text-muted">Built-in: “{builtIn}”<button type="button" onClick={() => onSave("")} className="inline-flex items-center gap-0.5 text-cb-impact hover:underline"><RotateCcw className="size-3" />Use built-in</button></span>}
    </label>
  );
}

/* ---------------- what is missing ---------------- */

/** Open questions on one activity's student experience. */
export function missingFor(l: Lesson, a: FlowActivity): string[] {
  const out: string[] = [];
  if (!a.studentText) out.push("No student instruction written.");
  if (!a.studentDone && a.mode !== "teacher") out.push("Completion check awaiting curriculum confirmation: the source doesn't say how a student knows they're done. Students are told to press Done when ready.");
  if (a.modeStatus === "to_confirm") out.push("Teaching mode awaiting confirmation.");
  if (a.studentStatus === "to_confirm") out.push("Student wording awaiting confirmation (the plan is not explicit here).");
  if (a.screens && a.screensStatus === "to_confirm") out.push("Student screens awaiting confirmation.");
  if (a.screens && !a.screens.length && !a.moments?.length) out.push("No student content in the source for this activity: students read the instruction and follow the teacher.");
  if (a.mode === "teacher" && a.screens?.some((s) => s.kind === "interactive" || s.kind === "predict")) out.push("Teacher-led, but has a hands-on screen: students are told to try it when the teacher asks. Confirm the mode or move the screen.");
  if (a.mode === "independent" && (a.kind === "explain" || a.kind === "demo")) out.push("Independent practice on an explain/demo activity: check the mode.");
  if (l.id === "l-ballerina") out.push("Draft lesson: no approved Dancing Ballerina plan in the repository.");
  return out;
}

/** What is missing, unused or awaiting confirmation in the lesson's student experience. */
function auditLesson(l: Lesson) {
  const flow = l.flow ?? [];
  const out: { title: string; detail: string }[] = [];
  const list = (xs: FlowActivity[]) => xs.map((a) => a.title).join(", ");
  const modes = flow.filter((a) => a.modeStatus === "to_confirm");
  if (modes.length) out.push({ title: `${modes.length} teaching mode${modes.length > 1 ? "s" : ""} awaiting confirmation`, detail: list(modes) });
  const proposed = flow.filter((a) => (a.modeStatus ?? "proposed") === "proposed");
  if (proposed.length) out.push({ title: `${proposed.length} teaching mode${proposed.length > 1 ? "s" : ""} proposed, not confirmed`, detail: "Chosen when the flow was built from the plan. Confirm each one, or change it in the Lesson flow tab." });
  const noText = flow.filter((a) => !a.studentText);
  if (noText.length) out.push({ title: `${noText.length} without student instructions`, detail: list(noText) });
  const noDone = flow.filter((a) => !a.studentDone && a.mode !== "teacher");
  if (noDone.length) out.push({ title: `${noDone.length} completion check${noDone.length > 1 ? "s" : ""} awaiting confirmation`, detail: `${list(noDone)}. The source plan doesn't say how a student knows they're done; students are told to press Done when ready.` });
  const wording = flow.filter((a) => a.studentStatus === "to_confirm");
  if (wording.length) out.push({ title: "Student wording awaiting confirmation", detail: list(wording) });
  if (l.experience) {
    out.push({ title: "Scratch stage and interactions are in code", detail: "Questions, answers, steps, challenge ideas and goals are edited in Lesson content. The Scratch stage, blocks, scripts and the order of moments need a developer." });
    return out;
  }
  if (flow.some((a) => a.moments?.length)) {
    out.push({ title: "Interactions are fixed in code", detail: "This lesson's interactions are built into the portal. Their surrounding text is editable in Portal text; changing an interaction needs a developer." });
    return out;
  }
  const c = l.student.en;
  if (!c) return out;
  const screens = flow.flatMap((a) => a.screens ?? []);
  const unused = (kind: ItemKind, label: (i: number) => string) => idsOf(c, kind).map((id, i) => ({ id, i })).filter(({ id }) => !screens.some((s) => s.kind === kind && (!s.items || s.items.includes(id)))).map(({ i }) => label(i));
  const ui = [...new Set([c.discover.interactive, ...c.understand.interactives].filter(Boolean) as InteractiveKey[])].filter((k) => !screens.some((s) => s.kind === "interactive" && s.ref === k)).map((k) => INTERACTIVES[k].label);
  const all = [...unused("concepts", (i) => c.understand.concepts[i].name), ...unused("steps", (i) => `step ${i + 1}`), ...unused("links", (i) => c.build.links[i].label), ...ui];
  if (all.length) out.push({ title: "Student content not shown in any activity", detail: all.join(", ") });
  const itemKind = (k: ScreenKind): ItemKind | null => (k === "concepts" || k === "steps" || k === "links" ? k : null);
  const dangling = flow.filter((a) => a.screens?.some((s) => { const k = itemKind(s.kind); return !!k && !!s.items?.some((id) => !idsOf(c, k).includes(id)); }));
  if (dangling.length) out.push({ title: "Screens point at removed content", detail: list(dangling) });
  const follow = flow.filter((a) => a.screens && !a.screens.length);
  if (follow.length) out.push({ title: `${follow.length} activit${follow.length > 1 ? "ies" : "y"} with no screen content`, detail: `${list(follow)}: students see their instruction and follow the teacher. The source plan gives no student-facing material for these.` });
  return out;
}
