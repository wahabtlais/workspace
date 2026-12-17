import * as React from "react";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { useDemo } from "@/store/demoStore";
import { upUpdate, useUp } from "../../store";
import { useDevice } from "../../offline";
import { useMyStudent } from "../../progress";
import { recordResponse } from "../../pairs";
import { useClassLesson } from "../../versions";
import type { Lesson, LessonRun, MomentRun } from "../../types";
import { BALLERINA_CONTENT, liveItems, liveScenes, type LiveContent, type TextMoment, type TextScene } from "./content";
import { DEFAULT_SANDBOX, LIVE_FIRST, LIVE_LESSON_ID, flowIndex, type Sandbox } from "./model";

/* The Dancing Ballerina session: which lesson content the learner receives, and their place in it.

   - Content: the curriculum content of the lesson version the class is taught (Lesson.experience in a release),
     or the working draft in a Curriculum Manager preview.
   - Place and moment records: one LessonRun per learner (the pair at the laptop), lesson and version, in the
     shared store with the learner's other records. Changing the pair changes the run; nothing carries over.
   - Answers: PairResponses through recordResponse, like every other lesson. Status: ActivityProgress.
   A preview keeps its run in memory and saves nothing. */

export type LiveStatus = NonNullable<MomentRun["status"]>;
export type LiveRec = MomentRun;

export interface RunKey { learnerId: string; pairId?: string; classId: string; lessonId: string; version: string; present: string[]; preview: boolean }

export interface LiveSession {
  key: RunKey;
  /** The lesson as the learner receives it (a release), or the working draft in a preview. */
  lesson?: Lesson;
  content: LiveContent;
  /** The learner's class takes this lesson: its stage, or a pilot it takes part in. Always true in a preview. */
  open: boolean;
  scenes: TextScene[];
  flow: { scene: TextScene; m: TextMoment }[];
}

const Ctx = React.createContext<LiveSession | null>(null);

/** Provides the session to the Ballerina pages. `preview`: show this (draft) lesson and save nothing. */
export function LiveSessionProvider({ children, preview }: { children: React.ReactNode; preview?: Lesson }) {
  const { studentId, classId, seat, present } = useMyStudent();
  const classLesson = useClassLesson(LIVE_LESSON_ID, classId);
  const lesson = preview ?? classLesson;
  const klass = useUp((s) => s.data.classes.find((k) => k.id === classId));
  const open = !!preview || (!!lesson && (klass?.stageId === lesson.stageId || !!klass?.extraStageIds?.includes(lesson.stageId)));
  const presentKey = present.join(",");
  const value = React.useMemo<LiveSession>(() => {
    const content = lesson?.experience?.runtime === "scratch-live" ? lesson.experience.content : BALLERINA_CONTENT;
    const scenes = liveScenes(content);
    const key: RunKey = preview
      ? { learnerId: "preview", classId: "", lessonId: LIVE_LESSON_ID, version: "draft", present: [], preview: true }
      : { learnerId: studentId, ...(seat?.pairId ? { pairId: seat.pairId } : {}), classId, lessonId: LIVE_LESSON_ID, version: lesson?.version ?? "", present: presentKey ? presentKey.split(",") : [], preview: false };
    return { key, lesson, content, open, scenes, flow: scenes.flatMap((scene) => scene.moments.map((m) => ({ scene, m }))) };
  }, [lesson, preview, studentId, seat?.pairId, classId, presentKey, open]);
  return React.createElement(Ctx.Provider, { value }, children);
}

export function useLiveSession(): LiveSession {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("Dancing Ballerina pages need a LiveSessionProvider");
  return v;
}

/* ---------------- the run ---------------- */

const now = () => new Date().toISOString();
const same = (r: LessonRun, k: RunKey) => r.learnerId === k.learnerId && r.lessonId === k.lessonId && r.version === k.version;
const freshRun = (k: RunKey): LessonRun => ({
  learnerId: k.learnerId, ...(k.pairId ? { pairId: k.pairId } : {}), classId: k.classId, lessonId: k.lessonId, version: k.version,
  started: false, done: false, pos: LIVE_FIRST, furthest: LIVE_FIRST, hand: null, moments: {}, work: { sandbox: { ...DEFAULT_SANDBOX } }, at: now(),
});

/** A curriculum preview's run: in memory only. */
const usePreviewRun = create<{ run: LessonRun | null }>()(immer(() => ({ run: null as LessonRun | null })));

function mutate(k: RunKey, fn: (r: LessonRun) => void) {
  if (k.preview) {
    usePreviewRun.setState((s) => { if (!s.run) s.run = freshRun(k); fn(s.run as LessonRun); });
    return;
  }
  if (!k.learnerId || !k.version) return;
  upUpdate((d) => {
    d.lessonRuns ??= [];
    let r = d.lessonRuns.find((x) => same(x, k));
    if (!r) { r = freshRun(k); d.lessonRuns.push(r); }
    fn(r);
    r.at = now();
  });
}

/** The learner's run, or a fresh one if they haven't started. */
export function useRun(): LessonRun {
  const { key } = useLiveSession();
  const real = useUp((s) => (key.preview ? undefined : s.data.lessonRuns?.find((r) => same(r, key))));
  const prev = usePreviewRun((s) => (key.preview ? s.run : null));
  const run = key.preview ? prev : real;
  return React.useMemo(() => run ?? freshRun(key), [run, key]);
}

const ensure = (r: LessonRun, id: string) => (r.moments[id] ??= { attempts: 0 });
const helped = (r: MomentRun) => !!(r.hint || r.showMe || r.askedTeacher);

/** What a learner does in the lesson, saved to their run. */
export function liveActions(k: RunKey) {
  const m = (fn: (r: LessonRun) => void) => mutate(k, fn);
  return {
    go: (id: string) => m((s) => { s.pos = id; if (flowIndex(id) > flowIndex(s.furthest)) s.furthest = id; }),
    start: () => m((s) => { s.started = true; }),
    finish: () => m((s) => { s.done = true; s.hand = null; }),
    setData: (id: string, patch: Record<string, unknown>) => m((s) => { const r = ensure(s, id); r.data = { ...(r.data ?? {}), ...patch }; }),
    attempt: (id: string, correct: boolean) => m((s) => {
      const r = ensure(s, id);
      r.attempts += 1;
      if (r.firstTry === undefined) r.firstTry = correct;
      if (correct && (!r.status || r.status === "skipped")) r.status = helped(r) ? "help" : "done";
    }),
    help: (id: string, kind: "hint" | "showMe") => m((s) => { const r = ensure(s, id); if (r.status === "done" || r.status === "help") return; r[kind] = true; }),
    ran: (id: string) => m((s) => { ensure(s, id).ran = true; }),
    complete: (id: string) => m((s) => {
      const r = ensure(s, id);
      if (r.status === "done" || r.status === "help") return;
      r.status = helped(r) ? "help" : "done";
    }),
    leave: (id: string) => m((s) => {
      const r = ensure(s, id);
      if (r.status) return;
      const engaged = r.attempts > 0 || r.ran || helped(r) || Object.keys(r.data ?? {}).length > 0;
      if (engaged) { r.status = "help"; r.movedOn = true; } else r.status = "skipped";
    }),
    setSandbox: (patch: Partial<Sandbox>) => m((s) => { s.work = { ...(s.work ?? {}), sandbox: { ...((s.work?.sandbox as Sandbox | undefined) ?? DEFAULT_SANDBOX), ...patch } }; }),
    raiseHand: (id: string | null) => m((s) => {
      s.hand = id;
      if (id) { const r = ensure(s, id); r.askedTeacher = true; if (r.status === "done") r.status = "help"; }
    }),
    reset: () => {
      if (k.preview) { usePreviewRun.setState({ run: null }); return; }
      upUpdate((d) => { d.lessonRuns = (d.lessonRuns ?? []).filter((r) => !same(r, k)); });
    },
  };
}
export type LiveActions = ReturnType<typeof liveActions>;

export function useLV(): LiveActions {
  const { key } = useLiveSession();
  return React.useMemo(() => liveActions(key), [key]);
}

const EMPTY: MomentRun = Object.freeze({ attempts: 0 }) as MomentRun;
export const useLiveRec = (id: string) => useRun().moments[id] ?? EMPTY;

/** A moment's own saved screen state: kept when the learner looks back. */
export function useLiveData<T>(id: string, key: string, initial: T): [T, (v: T) => void] {
  const run = useRun();
  const lv = useLV();
  const v = run.moments[id]?.data?.[key] as T | undefined;
  return [v === undefined ? initial : v, (nv: T) => lv.setData(id, { [key]: nv })];
}

/** The learner's own dance. */
export const useSandbox = (): Sandbox => (useRun().work?.sandbox as Sandbox | undefined) ?? DEFAULT_SANDBOX;

export const liveDone = (r?: MomentRun) => r?.status === "done" || r?.status === "help";

/** new, progress or complete. */
export function useLiveState() {
  const run = useRun();
  return run.done ? "complete" : run.started ? "progress" : "new";
}

/* ---------------- answers ---------------- */

/** Saves an answer for the pair at the laptop, with the question as the class's version words it.
    Nothing is saved in a preview. */
export function useLiveSave() {
  const { key, content, lesson } = useLiveSession();
  return React.useCallback((itemKey: string, answer: string, opts?: { correct?: boolean; partial?: boolean }) => {
    if (key.preview || !key.learnerId) return;
    const item = liveItems(content, lesson?.flow).find((i) => i.key === itemKey);
    if (item) recordResponse(key.learnerId, key.present, key.classId, key.lessonId, { item, answer, ...opts });
  }, [key, content, lesson]);
}

/** Where the learner at this laptop is in the lesson (outside React, for the portal switch). */
export function currentLivePos(): string | undefined {
  const learner = useDevice.getState().seats[useDemo.getState().personaId]?.learnerId;
  return (useUp.getState().data.lessonRuns ?? [])
    .filter((r) => r.lessonId === LIVE_LESSON_ID && (!learner || r.learnerId === learner))
    .sort((a, b) => b.at.localeCompare(a.at))[0]?.pos;
}
