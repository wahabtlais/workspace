import * as React from "react";
import { ArrowRight, Check, CloudOff, CloudUpload, RefreshCw, TriangleAlert, Users, X } from "lucide-react";
import { usePersona } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { retryFailed, useUp } from "../store";
import { tt } from "../i18n";
import { TODAY } from "../seed";
import { useDevice, useOnline, type Seat } from "../offline";
import { activePairs, firstName, joinNames, moveWorkSince } from "../pairs";
import { useMyStudent } from "../progress";
import { StudentAvatar } from "./art";
import { Btn } from "./kit";

/* "Who is at this laptop?" Students who share a device choose their pair as one entry. Work done here
   belongs to the pair; the portal never claims to know which of them did it. */

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function PairGate({ onDone, changing }: { onDone?: () => void; changing?: boolean }) {
  const persona = usePersona();
  const { classId, personId, seat: current, studentId: currentLearner } = useMyStudent();
  const d = useUp((s) => s.data);
  const setSeat = useDevice((s) => s.setSeat);
  const pairs = activePairs(d, classId);
  const mine = pairs.find((p) => p.members.includes(personId));
  const [pick, setPick] = React.useState<string | null>(null);
  const chosen = pairs.find((p) => p.pair.id === pick);
  // Who's here: everyone in the pair, except anyone marked absent in today's attendance.
  const today = d.sessions.find((x) => x.classId === classId && x.date === TODAY);
  const [present, setPresent] = React.useState<string[]>([]);
  React.useEffect(() => { if (chosen) setPresent(chosen.members.filter((m) => today?.attendance?.[m] !== "A")); }, [pick]); // eslint-disable-line react-hooks/exhaustive-deps
  const madeHere = current ? d.activityProgress.filter((p) => p.studentId === currentLearner && p.at >= current.since).length + d.responses.filter((r) => r.learnerId === currentLearner && r.at >= current.since).length : 0;
  // Off by default: changing pairs never takes work along. Moving it is an explicit correction ("we picked the wrong pair").
  const [moveWork, setMoveWork] = React.useState(false);
  const name = (id: string) => d.students.find((s) => s.id === id)?.name ?? id;

  const start = () => {
    if (!chosen || !present.length) return;
    const seat: Seat = { classId, learnerId: chosen.pair.id, pairId: chosen.pair.id, present, since: new Date().toISOString() };
    const move = !!current && moveWork && madeHere > 0 && current.learnerId !== seat.learnerId;
    if (move) moveWorkSince(current!.learnerId, seat, current!.since);
    setSeat(persona.id, { ...seat, since: move ? current!.since : seat.since });
    onDone?.();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-cb-mint text-cb-deep"><Users className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-bold leading-tight">{changing ? tt("Change who is at this laptop") : tt("Who is at this laptop?")}</h1>
          <p className="mt-1 text-[16px] text-muted">{tt("Tap your pair. Everything you do here is saved for your pair.")}</p>
        </div>
        {changing && <button onClick={onDone} aria-label={tt("Close")} className="rounded-xl p-2 text-muted hover:bg-black/5"><X className="size-5" /></button>}
      </div>

      {!chosen ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {pairs.map((p) => {
            const isMine = p.pair.id === mine?.pair.id;
            const isCurrent = p.pair.id === current?.pairId;
            return (
              <li key={p.pair.id}>
                <button onClick={() => setPick(p.pair.id)} className={cn("flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-start ring-2 transition hover:ring-cb-green", isMine ? "ring-cb-impact" : "ring-line")}>
                  <span className="flex -space-x-2 rtl:space-x-reverse">{p.members.map((m) => <StudentAvatar key={m} name={name(m)} size={42} className="ring-2 ring-white" />)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-bold leading-snug">{joinNames(p.members.map((m) => firstName(name(m))))}</span>
                    <span className="block text-[13px] text-muted">{p.members.map(name).join(" · ")}</span>
                  </span>
                  {isCurrent ? <span className="rounded-full bg-cb-mint px-2 py-0.5 text-[12px] font-bold text-cb-deep">{tt("On this laptop now")}</span>
                    : isMine ? <span className="rounded-full bg-cb-impact/10 px-2 py-0.5 text-[12px] font-bold text-cb-impact">{tt("Your pair")}</span>
                    : p.temp ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[12px] font-bold text-amber-900">{tt("Today only")}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl bg-white p-5 ring-1 ring-line animate-fade-in">
          <p className="text-[18px] font-bold">{tt("Who is here today?")}</p>
          <p className="text-[14px] text-muted">{tt("Untick anyone who isn't at this laptop.")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {chosen.members.map((m) => {
              const on = present.includes(m);
              return (
                <button key={m} onClick={() => setPresent(on ? present.filter((x) => x !== m) : [...present, m])} aria-pressed={on}
                  className={cn("inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-[16px] font-semibold ring-2", on ? "bg-cb-mint/60 ring-cb-green" : "bg-white text-muted ring-line")}>
                  <StudentAvatar name={name(m)} size={30} />{name(m)}{on && <Check className="size-4 text-cb-impact" />}
                </button>
              );
            })}
          </div>
          {current && madeHere > 0 && current.learnerId !== chosen.pair.id && (
            <label className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-[14px] text-amber-950">
              <input type="checkbox" checked={moveWork} onChange={(e) => setMoveWork(e.target.checked)} className="mt-1" />
              <span>{((v) => madeHere > 1 ? tt("Picked the wrong pair before? Move the {n} things saved on this laptop since {time} to {names}.", v) : tt("Picked the wrong pair before? Move the 1 thing saved on this laptop since {time} to {names}.", v))({ n: madeHere, time: fmtTime(current.since), names: joinNames(chosen.members.map((m) => firstName(name(m)))) })}</span>
            </label>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Btn tone="primary" disabled={!present.length} onClick={start}>{changing ? tt("Switch to this pair") : tt("Start learning")}<ArrowRight className="size-5 rtl:rotate-180" /></Btn>
            <Btn tone="ghost" size="sm" onClick={() => setPick(null)}>{tt("Choose another pair")}</Btn>
          </div>
        </div>
      )}
      <p className="mt-6 text-[13px] text-subtle">{tt("Not in the list? Ask your teacher. Teachers set up pairs in the Teacher Portal.")}</p>
    </div>
  );
}

/** Header chip: the pair at this laptop, with "Change". */
export function SeatChip({ onChange }: { onChange: () => void }) {
  const { seat } = useMyStudent();
  const d = useUp((s) => s.data);
  if (!seat) return null;
  const names = seat.present.map((id) => firstName(d.students.find((s) => s.id === id)?.name ?? id));
  return (
    <button onClick={onChange} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-[13.5px] font-semibold text-white hover:bg-white/15" title={tt("Change who is at this laptop")}>
      <Users className="size-4" /><span className="max-w-[12rem] truncate">{joinNames(names)}</span><span className="text-white/60">· {tt("Change")}</span>
    </button>
  );
}

/** Where this device's answers are: saved here, waiting to sync, synced, or failed. */
export function SyncBadge({ light }: { light?: boolean }) {
  const online = useOnline();
  const { studentId } = useMyStudent();
  const mine = useUp((s) => s.data.responses).filter((r) => r.learnerId === studentId);
  const pending = mine.filter((r) => r.sync === "pending").length;
  const failed = mine.filter((r) => r.sync === "failed").length;
  const base = cn("inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13px] font-semibold", light ? "bg-white ring-1 ring-line" : "bg-white/10 text-white/90");
  if (failed) return <button onClick={retryFailed} className={cn(base, light ? "text-red-700" : "bg-red-500/25 text-white")} title={tt("Some answers could not be sent. They are still saved on this laptop.")}><TriangleAlert className="size-4" />{tt("{n} not sent", { n: failed })} · {tt("Retry")}<RefreshCw className="size-3.5" /></button>;
  if (!online) return <span className={cn(base, !light && "text-amber-200")} title={tt("No connection. Your work is saved on this laptop and will be sent when you're back online.")}><CloudOff className="size-4" />{pending ? tt("Offline · saved here ({n} to send)", { n: pending }) : tt("Offline · saved here")}</span>;
  if (pending) return <span className={base} title={tt("Saved on this laptop, sending now.")}><CloudUpload className="size-4" />{tt("Sending {n}…", { n: pending })}</span>;
  return <span className={cn(base, "hidden sm:inline-flex")} title={tt("Everything is saved and sent.")}><Check className="size-4" />{tt("All saved")}</span>;
}

/** Prototype controls for the offline classroom. */
export function OfflineControls() {
  const { simulateOffline, failNextSync, setOffline, setFailNext } = useDevice();
  return (
    <div className="mt-1 space-y-1 border-t border-line px-2.5 pb-1.5 pt-2 text-[13px]">
      <p className="text-[11.5px] font-semibold uppercase tracking-wide text-subtle">{tt("Offline classroom")}</p>
      <label className="flex items-center gap-2"><input type="checkbox" checked={simulateOffline} onChange={(e) => setOffline(e.target.checked)} />{tt("Simulate no internet")}</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={failNextSync} onChange={(e) => setFailNext(e.target.checked)} />{tt("Fail the next sync")}</label>
    </div>
  );
}
