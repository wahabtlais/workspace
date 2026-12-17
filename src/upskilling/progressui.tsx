import * as React from "react";
import { Link } from "react-router";
import { Flag, Hand, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePersona } from "@/store/hooks";
import { useUp } from "./store";
import { setClassPace, STATUS_INFO, type ShownStatus } from "./progress";
import { INTERACTIVES } from "./interactives";
import { resolve, type ItemKind } from "./content/items";
import { MOMENT_DEF } from "./learn/model";
import { portalTextOf } from "./learn/portalText";
import type { ActivityProgress, FlowActivity, Lesson, ScreenRef } from "./types";
import { learnersOf } from "./pairs";
import { Panel } from "./ui";

/* Teacher Portal side of the shared progress: class picker, per-activity counts, the class grid and the
   class pace. Plus "what students see" for each activity, read from the same curriculum data the
   Student Portal renders. */

/** The signed-in teacher's classes (demo persona). */
export function useTeacherClasses() {
  const persona = usePersona();
  const teacherId = persona.scope.teacherId ?? "t-rima";
  const classes = useUp((s) => s.data.classes);
  return React.useMemo(() => classes.filter((c) => c.teacherId === teacherId), [classes, teacherId]);
}

/** Who the records belong to: a pair (or a student working alone). */
export interface LearnerRow { id: string; name: string; pair: boolean; current: boolean }
export interface ActivityTally { completed: number; started: number; needs_help: number; skipped: number; assisted: number; help: LearnerRow[] }

/** One class's records for a lesson: per student and per activity. */
export function useClassActivity(classId: string | undefined, lessonId: string) {
  const d = useUp((s) => s.data);
  return React.useMemo(() => {
    const klass = d.classes.find((c) => c.id === classId);
    // Pairs working now, plus earlier pairs and solo students with records for this lesson.
    const students: LearnerRow[] = klass ? learnersOf(d, klass.id, lessonId).map((x) => ({ id: x.id, name: x.name, pair: x.pair, current: x.current })) : [];
    const ids = new Set(students.map((s) => s.id));
    const byStudent: Record<string, Record<string, ActivityProgress>> = {};
    const tally: Record<string, ActivityTally> = {};
    for (const p of d.activityProgress) {
      if (p.lessonId !== lessonId || !ids.has(p.studentId)) continue;
      (byStudent[p.studentId] ??= {})[p.activityId] = p;
      const t = (tally[p.activityId] ??= { completed: 0, started: 0, needs_help: 0, skipped: 0, assisted: 0, help: [] });
      t[p.status]++;
      if (p.assisted) t.assisted++;
      if (p.status === "needs_help") t.help.push(students.find((s) => s.id === p.studentId)!);
    }
    const pace = d.classPace.find((p) => p.classId === classId && p.lessonId === lessonId);
    return { klass, students, byStudent, tally, pace };
  }, [d, classId, lessonId]);
}

export function ClassPicker({ value, onChange }: { value?: string; onChange: (id: string) => void }) {
  const classes = useTeacherClasses();
  if (!classes.length) return null;
  return (
    <label className="inline-flex items-center gap-2 text-[13px]">
      <Users className="size-4 text-muted" /><span className="text-muted">Class</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-8 rounded-lg border border-line bg-surface px-2 text-[13px] font-medium">
        {classes.map((c) => <option key={c.id} value={c.id}>Grade {c.grade}{c.section} · {c.studentIds.length} students</option>)}
      </select>
    </label>
  );
}

/** Compact per-activity line for the run sheet. */
export function ActivityTallyBar({ t, total }: { t?: ActivityTally; total: number }) {
  const n = (k: ShownStatus) => (k === "not_started" ? total - (t ? t.completed + t.started + t.needs_help + t.skipped : 0) : t?.[k] ?? 0);
  const order: ShownStatus[] = ["completed", "skipped", "started", "needs_help", "not_started"];
  return (
    <span className="flex min-w-[150px] items-center gap-2">
      <span className="flex h-2 w-24 overflow-hidden rounded-full bg-black/[0.06]" role="img" aria-label={order.map((k) => `${n(k)} ${STATUS_INFO[k].label.toLowerCase()}`).join(", ")}>
        {order.filter((k) => k !== "not_started").map((k) => <span key={k} className={STATUS_INFO[k].cell} style={{ width: `${(n(k) / Math.max(total, 1)) * 100}%` }} />)}
      </span>
      <span className="whitespace-nowrap text-[12px] text-muted">{n("completed")}/{total} done{n("needs_help") ? <b className="ms-1 text-amber-800">· {n("needs_help")} need help</b> : null}</span>
    </span>
  );
}

export function PaceButton({ classId, lessonId, activityId, here }: { classId: string; lessonId: string; activityId: string; here: boolean }) {
  return here
    ? <button onClick={() => setClassPace(classId, lessonId, null)} title="Clear the class pace" className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-cb-impact px-2.5 py-1 text-[12px] font-semibold text-white"><Flag className="size-3.5" />Class is here</button>
    : <button onClick={() => setClassPace(classId, lessonId, activityId)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium text-muted ring-1 ring-line hover:text-cb-impact hover:ring-cb-impact/40"><Flag className="size-3.5" />Take class here</button>;
}

/** Class overview + grid: who completed what, who needs help, how far the class has moved. */
export function ClassProgressPanel({ l, classId }: { l: Lesson; classId: string }) {
  const flow = l.flow ?? [];
  const { students, byStudent, tally, pace, klass } = useClassActivity(classId, l.id);
  const help = flow.flatMap((a) => (tally[a.id]?.help ?? []).map((s) => ({ s, a })));
  const moved = flow.filter((a) => (tally[a.id]?.completed ?? 0) + (tally[a.id]?.skipped ?? 0) >= Math.ceil(students.length / 2)).length;
  const lessonDone = students.filter((s) => flow.every((a) => a.kind === "challenge" || ["completed", "skipped"].includes(byStudent[s.id]?.[a.id]?.status ?? ""))).length;
  const paceAct = flow.find((a) => a.id === pace?.activityId);
  const groups = groupBySession(flow);
  if (!klass) return null;
  return (
    <Panel title="Class progress" sub="From the Student Portal, per pair and curriculum activity. Mock data saved in this browser." icon={<Users />}>
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-4">
          <Stat n={`${lessonDone}/${students.length}`} label="finished the lesson" />
          <Stat n={`${moved}/${flow.length}`} label="activities most of the class has done" />
          <Stat n={String(help.length)} label="need help now" tone={help.length ? "warn" : undefined} />
          <Stat n={paceAct ? paceAct.title : "Not set"} label="class pace" small />
        </div>
        {help.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {help.map(({ s, a }) => <li key={s.id + a.id} className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[12.5px] text-amber-950 ring-1 ring-amber-200"><Hand className="size-3.5 text-amber-600" /><b>{s.name}</b> · {a.title}</li>)}
          </ul>
        )}
        <div className="overflow-x-auto rounded-lg ring-1 ring-line">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              {groups.length > 1 && (
                <tr className="bg-canvas">
                  <th />
                  {groups.map((g) => <th key={g.key} colSpan={g.items.length} className="border-s border-line px-1 py-1 text-start font-semibold text-muted">{g.title}</th>)}
                </tr>
              )}
              <tr className="bg-canvas">
                <th className="sticky start-0 bg-canvas px-2 py-1.5 text-start font-semibold">Pair</th>
                {flow.map((a, i) => <th key={a.id} title={a.title} className={cn("px-0.5 py-1.5 font-mono font-medium text-muted", a.id === pace?.activityId && "text-cb-impact")}><a href={`#act-${a.id}`}>{i + 1}</a></th>)}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="sticky start-0 whitespace-nowrap bg-surface px-2 py-1"><Link to={s.pair ? `/teach/pairs/${s.id}` : `/teach/students/${s.id}`} className={cn("hover:underline", !s.current && "text-muted")}>{s.name}</Link>{!s.current && <span className="ms-1 text-[10.5px] text-subtle">earlier pair</span>}</td>
                  {flow.map((a) => {
                    const r = byStudent[s.id]?.[a.id];
                    const st: ShownStatus = r?.status ?? "not_started";
                    return (
                      <td key={a.id} className="px-0.5 py-1 text-center">
                        <span title={`${s.name} · ${a.title}: ${STATUS_INFO[st].label}${r?.assisted ? " (used help)" : ""}`} className={cn("relative mx-auto block size-4 rounded", STATUS_INFO[st].cell)}>
                          {r?.assisted && st !== "needs_help" && <span className="absolute -end-0.5 -top-0.5 size-1.5 rounded-full bg-amber-500 ring-1 ring-white" />}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
          {(["completed", "started", "needs_help", "skipped", "not_started"] as const).map((k) => <li key={k} className="inline-flex items-center gap-1.5"><span className={cn("size-3 rounded", STATUS_INFO[k].cell)} />{STATUS_INFO[k].label}</li>)}
          <li className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-amber-500" />Used a hint, Show me or asked for help</li>
        </ul>
      </div>
    </Panel>
  );
}

function Stat({ n, label, tone, small }: { n: string; label: string; tone?: "warn"; small?: boolean }) {
  return (
    <div className={cn("rounded-lg px-3 py-2", tone === "warn" ? "bg-amber-50" : "bg-canvas")}>
      <p className={cn("font-semibold leading-tight", small ? "truncate text-[13.5px]" : "text-[18px]", tone === "warn" && "text-amber-900")}>{n}</p>
      <p className="text-[11.5px] text-muted">{label}</p>
    </div>
  );
}

/** Sessions first (multi-session lessons), otherwise one group. */
export function groupBySession(flow: FlowActivity[]) {
  const ns = [...new Set(flow.map((a) => a.session).filter((n): n is number => !!n))];
  if (ns.length < 2) return [{ key: "all", title: "", n: 0, items: flow }];
  return ns.sort((a, b) => a - b).map((n) => ({ key: `s${n}`, title: `Session ${n}`, n, items: flow.filter((a) => a.session === n) }));
}

/* ---------------- what students see ---------------- */

/** One line per Student Portal screen of an activity, read from the lesson's student content. */
export function screenLines(l: Lesson, a: FlowActivity): { label: string; detail?: string; fixed?: boolean }[] {
  if (a.moments?.length) {
    const title = (id: string) => (l.experience?.runtime === "scratch-live" ? l.experience.content.moments[id]?.title : undefined) ?? portalTextOf(l, `moment.${id}.title`) ?? (l.id === "l-name-badge" ? MOMENT_DEF[id]?.title : undefined) ?? id;
    return a.moments.map((id) => ({ label: title(id), detail: "Built into the portal", fixed: true }));
  }
  const c = l.student.en;
  if (!c || !a.screens) return [];
  if (!a.screens.length) return [{ label: "Follow your teacher", detail: "No screen content: students read the instruction and work with the teacher" }];
  return a.screens.map((s) => screenLine(s, a, l));
}

export function screenLine(s: ScreenRef, a: FlowActivity, l: Lesson): { label: string; detail?: string } {
  const c = l.student.en!;
  const items = <T,>(kind: ItemKind, arr: T[]) => resolve(c, kind, s.items).map((r) => arr[r.i]).filter((x) => x !== undefined);
  switch (s.kind) {
    case "story": return { label: "Story", detail: `“${c.discover.hook}” · ${c.discover.story.length} pages, then “${c.discover.question}”` };
    case "discuss": return { label: "Discussion prompts", detail: a.ask?.join(" · ") || "No questions in this activity yet" };
    case "interactive": return { label: "Interactive", detail: s.ref ? INTERACTIVES[s.ref]?.label ?? s.ref : "None chosen" };
    case "concepts": return { label: "Key ideas", detail: items("concepts", c.understand.concepts).map((k) => k.name).join(", ") };
    case "predict": return { label: "Predict question", detail: c.understand.predict?.q ?? "No predict question in the student content" };
    case "steps": {
      const r = resolve(c, "steps", s.items);
      return { label: "Build steps", detail: `${r.length ? r.map((x) => x.i + 1).join(", ") : "none"} of ${c.build.steps.length}${s.items && r.length < s.items.length ? ` (${s.items.length - r.length} removed from the content)` : ""}` };
    }
    case "links": return { label: "Links", detail: items("links", c.build.links).map((x) => x.label).join(", ") };
    case "tip": return { label: "Tip", detail: c.build.tip ?? "No tip in the student content" };
    case "challenge": return { label: "Challenge", detail: c.build.challenge ?? "No challenge in the student content" };
    case "check": return { label: "Knowledge check", detail: l.checkEnabled ? `${c.check?.length ?? 0} questions` : "Turned off for this lesson" };
    case "reflect": return { label: "Reflection", detail: l.reflectEnabled ? (c.reflect ?? []).join(" · ") : "Turned off for this lesson" };
  }
}
