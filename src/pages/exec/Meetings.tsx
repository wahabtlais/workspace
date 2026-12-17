import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowDown, ArrowUp, CalendarDays, Check, CheckCircle2, ClipboardCheck, Clock, FileText, MapPin, Plus, Send, Trash2, Users, Video } from "lucide-react";
import type { Meeting } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { Workspace } from "@/components/common/Workspace";
import { EmptyState } from "@/components/common/EmptyState";
import { addMeetingFollowUp, recordMeetingDecision, saveMeeting, sendInvitations, toggleFollowUp } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { useLiveIndicators } from "@/lib/indicators";
import { addDays, cn, DEMO_TODAY, formatDate, relativeDay } from "@/lib/utils";
import { fmt, indicatorHealth, rankDecisions, riskOpen, riskScore, suggestedAgenda } from "@/lib/exec";
import { AgentRunner, Chips, Field, selectCls, StaffSelect, StatusPill } from "./ui";

const KINDS: NonNullable<Meeting["kind"]>[] = ["Leadership", "Management", "Board", "Program review", "Partner"];

function MeetingEditor({ initial, onClose }: { initial: Omit<Meeting, "id"> & { id?: string }; onClose: (id?: string) => void }) {
  const d = useData();
  const [m, setM] = useState(initial);
  const set = <K extends keyof Meeting>(k: K, v: Meeting[K]) => setM((x) => ({ ...x, [k]: v }));
  return (
    <DialogContent wide title={initial.id ? "Edit meeting" : "New meeting"} description="Creating a meeting adds it to the Calendar. Nobody is invited until you choose “Send invitations”."
      footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!m.title.trim() || !m.date} onClick={() => onClose(saveMeeting(m))}>{initial.id ? "Save" : "Create meeting"}</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2"><Input value={m.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Q4 program review" /></Field>
        <Field label="Type"><select className={selectCls} value={m.kind} onChange={(e) => set("kind", e.target.value as Meeting["kind"])}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Date"><Input type="date" value={m.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Start"><Input type="time" value={m.start ?? ""} onChange={(e) => set("start", e.target.value)} /></Field>
        <Field label="End"><Input type="time" value={m.end ?? ""} onChange={(e) => set("end", e.target.value)} /></Field>
        <Field label="Location" className="sm:col-span-2"><div className="flex gap-2"><Input value={m.location ?? ""} onChange={(e) => set("location", e.target.value)} placeholder="Head office, or Online" /><label className="flex shrink-0 items-center gap-1.5 text-[13px] font-normal"><input type="checkbox" checked={!!m.online} onChange={(e) => set("online", e.target.checked)} /> Online</label></div></Field>
        <Field label="Purpose" className="sm:col-span-2"><Textarea rows={2} value={m.purpose ?? ""} onChange={(e) => set("purpose", e.target.value)} placeholder="What the meeting should achieve" /></Field>
        <Field label="Participants" className="sm:col-span-2"><div className="grid max-h-40 grid-cols-1 gap-1 overflow-y-auto rounded-lg border border-line p-2 scrollbar-thin sm:grid-cols-2">{d.staff.map((s) => <label key={s.id} className="flex items-center gap-2 text-[13px] font-normal"><input type="checkbox" checked={m.attendees.includes(s.id)} onChange={(e) => set("attendees", e.target.checked ? [...m.attendees, s.id] : m.attendees.filter((x) => x !== s.id))} />{s.name}<span className="truncate text-[11.5px] text-subtle">{s.department}</span></label>)}</div></Field>
      </div>
    </DialogContent>
  );
}

export function MeetingsList() {
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const nav = useNavigate();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [edit, setEdit] = useState(false);
  const up = d.meetings.filter((m) => m.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const past = d.meetings.filter((m) => m.status === "Held").sort((a, b) => b.date.localeCompare(a.date));
  const list = tab === "upcoming" ? up : past;
  const openFu = past.flatMap((m) => m.followUps.filter((f) => !f.done).map((f) => ({ m, f })));
  return (
    <Workspace area="executive" title="Meetings" description="Prepare leadership meetings, keep minutes and turn decisions and follow-ups into tracked work. Agendas can be written by you or prepared by the Meeting Agent: your choice."
      actions={persona.role === "exec" && <Button onClick={() => setEdit(true)}><Plus /> New meeting</Button>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Chips value={tab} onChange={setTab} options={[{ value: "upcoming", label: "Upcoming", count: up.length }, { value: "past", label: "Past meetings", count: past.length }]} />
          {list.length === 0 ? <EmptyState icon={<CalendarDays />} title="No meetings" /> : list.map((m) => (
            <Link key={m.id} to={`/executive/meetings/${m.id}`} className="block"><Card className="flex flex-wrap items-start gap-4 p-4 transition hover:border-brand-300">
              <span className="w-14 shrink-0 rounded-lg bg-canvas py-1.5 text-center"><span className="block text-[11px] uppercase text-muted">{formatDate(m.date, { month: "short" })}</span><span className="block text-[20px] font-semibold leading-tight tabular">{Number(m.date.slice(8))}</span></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{m.title}</span>{m.kind && <Badge tone="outline">{m.kind}</Badge>}</span>
                <span className="mt-0.5 block text-[12.5px] text-muted">{formatDate(m.date, { weekday: "long" })}{m.start ? ` · ${m.start}–${m.end ?? ""}` : ""}{m.location ? ` · ${m.location}` : ""} · {m.attendees.length} participants</span>
                <span className="mt-1.5 flex flex-wrap gap-1.5 text-[12px]">{m.status === "Upcoming" ? (m.agenda.length ? <Badge tone="success"><Check />Agenda ready · {m.agenda.length} items{m.agendaBy === "AI" ? " (AI-prepared, reviewed)" : ""}</Badge> : <Badge tone="warning">No agenda yet</Badge>) : <><Badge tone="neutral">{m.decisions.length} decisions</Badge><Badge tone={m.followUps.some((f) => !f.done) ? "warning" : "success"}>{m.followUps.filter((f) => f.done).length}/{m.followUps.length} follow-ups done</Badge></>}</span>
              </span>
              <StatusPill status={m.status} label={m.status === "Upcoming" ? relativeDay(m.date) : "Held"} />
            </Card></Link>
          ))}
        </div>
        <Card className="h-fit"><CardHeader icon={<ClipboardCheck />} title="Open follow-ups" subtitle="From previous meetings" /><CardBody className="space-y-2">
          {openFu.length ? openFu.map(({ m, f }) => <Link key={m.id + f.text} to={`/executive/meetings/${m.id}`} className="block rounded-md border border-line p-2 text-[13px] hover:bg-canvas"><span className="font-medium">{f.text}</span><span className="block text-[12px] text-muted">{L.person(f.ownerId)}{f.due ? ` · due ${relativeDay(f.due)}` : ""} · {m.title}, {formatDate(m.date)}</span></Link>) : <p className="text-[13px] text-muted">All follow-ups are done.</p>}
        </CardBody></Card>
      </div>
      <Dialog open={edit} onOpenChange={setEdit}>{edit && <MeetingEditor initial={{ title: "", kind: "Leadership", date: addDays(DEMO_TODAY, 7), start: "10:00", end: "11:00", location: "Head office", attendees: [persona.staffId ?? "s-rana"], agenda: [], decisions: [], followUps: [], status: "Upcoming" }} onClose={(id) => { setEdit(false); if (id) nav(`/executive/meetings/${id}`); }} />}</Dialog>
    </Workspace>
  );
}

/** Meeting Agent: finds decisions and follow-ups in free-text notes. Owners are matched by first name. */
function extractFromNotes(notes: string, staff: { id: string; name: string }[]) {
  const sentences = notes.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const who = (s: string) => staff.find((p) => new RegExp(`\\b${p.name.split(" ")[0]}\\b`, "i").test(s))?.id;
  const decisions = sentences.filter((s) => /\b(decided|agreed|approved|we will go|go ahead)\b/i.test(s));
  const follow = sentences.filter((s) => !decisions.includes(s) && /\b(will|to prepare|to share|follow up|by \d|by (mon|tue|wed|thu|fri)|action)\b/i.test(s)).map((s) => ({ text: s.replace(/\.$/, ""), ownerId: who(s) }));
  return { summary: sentences.slice(0, 2).join(" "), decisions, follow };
}

export function MeetingDetail() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const persona = usePersona();
  const inds = useLiveIndicators();
  const m = d.meetings.find((x) => x.id === id);
  const [edit, setEdit] = useState(false);
  const [item, setItem] = useState("");
  const [notes, setNotes] = useState<string>();
  const [dec, setDec] = useState("");
  const [fu, setFu] = useState({ text: "", ownerId: "s-maya", due: addDays(DEMO_TODAY, 7) });
  const [picks, setPicks] = useState<{ d: number[]; f: number[] }>({ d: [], f: [] });
  if (!m) return <Workspace area="executive" title="Meeting not found" crumbs={[{ label: "Meetings", to: "/executive/meetings" }]}><EmptyState title="Unknown meeting" action={<Button asChild size="sm"><Link to="/executive/meetings">All meetings</Link></Button>} /></Workspace>;
  const canEdit = persona.role === "exec";
  const prev = d.meetings.filter((x) => x.status === "Held" && x.date < m.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const setAgenda = (agenda: Meeting["agenda"], by: Meeting["agendaBy"] = "Manual") => saveMeeting({ ...m, agenda, agendaBy: by });
  const moveItem = (i: number, j: number) => { if (j < 0 || j >= m.agenda.length) return; const a = [...m.agenda]; const [x] = a.splice(i, 1); a.splice(j, 0, x); setAgenda(a, m.agendaBy); };
  const total = m.agenda.reduce((a, x) => a + (x.minutes ?? 0), 0);
  const noteText = notes ?? m.notes ?? "";
  const decisionsOpen = rankDecisions(d.decisions);
  const risks = d.risks.filter((r) => riskOpen(r) && (riskScore(r) >= 12 || r.status === "Escalated"));
  const off = inds.filter((i) => indicatorHealth(i) === "off");
  return (
    <Workspace area="executive" hideSubnav title={m.title} crumbs={[{ label: "Executive", to: "/executive" }, { label: "Meetings", to: "/executive/meetings" }, { label: `${m.title}, ${formatDate(m.date)}` }]}
      description={m.purpose}
      meta={<><StatusPill status={m.status} label={m.status === "Upcoming" ? `Upcoming · ${relativeDay(m.date)}` : "Held"} />{m.kind && <Badge tone="outline">{m.kind}</Badge>}<span className="inline-flex items-center gap-1 text-[12.5px] text-muted"><Clock className="size-3.5" />{formatDate(m.date, { weekday: "long", day: "numeric", month: "long" })}{m.start ? `, ${m.start}–${m.end ?? ""}` : ""}</span>{m.location && <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">{m.online ? <Video className="size-3.5" /> : <MapPin className="size-3.5" />}{m.location}</span>}</>}
      actions={canEdit && <><Button variant="secondary" onClick={() => setEdit(true)}>Edit details</Button>{m.status === "Upcoming" && <><Button variant="secondary" onClick={() => sendInvitations(m.id)}><Send /> Send invitations</Button><Button onClick={() => saveMeeting({ ...m, status: "Held" })}><CheckCircle2 /> Mark as held</Button></>}</>}>
      <Card className="flex flex-wrap items-center gap-2 p-3 text-[13px]"><Users className="size-4 text-muted" />{m.attendees.map((a) => <Badge key={a} tone="outline">{L.person(a)}</Badge>)}</Card>
      <Tabs defaultValue={m.status === "Held" ? "minutes" : "agenda"}>
        <TabsList><TabsTrigger value="agenda">Agenda & preparation</TabsTrigger><TabsTrigger value="minutes">Notes & minutes</TabsTrigger><TabsTrigger value="outcomes">Decisions & follow-ups ({m.decisions.length + m.followUps.length})</TabsTrigger></TabsList>

        <TabsContent value="agenda" className="mt-5">
          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <Card><CardHeader title="Agenda" subtitle={m.agenda.length ? `${m.agenda.length} items${total ? ` · about ${total} minutes` : ""}${m.agendaBy === "AI" ? " · prepared with the Meeting Agent and reviewed" : " · written manually"}` : "Write it yourself, or let the Meeting Agent prepare a draft below"} /><CardBody>
                {m.agenda.length === 0 ? <EmptyState title="No agenda yet" body="Add items yourself, or use the Meeting Agent." /> : (
                  <ol className="space-y-1.5">{m.agenda.map((a, i) => (
                    <li key={a.item + i} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13.5px]">
                      <span className="w-5 shrink-0 text-[12px] tabular text-muted">{i + 1}.</span>
                      <span className="min-w-0 flex-1">{a.link ? <Link to={a.link} className="hover:underline">{a.item}</Link> : a.item}</span>
                      <Badge tone="outline">{a.source}</Badge>
                      {a.minutes ? <span className="text-[12px] tabular text-muted">{a.minutes} min</span> : null}
                      {canEdit && <><Button size="icon-sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => moveItem(i, i - 1)}><ArrowUp /></Button><Button size="icon-sm" variant="ghost" aria-label="Move down" disabled={i === m.agenda.length - 1} onClick={() => moveItem(i, i + 1)}><ArrowDown /></Button><Button size="icon-sm" variant="ghost" aria-label="Remove item" onClick={() => setAgenda(m.agenda.filter((_, j) => j !== i), m.agendaBy)}><Trash2 /></Button></>}
                    </li>
                  ))}</ol>
                )}
                {canEdit && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (item.trim()) { setAgenda([...m.agenda, { item: item.trim(), source: `Added by ${persona.name.split(" ")[0]}`, minutes: 10 }], m.agendaBy ?? "Manual"); setItem(""); } }}><Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Add an agenda item" /><Button type="submit" variant="secondary" disabled={!item.trim()}><Plus /> Add</Button></form>}
              </CardBody></Card>
              {canEdit && m.status === "Upcoming" && (
                <AgentRunner agent="Meeting Agent" purpose="Prepares an agenda from open decisions, high risks, off-track indicators, donor deadlines and the last meeting’s follow-ups." steps={["Reading the last meeting’s follow-ups", "Reading open decisions", "Reading risks and indicators", "Drafting the agenda"]} startLabel="Prepare agenda with AI"
                  run={() => suggestedAgenda(d, inds)}
                  render={(xs) => <ol className="space-y-1 text-[13px]">{xs.map((x, i) => <li key={x.item} className="flex gap-2"><span className="w-5 shrink-0 tabular text-muted">{i + 1}.</span><span className="flex-1">{x.item}</span><Badge tone="outline">{x.source}</Badge></li>)}</ol>}
                  applyLabel={m.agenda.length ? "Replace the agenda with this draft" : "Use this agenda"} onApply={(xs) => setAgenda(xs, "AI")} />
              )}
            </div>
            <aside className="space-y-5">
              <Card><CardHeader title="Preparation" subtitle="Live items that may need discussion" /><CardBody className="space-y-3 text-[13px]">
                <div><p className="font-semibold">Decisions waiting ({decisionsOpen.length})</p>{decisionsOpen.slice(0, 4).map((x) => <Link key={x.id} to={`/executive/decisions/${x.id}`} className="block truncate text-brand-700 hover:underline">{x.title}</Link>)}</div>
                <div><p className="font-semibold">High or escalated risks ({risks.length})</p>{risks.map((r) => <Link key={r.id} to={`/executive/risks?r=${r.id}`} className="block truncate text-brand-700 hover:underline">{r.title}</Link>)}</div>
                <div><p className="font-semibold">Off-track indicators ({off.length})</p>{off.map((i) => <Link key={i.id} to={`/results/${i.id}`} className="block truncate text-brand-700 hover:underline">{i.code} {i.name}: {fmt(i.current, i.unit)} of {fmt(i.target, i.unit)}{i.illustrative ? " (illustrative)" : ""}</Link>)}</div>
              </CardBody></Card>
              {prev && <Card><CardHeader title="Previous meeting follow-ups" subtitle={`${prev.title}, ${formatDate(prev.date)}`} /><CardBody className="space-y-1.5 text-[13px]">{prev.followUps.map((f) => <p key={f.text} className="flex items-start gap-2">{f.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Clock className="mt-0.5 size-4 shrink-0 text-amber-600" />}<span>{f.text} <span className="text-muted">· {L.person(f.ownerId)}{f.done ? " · done" : ""}</span></span></p>)}</CardBody></Card>}
              <Card><CardHeader icon={<FileText />} title="Supporting documents" /><CardBody className="space-y-1 text-[13px]">{(m.documents ?? []).map((x) => { const rp = d.reports.find((r) => r.title === x); return rp ? <Link key={x} to={`/executive/reports/${rp.id}`} className="block text-brand-700 hover:underline">{x}</Link> : <p key={x}>{x}</p>; })}<Link to="/executive/reports" className="block text-brand-700 hover:underline">Reports library</Link></CardBody></Card>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="minutes" className="mt-5 space-y-5">
          <Card><CardHeader title="Notes and minutes" subtitle="Write freely. The Meeting Agent can find decisions and follow-ups in them." /><CardBody>
            <Textarea rows={8} value={noteText} onChange={(e) => setNotes(e.target.value)} disabled={!canEdit} placeholder="e.g. Agreed to go ahead with the Horizon application. Joelle will prepare the co-funding options by Friday." />
            {canEdit && <div className="mt-2 flex gap-2"><Button size="sm" disabled={notes === undefined || notes === m.notes} onClick={() => { saveMeeting({ ...m, notes: noteText }); setNotes(undefined); }}>Save notes</Button>{notes !== undefined && notes !== m.notes && <span className="self-center text-[12px] text-muted">Unsaved changes</span>}</div>}
          </CardBody></Card>
          {canEdit && (
            <AgentRunner agent="Meeting Agent" purpose="Summarises the notes and extracts decisions and follow-ups for you to confirm." steps={["Reading the notes", "Finding decisions", "Finding actions and owners", "Preparing a summary"]} startLabel="Summarise and extract" disabled={!noteText.trim()}
              run={() => { setPicks({ d: [], f: [] }); return extractFromNotes(noteText, d.staff); }}
              render={(x) => (
                <div className="space-y-3 text-[13px]">
                  <p><span className="font-semibold">Summary: </span>{x.summary || "Nothing to summarise."}</p>
                  <div><p className="font-semibold">Decisions found ({x.decisions.length})</p>{x.decisions.map((s, i) => <label key={s} className="mt-1 flex items-start gap-2"><input type="checkbox" className="mt-0.5" checked={picks.d.includes(i)} onChange={(e) => setPicks((p) => ({ ...p, d: e.target.checked ? [...p.d, i] : p.d.filter((y) => y !== i) }))} />{s}</label>)}{!x.decisions.length && <p className="text-muted">None found. Phrases like “agreed” or “decided” are recognised.</p>}</div>
                  <div><p className="font-semibold">Follow-ups found ({x.follow.length})</p>{x.follow.map((f, i) => <label key={f.text} className="mt-1 flex items-start gap-2"><input type="checkbox" className="mt-0.5" checked={picks.f.includes(i)} disabled={!f.ownerId} onChange={(e) => setPicks((p) => ({ ...p, f: e.target.checked ? [...p.f, i] : p.f.filter((y) => y !== i) }))} /><span>{f.text} <span className="text-muted">· {f.ownerId ? L.person(f.ownerId) : "no owner found: add it manually"}</span></span></label>)}{!x.follow.length && <p className="text-muted">None found.</p>}</div>
                </div>
              )}
              applyLabel="Record the selected items" onApply={(x) => { picks.d.forEach((i) => recordMeetingDecision(m.id, x.decisions[i], persona.staffId ?? "s-rana")); picks.f.forEach((i) => addMeetingFollowUp(m.id, { text: x.follow[i].text, ownerId: x.follow[i].ownerId!, due: addDays(DEMO_TODAY, 7) })); }} />
          )}
        </TabsContent>

        <TabsContent value="outcomes" className="mt-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card><CardHeader title="Decisions made" subtitle="Each decision is also added to the decision log" /><CardBody>
              <ul className="space-y-1.5 text-[13.5px]">{m.decisions.map((x, i) => { const did = m.decisionIds?.[i - (m.decisions.length - (m.decisionIds?.length ?? 0))]; return <li key={x} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />{did ? <Link to={`/executive/decisions/${did}`} className="hover:underline">{x}</Link> : x}</li>; })}{!m.decisions.length && <li className="text-muted">No decisions recorded yet.</li>}</ul>
              {canEdit && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (dec.trim()) { recordMeetingDecision(m.id, dec.trim(), persona.staffId ?? "s-rana"); setDec(""); } }}><Input value={dec} onChange={(e) => setDec(e.target.value)} placeholder="Record a decision taken in this meeting" /><Button type="submit" variant="secondary" disabled={!dec.trim()}>Record</Button></form>}
            </CardBody></Card>
            <Card><CardHeader title="Follow-up actions" subtitle="Each one is a task in the owner’s Inbox" /><CardBody>
              <ul className="space-y-1.5">{m.followUps.map((f, i) => (
                <li key={f.text + i} className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" className="mt-1 accent-brand-600" checked={f.done} disabled={!canEdit} onChange={() => toggleFollowUp(m.id, i)} aria-label={`Mark “${f.text}” done`} /><span className={cn("flex-1", f.done && "text-muted line-through")}>{f.text}<span className="block text-[12px] text-muted no-underline">{L.person(f.ownerId)}{f.due ? ` · due ${relativeDay(f.due)}` : ""}</span></span></li>
              ))}{!m.followUps.length && <li className="text-[13px] text-muted">No follow-ups yet.</li>}</ul>
              {canEdit && <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_170px_140px_auto]" onSubmit={(e) => { e.preventDefault(); if (fu.text.trim()) { addMeetingFollowUp(m.id, { ...fu, text: fu.text.trim() }); setFu({ ...fu, text: "" }); } }}><Input value={fu.text} onChange={(e) => setFu({ ...fu, text: e.target.value })} placeholder="Action" /><StaffSelect value={fu.ownerId} onChange={(v) => setFu({ ...fu, ownerId: v })} /><Input type="date" value={fu.due} onChange={(e) => setFu({ ...fu, due: e.target.value })} /><Button type="submit" variant="secondary" disabled={!fu.text.trim()}>Assign</Button></form>}
            </CardBody></Card>
          </div>
        </TabsContent>
      </Tabs>
      <Dialog open={edit} onOpenChange={setEdit}>{edit && <MeetingEditor initial={m} onClose={() => setEdit(false)} />}</Dialog>
    </Workspace>
  );
}
