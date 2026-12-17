/* Assessment administration (School Upskilling pupil pre/post assessments).
   Simulates today's Kobo process: the attendance sheet says who is expected, each pupil submits one form,
   the Teacher Trainer verifies student ID and school name and tracks what is missing. Answers are never shown here. */
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertTriangle, CheckCircle2, ClipboardList, Copy, Download, FileWarning, Lock, Send, UserX, Users } from "lucide-react";
import type { AssessmentSession } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { StatusBadge } from "@/components/common/StatusBadge";
import { InlineAI } from "@/components/lms/InlineAI";
import { access } from "@/config/access";
import { adminSummary, suScope } from "@/ai/learning";
import { confirmSchool, coordinateFollowUp, discardRecord, importLatest, markNotExpected, requestResubmission, sendCompletionSummary, verifyRecord } from "@/store/lmsActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { cn, formatDate } from "@/lib/utils";

const PROBLEM = { unknown_id: "Student ID not on the attendance sheet", school_mismatch: "School name doesn’t match the roster", duplicate: "Second record for the same student" } as const;

/** Closest missing code to a mistyped ID (same characters, ignoring case and dashes). */
function suggest(entered: string, codes: { id: string; code: string }[]) {
  const norm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const e = norm(entered);
  const score = (c: string) => { const n = norm(c); let s = 0; for (let i = 0; i < Math.max(n.length, e.length); i++) if (n[i] === e[i]) s++; return s + (n.split("").sort().join("") === e.split("").sort().join("") ? 5 : 0); };
  return [...codes].sort((a, b) => score(b.code) - score(a.code))[0];
}

export default function Administration() {
  const d = useData();
  const p = usePersona();
  const level = access(p, "assessments");
  const manager = p.role === "su_pm" || p.role === "me" || p.role === "exec";
  const scope = suScope(d, p);
  const sessions = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.schoolId && scope.includes(s.schoolId) && s.status !== "Scheduled")
    .sort((a, b) => (a.status === "Closed" ? 1 : 0) - (b.status === "Closed" ? 1 : 0) || b.date.localeCompare(a.date));
  const open = sessions.filter((s) => s.status !== "Closed");
  const [params, setParams] = useSearchParams();
  const sel = params.get("session") ?? (manager ? undefined : open[0]?.id);
  const totals = open.reduce((t, s) => { const a = adminSummary(d, s.id); return { expected: t.expected + a.expected.length, verified: t.verified + a.verified, missing: t.missing + a.missing.length, checks: t.checks + a.checks.length }; }, { expected: 0, verified: 0, missing: 0, checks: 0 });
  const label = (s: AssessmentSession) => { const c = d.classes.find((x) => x.id === s.classId)!; return `${d.schools.find((x) => x.id === s.schoolId)?.name.split(" ")[0]} · Grade ${c.grade}-${c.section}`; };

  return (
    <Workspace area="assessments" title="Assessment administration" description="Pupil pre- and post-assessments: who was expected (attendance sheet), which forms arrived, which need an identity check and what is still missing."
      meta={<Badge tone="warning">Kobo workflow simulated · no live integration</Badge>}>
      <Card className="flex flex-wrap items-start gap-3 p-4 text-[13px]">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted" />
        <p className="flex-1 text-muted"><b className="text-fg">Identity and completion only.</b> This page checks student IDs and school names and tracks submissions. It never shows whether answers were right. Results are analysed separately by the Upskilling Manager and M&E, by class and school.</p>
      </Card>

      {manager ? <ManagerSummary sessions={sessions} canCoordinate={p.role === "su_pm"} aggregateOnly={level === "aggregate"} onOpen={(id) => setParams({ session: id })} />
        : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Tile label="Expected (open sessions)" value={totals.expected} sub="present on the attendance sheets" icon={<Users />} />
            <Tile label="Verified" value={totals.verified} sub={`${totals.expected ? Math.round((totals.verified / totals.expected) * 100) : 0}% of expected`} tone="success" icon={<CheckCircle2 />} />
            <Tile label="Need an identity check" value={totals.checks} sub="ID or school name to confirm" tone={totals.checks ? "warning" : undefined} icon={<FileWarning />} />
            <Tile label="Missing" value={totals.missing} sub="expected, no verified record" tone={totals.missing ? "danger" : undefined} icon={<UserX />} />
          </div>
        )}

      {!manager && (
        <div className="flex flex-wrap items-center gap-2">
          {sessions.map((s) => { const a = adminSummary(d, s.id); return (
            <button key={s.id} onClick={() => setParams({ session: s.id })} className={cn("rounded-xl border px-3 py-2 text-left text-[12.5px] transition", sel === s.id ? "border-su bg-su-50 ring-1 ring-su/20" : "border-line bg-surface hover:border-line-strong")}>
              <span className="block font-semibold">{label(s)}</span>
              <span className="text-muted">{s.status} · {a.verified}/{a.expected.length} verified{a.checks.length ? ` · ${a.checks.length} to check` : ""}</span>
            </button>
          ); })}
          {open.length > 0 && <Button variant="secondary" size="sm" className="ml-auto" onClick={() => sendCompletionSummary(open.map((s) => { const a = adminSummary(d, s.id); return `${label(s)}: ${a.verified}/${a.expected.length}`; }), totals)}><Send /> Send summary to Upskilling Manager</Button>}
        </div>
      )}

      {sel && level !== "aggregate" && <SessionAdmin key={sel} sessionId={sel} readOnly={p.role !== "su_trainer"} />}

      {!manager && <InlineAI title="AI for assessment administration" context="Assessment administration" prompts={[{ label: "Identify missing submissions", prompt: "Identify missing submissions" }, { label: "Summarize class-level learning difficulties", prompt: "Summarize class-level learning difficulties" }, { label: "Show me the pupils’ scores", prompt: "Show the scores of pupils in Grade 6" }]} />}
    </Workspace>
  );
}

function Tile({ label, value, sub, tone, icon }: { label: string; value: number | string; sub: string; tone?: "success" | "warning" | "danger"; icon: React.ReactNode }) {
  return (
    <Card className={cn("p-4", tone === "warning" && "border-amber-200", tone === "danger" && "border-red-200")}>
      <p className="flex items-center gap-1.5 text-[12.5px] text-muted [&_svg]:size-3.5">{icon}{label}</p>
      <p className={cn("mt-1 text-[26px] font-semibold tabular", tone === "success" && "text-emerald-700", tone === "warning" && "text-amber-700", tone === "danger" && "text-red-700")}>{value}</p>
      <p className="text-[12px] text-muted">{sub}</p>
    </Card>
  );
}

function ManagerSummary({ sessions, canCoordinate, aggregateOnly, onOpen }: { sessions: AssessmentSession[]; canCoordinate: boolean; aggregateOnly: boolean; onOpen: (id: string) => void }) {
  const d = useData();
  const L = useLookup();
  const [coord, setCoord] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const rows = d.schools.filter((s) => sessions.some((x) => x.schoolId === s.id)).map((s) => {
    const ss = sessions.filter((x) => x.schoolId === s.id);
    const sum = ss.map((x) => adminSummary(d, x.id));
    const expected = sum.reduce((a, x) => a + x.expected.length, 0);
    const verified = sum.reduce((a, x) => a + x.verified, 0);
    return { s, ss, expected, verified, missing: sum.reduce((a, x) => a + x.missing.length, 0), checks: sum.reduce((a, x) => a + x.checks.length, 0), open: ss.filter((x) => x.status !== "Closed").length, pct: expected ? Math.round((verified / expected) * 100) : 100 };
  }).sort((a, b) => a.pct - b.pct);
  const all = rows.reduce((t, r) => ({ e: t.e + r.expected, v: t.v + r.verified, m: t.m + r.missing, c: t.c + r.checks }), { e: 0, v: 0, m: 0, c: 0 });
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Pre-assessment completion" value={`${all.e ? Math.round((all.v / all.e) * 100) : 0}%`} sub={`${all.v} of ${all.e} expected pupils verified`} tone="success" icon={<CheckCircle2 />} />
        <Tile label="Missing submissions" value={all.m} sub="expected pupils with no verified record" tone={all.m ? "danger" : undefined} icon={<UserX />} />
        <Tile label="Records awaiting identity checks" value={all.c} sub="with Teacher Trainers" tone={all.c ? "warning" : undefined} icon={<FileWarning />} />
        <Tile label="Sessions still open" value={rows.reduce((a, r) => a + r.open, 0)} sub={`of ${sessions.length} pupil sessions this year`} icon={<ClipboardList />} />
      </div>
      <Card>
        <CardHeader title="Completion by school" subtitle="Counts only. Lowest completion first." />
        <CardBody className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead><tr className="text-left text-[12px] text-muted">{["School", "Teacher Trainer", "Completion", "Missing", "Identity checks", "Open sessions", ""].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.s.id} className="border-t border-line">
                  <td className="py-2.5 pr-3 font-medium"><Link to={`/school-upskilling/schools/${r.s.id}`} className="hover:underline">{r.s.name}</Link></td>
                  <td className="pr-3 text-muted">{L.person(r.s.trainerId)}</td>
                  <td className="pr-3"><span className="flex items-center gap-2"><Progress value={r.pct} className="w-24" tone={r.pct < 85 ? "warning" : "success"} /><span className="tabular">{r.pct}%</span></span></td>
                  <td className={cn("pr-3 tabular", r.missing > 0 && "text-red-700")}>{r.missing}</td>
                  <td className={cn("pr-3 tabular", r.checks > 0 && "text-amber-700")}>{r.checks}</td>
                  <td className="pr-3">{r.open ? <span className="flex flex-wrap gap-1">{r.ss.filter((x) => x.status !== "Closed").map((x) => aggregateOnly ? <StatusBadge key={x.id} status={x.status} /> : <button key={x.id} onClick={() => onOpen(x.id)} title="Open the session (read-only)"><StatusBadge status={x.status} /></button>)}</span> : <Badge tone="success">All closed</Badge>}</td>
                  <td className="text-right">{canCoordinate && (r.missing > 0 || r.checks > 0) && <Button size="sm" variant="secondary" onClick={() => { setCoord(r.s.id); setNote(`${r.missing} missing and ${r.checks} records to check. Please close the gaps before the results window ends.`); }}>Coordinate follow-up</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
      <Dialog open={!!coord} onOpenChange={(o) => !o && setCoord(null)}>
        {coord && <DialogContent title={`Follow-up with ${L.person(d.schools.find((s) => s.id === coord)!.trainerId)}`} description={d.schools.find((s) => s.id === coord)!.name}
          footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button onClick={() => { coordinateFollowUp(coord, note); setCoord(null); }}>Assign follow-up</Button></>}>
          <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note for the trainer" />
          <p className="mt-2 text-[12px] text-muted">Creates a follow-up owned by the Teacher Trainer (due in 5 days) and a task in their inbox.</p>
        </DialogContent>}
      </Dialog>
    </>
  );
}

function SessionAdmin({ sessionId, readOnly }: { sessionId: string; readOnly: boolean }) {
  const d = useData();
  const L = useLookup();
  const a = adminSummary(d, sessionId);
  const s = a.s;
  const cls = d.classes.find((c) => c.id === s.classId)!;
  const school = d.schools.find((x) => x.id === s.schoolId)!;
  const code = (id: string) => d.pupils.find((p) => p.id === id)?.code ?? id;
  const recs = d.assessmentRecords.filter((r) => r.sessionId === sessionId);
  const verifiedBy = new Map(recs.filter((r) => r.check === "verified" && r.pupilId).map((r) => [r.pupilId!, r]));
  const missingCodes = a.missing.map((id) => ({ id, code: code(id) }));
  const [pick, setPick] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<"all" | "missing" | "verified">("missing");
  const list = a.expected.filter((id) => filter === "all" || (filter === "missing" ? a.missing.includes(id) : verifiedBy.has(id)));
  const teacher = cls.teacherType === "school" ? d.schoolTeachers.find((t) => t.id === cls.teacherId)?.name : L.person(cls.teacherId);

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold">{school.name} · Grade {cls.grade}-{cls.section}</p>
            <p className="text-[12.5px] text-muted">{s.title} · {formatDate(s.date, { weekday: "short", day: "numeric", month: "short" })} · form “SU_Pupil_PrePost_2026” · class teacher {teacher}</p>
          </div>
          <StatusBadge status={s.status} />
          {readOnly && <Badge tone="outline">Read-only</Badge>}
          {!readOnly && s.status !== "Closed" && <Button size="sm" variant="secondary" onClick={() => importLatest(sessionId)}><Download /> Import latest export</Button>}
          <Button asChild size="sm" variant="ghost"><Link to={`/assessments/tracker/${sessionId}`}>Device tracker</Link></Button>
        </CardBody>
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-5">
          {([["On the class roster", cls.pupilIds.length, "text-fg"], ["Absent (not expected)", a.absent.length, "text-muted"], ["Expected", a.expected.length, "text-fg"], ["Verified", a.verified, "text-emerald-700"], ["Missing", a.missing.length, a.missing.length ? "text-red-700" : "text-emerald-700"]] as const).map(([l, v, c]) => (
            <div key={l} className="bg-surface p-3"><p className="text-[11.5px] text-muted">{l}</p><p className={cn("text-[20px] font-semibold tabular", c)}>{v}</p></div>
          ))}
        </div>
        <div className="px-5 py-3"><Progress value={a.expected.length ? (a.verified / a.expected.length) * 100 : 0} tone="success" /><p className="mt-1.5 text-[12px] text-muted">Expected = pupils marked present on the attendance sheet on the assessment day. {a.received} records arrived in the export; {a.checks.length} need a check.</p></div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className={cn(a.checks.length > 0 && "border-amber-200")}>
          <CardHeader icon={<AlertTriangle className="text-amber-600" />} title="Identity checks" subtitle={a.checks.length ? "Fix these first: a record only counts once its ID and school match the roster" : "Every record matches the roster"} />
          <CardBody className="space-y-2">
            {a.checks.length === 0 && <p className="flex items-center gap-2 text-[13px] text-emerald-700"><CheckCircle2 className="size-4" /> Nothing to check.</p>}
            {a.checks.map((r) => {
              const sug = r.check === "unknown_id" ? suggest(r.enteredId, missingCodes) : undefined;
              return (
                <div key={r.id} className="rounded-lg border border-line p-3 text-[13px]">
                  <div className="flex flex-wrap items-center gap-2"><Badge tone="warning">{PROBLEM[r.check as keyof typeof PROBLEM]}</Badge><span className="text-[12px] text-muted">{r.device} · received {r.receivedAt.slice(11, 16)}</span></div>
                  <dl className="mt-2 grid grid-cols-2 gap-2"><div><dt className="text-[11.5px] text-muted">Student ID entered</dt><dd className="font-mono">{r.enteredId}</dd></div><div><dt className="text-[11.5px] text-muted">School entered</dt><dd className={cn(r.check === "school_mismatch" && "text-amber-800")}>{r.enteredSchool}</dd></div></dl>
                  {!readOnly && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {r.check === "unknown_id" && <>
                        <select aria-label="Match to a student" className="h-8 rounded-md border border-line-strong bg-surface px-2 font-mono text-[12.5px]" value={pick[r.id] ?? sug?.id ?? ""} onChange={(e) => setPick((x) => ({ ...x, [r.id]: e.target.value }))}>
                          {missingCodes.length === 0 && <option value="">No missing students left</option>}
                          {missingCodes.map((m) => <option key={m.id} value={m.id}>{m.code}{m.id === sug?.id ? " (closest match)" : ""}</option>)}
                        </select>
                        <Button size="sm" disabled={!missingCodes.length} onClick={() => verifyRecord(r.id, pick[r.id] ?? sug!.id)}>Match and verify</Button>
                      </>}
                      {r.check === "school_mismatch" && <><span className="text-[12px] text-muted">ID {r.enteredId} is on the {school.name} roster.</span><Button size="sm" onClick={() => confirmSchool(r.id)}>Confirm school</Button></>}
                      {r.check === "duplicate" && <Button size="sm" variant="secondary" onClick={() => discardRecord(r.id)}><Copy /> Set aside duplicate</Button>}
                    </div>
                  )}
                </div>
              );
            })}
            <p className="pt-1 text-[11.5px] text-subtle">Only identity fields are shown. Correcting them never changes the answers.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Expected students" subtitle="By roster code. Names stay with the class teacher." action={
            <div className="flex gap-1">{(["missing", "verified", "all"] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full border px-2.5 py-0.5 text-[12px]", filter === f ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line text-muted")}>{f === "missing" ? `Missing ${a.missing.length}` : f === "verified" ? `Verified ${a.verified}` : "All"}</button>)}</div>} />
          <CardBody>
            {list.length === 0 ? <p className="text-[13px] text-muted">{filter === "missing" ? "No missing submissions." : "Nothing here."}</p> : (
              <ul className="divide-y divide-line">
                {list.map((id) => {
                  const rec = verifiedBy.get(id);
                  const res = s.entries.find((e) => e.subjectId === id)?.resolution;
                  return (
                    <li key={id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
                      <span className="w-28 font-mono">{code(id)}</span>
                      {rec ? <Badge tone="success" dot>Verified {rec.receivedAt.slice(11, 16)}{rec.fixedBy ? " · corrected" : ""}</Badge> : res === "Retake scheduled" ? <Badge tone="info">Retake scheduled</Badge> : <Badge tone="danger" dot>Missing</Badge>}
                      {!rec && !readOnly && s.status !== "Closed" && <span className="ml-auto flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => markNotExpected(sessionId, id, "Absent")}>Absent on the day</Button>
                        {res !== "Retake scheduled" && <Button size="sm" variant="ghost" onClick={() => markNotExpected(sessionId, id, "Retake scheduled")}>Schedule retake</Button>}
                      </span>}
                    </li>
                  );
                })}
              </ul>
            )}
            {!readOnly && a.missing.length > 0 && s.status !== "Closed" && <Button className="mt-3" size="sm" onClick={() => requestResubmission(sessionId, a.missing)}><Send /> Ask the class teacher to resubmit {a.missing.length} form{a.missing.length > 1 ? "s" : ""}</Button>}
            {a.absent.length > 0 && <p className="mt-3 border-t border-line pt-2 text-[12px] text-muted">Absent on the attendance sheet (not expected): {a.absent.map(code).join(", ")}</p>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
