/* The teacher's view of “How the web works”: preparation, lesson flow, slides (with presenter mode),
   live class insight from the interactive lesson, and a preview of what students see. */
import { useState } from "react";
import { AlertTriangle, CheckSquare, ChevronLeft, ChevronRight, Clock, Eye, HelpCircle, MessageCircleQuestion, Presentation, Square, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { Dialog, DialogContent, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlay";
import { useData } from "@/store/hooks";
import { cn, formatDate } from "@/lib/utils";
import { MIN_GROUP, tooSmall } from "@/lib/metrics";
import { CONCEPT_LABEL, OBJECTIVES, TEACHER_GUIDE as G, classInsight, understanding } from "@/lib/webLesson";
import { JourneyDiagram } from "./JourneySim";
import { InlineAI } from "./InlineAI";
import { WebLesson } from "./WebLesson";

export function TeachingGuide({ learnerIds, showIndividuals, groupLabel }: { learnerIds: string[]; showIndividuals: boolean; groupLabel: string }) {
  const d = useData();
  const [prep, setPrep] = useState<number[]>([]);
  const [present, setPresent] = useState<number | null>(null);
  const ins = classInsight(d, learnerIds);
  const asg = d.lmsAssignments.find((a) => a.lessonTitle === "How the web works");
  const subs = asg ? d.submissions.filter((s) => s.assignmentId === asg.id && learnerIds.includes(s.learnerId)) : [];
  const name = (id: string) => d.students.find((s) => s.id === id)?.name ?? id;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4"><p className="flex items-center gap-1.5 text-[12.5px] text-muted"><Users className="size-3.5" /> {groupLabel}</p><p className="mt-1 text-[24px] font-semibold tabular">{learnerIds.length}</p><p className="text-[12px] text-muted">students in this pathway group</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-muted">Completed the interactive lesson</p><p className="mt-1 text-[24px] font-semibold tabular">{ins.done.length}<span className="text-[14px] text-muted"> / {learnerIds.length}</span></p><Progress value={(ins.done.length / Math.max(1, learnerIds.length)) * 100} className="mt-2" tone="success" /><p className="mt-1 text-[12px] text-muted">{ins.inProgress.length} in progress · {ins.notStarted.length} not started</p></Card>
        <Card className={cn("p-4", ins.weakest && ins.weakest.pct < 60 && "border-amber-200")}><p className="text-[12.5px] text-muted">Hardest idea so far</p><p className="mt-1 font-semibold">{ins.done.length ? CONCEPT_LABEL[ins.weakest.q.concept] : "No results yet"}</p><p className="text-[12px] text-muted">{ins.done.length ? `${ins.weakest.pct}% right first time` : "Appears once students finish"}</p></Card>
        <Card className="p-4"><p className="text-[12.5px] text-muted">Assignment: {asg?.title}</p><p className="mt-1 text-[24px] font-semibold tabular">{subs.length}<span className="text-[14px] text-muted"> / {learnerIds.length}</span></p><p className="text-[12px] text-muted">submitted · due {asg ? formatDate(asg.due) : "—"}</p></Card>
      </div>

      <Tabs defaultValue="prepare">
        <TabsList>
          <TabsTrigger value="prepare">Prepare</TabsTrigger>
          <TabsTrigger value="flow">Lesson flow ({G.minutes} min)</TabsTrigger>
          <TabsTrigger value="slides">Slides</TabsTrigger>
          <TabsTrigger value="insight">Class insight</TabsTrigger>
          <TabsTrigger value="student">Student view</TabsTrigger>
        </TabsList>

        <TabsContent value="prepare" className="mt-4">
          <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              <Card><CardHeader title="Learning objectives" /><CardBody><ul className="space-y-1.5 text-[14px]">{OBJECTIVES.map((o, i) => <li key={o} className="flex gap-2"><span className="font-semibold text-fb">{i + 1}.</span>{o}</li>)}</ul></CardBody></Card>
              <Card><CardHeader title="Before class" subtitle={`${prep.length} of ${G.prep.length} done`} /><CardBody>
                <ul className="space-y-1">{G.prep.map((x, i) => { const on = prep.includes(i); return <li key={x}><button onClick={() => setPrep((p) => (on ? p.filter((y) => y !== i) : [...p, i]))} className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13.5px] hover:bg-canvas">{on ? <CheckSquare className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Square className="mt-0.5 size-4 shrink-0 text-subtle" />}<span className={cn(on && "text-muted line-through")}>{x}</span></button></li>; })}</ul>
              </CardBody></Card>
              <Card><CardHeader icon={<AlertTriangle className="text-amber-600" />} title="Common misconceptions and how to respond" /><CardBody className="space-y-2">
                {G.misconceptions.map((m) => <div key={m.myth} className="rounded-lg border border-line p-3 text-[13.5px]"><p className="font-medium">“{m.myth}”</p><p className="mt-1 text-muted">{m.response}</p></div>)}
              </CardBody></Card>
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="p-4"><p className="flex items-center gap-1.5 text-[13px] font-semibold"><MessageCircleQuestion className="size-4 text-muted" /> Questions to ask</p><ul className="mt-2 space-y-1.5 text-[13.5px]">{G.questions.map((q) => <li key={q}>{q}</li>)}</ul></Card>
                <Card className="p-4"><p className="text-[13px] font-semibold">Differentiation</p><p className="mt-2 text-[13.5px]"><b className="font-medium">Support: </b>{G.differentiation.support}</p><p className="mt-2 text-[13.5px]"><b className="font-medium">Challenge: </b>{G.differentiation.challenge}</p></Card>
              </div>
            </div>
            <div className="space-y-4">
              <Card className="p-4"><p className="text-[13px] font-semibold">Key messages</p><ul className="mt-2 space-y-1.5 text-[13.5px]">{G.keyMessages.map((k) => <li key={k} className="rounded-lg bg-fb-50 px-3 py-2">{k}</li>)}</ul></Card>
              <InlineAI title="AI teaching support" context="Lesson: How the web works" prompts={[{ label: "Alternative explanations", prompt: "Suggest an alternative explanation for how the web works" }, { label: "Generate extra exercises", prompt: "Generate extra exercises for how the web works" }, { label: "Feedback for students who struggled", prompt: "Draft feedback for students who need more practice on how the web works" }]} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="flow" className="mt-4">
          <Card><CardBody className="pt-4">
            <ol className="relative space-y-4 border-l-2 border-fb/20 pl-6">
              {G.flow.map((f, i) => (
                <li key={f.title} className="relative">
                  <span className="absolute -left-[33px] flex size-6 items-center justify-center rounded-full bg-fb text-[11px] font-semibold text-white">{i + 1}</span>
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{f.title}<Badge tone="outline"><Clock className="size-3" />{f.min} min</Badge></p>
                  <div className="mt-1.5 grid gap-2 text-[13.5px] md:grid-cols-2"><p className="rounded-lg bg-canvas p-2.5"><b className="font-medium">You: </b>{f.teacher}</p><p className="rounded-lg bg-fb-50/60 p-2.5"><b className="font-medium">Students: </b>{f.students}</p></div>
                </li>
              ))}
            </ol>
          </CardBody></Card>
        </TabsContent>

        <TabsContent value="slides" className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2"><Button onClick={() => setPresent(0)}><Presentation /> Present</Button><span className="text-[12.5px] text-muted">{G.slides.length} slides · use the arrow keys in presenter mode. In production the deck also opens in Google Slides.</span></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {G.slides.map((s, i) => (
              <button key={s.title} onClick={() => setPresent(i)} className="flex aspect-video flex-col justify-between rounded-xl border border-line bg-gradient-to-br from-fb-50 to-surface p-4 text-left transition hover:border-fb/40">
                <span className="text-[11px] text-subtle">Slide {i + 1}</span><span><span className={cn("block font-semibold", i === 0 ? "text-[18px]" : "text-[15px]")}>{s.title}</span><span className="mt-1 block text-[12.5px] text-muted">{s.body}</span></span>
              </button>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="insight" className="mt-4">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card><CardHeader title="Right first time, by question" subtitle={`${ins.done.length} students finished. Second tries are not counted.`} /><CardBody className="space-y-3">
              {!showIndividuals && tooSmall(ins.done.length) ? <p className="text-[13px] text-muted">Hidden until at least {MIN_GROUP} learners have finished.</p> : ins.perQuestion.map(({ q, pct, n }) => (
                <div key={q.id}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]"><span>{q.text}</span><span className="shrink-0 font-semibold tabular">{n ? `${pct}%` : "—"}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100"><div className={cn("h-full rounded-full", pct < 50 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${pct}%` }} /></div>
                  <p className="mt-0.5 text-[11.5px] text-subtle">{CONCEPT_LABEL[q.concept]}</p>
                </div>
              ))}
              <p className="text-[12.5px] text-muted">Ordering activity right first time: <b className="text-fg tabular">{ins.orderFirstPct}%</b></p>
              {ins.done.length > 0 && ins.weakest.pct < 60 && <p className="rounded-lg bg-amber-50 p-3 text-[13px] text-amber-900"><b>Suggestion:</b> start the next session with the DNS role play (5 min) and the “typo in the name” scenario on the projector.</p>}
            </CardBody></Card>
            <Card><CardHeader title="Students" subtitle={showIndividuals ? "Who needs help with which idea" : "Individual results are visible to the pathway teacher and program team only"} /><CardBody>
              {showIndividuals ? (
                <ul className="divide-y divide-line">
                  {learnerIds.map((id) => {
                    const a = ins.attempts.find((x) => x.learnerId === id);
                    const u = a?.completedAt ? understanding(a.answers, a.orderCorrectFirstTry) : undefined;
                    return (
                      <li key={id} className="flex flex-wrap items-center gap-2 py-2 text-[13.5px]">
                        <span className="flex-1 font-medium">{name(id)}</span>
                        {!a ? <Badge tone="neutral">Not started</Badge> : !a.completedAt ? <Badge tone="info">In progress</Badge> : u && u.practice.length ? u.practice.map((c) => <Badge key={c} tone="warning">{CONCEPT_LABEL[c].split(":")[0]}</Badge>) : <Badge tone="success">All ideas understood</Badge>}
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="text-[13px] text-muted">You see the class summary only.</p>}
            </CardBody></Card>
          </div>
        </TabsContent>

        <TabsContent value="student" className="mt-4">
          <Card className="mb-3 flex items-center gap-2 p-3 text-[13px]"><Eye className="size-4 text-muted" /> This is exactly what students see in the Student Portal. Your answers here are not saved.</Card>
          <WebLesson preview />
        </TabsContent>
      </Tabs>

      <Dialog open={present !== null} onOpenChange={(o) => !o && setPresent(null)}>
        {present !== null && (
          <DialogContent wide title={`Slide ${present + 1} of ${G.slides.length}`} description="Presenter mode">
            <div tabIndex={0} autoFocus onKeyDown={(e) => { if (e.key === "ArrowRight") setPresent((p) => Math.min(G.slides.length - 1, (p ?? 0) + 1)); if (e.key === "ArrowLeft") setPresent((p) => Math.max(0, (p ?? 0) - 1)); }} className="outline-none">
              <div className="flex aspect-video flex-col justify-center rounded-xl bg-gradient-to-br from-fb-50 to-surface p-8">
                <p className="text-[30px] font-semibold leading-tight">{G.slides[present].title}</p>
                <p className="mt-3 text-[18px] text-muted">{G.slides[present].body}</p>
                {present >= 2 && present <= 5 && <JourneyDiagram className="mt-5 min-h-[160px]" active={present === 3 ? "dns" : present === 5 ? "server" : present === 2 ? null : "browser"} />}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Button variant="secondary" disabled={present === 0} onClick={() => setPresent(present - 1)}><ChevronLeft /> Previous</Button>
                <span className="flex items-center gap-1 text-[12px] text-muted"><HelpCircle className="size-3.5" /> Notes: {G.flow[[0, 0, 1, 1, 2, 2, 2, 3, 5][present] ?? 0].teacher}</span>
                <Button disabled={present === G.slides.length - 1} onClick={() => setPresent(present + 1)}>Next <ChevronRight /></Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
