/* Keeps the two views of a pupil assessment consistent: the device tracker (what each tablet reports) and the
   form records the Teacher Trainer verifies (what arrives in the export). Pure function on a data draft. */
import type { DemoData } from "@/data/types";

/** Every pupil entry a device reports as submitted becomes a form record, if it does not have one yet.
 *  About one in eight arrives with a misspelled school name, so the trainer still has realistic checks to do. */
export function ensureRecords(d: DemoData, sessionId: string) {
  const s = d.assessmentSessions.find((x) => x.id === sessionId);
  if (!s || s.audience !== "pupils") return;
  const school = d.schools.find((x) => x.id === s.schoolId);
  const has = new Set(d.assessmentRecords.filter((r) => r.sessionId === sessionId && r.pupilId && r.check !== "discarded").map((r) => r.pupilId));
  for (const e of s.entries) {
    if (e.status !== "submitted" || has.has(e.subjectId)) continue;
    const p = d.pupils.find((x) => x.id === e.subjectId);
    if (!p || !school) continue;
    const typo = (p.code.charCodeAt(p.code.length - 1) + d.assessmentRecords.length) % 8 === 0;
    d.assessmentRecords.push({
      id: `rec-live-${d.assessmentRecords.length + 1}-${p.id}`, sessionId, enteredId: p.code,
      enteredSchool: typo ? school.name.replace("School", "Schol") : school.name,
      receivedAt: e.submittedAt ?? `${s.date}T10:00:00`, device: e.device ?? "Tablet 01",
      check: typo ? "school_mismatch" : "verified", pupilId: p.id,
      correct: Math.round(((e.score ?? 50) / 100) * 20), total: 20,
    });
  }
}
