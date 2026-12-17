/* The teaching materials for any lesson: plan, presentation and classroom activities (School Upskilling)
   or activities and assignments (Future Builders). Derived from the published lesson plan. */
import { useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, Clock, FileText, Presentation, Users } from "lucide-react";
import type { Curriculum, Lesson } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { useData } from "@/store/hooks";
import { planFor } from "@/store/curriculumLoop";
import { cn, formatDate } from "@/lib/utils";

export function slidesFor(lesson: Lesson, plan: ReturnType<typeof planFor>) {
  return [
    { title: lesson.title, body: "Digital Skills · CodeBrave" },
    { title: "Today we will…", body: plan.objectives },
    ...plan.activities.map((a) => { const [h, ...rest] = a.split(":"); return { title: h.trim(), body: rest.join(":").trim() || a }; }),
    { title: "Exit ticket", body: plan.assessment },
  ];
}

export function activitiesFor(plan: ReturnType<typeof planFor>, su: boolean) {
  return plan.activities.map((a, i) => {
    const [h, ...rest] = a.split(":");
    const min = Number(h.match(/(\d+)\s*min/)?.[1] ?? 0);
    return {
      title: h.replace(/\(.*?\)/, "").trim(), minutes: min, what: rest.join(":").trim() || a,
      grouping: i === 0 ? "Whole class" : i === plan.activities.length - 1 ? "Individual" : su ? "Pairs (one device per pair)" : "Pairs or small teams",
    };
  });
}

const KIT = {
  en: { plan: "Lesson plan", slides: "Presentation", acts: "Classroom activities", actsFb: "Activities & assignments", objective: "Objective", minutes: "minutes", min: "min", timing: "Timing", materials: "Materials", diff: "Differentiation", check: "Checking understanding", resources: "Resources", present: "Present", slidesNote: "Generated from the approved lesson plan. In production the deck opens in Google Slides (simulated here).", slide: "Slide", noHomework: "School Upskilling lessons have no homework or individual assignments. Learning is checked in class and through the annual pre/post assessment.", prev: "Previous", next: "Next", group: { "Whole class": "Whole class", Individual: "Individual", "Pairs (one device per pair)": "Pairs (one device per pair)", "Pairs or small teams": "Pairs or small teams" } as Record<string, string> },
  ar: { plan: "خطة الدرس", slides: "العرض التقديمي", acts: "أنشطة الصف", actsFb: "الأنشطة والواجبات", objective: "الهدف", minutes: "دقيقة", min: "د", timing: "التوقيت", materials: "المواد", diff: "التمايز", check: "التحقق من الفهم", resources: "الموارد", present: "اعرض", slidesNote: "مُعدّ من خطة الدرس المعتمدة. في النسخة الفعلية يُفتح العرض في Google Slides (محاكاة هنا).", slide: "شريحة", noHomework: "لا توجد واجبات منزلية أو فردية في برنامج تطوير المدارس. يُقاس التعلّم في الصف ومن خلال التقييم القبلي والبعدي السنوي.", prev: "السابق", next: "التالي", group: { "Whole class": "الصف كاملًا", Individual: "فردي", "Pairs (one device per pair)": "أزواج (جهاز لكل زوج)", "Pairs or small teams": "أزواج أو فرق صغيرة" } as Record<string, string> },
};

export function LessonKit({ cur, lesson, extra, lang = "en" }: { cur: Curriculum; lesson: Lesson; extra?: React.ReactNode; lang?: "en" | "ar" }) {
  const K = KIT[lang];
  const d = useData();
  const plan = planFor(lesson, d.objectives);
  const su = cur.collection === "SU";
  const slides = slidesFor(lesson, plan);
  const acts = activitiesFor(plan, su);
  const asg = d.lmsAssignments.filter((a) => a.lessonTitle === lesson.title);
  const res = d.resources.filter((r) => r.objectiveIds.some((o) => lesson.objectiveIds.includes(o))).slice(0, 4);
  const [present, setPresent] = useState<number | null>(null);
  return (
    <>
      <Tabs defaultValue="plan">
        <TabsList>
          <TabsTrigger value="plan">{K.plan}</TabsTrigger>
          <TabsTrigger value="slides">{K.slides} ({slides.length})</TabsTrigger>
          <TabsTrigger value="activities">{su ? K.acts : K.actsFb}</TabsTrigger>
        </TabsList>
        <TabsContent value="plan" className="mt-4 space-y-4">
          <Card><CardHeader title={K.objective} subtitle={`${lesson.minutes} ${K.minutes}`} /><CardBody><p className="text-[14px]">{plan.objectives}</p></CardBody></Card>
          <Card><CardHeader title={K.timing} /><CardBody><ol className="space-y-2">{plan.activities.map((a, i) => <li key={a} className="flex gap-3 text-[14px]"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-canvas text-[12px] font-semibold">{i + 1}</span>{a}</li>)}</ol></CardBody></Card>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-4"><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">{K.materials}</p><p className="mt-1 text-[13.5px]">{plan.materials}</p></Card>
            <Card className="p-4"><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">{K.diff}</p><p className="mt-1 text-[13.5px]">{plan.differentiation}</p></Card>
            <Card className="p-4"><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">{K.check}</p><p className="mt-1 text-[13.5px]">{plan.assessment}</p></Card>
          </div>
          {res.length > 0 && <Card><CardHeader title={K.resources} /><CardBody><ul className="grid gap-2 sm:grid-cols-2">{res.map((r) => <li key={r.id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px]"><FileText className="size-4 text-muted" /><span className="flex-1">{r.title}</span><Badge tone="outline">{r.kind}</Badge></li>)}</ul></CardBody></Card>}
        </TabsContent>
        <TabsContent value="slides" className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2"><Button onClick={() => setPresent(0)}><Presentation /> {K.present}</Button><span className="text-[12.5px] text-muted">{K.slidesNote}</span></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{slides.map((s, i) => (
            <button key={i} onClick={() => setPresent(i)} className={cn("flex aspect-video flex-col justify-between rounded-xl border border-line bg-gradient-to-br p-4 text-left transition", su ? "from-su-50 to-surface hover:border-su/40" : "from-fb-50 to-surface hover:border-fb/40")}>
              <span className="text-[11px] text-subtle">{K.slide} {i + 1}</span><span><span className={cn("block font-semibold", i === 0 ? "text-[17px]" : "text-[14.5px]")}>{s.title}</span><span className="mt-1 line-clamp-2 block text-[12px] text-muted">{s.body}</span></span>
            </button>
          ))}</div>
        </TabsContent>
        <TabsContent value="activities" className="mt-4 space-y-3">
          {acts.map((a, i) => (
            <Card key={i} className="p-4">
              <div className="flex flex-wrap items-center gap-2"><span className="flex size-6 items-center justify-center rounded-full bg-canvas text-[12px] font-semibold">{i + 1}</span><p className="font-semibold">{a.title}</p>{a.minutes > 0 && <Badge tone="outline"><Clock className="size-3" />{a.minutes} {K.min}</Badge>}<Badge tone={su ? "su" : "fb"}><Users className="size-3" />{K.group[a.grouping] ?? a.grouping}</Badge></div>
              <p className="mt-1.5 text-[13.5px] text-muted">{a.what}</p>
            </Card>
          ))}
          {!su && (
            <Card><CardHeader icon={<ClipboardList />} title="Assignments" subtitle="Submitted in the Student Portal and graded with the rubric" /><CardBody>
              {asg.length ? asg.map((a) => { const n = d.submissions.filter((s) => s.assignmentId === a.id).length; return <div key={a.id} className="flex flex-wrap items-center gap-2 border-b border-line py-2 text-[13.5px] last:border-0"><span className="flex-1 font-medium">{a.title}</span><span className="text-muted">Due {formatDate(a.due)} · {a.points} pts · {n} submitted</span></div>; })
                : <p className="text-[13px] text-muted">No assignment on this lesson. Practice happens in class.</p>}
            </CardBody></Card>
          )}
          {su && <p className="text-[12.5px] text-muted">{K.noHomework}</p>}
          {extra}
        </TabsContent>
      </Tabs>
      <Dialog open={present !== null} onOpenChange={(o) => !o && setPresent(null)}>
        {present !== null && (
          <DialogContent wide title={`${K.slide} ${present + 1} / ${slides.length}`} description={`${lesson.title} · presenter mode`}>
            <div className={cn("flex aspect-video flex-col justify-center rounded-xl bg-gradient-to-br p-8", su ? "from-su-50 to-surface" : "from-fb-50 to-surface")}><p className="text-[28px] font-semibold leading-tight">{slides[present].title}</p><p className="mt-3 text-[17px] text-muted">{slides[present].body}</p></div>
            <div className="mt-3 flex justify-between"><Button variant="secondary" disabled={present === 0} onClick={() => setPresent(present - 1)}><ChevronLeft /> {K.prev}</Button><Button disabled={present === slides.length - 1} onClick={() => setPresent(present + 1)}>{K.next} <ChevronRight /></Button></div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
