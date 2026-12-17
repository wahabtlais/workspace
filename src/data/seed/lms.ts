/* LMS foundation seed (all fictional): curriculum adoption, class-level lesson delivery,
   Kobo-style assessment records and interactive-lesson attempts. Built after the base seed so
   every record points at real classes, pupils, sessions and learners. */
import type { AssessmentRecord, CurriculumAdoption, DemoData, LessonAttempt, LessonDelivery } from "../types";
import { addDays, DEMO_TODAY, pick, seededRandom } from "@/lib/utils";
import { WEB_LESSON_KEY } from "@/lib/webLesson";

const rand = seededRandom(9090);
const ACTIVE_SCHOOLS = ["sch-01", "sch-02", "sch-03", "sch-04", "sch-05", "sch-06", "sch-07", "sch-08", "sch-09", "sch-10"];

function adoptions(): CurriculumAdoption[] {
  const out: CurriculumAdoption[] = ACTIVE_SCHOOLS.map((id) => ({ id: `ad-${id}`, curriculumId: "cur-cls", versionId: "cur-cls-v20", target: { kind: "school", id }, since: "2026-09-01", adaptations: [] }));
  out.push({ id: "ad-sch-11", curriculumId: "cur-cls", versionId: "cur-cls-v20", target: { kind: "school", id: "sch-11" }, since: "2026-11-24", adaptations: [] });
  const find = (id: string) => out.find((a) => a.target.id === id)!;
  find("sch-08").adaptations.push({ id: "ada-1", lessonTitle: "My first animation", change: "Taught over two periods instead of one", reason: "12 tablets for 31 pupils; pupils work in fours until the device loan arrives.", status: "Approved", requestedBy: "s-lina", decidedBy: "s-yasmin" });
  find("sch-03").adaptations.push({ id: "ada-2", lessonTitle: "Being safe online", change: "Arabic worksheet and local examples (messaging apps used in the village)", reason: "Most pupils read Arabic more comfortably; teachers translate on the spot today.", status: "Requested", requestedBy: "s-omar" });
  find("sch-09").adaptations.push({ id: "ada-3", lessonTitle: "Plan a project", change: "Skip the lesson and merge it into “Build and test”", reason: "Exam timetable leaves one period fewer this term.", status: "Declined", requestedBy: "s-jad", decidedBy: "s-yasmin" });
  out.push(
    { id: "ad-tfc-2", curriculumId: "cur-tf", versionId: "cur-tf-v10", target: { kind: "cohort", id: "tfc-2" }, since: "2026-10-06", adaptations: [] },
    { id: "ad-fbc-2-web", curriculumId: "cur-web", versionId: "cur-web-v20", target: { kind: "cohort", id: "fbc-2" }, since: "2026-09-21", adaptations: [] },
    { id: "ad-fbc-2-ai", curriculumId: "cur-ai", versionId: "cur-ai-v12", target: { kind: "cohort", id: "fbc-2" }, since: "2026-09-21", adaptations: [{ id: "ada-4", lessonTitle: "Python warm-up", change: "Extra 30-minute catch-up session for students new to Python", reason: "A third of the pathway had never written code.", status: "Approved", requestedBy: "s-sami", decidedBy: "s-yasmin" }] },
  );
  return out;
}

const WORKED = ["Pupils enjoyed the unplugged warm-up", "Pairs with clear roles kept everyone busy", "The worked example on the projector helped", "Pupils explained their steps to each other", "Short checklist kept the class on track"];
const DIFFICULT = ["Devices were not charged at the start", "Too little time for the practice task", "Vocabulary was hard for some pupils", "Internet dropped halfway through", "Pupils waited for devices"];

function deliveries(d: DemoData): LessonDelivery[] {
  const cur = d.curricula.find((c) => c.id === "cur-cls")!;
  const live = cur.versions.find((v) => v.id === "cur-cls-v20")!;
  const out: LessonDelivery[] = [];
  let n = 1;
  for (const c of d.classes.filter((x) => ACTIVE_SCHOOLS.includes(x.schoolId))) {
    const lessons = live.modules.find((m) => m.grade === c.grade)?.lessons ?? [];
    const own = c.id === "cls-01-6A" || c.id === "cls-01-6B";
    const k = own ? 1 : 1 + Math.floor(rand() * 3);
    lessons.slice(0, k).forEach((l, i) => {
      const hard = l.title === "My first animation";
      const rating = hard ? 2 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 3);
      out.push({
        id: `dl-${n++}`, classId: c.id, curriculumId: cur.id, versionId: live.id, lessonTitle: l.title,
        date: addDays("2026-10-12", i * 14 + Math.floor(rand() * 4)), teacherId: c.teacherId,
        status: hard && rand() < 0.6 ? "Partly taught" : "Taught",
        engagement: rating >= 4 ? "Most pupils" : rating === 3 ? "About half" : pick(rand, ["About half", "Few pupils"] as const),
        rating, worked: pick(rand, WORKED),
        difficulty: hard ? pick(rand, ["Pupils waited for devices", "Devices were not charged at the start", "Too little time for the practice task"]) : rating <= 3 ? pick(rand, DIFFICULT) : undefined,
        minutesNeeded: hard ? 60 + Math.floor(rand() * 3) * 5 : undefined,
      });
    });
  }
  return out;
}

/** Turns device entries into the records a Kobo export would contain, including the identity problems trainers fix by hand. */
function records(d: DemoData): AssessmentRecord[] {
  const out: AssessmentRecord[] = [];
  const pupils = new Map(d.pupils.map((p) => [p.id, p]));
  const schools = new Map(d.schools.map((s) => [s.id, s]));
  // One more class in Jad's schools is mid-reconciliation, so the trainer has real work to do.
  const olive = d.assessmentSessions.find((s) => s.classId?.startsWith("cls-03-") && s.status === "Closed");
  if (olive) {
    olive.status = "Reconciling"; olive.date = addDays(DEMO_TODAY, -1); delete olive.closedAt; delete olive.closedBy;
    olive.entries = olive.entries.map((e, i) => (i % 9 === 4 ? { subjectId: e.subjectId, status: "not_started" as const }
      : i % 11 === 7 ? { subjectId: e.subjectId, status: "failed" as const, device: "Tablet 03", error: "Upload timed out on school Wi-Fi" }
        : { subjectId: e.subjectId, status: "submitted" as const, score: e.score ?? 48, submittedAt: `${olive.date}T09:${String(15 + (i % 40)).padStart(2, "0")}:00`, device: e.device ?? "Tablet 02" }));
  }
  let n = 1;
  for (const s of d.assessmentSessions.filter((x) => x.audience === "pupils")) {
    const school = schools.get(s.schoolId ?? "")!;
    if (s.status === "Scheduled") { s.expectedIds = []; s.absentIds = []; continue; }
    const closed = s.status === "Closed";
    const absent = closed ? s.entries.filter((e) => e.resolution === "Absent").map((e) => e.subjectId) : s.entries.filter((e) => e.status === "not_started").slice(0, 2).map((e) => e.subjectId);
    s.absentIds = absent;
    s.expectedIds = s.entries.map((e) => e.subjectId).filter((id) => !absent.includes(id));
    if (!closed) for (const e of s.entries) if (absent.includes(e.subjectId)) e.resolution = "Absent";
    for (const e of s.entries) {
      if (e.status !== "submitted") continue;
      const p = pupils.get(e.subjectId)!;
      const correct = Math.round(((e.score ?? 50) / 100) * 20);
      const base = { sessionId: s.id, receivedAt: e.submittedAt ?? `${s.date}T10:00:00`, device: e.device ?? "Tablet 01", correct, total: 20 };
      const r = closed ? 0.5 : rand();
      if (r < 0.09) {
        // Typo in the student ID: the record cannot be matched until the trainer checks it.
        const swapped = p.code.replace(/-(\d)(\d)$/, (_, a, b) => `-${b}${a}`);
        out.push({ id: `rec-${n++}`, ...base, enteredId: swapped !== p.code ? swapped : p.code.replace("-", ""), enteredSchool: school.name, check: "unknown_id" });
        e.status = "not_started"; delete e.score; delete e.submittedAt; delete e.device;
      } else if (r < 0.16) {
        out.push({ id: `rec-${n++}`, ...base, enteredId: p.code, enteredSchool: pick(rand, [`${school.name.split(" ")[0]} School`, school.name.replace("School", "Schol"), school.name.replace(" Public", "")]), check: "school_mismatch", pupilId: p.id });
      } else {
        out.push({ id: `rec-${n++}`, ...base, enteredId: p.code, enteredSchool: school.name, check: "verified", pupilId: p.id });
        if (r > 0.95) out.push({ id: `rec-${n++}`, ...base, enteredId: p.code, enteredSchool: school.name, check: "duplicate", pupilId: p.id });
      }
    }
  }
  return out;
}


function attempts(d: DemoData): LessonAttempt[] {
  const web = d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active" && s.id !== "fbs-01");
  return web.slice(0, -1).map((s, i) => {
    const done = i !== 2;
    const answers: LessonAttempt["answers"] = {};
    if (done) for (const q of ["q-url", "q-dns", "q-http", "q-render"]) {
      const p = q === "q-dns" ? 0.4 : q === "q-http" ? 0.65 : 0.85;
      answers[q] = { correct: rand() < p, tries: 1 };
    }
    const day = `2026-11-1${3 + (i % 4)}`;
    return {
      learnerId: s.id, lessonKey: WEB_LESSON_KEY, startedAt: `${day}T17:${String(10 + i * 4).padStart(2, "0")}:00`,
      completedAt: done ? `${day}T17:${String(32 + i * 3).padStart(2, "0")}:00` : undefined,
      exploredSteps: done ? 5 : 3, orderCorrectFirstTry: done ? rand() < 0.5 : undefined, orderTries: done ? 1 + Math.floor(rand() * 3) : 1, answers, hintsUsed: Math.floor(rand() * 3),
    };
  });
}

export function buildLms(d: DemoData) {
  d.adoptions = adoptions();
  d.deliveries = deliveries(d);
  d.assessmentRecords = records(d);
  d.lessonAttempts = attempts(d);
  for (const v of d.curricula.find((c) => c.id === "cur-web")?.versions ?? []) for (const m of v.modules) for (const l of m.lessons) if (l.title === "How the web works") {
    l.minutes = 60;
    l.plan = {
      objectives: "Learners explain what happens between typing a web address and seeing the page, describe the jobs of the browser, DNS and the web server, and read a simple HTTP request and response.",
      activities: ["Hook (5 min): what happens in the second after you press Enter?", "Act it out (10 min): role cards for Browser, DNS and Server", "Explore (15 min): interactive simulation with three scenarios", "Practise (10 min): order the five steps (drag and drop)", "Check (12 min): four questions with explanations", "Wrap-up (8 min): one-sentence summary and the “Trace a web request” assignment"],
      materials: "Interactive lesson in the Student Portal, projector, five printed role cards",
      differentiation: "Support: picture step cards on paper first. Challenge: find real status codes in the browser’s developer tools.",
      assessment: "Four knowledge checks (first-try results shown to the trainer by concept) and the “Trace a web request” assignment.",
    };
  }
  const web = d.curricula.find((c) => c.id === "cur-web")!.versions.find((v) => v.id === "cur-web-v20")!;
  const first = web.modules[0].lessons.find((l) => l.title === "How the web works")!;
  for (const pr of d.progress.filter((x) => x.courseId === "crs-web")) {
    const done = d.lessonAttempts.some((a) => a.learnerId === pr.learnerId && a.completedAt);
    pr.completedLessonIds = pr.completedLessonIds.filter((id) => id !== first.id);
    if (done) pr.completedLessonIds.unshift(first.id);
  }
  d.interactives = [{ curriculumId: "cur-web", lessonTitle: "How the web works", format: "lesson", status: "published", updatedAt: "2026-11-10" }];
}
