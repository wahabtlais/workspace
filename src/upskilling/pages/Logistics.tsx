import * as React from "react";
import { Link } from "react-router";
import { AlertTriangle, ArrowRight, BookOpen, Check, ClipboardCheck, Clock, GraduationCap, Laptop, Package, Plus, School as SchoolIcon, Truck, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Input } from "@/components/ui/misc";
import { Dialog, DialogContent } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { fmtDate, useT, tt } from "../i18n";
import { assignCurriculum, assignmentOfClass, EQUIPMENT_KINDS, EQUIPMENT_STEPS, equipmentProblem, equipmentReady, schoolProgress, teacherTasks, trainerOf, trainerTasks } from "../programme";
import { personaFor } from "../roles";
import { TODAY } from "../seed";
import { newId, notify, upUpdate, useUpData, useUpLookup } from "../store";
import type { EquipmentItem, EquipmentStatus, Klass, Stage } from "../types";
import { Ring, TaskList } from "../dash";
import { Empty, Field, PageTitle, selectCls } from "../ui";

/* The Project Manager's side of the programme: which teacher and trainer run which curriculum, whether each school has
   its equipment, and whether the trainers' and teachers' tasks are done. Lessons are assigned by the Curriculum
   Manager, not here. */

const PM_NAME = () => personaFor("pm").name;
const stagesOf = (d: ReturnType<typeof useUpData>): Stage[] => [d.stage, ...d.otherStages];
const gradesOf = (st: Stage) => (st.grades.length ? tt("Grades {g}", { g: st.grades.join(" & ") }) : tt("Any grade"));
const fitsGrade = (st: Stage, grade: number) => !st.grades.length || st.grades.includes(grade);

/* ================================================================== */
/* Curriculum → teacher → trainer */

export function ProgrammeAssign() {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const [open, setOpen] = React.useState<{ stageId?: string; classId?: string } | null>(null);
  const waiting = d.classes.filter((c) => !assignmentOfClass(d, c.id));
  return (
    <div>
      <PageTitle title={tt("Curriculum & teachers")} sub={tt("Give a curriculum to a teacher for their classes. Their trainer gets it too, to train and support them. Lessons inside it are assigned by the Curriculum Manager.")}
        actions={<Button onClick={() => setOpen({})}><UserPlus />{tt("Assign a curriculum")}</Button>} />

      {waiting.length > 0 && (
        <section className="mb-6 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="flex items-center gap-2 text-[15px] font-bold text-amber-950"><AlertTriangle className="size-4" />{waiting.length > 1 ? tt("{n} classes have no curriculum yet", { n: waiting.length }) : tt("1 class has no curriculum yet")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">{waiting.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[13.5px] ring-1 ring-amber-200">
              <span><b>{tt("Grade {k}", { k: `${c.grade}${c.section}` })}</b> · {lk.school(c.schoolId)?.name} · {tt("{n} students", { n: c.studentIds.length })}</span>
              <Button size="sm" onClick={() => setOpen({ classId: c.id })}>{tt("Assign")}</Button>
            </li>
          ))}</ul>
        </section>
      )}

      <div className="space-y-6">
        {stagesOf(d).map((st) => {
          const as = d.curriculumAssignments.filter((a) => a.stageId === st.id);
          return (
            <section key={st.id}>
              <div className="mb-2.5 flex flex-wrap items-end gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white"><BookOpen className="size-5" /></span>
                <div className="me-auto"><h2 className="text-[18px] font-bold leading-tight">{st.title}</h2><p className="text-[13px] text-muted">{gradesOf(st)} · {tt("{n} sessions", { n: st.sessions })}{st.pilot ? ` · ${tt("pilot")}` : ""} · {as.length > 1 ? tt("{n} teachers", { n: as.length }) : as.length ? tt("1 teacher") : tt("not assigned yet")}</p></div>
                <Button size="sm" variant="secondary" onClick={() => setOpen({ stageId: st.id })}><Plus />{tt("Assign to a teacher")}</Button>
              </div>
              {as.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {as.map((a) => (
                    <div key={a.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                      <p className="text-[12px] font-semibold text-muted">{lk.school(a.schoolId)?.name}</p>
                      <div className="mt-2 flex items-center gap-2.5"><Avatar name={lk.teacher(a.teacherId)?.name ?? ""} size={34} /><div><p className="text-[15px] font-bold leading-tight">{lk.teacher(a.teacherId)?.name}</p><p className="text-[12.5px] text-muted">{tt("Teacher")}</p></div></div>
                      <div className="mt-2 flex items-center gap-2.5 rounded-xl bg-violet-50 px-2.5 py-1.5"><GraduationCap className="size-4 text-violet-700" /><p className="text-[13px]"><b>{lk.staffName(a.trainerId)}</b> <span className="text-violet-900/70">{tt("trains and supports")}</span></p></div>
                      <div className="mt-3 flex flex-wrap gap-1.5">{a.classIds.map((id) => { const c = lk.klass(id); return c ? <span key={id} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[12.5px] font-semibold text-emerald-900 ring-1 ring-emerald-200">{tt("Grade {k}", { k: `${c.grade}${c.section}` })} · {c.studentIds.length}</span> : null; })}</div>
                      <p className="mt-3 text-[11.5px] text-muted">{tt("Assigned {date} by {name}", { date: fmtDate(a.at, lang), name: a.by })}</p>
                    </div>
                  ))}
                </div>
              ) : <Empty>{tt("Nobody teaches this curriculum yet.")}</Empty>}
            </section>
          );
        })}
      </div>
      {open && <AssignDialog start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function AssignDialog({ start, onClose }: { start: { stageId?: string; classId?: string }; onClose: () => void }) {
  const d = useUpData();
  const lk = useUpLookup();
  const cls0 = start.classId ? lk.klass(start.classId) : undefined;
  const [stageId, setStage] = React.useState(start.stageId ?? stagesOf(d).find((s) => !cls0 || fitsGrade(s, cls0.grade))?.id ?? d.stage.id);
  const st = stagesOf(d).find((s) => s.id === stageId)!;
  const [schoolId, setSchool] = React.useState(cls0?.schoolId ?? d.schools[0].id);
  const teachers = d.teachers.filter((t) => t.schoolId === schoolId);
  const [teacherId, setTeacher] = React.useState(cls0?.teacherId ?? teachers[0]?.id ?? "");
  const classes = d.classes.filter((c) => c.schoolId === schoolId && fitsGrade(st, c.grade));
  const [picked, setPicked] = React.useState<string[]>(cls0 ? [cls0.id] : []);
  const trainer = teacherId ? trainerOf(d, teacherId) : undefined;
  const ok = !!teacherId && picked.length > 0 && !!trainer;
  const save = () => {
    upUpdate((dd) => { assignCurriculum(dd, { id: newId("ca"), stageId, teacherId, classIds: picked, by: PM_NAME(), at: TODAY }); });
    notify(tt("Curriculum assigned"), tt("{teacher} and {trainer} can see it now.", { teacher: lk.teacher(teacherId)?.name ?? "", trainer: lk.staffName(trainer!) }));
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide title={tt("Assign a curriculum")} description={tt("The teacher teaches it to the classes you choose; their trainer trains and supports them for it.")}
        footer={<><Button variant="ghost" onClick={onClose}>{tt("Cancel")}</Button><Button disabled={!ok} onClick={save}><Check />{tt("Assign")}</Button></>}>
        <div className="space-y-4">
          <Field label={tt("Curriculum")}><select className={selectCls} value={stageId} onChange={(e) => { setStage(e.target.value); setPicked([]); }}>{stagesOf(d).map((s) => <option key={s.id} value={s.id}>{s.title} · {gradesOf(s)}</option>)}</select></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={tt("School")}><select className={selectCls} value={schoolId} onChange={(e) => { setSchool(e.target.value); setTeacher(d.teachers.find((t) => t.schoolId === e.target.value)?.id ?? ""); setPicked([]); }}>{d.schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label={tt("Teacher")}><select className={selectCls} value={teacherId} onChange={(e) => setTeacher(e.target.value)}>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium">{tt("Classes ({grades})", { grades: gradesOf(st) })}</p>
            {classes.length ? <div className="flex flex-wrap gap-2">{classes.map((c) => { const on = picked.includes(c.id); const cur = assignmentOfClass(d, c.id); return (
              <button key={c.id} aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== c.id) : [...picked, c.id])} className={cn("rounded-xl border px-3 py-2 text-start text-[13px] transition", on ? "border-cb-deep bg-cb-deep text-white" : "border-line hover:border-cb-green")}>
                <b>{tt("Grade {k}", { k: `${c.grade}${c.section}` })}</b> · {tt("{n} students", { n: c.studentIds.length })}<br /><span className={on ? "text-white/70" : "text-muted"}>{cur ? tt("Now: {name}", { name: lk.teacher(cur.teacherId)?.name ?? "" }) : tt("No curriculum yet")}</span>
              </button>
            ); })}</div> : <Empty>{tt("This school has no class in these grades.")}</Empty>}
          </div>
          <p className={cn("flex items-center gap-2 rounded-xl px-3 py-2 text-[13.5px]", trainer ? "bg-violet-50 text-violet-950" : "bg-amber-50 text-amber-950")}><GraduationCap className="size-4" />{trainer ? <>{tt("Trainer:")} <b>{lk.staffName(trainer)}</b>, {tt("who trains {name}. They get the curriculum too.", { name: lk.teacher(teacherId)?.name.split(" ")[0] ?? "" })}</> : tt("This teacher has no trainer yet. Add them to a training group first.")}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ================================================================== */
/* Equipment */

const STEP_TONE: Record<EquipmentStatus, string> = { needed: "bg-slate-500", ordered: "bg-sky-500", delivered: "bg-orange-500", checked: "bg-emerald-600" };
const STEP_ICON: Record<EquipmentStatus, React.ReactNode> = { needed: <Package />, ordered: <Truck />, delivered: <Package />, checked: <Check /> };

export function ProgrammeEquipment() {
  const d = useUpData();
  const [schoolId, setSchoolId] = React.useState<string | "all">("all");
  const schools = d.schools.filter((s) => schoolId === "all" || s.id === schoolId);
  const all = d.equipment;
  const problems = all.filter((e) => equipmentProblem(e) || e.status === "needed");
  return (
    <div>
      <PageTitle title={tt("Equipment")} sub={tt("What each school needs for the curriculum, what arrived, and whether somebody checked it works.")} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {EQUIPMENT_STEPS.map((s) => { const n = all.filter((e) => e.status === s.key).length; return (
          <div key={s.key} className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line"><span className={cn("flex size-10 items-center justify-center rounded-xl text-white [&_svg]:size-5", STEP_TONE[s.key])}>{STEP_ICON[s.key]}</span><div><p className="text-[24px] font-bold leading-none">{n}</p><p className="text-[13px] text-muted">{s.label}</p></div></div>
        ); })}
      </div>
      {problems.length > 0 && <p className="mb-4 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-[14px] text-amber-950 ring-1 ring-amber-200"><AlertTriangle className="size-4" />{problems.length > 1 ? tt("{n} items need you: not ordered yet, late, missing or not working.", { n: problems.length }) : tt("1 item needs you: not ordered yet, late, missing or not working.")}</p>}
      <div className="mb-4 flex flex-wrap gap-1.5">{[{ id: "all", name: tt("All schools") }, ...d.schools].map((s) => <button key={s.id} onClick={() => setSchoolId(s.id)} aria-pressed={schoolId === s.id} className={cn("rounded-full px-3 py-1 text-[13px] font-medium", schoolId === s.id ? "bg-cb-deep text-white" : "bg-surface ring-1 ring-line hover:ring-cb-green")}>{s.name}</button>)}</div>
      <div className="space-y-5">{schools.map((s) => <SchoolEquipment key={s.id} schoolId={s.id} />)}</div>
    </div>
  );
}

export function SchoolEquipment({ schoolId, compact }: { schoolId: string; compact?: boolean }) {
  const d = useUpData();
  const lk = useUpLookup();
  const { lang } = useT();
  const items = d.equipment.filter((e) => e.schoolId === schoolId);
  const [adding, setAdding] = React.useState(false);
  const [item, setItem] = React.useState<string>(EQUIPMENT_KINDS[0]);
  const [needed, setNeeded] = React.useState(1);
  const upd = (id: string, fn: (e: EquipmentItem) => void) => upUpdate((dd) => { const e = dd.equipment.find((x) => x.id === id)!; fn(e); e.updated = TODAY; e.by = PM_NAME(); });
  const ready = items.filter(equipmentReady).length;
  return (
    <section className="rounded-2xl border border-line bg-surface shadow-card">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <Ring part={items.length ? ready / items.length : 0} size={44} tone="orange"><span className="text-[11px]">{ready}/{items.length}</span></Ring>
        <div className="me-auto"><h3 className="text-[16px] font-bold">{compact ? tt("Equipment") : lk.school(schoolId)?.name}</h3><p className="text-[12.5px] text-muted">{tt("{n} of {total} items ready to use", { n: ready, total: items.length })}</p></div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(!adding)}><Plus />{tt("Add item")}</Button>
      </header>
      {adding && (
        <div className="flex flex-wrap items-end gap-2 border-b border-line bg-canvas/50 px-4 py-3">
          <Field label={tt("Item")}><select className={cn(selectCls, "w-44")} value={item} onChange={(e) => setItem(e.target.value)}>{EQUIPMENT_KINDS.map((k) => <option key={k} value={k}>{tt(k)}</option>)}</select></Field>
          <Field label={tt("How many")}><Input type="number" min={1} value={needed} onChange={(e) => setNeeded(Number(e.target.value) || 1)} className="w-24" /></Field>
          <Button size="sm" onClick={() => { upUpdate((dd) => { dd.equipment.push({ id: newId("eq"), schoolId, item, needed, delivered: 0, status: "needed", updated: TODAY, by: PM_NAME() }); }); setAdding(false); notify(tt("Item added")); }}><Check />{tt("Add")}</Button>
        </div>
      )}
      {!items.length ? <div className="p-4"><Empty>{tt("No equipment recorded.")}</Empty></div> : (
        <ul className="divide-y divide-line">
          {items.map((e) => {
            const p = equipmentProblem(e);
            const step = EQUIPMENT_STEPS.findIndex((s) => s.key === e.status);
            return (
              <li key={e.id} className="grid gap-3 px-4 py-3 lg:grid-cols-[180px_1fr_auto] lg:items-center">
                <div className="flex items-center gap-2.5"><span className="flex size-9 items-center justify-center rounded-lg bg-orange-50 text-orange-700 ring-1 ring-orange-200">{e.item === "Laptops" ? <Laptop className="size-4" /> : <Package className="size-4" />}</span><div><p className="text-[14.5px] font-semibold leading-tight">{tt(e.item)}</p><p className="text-[12px] text-muted">{tt("{n}/{total} arrived", { n: e.delivered, total: e.needed })}{e.working !== undefined ? ` · ${tt("{n} work", { n: e.working })}` : ""}</p></div></div>
                <div>
                  <div className="flex items-center gap-1" role="radiogroup" aria-label={`${tt(e.item)}: ${tt("status")}`}>
                    {EQUIPMENT_STEPS.map((s, i) => (
                      <button key={s.key} role="radio" aria-checked={e.status === s.key} onClick={() => upd(e.id, (x) => { x.status = s.key; if ((s.key === "delivered" || s.key === "checked") && !x.delivered) x.delivered = x.needed; if (s.key === "checked" && x.working === undefined) x.working = x.delivered; })}
                        className={cn("flex-1 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold transition", i <= step ? `${STEP_TONE[e.status]} text-white` : "bg-canvas text-muted hover:bg-black/[0.05]")}>{s.label}</button>
                    ))}
                  </div>
                  <p className="mt-1 text-[12px] text-muted">{e.due && e.status === "ordered" ? `${tt("Expected {date}", { date: fmtDate(e.due, lang) })} · ` : ""}{tt("Updated {date} by {name}", { date: fmtDate(e.updated, lang), name: e.by })}{e.note ? ` · ${e.note}` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {p && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[12px] font-semibold text-amber-950"><AlertTriangle className="size-3.5" />{p}</span>}
                  <label className="flex items-center gap-1 text-[12px] text-muted">{tt("Arrived")}<Input type="number" min={0} value={e.delivered} onChange={(ev) => upd(e.id, (x) => { x.delivered = Math.max(0, Number(ev.target.value) || 0); })} className="h-8 w-16 text-[13px]" aria-label={`${tt(e.item)}: ${tt("how many arrived")}`} /></label>
                  <label className="flex items-center gap-1 text-[12px] text-muted">{tt("Work")}<Input type="number" min={0} value={e.working ?? ""} placeholder="–" onChange={(ev) => upd(e.id, (x) => { x.working = ev.target.value === "" ? undefined : Math.max(0, Number(ev.target.value) || 0); })} className="h-8 w-16 text-[13px]" aria-label={`${tt(e.item)}: ${tt("how many work")}`} /></label>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ================================================================== */
/* School progress: trainers' and teachers' tasks */

export function SchoolProgressCard({ schoolId }: { schoolId: string }) {
  const d = useUpData();
  const lk = useUpLookup();
  const s = lk.school(schoolId)!;
  const p = schoolProgress(d, schoolId);
  const figures: { label: string; part: number; value: string; tone: "orange" | "green" | "sky" }[] = [
    { label: tt("Equipment"), part: p.items.length ? p.ready / p.items.length : 0, value: `${p.ready}/${p.items.length}`, tone: "orange" },
    { label: tt("Teaching hours"), part: p.hours.total ? p.hours.done / p.hours.total : 0, value: `${Math.round(p.hours.done)}/${Math.round(p.hours.total)}`, tone: "green" },
    { label: tt("Pre-assessment"), part: p.pre.total ? p.pre.done / p.pre.total : 0, value: `${p.pre.done}/${p.pre.total}`, tone: "sky" },
  ];
  return (
    <Link to={`/programme/progress?school=${schoolId}`} className="block rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-cb-green">
      <div className="flex items-start justify-between gap-2"><div><p className="text-[16px] font-bold leading-tight">{s.name}</p><p className="text-[12.5px] text-muted">{tt("{c} classes · {t} teachers · trainer {name}", { c: p.classes.length, t: p.teachers.length, name: lk.staffName(s.trainerId) })}</p></div><ArrowRight className="size-4 text-muted rtl:rotate-180" /></div>
      <div className="mt-3 grid grid-cols-3 gap-2">{figures.map((f) => <div key={f.label} className="flex flex-col items-center gap-1 text-center"><Ring part={f.part} tone={f.tone} size={54}><span className="text-[11px]">{f.value}</span></Ring><span className="text-[11.5px] font-medium text-muted">{f.label}</span></div>)}</div>
    </Link>
  );
}

export function ProgrammeProgress() {
  const d = useUpData();
  const lk = useUpLookup();
  const [schoolId, setSchoolId] = React.useState(() => new URLSearchParams(window.location.search).get("school") ?? d.schools[0].id);
  const s = lk.school(schoolId)!;
  const p = schoolProgress(d, schoolId);
  return (
    <div>
      <PageTitle title={tt("School progress")} sub={tt("Are the trainer's and the teachers' tasks done? Counted from what they record on the platform.")} />
      <div className="mb-5 flex flex-wrap gap-1.5">{d.schools.map((x) => <button key={x.id} onClick={() => setSchoolId(x.id)} aria-pressed={schoolId === x.id} className={cn("rounded-full px-3 py-1 text-[13px] font-medium", schoolId === x.id ? "bg-cb-deep text-white" : "bg-surface ring-1 ring-line hover:ring-cb-green")}>{x.name}</button>)}</div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: <Package />, label: tt("Equipment ready"), value: `${p.ready}/${p.items.length}`, tone: "bg-orange-500" },
          { icon: <Clock />, label: tt("Teaching hours"), value: `${p.hours.done}/${p.hours.total} ${tt("h")}`, tone: "bg-emerald-600" },
          { icon: <ClipboardCheck />, label: tt("Pre-assessment"), value: `${p.pre.done}/${p.pre.total}`, tone: "bg-sky-600" },
          { icon: <Users />, label: tt("Classes"), value: `${p.classes.length}`, tone: "bg-violet-600" },
        ].map((f) => <div key={f.label} className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line"><span className={cn("flex size-10 items-center justify-center rounded-xl text-white [&_svg]:size-5", f.tone)}>{f.icon}</span><div><p className="text-[22px] font-bold leading-none">{f.value}</p><p className="text-[13px] text-muted">{f.label}</p></div></div>)}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center gap-2.5"><span className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white"><GraduationCap className="size-4" /></span><div><p className="text-[16px] font-bold leading-tight">{lk.staffName(s.trainerId)}</p><p className="text-[12.5px] text-muted">{tt("Trainer · tasks for this school")}</p></div></div>
          <TaskList tasks={trainerTasks(d, s.trainerId, schoolId)} className="sm:grid-cols-1" />
        </section>
        <div className="space-y-4">
          {p.teachers.map((t) => (
            <section key={t.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
              <div className="mb-3 flex items-center gap-2.5"><Avatar name={t.name} size={36} /><div className="me-auto"><p className="text-[16px] font-bold leading-tight">{t.name}</p><p className="text-[12.5px] text-muted">{tt("Teacher")} · {d.classes.filter((c) => c.teacherId === t.id).map((c: Klass) => `${c.grade}${c.section}`).join(", ") || tt("no class")}</p></div><Link to={`/programme/people/teachers/${t.id}`} className="text-[13px] font-semibold text-cb-impact hover:underline">{tt("Profile")}</Link></div>
              <TaskList tasks={teacherTasks(d, t.id)} />
            </section>
          ))}
        </div>
      </div>
      <div className="mt-6"><SchoolEquipment schoolId={schoolId} compact /></div>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><SchoolIcon className="size-3.5" />{tt("Teaching hours count delivered sessions of {n} minutes.", { n: d.settings.sessionMinutes })}</p>
    </div>
  );
}
