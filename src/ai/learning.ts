/* Simulated AI for the LMS. Every answer is computed from records the person may see, follows their
   permissions, and drafts rather than decides: AI never publishes curriculum or makes decisions about learners. */
import type { DemoData, Persona } from "@/data/types";
import { individualResults } from "@/config/access";
import { CONCEPT_LABEL, TEACHER_GUIDE, WEB_LESSON_KEY, classInsight, understanding } from "@/lib/webLesson";
import type { AIResponse } from "./types";
import { tooSmall } from "@/lib/metrics";

const has = (p: string, ...w: string[]) => w.some((x) => p.includes(x));
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
const NO_PUBLISH = { kind: "notice" as const, tone: "governance" as const, text: "This is a draft for you to review. AI can’t publish curriculum or change what learners see; a person decides." };

/** Schools in this person's remit for School Upskilling learning data. */
export function suScope(d: DemoData, p: Persona) {
  if (p.role === "su_trainer") return d.schools.filter((s) => s.trainerId === p.staffId || p.scope.schoolIds?.includes(s.id)).map((s) => s.id);
  if (p.role === "su_po" || p.surface === "teacher" || p.role === "tf") return p.scope.schoolIds ?? [];
  return d.schools.map((s) => s.id);
}

/** Completion summary for one pupil assessment session (counts only, never answers). */
export function adminSummary(d: DemoData, sessionId: string) {
  const s = d.assessmentSessions.find((x) => x.id === sessionId)!;
  const recs = d.assessmentRecords.filter((r) => r.sessionId === sessionId && r.check !== "discarded");
  const verifiedIds = new Set(recs.filter((r) => r.check === "verified" && r.pupilId).map((r) => r.pupilId!));
  const expected = s.expectedIds ?? [];
  const resolution = (id: string) => s.entries.find((e) => e.subjectId === id)?.resolution;
  const missing = expected.filter((id) => !verifiedIds.has(id) && resolution(id) !== "Exempt");
  const checks = recs.filter((r) => r.check === "unknown_id" || r.check === "school_mismatch" || r.check === "duplicate");
  return { s, expected, absent: s.absentIds ?? [], received: recs.length, verified: expected.filter((id) => verifiedIds.has(id)).length, missing, checks, retake: missing.filter((id) => resolution(id) === "Retake scheduled") };
}

const classLabel = (d: DemoData, classId?: string) => {
  const c = d.classes.find((x) => x.id === classId);
  return c ? `${d.schools.find((s) => s.id === c.schoolId)?.name.split(" ")[0]} · Grade ${c.grade}-${c.section}` : "";
};

export function learningResponse(p: string, persona: Persona, d: DemoData, context?: string): AIResponse | null {
  const ctx = (context ?? "").toLowerCase();
  const webLesson = ctx.includes("how the web works") || p.includes("how the web works");

  // Trainers verify identity and completion; they never see whether pupils' answers were right.
  if (persona.role === "su_trainer" && has(p, "score", "answers", "correct", "results of", "how did") && has(p, "pupil", "student", "class", "grade")) {
    return {
      agent: "Assessment Agent", restricted: true, steps: ["Checking your permissions for pupil results"],
      blocks: [
        { kind: "notice", tone: "governance", text: "Teacher Trainers check student IDs, school names and who has submitted. Individual answers and scores are not part of your role, so I can’t use them either." },
        { kind: "text", text: "I can tell you which submissions are missing, which records need an identity check, or summarise class-level lesson difficulties." },
      ],
      sources: [{ label: "AI & your data", link: "/ai/trust" }], reasoning: "AI inherits your permissions.", dataUsed: [],
      followUps: ["Identify missing submissions", "Summarize class-level learning difficulties"],
    };
  }

  // ---------- Teacher: strategies and alternative explanations ----------
  if (has(p, "teaching strateg", "alternative explanation", "explain it differently", "another way to explain")) {
    if (webLesson) {
      const ins = classInsight(d, d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active").map((s) => s.id));
      return {
        agent: "Curriculum Agent", steps: ["Reading the lesson and teacher guide", "Reading this class’s first-try results by concept", "Suggesting explanations"],
        blocks: [
          { kind: "text", text: `Your class finds “${ins.weakest.q.text}” hardest (${ins.weakest.pct}% right first time). Three ways to explain the journey that learners this age usually remember:` },
          { kind: "table", title: "Alternative explanations", head: ["Analogy", "How to use it"], rows: TEACHER_GUIDE.alternatives.map((a) => [a.title, a.text]) },
          { kind: "bullets", title: "Strategies for the DNS misconception", items: ["Ask students to look up a friend in their contacts, then ask: did the contacts app store your friend?", "Run the “typo in the name” scenario on the projector and ask the class to predict where it stops", "Have two students act out DNS with a printed list of names and numbers"] },
        ],
        sources: [{ label: "Teacher guide: How the web works" }, { label: "Class insight", why: "First-try results by concept, from this cohort’s attempts" }],
        reasoning: "Suggestions combine the lesson’s teacher guide with your class’s aggregated results.", dataUsed: ["standard"],
        followUps: ["Generate extra exercises for How the web works", "Draft feedback for students who need more practice"],
      };
    }
    const title = context?.replace(/^Lesson:\s*/i, "") ?? "this lesson";
    const fb = d.deliveries.filter((x) => x.lessonTitle.toLowerCase() === title.toLowerCase());
    const diff = [...new Set(fb.map((x) => x.difficulty).filter(Boolean))].slice(0, 3) as string[];
    return {
      agent: "Curriculum Agent", steps: ["Reading the lesson plan", "Reading class-level delivery feedback from other schools", "Suggesting strategies"],
      blocks: [
        { kind: "text", text: `${fb.length ? `${fb.length} classes have taught “${title}” this term. ` : ""}Strategies that fit a 45-minute period and shared devices:` },
        { kind: "bullets", title: "Teaching strategies", items: ["Start unplugged for 5–7 minutes while devices are handed out", "Use pair roles (driver / navigator) and swap halfway", "Model once on the projector, then let pupils try before you help", "Close with a two-question exit ticket instead of a long reflection"] },
        ...(diff.length ? [{ kind: "bullets" as const, title: "What other teachers found hard", items: diff }] : []),
        { kind: "text", text: "Alternative explanation: link the idea to something pupils do every day (a recipe for an algorithm, a TV remote for events), then show the same idea in code." },
      ],
      sources: [{ label: `Lesson: ${title}` }, { label: "Class-level delivery feedback", why: "No pupil information is used" }],
      reasoning: "Built from the lesson plan and teachers’ class-level feedback.", dataUsed: ["standard"],
    };
  }

  // ---------- Curriculum Manager / FB teacher: activities and exercises ----------
  if (has(p, "generate activit", "generate exercise", "generate extra", "extra exercise", "practice exercise", "draft activities")) {
    return {
      agent: "Curriculum Agent", steps: ["Reading the lesson objectives", "Checking which concepts learners find hard", "Drafting activities"],
      blocks: webLesson ? [
        { kind: "table", title: "Draft exercises: How the web works", head: ["Exercise", "Concept", "Format"], rows: [["URL anatomy: label the protocol, domain and path in five real addresses", CONCEPT_LABEL.url, "Worksheet or quiz"], ["Status code detective: match 200, 301, 404 and 500 to short stories", CONCEPT_LABEL.http, "Card sort in pairs"], ["DNS phonebook: one student is DNS with a printed list; others ask for numbers", CONCEPT_LABEL.dns, "Unplugged role play"], ["Explain it to a younger sibling in five sentences", "All", "Short written reflection"]] },
        NO_PUBLISH,
      ] : [
        { kind: "bullets", title: `Draft activities${context ? `: ${context.replace(/^Lesson:\s*/i, "")}` : ""}`, items: ["Warm-up: a two-minute unplugged game that uses the key idea", "Guided practice: complete a half-finished example in pairs", "Challenge: extend the example with one new rule", "Exit ticket: two questions aligned to the lesson objective"] },
        NO_PUBLISH,
      ],
      sources: [{ label: "Lesson plan and objectives" }], reasoning: "Activities are aligned to the lesson objectives and the concepts learners miss most.", dataUsed: ["standard"],
    };
  }

  if (has(p, "draft feedback for students", "feedback for students", "students who need more practice")) {
    const learners = d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active");
    const can = individualResults(persona, "fb");
    const need = d.lessonAttempts.filter((a) => a.lessonKey === WEB_LESSON_KEY && a.completedAt && learners.some((l) => l.id === a.learnerId)).map((a) => ({ a, u: understanding(a.answers, a.orderCorrectFirstTry) })).filter((x) => x.u.practice.length);
    return {
      agent: "Curriculum Agent", steps: ["Reading completed attempts", "Grouping students by the idea they need to practise", "Drafting short feedback"],
      blocks: [
        { kind: "text", text: `${need.length} student${need.length === 1 ? "" : "s"} need more practice on at least one idea.` },
        ...(can ? [{ kind: "table" as const, title: "Students and focus", head: ["Student", "Practise"], rows: need.map((x) => [d.students.find((s) => s.id === x.a.learnerId)?.name ?? "", x.u.practice.map((c) => CONCEPT_LABEL[c]).join("; ")]) }] : []),
        { kind: "doc", title: "Draft feedback (edit before sending)", docType: "Email", body: "Hi {first name},\n\nGreat work finishing “How the web works”: you traced the whole journey. One idea to practise before Thursday: DNS turns a name into a number; it doesn’t store websites. Try the “typo in the name” scenario again and explain to a friend where it stops and why.\n\nDana" },
        { kind: "notice", tone: "info", text: "Nothing is sent automatically. You choose who receives it." },
      ],
      sources: [{ label: "Lesson attempts: How the web works" }], reasoning: "Grouped by the concept each student missed on the first try.", dataUsed: can ? ["learner-PII"] : ["standard"],
    };
  }

  // ---------- Teacher Trainer: class-level difficulties and missing submissions ----------
  if (has(p, "class-level", "learning difficult", "lesson difficult")) {
    const scope = suScope(d, persona);
    const dl = d.deliveries.filter((x) => scope.includes(d.classes.find((c) => c.id === x.classId)?.schoolId ?? ""));
    const byLesson = [...new Set(dl.map((x) => x.lessonTitle))].map((t) => { const xs = dl.filter((x) => x.lessonTitle === t); return { t, n: xs.length, r: avg(xs.map((x) => x.rating ?? 0).filter(Boolean)), partly: xs.filter((x) => x.status === "Partly taught").length }; }).sort((a, b) => a.r - b.r);
    const themes = [...dl.reduce((m, x) => (x.difficulty ? m.set(x.difficulty, (m.get(x.difficulty) ?? 0) + 1) : m), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return {
      agent: "Program Delivery Agent", steps: ["Reading class-level delivery records in your schools", "Grouping difficulties by lesson", "Ranking what to address first"],
      blocks: [
        { kind: "text", text: `${dl.length} lesson deliveries recorded in ${scope.length} school${scope.length === 1 ? "" : "s"}. The lowest-rated lesson is “${byLesson[0]?.t}” (${byLesson[0]?.r} / 5; ${byLesson[0]?.partly} of ${byLesson[0]?.n} classes only partly taught it).` },
        { kind: "table", title: "Lessons with the most difficulty", head: ["Lesson", "Classes", "Avg rating", "Partly taught"], rows: byLesson.slice(0, 5).map((x) => [x.t, x.n, x.r, x.partly]) },
        { kind: "bullets", title: "Recurring difficulties", items: themes.map(([t, n]) => `${t} (${n} class${n === 1 ? "" : "es"})`) },
        { kind: "notice", tone: "info", text: "Class-level only: built from teachers’ lesson feedback, never from individual pupils." },
      ],
      sources: [{ label: "Lesson delivery records", link: "/learning/analytics" }], reasoning: "Ratings and difficulties are reported by teachers per class.", dataUsed: ["standard"],
      followUps: ["Suggest teaching strategies", "Identify missing submissions"],
    };
  }

  if (has(p, "missing submission", "identify missing") && ["su_trainer", "su_pm", "su_po", "me"].includes(persona.role)) {
    const scope = suScope(d, persona);
    const rows = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.schoolId && scope.includes(s.schoolId) && (s.status === "Live" || s.status === "Reconciling")).map((s) => ({ s, a: adminSummary(d, s.id) }));
    return {
      agent: "Assessment Agent", steps: ["Reading the attendance sheets (expected students)", "Matching the latest form records by student ID and school", "Listing what is missing"],
      blocks: [
        { kind: "text", text: `${rows.reduce((a, r) => a + r.a.missing.length, 0)} expected students have no verified record yet, and ${rows.reduce((a, r) => a + r.a.checks.length, 0)} records need an identity check before they count.` },
        { kind: "table", title: "Open assessment sessions", head: ["Class", "Expected", "Verified", "Missing", "Identity checks"], rows: rows.map(({ s, a }) => [classLabel(d, s.classId), a.expected.length, a.verified, a.missing.length, a.checks.length]) },
        { kind: "bullets", title: "Suggested order", items: ["Fix the identity checks first: several “missing” students have a record with a typo in the ID", "Then ask class teachers to resubmit only for students still missing", "Mark a student absent only if the attendance sheet was wrong"] },
      ],
      sources: [{ label: "Assessment administration", link: "/assessments/administration" }, { label: "Attendance sheets", why: "To know who was expected" }],
      reasoning: "Expected = present on the attendance sheet. A record counts once its student ID and school match the roster. Answers are not used.", dataUsed: ["standard"],
    };
  }

  // ---------- Upskilling Manager: school implementation ----------
  if (has(p, "school-level implementation", "implementation report", "summarize implementation", "summarise implementation")) {
    const rows = d.schools.filter((s) => s.status === "Active").map((s) => {
      const cls = d.classes.filter((c) => c.schoolId === s.id);
      const dl = d.deliveries.filter((x) => cls.some((c) => c.id === x.classId));
      const ss = d.assessmentSessions.filter((x) => x.schoolId === s.id && x.audience === "pupils" && x.status !== "Scheduled");
      const exp = ss.reduce((a, x) => a + (x.expectedIds?.length ?? 0), 0);
      const ver = ss.reduce((a, x) => a + adminSummary(d, x.id).verified, 0);
      return { s, lessons: dl.length, rating: avg(dl.map((x) => x.rating ?? 0).filter(Boolean)), completion: exp ? Math.round((ver / exp) * 100) : 0 };
    });
    const low = rows.filter((r) => r.completion < 90 || r.rating < 3.2);
    return {
      agent: "Program Delivery Agent", steps: ["Reading lesson delivery by school", "Reading assessment completion by school", "Drafting the implementation summary"],
      blocks: [
        { kind: "table", title: "Implementation by school", head: ["School", "Lessons delivered", "Avg lesson rating", "Assessment completion"], rows: rows.map((r) => [r.s.name, r.lessons, r.rating || "—", `${r.completion}%`]) },
        { kind: "doc", title: "Draft: School implementation summary, November", docType: "Google Doc", body: `Summary\n${rows.reduce((a, r) => a + r.lessons, 0)} classroom lessons were delivered and recorded across ${rows.length} schools. Verified pre-assessment completion averages ${Math.round(rows.reduce((a, r) => a + r.completion, 0) / rows.length)}%.\n\nNeeds attention\n${low.map((r) => `• ${r.s.name}: ${[r.completion < 90 ? `assessment completion ${r.completion}%` : "", r.rating < 3.2 ? `lesson rating ${r.rating} / 5` : ""].filter(Boolean).join("; ")}`).join("\n") || "• None"}\n\nNext steps\n• Teacher Trainers close identity checks and missing forms by Friday\n• Curriculum team reviews “My first animation” (timing and devices)` },
        NO_PUBLISH,
      ],
      sources: [{ label: "Lesson delivery records" }, { label: "Assessment administration", link: "/assessments/administration" }], reasoning: "School-level aggregates only.", dataUsed: ["standard"],
    };
  }

  // ---------- Co-founder: aggregated learning insights ----------
  if (has(p, "learning insight", "how is learning going")) {
    const pupilSessions = d.assessmentSessions.filter((s) => s.audience === "pupils" && s.status !== "Scheduled");
    const exp = pupilSessions.reduce((a, s) => a + (s.expectedIds?.length ?? 0), 0);
    const ver = pupilSessions.reduce((a, s) => a + adminSummary(d, s.id).verified, 0);
    const web = classInsight(d, d.students.filter((s) => s.cohortId === "fbc-2" && s.pathway === "web" && s.status === "Active").map((s) => s.id));
    const res = d.pupilResults.filter((r) => r.preAvg !== null && r.postAvg !== null);
    return {
      agent: "Insights Agent", steps: ["Reading aggregated learning indicators", "Comparing programs", "Writing the insight"],
      blocks: [
        { kind: "bullets", title: "Learning at a glance (aggregated)", items: [
          `School Upskilling: ${d.deliveries.length} classroom lessons recorded this term; ${exp ? Math.round((ver / exp) * 100) : 0}% of expected pupil pre-assessments are verified.`,
          `Last year’s pupils moved from ${avg(res.map((r) => r.preAvg!))}% to ${avg(res.map((r) => r.postAvg!))}% on average (pre → post).`,
          tooSmall(web.done.length) ? `Future Builders web pathway: ${web.done.length} students completed the interactive lesson (too few to report results).` : `Future Builders web pathway: ${web.done.length} students completed the interactive lesson; the hardest idea is ${CONCEPT_LABEL[web.weakest.q.concept].toLowerCase()} (${web.weakest.pct}% right first time).`,
          "One classroom lesson (“My first animation”) keeps getting difficulty reports; the curriculum team has evidence to revise it.",
        ] },
        { kind: "notice", tone: "governance", text: "Aggregated only: no individual pupil, student or assessment answers are used for your role, and groups under 5 learners are not reported." },
      ],
      sources: [{ label: "Learning analytics", link: "/learning/analytics" }], reasoning: "Built from school-, class- and concept-level aggregates.", dataUsed: ["standard"],
    };
  }

  return null;
}
