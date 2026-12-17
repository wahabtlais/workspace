/* Teacher portal › My lessons: the published classroom curriculum for the grades this teacher teaches only.
   Prepare a lesson (plan, presentation, classroom activities), then record delivery with class-level feedback.
   Used by school class teachers and deployed Teaching Fellows. Bilingual (English / العربية).
   No pupil-level data is collected here. */
import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Circle, Lock, Star } from "lucide-react";
import type { LessonDelivery } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/misc";
import { LessonKit } from "@/components/lms/LessonKit";
import { InlineAI } from "@/components/lms/InlineAI";
import { LangToggle, useTeacherT } from "@/i18n/teacher";
import { recordDelivery } from "@/store/lmsActions";
import { useData, usePersona } from "@/store/hooks";
import { cn, formatDate } from "@/lib/utils";

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Arabic titles for the classroom curriculum (lesson plans themselves are written in English in this version). */
export const TITLE_AR: Record<string, string> = {
  "What is a computer?": "ما هو الحاسوب؟", "Inputs and outputs": "المدخلات والمخرجات", "Step-by-step instructions": "التعليمات خطوة بخطوة", "Being safe online": "الأمان على الإنترنت",
  "My first animation": "رسومي المتحركة الأولى", "Loops and patterns": "الحلقات والأنماط", "Games with conditionals": "ألعاب بالشروط", "Debugging together": "إصلاح الأخطاء معًا",
  "How the internet connects us": "كيف يربطنا الإنترنت", "Plan a project": "خطّط لمشروع", "Build and test": "ابنِ واختبر", "Show and tell": "اعرض وأخبر",
  "Collecting and organising data": "جمع البيانات وتنظيمها", "Charts that tell a story": "رسوم بيانية تروي قصة", "Digital footprint and privacy": "البصمة الرقمية والخصوصية", "Capstone: solve a school problem": "المشروع الختامي: حلّ مشكلة في المدرسة",
  "Computers around us": "الحواسيب من حولنا", "Thinking like a programmer": "التفكير كمبرمج", "Create and share": "أنشئ وشارك", "Data and the digital world": "البيانات والعالم الرقمي",
};

const T = {
  en: {
    title: "My lessons", only: "Only the grades you teach. Published lessons only.", grade: "Grade", taught: (a: number, b: number) => `${a} of ${b} lessons taught`, next: "Next", allTaught: "All lessons for this grade are taught.",
    each: (n: number) => `${n} lessons · 45 minutes each · plan, presentation and classroom activities`, notYet: "Not taught yet", updated: "Updated plan", adapted: "Adapted for your school",
    back: "My lessons", minutes: "minutes", notYours: "This lesson isn’t part of the grades you teach.", adaptation: "Approved adaptation for", after: "After the lesson",
    afterSub: "Class-level feedback. Takes a minute; it goes to your trainer and the curriculum team.", cls: "Class", howFar: "How far did you get?", engaged: "Pupils engaged", howWell: "How well did the lesson work?",
    worked: "What worked", hard: "What was difficult", other: "Anything else? (no pupil names, please)", record: "Record lesson", needRating: "Give a rating to record the lesson.", on: "on",
    status: { Taught: "Taught", "Partly taught": "Partly taught" }, eng: { "Most pupils": "Most pupils", "About half": "About half", "Few pupils": "Few pupils" },
    workedOpts: ["Unplugged warm-up", "Working in pairs", "The worked example", "Pupils explaining to each other"], hardOpts: ["Devices not ready or not charged", "Not enough time", "Vocabulary too hard", "Internet problems"],
    ai: "AI teaching support", aiStrat: "Teaching strategies", aiExplain: "Explain it differently", planNote: "",
  },
  ar: {
    title: "دروسي", only: "الصفوف التي تدرّسها فقط. الدروس المنشورة فقط.", grade: "الصف", taught: (a: number, b: number) => `تم تدريس ${a} من ${b} دروس`, next: "التالي", allTaught: "تم تدريس كل دروس هذا الصف.",
    each: (n: number) => `${n} دروس · 45 دقيقة لكل درس · خطة وعرض تقديمي وأنشطة صفية`, notYet: "لم يُدرَّس بعد", updated: "خطة محدّثة", adapted: "معدّل لمدرستك",
    back: "دروسي", minutes: "دقيقة", notYours: "هذا الدرس ليس من الصفوف التي تدرّسها.", adaptation: "تعديل معتمد لـ", after: "بعد الدرس",
    afterSub: "ملاحظات على مستوى الصف. تستغرق دقيقة، وتصل إلى المدرّب وفريق المناهج.", cls: "الصف", howFar: "إلى أين وصلت؟", engaged: "تفاعل التلاميذ", howWell: "ما مدى نجاح الدرس؟",
    worked: "ما الذي نجح", hard: "ما الذي كان صعبًا", other: "ملاحظات أخرى؟ (من دون أسماء التلاميذ)", record: "سجّل الدرس", needRating: "اختر تقييمًا لتسجيل الدرس.", on: "في",
    status: { Taught: "تم تدريسه", "Partly taught": "تم تدريسه جزئيًا" }, eng: { "Most pupils": "معظم التلاميذ", "About half": "حوالي النصف", "Few pupils": "قلّة من التلاميذ" },
    workedOpts: ["تمهيد من دون أجهزة", "العمل في أزواج", "المثال المحلول", "شرح التلاميذ لبعضهم"], hardOpts: ["الأجهزة غير جاهزة أو غير مشحونة", "الوقت غير كافٍ", "المفردات صعبة", "مشاكل في الإنترنت"],
    ai: "دعم التدريس بالذكاء الاصطناعي", aiStrat: "استراتيجيات تدريس", aiExplain: "اشرحها بطريقة أخرى", planNote: "نص خطة الدرس بالإنجليزية في هذه النسخة. أوراق العمل العربية قيد الإعداد (طلب REQ-0013).",
  },
};
const HARD_EN = T.en.hardOpts;
const WORKED_EN = T.en.workedOpts;

function useMine() {
  const d = useData();
  const p = usePersona();
  const classes = d.classes.filter((c) => p.scope.classIds?.includes(c.id));
  const cur = d.curricula.find((c) => c.id === "cur-cls")!;
  const live = [...cur.versions].reverse().find((v) => v.status === "published")!;
  const grades = [...new Set(classes.map((c) => c.grade))].sort();
  const modules = live.modules.filter((m) => m.grade !== undefined && grades.includes(m.grade));
  return { d, classes, cur, live, grades, modules };
}

export function TeacherCurriculum({ base }: { base: string }) {
  const { d, classes, cur, live, grades, modules } = useMine();
  const { lang, dir } = useTeacherT();
  const L = T[lang];
  const ar = lang === "ar";
  const tt = (s: string) => (ar ? TITLE_AR[s] ?? s : s);
  const mt = (title: string) => { const [g, name] = title.split(" · "); return ar ? `${L.grade} ${g.replace("Grade ", "")} · ${TITLE_AR[name] ?? name}` : title; };
  const school = d.schools.find((s) => s.id === classes[0]?.schoolId);
  const updated = d.lessonInsights.filter((i) => i.status === "Published").map((i) => i.lessonTitle);
  const adapted = d.adoptions.find((a) => a.target.id === school?.id)?.adaptations.filter((x) => x.status === "Approved") ?? [];
  const Chev = ar ? ChevronLeft : ChevronRight;
  return (
    <div className="space-y-5" dir={dir} lang={lang}>
      {base === "/tf" && <div className="flex justify-end"><LangToggle /></div>}
      <div>
        <h1 className="text-[24px] font-semibold">{L.title}</h1>
        <p className="mt-1 text-[14px] text-muted"><span dir="ltr">{cur.title} {live.label}</span> · {L.grade} {grades.join("، ")} · {ar ? school?.nameAr : school?.name}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-canvas px-2 py-1 text-[12px] text-muted"><Lock className="size-3.5" /> {L.only}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {classes.map((c) => {
          const lessons = modules.find((m) => m.grade === c.grade)?.lessons ?? [];
          const taught = new Set(d.deliveries.filter((x) => x.classId === c.id).map((x) => x.lessonTitle));
          const next = lessons.find((l) => !taught.has(l.title));
          return (
            <Card key={c.id} className="p-4">
              <div className="flex items-center justify-between gap-2"><p className="text-[16px] font-semibold">{L.grade} <span dir="ltr">{c.grade}-{c.section}</span></p><Badge tone="su">{L.taught(taught.size, lessons.length)}</Badge></div>
              <div className="mt-2 flex gap-1">{lessons.map((l) => <span key={l.id} className={cn("h-1.5 flex-1 rounded-full", taught.has(l.title) ? "bg-su" : "bg-line")} />)}</div>
              {next ? <Link to={`${base}/lessons/${slug(next.title)}`} className="mt-3 flex items-center gap-2 rounded-lg bg-su-50 px-3 py-2 text-[13.5px] font-medium text-su hover:underline">{L.next}: {tt(next.title)}<Chev className="ms-auto size-4" /></Link> : <p className="mt-3 text-[13px] text-emerald-700">{L.allTaught}</p>}
            </Card>
          );
        })}
      </div>
      {modules.map((m) => (
        <Card key={m.id}>
          <CardHeader title={mt(m.title)} subtitle={L.each(m.lessons.length)} />
          <ul className="divide-y divide-line border-t border-line">
            {m.lessons.map((l) => {
              const ds = d.deliveries.filter((x) => x.lessonTitle === l.title && classes.some((c) => c.id === x.classId));
              const ad = adapted.find((x) => x.lessonTitle === l.title);
              return (
                <li key={l.id}>
                  <Link to={`${base}/lessons/${slug(l.title)}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-canvas">
                    {ds.length ? <CheckCircle2 className="size-5 text-su" /> : <Circle className="size-5 text-line-strong" />}
                    <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{tt(l.title)}</span>
                      <span className="text-[12px] text-muted">{ds.length ? ds.map((x) => { const c = d.classes.find((k) => k.id === x.classId); return `${c?.grade}${c?.section} · ${L.status[x.status]} · ${formatDate(x.date)}`; }).join(" | ") : L.notYet}</span></span>
                    {updated.includes(l.title) && <Badge tone="success">{L.updated}</Badge>}
                    {ad && <Badge tone="info">{L.adapted}</Badge>}
                    <Chev className="size-4 text-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}

export function TeacherLesson({ base }: { base: string }) {
  const { key } = useParams();
  const { d, classes, cur, live, modules } = useMine();
  const { lang, dir } = useTeacherT();
  const L = T[lang];
  const ar = lang === "ar";
  const found = modules.flatMap((m) => m.lessons.map((l) => ({ m, l }))).find((x) => slug(x.l.title) === key);
  if (!found) return <Card className="p-8 text-center text-muted" dir={dir}>{L.notYours}</Card>;
  const { m, l } = found;
  const school = d.schools.find((s) => s.id === classes[0]?.schoolId);
  const ad = d.adoptions.find((a) => a.target.id === school?.id)?.adaptations.find((x) => x.lessonTitle === l.title && x.status === "Approved");
  const myClasses = classes.filter((c) => c.grade === m.grade);
  const Back = ar ? ArrowRight : ArrowLeft;
  return (
    <div className="space-y-5" dir={dir} lang={lang}>
      <div className="flex items-center justify-between gap-2"><Link to={`${base}/lessons`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><Back className="size-4" /> {L.back}</Link>{base === "/tf" && <LangToggle />}</div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-su">{ar ? `${L.grade} ${m.grade} · ${TITLE_AR[m.title.split(" · ")[1]] ?? ""}` : m.title}</p>
        <h1 className="text-[24px] font-semibold">{ar ? TITLE_AR[l.title] ?? l.title : l.title}</h1>
        <p className="text-[13px] text-muted">{ar && <span dir="ltr">{l.title} · </span>}<span dir="ltr">{cur.title} {live.label}</span> · {l.minutes} {L.minutes}</p>
      </div>
      {ad && <Card className="border-brand-200 bg-brand-50/50 p-4 text-[13.5px]"><b>{L.adaptation} {ar ? school?.nameAr : school?.name}:</b> <span dir="ltr">{ad.change}</span></Card>}
      {L.planNote && <p className="rounded-lg bg-canvas px-3 py-2 text-[12.5px] text-muted">{L.planNote}</p>}
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0" dir={ar ? "rtl" : undefined}><LessonKit cur={cur} lesson={l} lang={lang} /></div>
        <div className="space-y-4">
          <RecordDelivery key={l.id} lessonTitle={l.title} classIds={myClasses.map((c) => c.id)} curriculumId={cur.id} versionId={live.id} />
          <InlineAI title={L.ai} context={`Lesson: ${l.title}`} prompts={[{ label: L.aiStrat, prompt: "Suggest teaching strategies" }, { label: L.aiExplain, prompt: "Suggest an alternative explanation" }]} />
        </div>
      </div>
    </div>
  );
}

function RecordDelivery({ lessonTitle, classIds, curriculumId, versionId }: { lessonTitle: string; classIds: string[]; curriculumId: string; versionId: string }) {
  const d = useData();
  const { lang } = useTeacherT();
  const L = T[lang];
  const [classId, setClassId] = useState(classIds.find((id) => !d.deliveries.some((x) => x.classId === id && x.lessonTitle === lessonTitle)) ?? classIds[0]);
  const [status, setStatus] = useState<LessonDelivery["status"]>("Taught");
  const [engagement, setEngagement] = useState<NonNullable<LessonDelivery["engagement"]>>("Most pupils");
  const [rating, setRating] = useState(0);
  const [worked, setWorked] = useState<number[]>([]);
  const [hard, setHard] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const done = d.deliveries.filter((x) => x.lessonTitle === lessonTitle && classIds.includes(x.classId));
  const cls = (id: string) => d.classes.find((c) => c.id === id);
  const toggle = (arr: number[], set: (x: number[]) => void, v: number) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const submit = () => {
    // Stored in English so trainers and the curriculum team read the same terms, whatever the teacher's language.
    recordDelivery({ classId, curriculumId, versionId, lessonTitle, status, engagement, rating, worked: worked.map((i) => WORKED_EN[i]).join(", ") || undefined, difficulty: [hard.map((i) => HARD_EN[i]).join(", "), note.trim()].filter(Boolean).join(". ") || undefined, minutesNeeded: status === "Partly taught" ? 60 : undefined });
    setRating(0); setWorked([]); setHard([]); setNote("");
  };
  return (
    <Card className="border-su/30">
      <CardHeader title={L.after} subtitle={L.afterSub} />
      <CardBody className="space-y-3 text-[13px]">
        {done.length > 0 && <div className="space-y-1">{done.map((x) => <p key={x.id} className="flex items-center gap-1.5 text-emerald-700"><CheckCircle2 className="size-4" /> {L.grade} <span dir="ltr">{cls(x.classId)?.grade}-{cls(x.classId)?.section}</span>: {L.status[x.status]} {L.on} {formatDate(x.date)}{x.rating ? ` · ${x.rating}/5` : ""}</p>)}</div>}
        <label className="block"><span className="text-[12px] font-medium text-muted">{L.cls}</span>
          <select className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-2" value={classId} onChange={(e) => setClassId(e.target.value)}>{classIds.map((id) => <option key={id} value={id}>{L.grade} {cls(id)?.grade}-{cls(id)?.section}</option>)}</select></label>
        <Seg label={L.howFar} options={["Taught", "Partly taught"] as const} labels={L.status} value={status} onChange={setStatus} />
        <Seg label={L.engaged} options={["Most pupils", "About half", "Few pupils"] as const} labels={L.eng} value={engagement} onChange={setEngagement} />
        <div><span className="text-[12px] font-medium text-muted">{L.howWell}</span>
          <div className="mt-1 flex gap-1" dir="ltr">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} of 5`} aria-pressed={n === rating} onClick={() => setRating(n)} className="rounded p-0.5"><Star className={cn("size-6", n <= rating ? "fill-amber-400 text-amber-400" : "text-line-strong")} /></button>)}</div></div>
        <Chips label={L.worked} options={L.workedOpts} value={worked} onToggle={(v) => toggle(worked, setWorked, v)} />
        <Chips label={L.hard} options={L.hardOpts} value={hard} onToggle={(v) => toggle(hard, setHard, v)} />
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={L.other} aria-label={L.other} />
        <Button className="w-full" disabled={!rating} onClick={submit}>{L.record}</Button>
        {!rating && <p className="text-center text-[11.5px] text-subtle">{L.needRating}</p>}
      </CardBody>
    </Card>
  );
}

function Seg<T extends string>({ label, options, labels, value, onChange }: { label: string; options: readonly T[]; labels: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return <div><span className="text-[12px] font-medium text-muted">{label}</span><div className="mt-1 flex flex-wrap gap-1">{options.map((o) => <button key={o} onClick={() => onChange(o)} aria-pressed={value === o} className={cn("rounded-full border px-2.5 py-1 text-[12.5px]", value === o ? "border-su bg-su-50 font-medium text-su" : "border-line text-muted")}>{labels[o]}</button>)}</div></div>;
}

function Chips({ label, options, value, onToggle }: { label: string; options: string[]; value: number[]; onToggle: (i: number) => void }) {
  return <div><span className="text-[12px] font-medium text-muted">{label}</span><div className="mt-1 flex flex-wrap gap-1">{options.map((o, i) => <button key={o} onClick={() => onToggle(i)} aria-pressed={value.includes(i)} className={cn("rounded-full border px-2.5 py-1 text-[12px]", value.includes(i) ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line text-muted")}>{o}</button>)}</div></div>;
}
