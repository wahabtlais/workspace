import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { useDemo } from "@/store/demoStore";
import { DEFAULT_OUTPUTS, MOMENT_DEF, flowOf, type Outputs } from "./model";

/* Prototype session state for the Name Badge lesson (spec §6.2, simplified).
   Kept apart from the platform's own data so the existing Student Portal is untouched.
   Session storage: it survives reloads and switching tabs, and is cleared when the browser tab closes. */

/** done = completed independently, help = completed with help, skipped = optional and passed. */
export type Status = "done" | "help" | "skipped";
export interface Rec {
  status?: Status;
  engaged?: boolean;
  attempts: number;
  firstTry?: boolean;
  hint?: boolean;
  showMe?: boolean;
  /** Moved on before reaching the right answer. */
  movedOn?: boolean;
  data?: Record<string, unknown>;
  at?: number;
}
export type Verification = "not_requested" | "waiting" | "verified" | "try_again";

interface LearnState {
  started: boolean;
  /** The student finished the lesson (separate from the teacher badge check). */
  lessonDone: boolean;
  pos: string;
  furthest: string;
  rec: Record<string, Rec>;
  out: Outputs;
  verification: Verification;
  teacherNote?: string;
  layout: "auto" | "compact" | "full";
  guideHidden: boolean;
  makecodeOpenedAt?: number;
  go: (id: string) => void;
  start: () => void;
  finish: () => void;
  setData: (id: string, patch: Record<string, unknown>) => void;
  attempt: (id: string, correct: boolean) => void;
  help: (id: string, kind: "hint" | "showMe") => void;
  engage: (id: string) => void;
  complete: (id: string, opts?: { help?: boolean }) => void;
  leave: (id: string) => void;
  skip: (id: string) => void;
  setOut: (patch: Partial<Outputs>) => void;
  setVerification: (v: Verification, note?: string) => void;
  setLayout: (l: LearnState["layout"]) => void;
  setGuideHidden: (v: boolean) => void;
  markMakeCode: () => void;
  reset: () => void;
}

const FIRST = "d1.1";
const fresh = () => ({
  started: false, lessonDone: false, pos: FIRST, furthest: FIRST, rec: {} as Record<string, Rec>,
  out: structuredClone(DEFAULT_OUTPUTS), verification: "not_requested" as Verification, teacherNote: undefined,
  layout: "auto" as const, guideHidden: false, makecodeOpenedAt: undefined,
});

const ensure = (s: { rec: Record<string, Rec> }, id: string) => (s.rec[id] ??= { attempts: 0 });

export const useLearn = create<LearnState>()(
  persist(
    immer((set) => ({
      ...fresh(),
      go: (id) => set((s) => {
        s.pos = id;
        const flow = flowOf(s.out).map((f) => f.m.id);
        if (flow.indexOf(id) > flow.indexOf(s.furthest)) s.furthest = id;
      }),
      start: () => set((s) => { s.started = true; }),
      finish: () => set((s) => { s.lessonDone = true; }),
      setData: (id, patch) => set((s) => { const r = ensure(s, id); r.data = { ...(r.data ?? {}), ...patch }; }),
      attempt: (id, correct) => set((s) => {
        const r = ensure(s, id);
        r.attempts += 1;
        r.engaged = true;
        if (r.firstTry === undefined) r.firstTry = correct;
        if (correct && !r.status) { r.status = r.hint || r.showMe ? "help" : "done"; r.at = Date.now(); }
      }),
      help: (id, kind) => set((s) => { const r = ensure(s, id); if (r.status) return; r[kind] = true; }),
      engage: (id) => set((s) => { ensure(s, id).engaged = true; }),
      complete: (id, opts) => set((s) => {
        const r = ensure(s, id);
        if (r.status && r.status !== "skipped") return;
        r.status = opts?.help || r.hint || r.showMe ? "help" : "done";
        r.at = Date.now();
      }),
      leave: (id) => set((s) => {
        const r = ensure(s, id);
        if (r.status) return;
        if (MOMENT_DEF[id]?.type === "optional") { r.status = "skipped"; return; }
        if (r.engaged) { r.status = "help"; r.movedOn = true; r.at = Date.now(); }
      }),
      skip: (id) => set((s) => { const r = ensure(s, id); if (!r.status) r.status = "skipped"; }),
      setOut: (patch) => set((s) => { Object.assign(s.out, patch); }),
      setVerification: (v, note) => set((s) => { s.verification = v; s.teacherNote = note; }),
      setLayout: (l) => set((s) => { s.layout = l; }),
      setGuideHidden: (v) => set((s) => { s.guideHidden = v; }),
      markMakeCode: () => set((s) => { s.makecodeOpenedAt = Date.now(); }),
      reset: () => set(() => fresh()),
    })),
    { name: "codebrave-learn-prototype-v1", storage: createJSONStorage(() => sessionStorage) },
  ),
);

// The prototype bar's "Reset demo" also restarts this lesson.
useDemo.subscribe((s, prev) => { if (s.resetCount !== prev.resetCount) useLearn.getState().reset(); });

const EMPTY: Rec = Object.freeze({ attempts: 0 }) as Rec;
export const useRec = (id: string) => useLearn((s) => s.rec[id] ?? EMPTY);
export const useOut = () => useLearn((s) => s.out);
export const L = () => useLearn.getState();

/** Small hook for a moment's own saved data (answers stay when the student looks back). */
export function useMomentData<T>(id: string, key: string, initial: T): [T, (v: T) => void] {
  const v = useLearn((s) => s.rec[id]?.data?.[key]) as T | undefined;
  return [v === undefined ? initial : v, (nv: T) => useLearn.getState().setData(id, { [key]: nv })];
}

export const isDone = (r?: Rec) => r?.status === "done" || r?.status === "help";
