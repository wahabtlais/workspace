/* School Upskilling Teaching & Learning Platform: domain model.
   Curriculum Manager → School Upskilling Manager → Teacher Trainer → Teacher → Student,
   with the Project Manager running operations across donors, projects and schools. */

export type Lang = "en" | "ar" | "fr";
export type TranslationStatus = "published" | "in_review" | "ai_draft" | "missing";
/** draft → in_review (educational readiness review by the School Upskilling Manager) → approved → published */
export type ContentStatus = "published" | "approved" | "in_review" | "draft";

/* ---------------- Curriculum ---------------- */

/** A bullet in a teaching plan. Text is kept verbatim from the source lesson plan. */
export type PlanItem = string | { text: string; sub?: PlanItem[] };
export interface Link { label: string; url: string }

export interface PlanBlock { title: string; items: PlanItem[]; notes?: string[]; code?: Link[] }

export interface TeachingPlan {
  overview: string;
  outcomes: string[];
  materials: (string | Link)[];
  warmUp: PlanBlock;
  activities: PlanBlock[];
  extension?: PlanBlock;
  wrapUp: PlanBlock;
}

export type InteractiveKey =
  | "computer-or-not" | "ipo" | "sequence" | "events" | "loops"
  | "accelerometer" | "variables" | "sensors-io" | "conditional";

export interface MCQ { q: string; options: string[]; answer: number; explain: string; concept?: string }

/** Student-facing lesson: Discover → Understand → Build (+ optional Check / Reflect). */
export interface StudentLesson {
  title: string;
  tagline: string;
  discover: { hook: string; story: { emoji: string; text: string }[]; question: string; interactive?: InteractiveKey };
  /** `id`s are stable: the Student Portal and student progress refer to concepts, steps and links by id, not position. */
  understand: { concepts: { id?: string; name: string; idea: string; example: string }[]; interactives: InteractiveKey[]; predict?: MCQ };
  build: { project: string; intro: string; steps: string[]; stepIds?: string[]; links: { id?: string; label: string; url: string; kind: "makecode" | "video" | "scratch" }[]; tip?: string; challenge?: string };
  check?: MCQ[];
  reflect?: string[];
}

/* Teaching strategies. Not every lesson uses every strategy: the Curriculum Manager selects them per lesson. */
export type StrategyKey = "primm" | "pair" | "live" | "explore";
export type Tx = { en: string; ar?: string; fr?: string };

/** A program shown as MakeCode-style blocks. Indent = nesting. */
export interface CodeLine { text: string; kind: "event" | "basic" | "loop" | "logic" | "var" | "input" | "pin"; indent?: number }
/** What the simulated micro:bit shows when the code runs: an icon name, a digit, or text to scroll. */
export interface SimStep { show: string; label?: Tx }

export interface PrimmActivity {
  focus: Tx;
  code: CodeLine[];
  predict: { q: Tx; options: Tx[]; answer: number; why: Tx };
  /** The run: an input to press and the frames the micro:bit shows. */
  run: { trigger: "A" | "B" | "shake" | "start"; frames: SimStep[] };
  investigate: Tx[];
  modify: Tx[];
  make: Tx;
}
export interface PairActivity { task: Tx; driver: Tx[]; navigator: Tx[]; switchMinutes: number; talk: Tx[] }
export interface LiveCodingStep { say: Tx; code?: CodeLine[]; ask?: Tx; mistake?: Tx }
export interface LiveCodingDemo { title: Tx; steps: LiveCodingStep[]; extend: Tx }
export interface LessonStrategies { primm?: PrimmActivity; pair?: PairActivity; live?: LiveCodingDemo; rationale: Partial<Record<StrategyKey, string>> }

export interface SessionPlan { n: number; title: string; covers: string[]; minutes?: number }
export interface Slide { title: string; bullets: string[]; notes?: string }

export interface LessonVersion { version: string; date: string; by: string; summary: string; status: ContentStatus; reviewer?: string; reviewNote?: string }
export interface LessonResource { id: string; label: string; kind: "slides" | "document" | "makecode" | "video" | "worksheet" | "kit"; url?: string; audience: "teacher" | "student" | "trainer"; addedBy: string; date: string }

/* Lesson flow: the activities of a lesson in teaching order, each with the teaching mode chosen for it.
   One source read by the Curriculum Manager (edit), the Teacher Portal (run sheet) and the Student Portal
   (mode shown to students). The mode belongs to the activity, not to the lesson stage. */
export type TeachingMode = "teacher" | "guided" | "independent";
export type FlowKind = "explain" | "demo" | "question" | "discuss" | "setup" | "codealong" | "steps" | "fix" | "challenge" | "explore" | "check" | "reflect";
export interface FlowActivity {
  id: string;
  /** Lesson stage or section, as students and teachers see it (e.g. "Understand", "Activity 2"). */
  stage: string;
  title: string;
  kind: FlowKind;
  mode: TeachingMode;
  /** What the teacher does: explain, demonstrate, ask, circulate. */
  teacher: string;
  /** What students do, written for the teacher (run sheet). Not shown to students. */
  students: string;
  /** Questions the teacher asks (taken from the plan). */
  ask?: string[];
  resources?: string[];
  hints?: string[];
  /** How completion shows: what the teacher looks for, what the portal records. */
  evidence?: string;
  minutes?: number;
  /** Student Portal moments this activity covers (new portal lessons only). */
  moments?: string[];
  /** Where it comes from in the source plan. */
  source?: string;
  /** Content the source does not give yet: shown as "to confirm". */
  gap?: string;
  /** Session of a multi-session lesson (from the lesson's session plan). */
  session?: number;
  /** Learning objective for this activity, when the curriculum states one. */
  objective?: string;
  /** Student instructions, written to the student. Students never see the teacher-facing text. */
  studentText?: string;
  /** How the student knows they have finished, written to the student. */
  studentDone?: string;
  /** Student Portal screens built from the lesson's student content (project-format lessons). */
  screens?: ScreenRef[];
  /** Curriculum confirmation, kept separately for the mode, the student wording and the student screens.
      Undefined = proposed. */
  modeStatus?: ConfirmStatus;
  studentStatus?: ConfirmStatus;
  screensStatus?: ConfirmStatus;
  /** A native CodeBrave activity format the Curriculum Manager configured in the Lesson Studio. */
  interaction?: Interaction;
  /** Accessibility for this activity (deaf and hard-of-hearing students included). */
  access?: ActivityAccess;
  /** Lesson goals (Lesson.planning.goals ids) this activity serves. */
  goalIds?: string[];
  /** Drafted by the Lesson Studio assistant and not yet edited or confirmed by a person. */
  aiDraft?: boolean;
  /** Learning-experience phase in the Lesson Studio. Derived from stage and kind when not set. */
  phase?: Phase;
  /** The kind of learning experience, as the curriculum team thinks of it. Derived from kind and format when not set. */
  type?: ExperienceType;
  /** Teaching methods used in this activity, when the Curriculum Manager chose them (see methods.tsx). */
  methods?: StrategyKey[];
  /** Links students open from this activity (videos, sample projects, reading). Student-facing. */
  studentLinks?: StudentLink[];
  /** Show the teacher's questions (`ask`) to students as discussion prompts. */
  askStudents?: boolean;
  /** Fields written by the co-author and accepted by a person, not yet marked reviewed ("activity" = the whole
      activity was suggested). Provenance only: never read by the Student or Teacher Portal. */
  aiFields?: string[];
}

/** A link students open from an activity. `kind` only changes how it looks. */
export interface StudentLink { label: string; url: string; kind?: "video" | "reading" | "project" }

/** Learning experiences a lesson is built from (Lesson Studio). Each maps onto an activity kind, a teaching
    mode and, where it has one, a native format or a specialised runtime. */
export type ExperienceType = "explain" | "demo" | "interactive" | "simulation" | "coding" | "physical" | "assessment" | "reflection";

/** A reviewer's comment on a lesson version, optionally about one activity. */
export interface ReviewComment { id: string; by: string; role: "curriculum" | "sum" | "trainer" | "teacher"; at: string; text: string; activityId?: string; version: string; resolved?: boolean }

export type Phase = "intro" | "warmup" | "concept" | "handson" | "wrapup";

/* Native activity formats, rendered by CodeBrave in the Student Portal and in Lesson Studio previews.
   Objective formats (quiz, order) can say whether an answer is right; open formats go to the teacher. */
export type InteractionType = "quiz" | "order" | "sort" | "events" | "visual" | "code" | "open";
export interface Interaction {
  type: InteractionType;
  /** What the student is asked to do or answer, written to the student. */
  prompt: string;
  /** `retry`: what a student reads after a wrong answer (else a neutral "try another answer"). */
  quiz?: { options: string[]; answer: number; explain: string; concept?: string; retry?: string };
  /** Items in the correct order; students see them shuffled. */
  order?: { items: string[]; explain?: string; concept?: string };
  /** Sort each card into one of two or three groups (e.g. "Computer" / "Not a computer"). `group` is the index
      of the right group; `why` is shown once the card is placed. */
  sort?: { groups: string[]; items: SortItem[]; explain?: string; concept?: string };
  /** Click an object to fire its event and see the response. */
  events?: { objects: { id: string; emoji: string; label: string; event: string; response: string }[]; takeaway?: string };
  /** A picture-led explanation: one frame per idea. `steps`: one frame at a time, like turning pages. */
  visual?: { frames: VisualFrame[]; steps?: boolean };
  /** Coding in an authentic external tool. `steps` is a checklist students tick in CodeBrave; CodeBrave never
      sees the project itself. */
  code?: { tool: "makecode" | "scratch"; url: string; offline?: string; steps?: string[] };
}
export interface SortItem { id: string; emoji?: string; label: string; group: number; why?: string }
/** One frame of a visual explanation: a picture (emoji, or an image link with alt text) and its words. */
export interface VisualFrame { emoji: string; caption: string; text?: string; image?: string; alt?: string }
export interface ActivityAccess {
  /** Every video or spoken demo in this activity has captions. */
  captions?: boolean;
  /** Instructions are shown visually (pictures, on-screen steps), not only spoken. */
  visualSteps?: boolean;
  /** Link to a sign-language version, where the deaf community and educators have produced one. */
  signVideo?: string;
  signLanguage?: string;
  notes?: string;
}

/** Lesson planning (Lesson Studio step 1). Expected outcomes are the plan's outcomes. */
export interface LessonPlanning {
  grade?: string;
  ageGroup?: string;
  /** The whole lesson, all sessions together. */
  minutes?: number;
  goals: { id: string; text: string }[];
  prerequisites: string[];
  /** The learning context: who the class is, the room and devices, what came before. For teachers and reviewers. */
  context?: string;
  /** What the teacher prepares before the lesson (charge devices, print cards, test the editor). */
  prep?: string[];
}

/* ---------------- Co-author provenance ---------------- */

/** Lesson-level parts the co-author can write. */
export type AiLessonField = "title" | "focus" | "goals" | "outcomes" | "prerequisites" | "materials" | "prep";
/** Activity fields the co-author can improve in place. */
export type AiActivityField = "title" | "studentText" | "studentDone" | "teacher" | "students" | "prompt" | "quiz";

/** What an accepted suggestion changed, with what is needed to undo it. */
export type AiChangeOp =
  | { op: "addActivities"; ids: string[] }
  /** `statusBefore`: the instructions' confirmation status when accepting changed it (confirmed → proposed), so undo can restore it. */
  | { op: "setActivityField"; activityId: string; field: AiActivityField; before: unknown; after: unknown; statusBefore?: ConfirmStatus }
  | { op: "setLessonText"; field: "title" | "focus"; before: string; after: string }
  | { op: "addToList"; field: "goals" | "outcomes" | "prerequisites" | "materials" | "prep"; items: string[] };

/** One accepted co-author suggestion. Kept on the lesson (not in releases) so it can be traced and undone. */
export interface AiChange {
  id: string;
  at: string;
  /** The person who accepted it. */
  by: string;
  /** Plain-language summary, e.g. "Added “Try the events” to Concept". */
  summary: string;
  change: AiChangeOp;
  /** Who wrote the suggestion: the scripted prototype ("simulated") or an AI model ("model", with the gateway and
      the model as the provider reported them). */
  source: AiProvenance["source"];
  provider?: string;
  model?: string;
  undone?: { at: string; by: string };
}

/** Where a co-author suggestion came from. */
export type AiProvenance = { source: "simulated" } | { source: "model"; provider: string; model: string };

/** A published version as students and teachers receive it. Classes stay on the release they started. */
export interface LessonRelease {
  version: string; date: string; by: string;
  /** Everything students and teachers read from a lesson. Fields added later (`sessions`, `concepts`, `hardware`,
      `competencies`) are missing from older releases, which then show the working copy's values. */
  snapshot: Pick<Lesson, "title" | "focus" | "plan" | "flow" | "student" | "checkEnabled" | "reflectEnabled" | "sessionPlan" | "slides" | "resources" | "strategies" | "strategyContent" | "planning" | "experience"> & Partial<Pick<Lesson, "sessions" | "concepts" | "hardware" | "competencies">>;
}

/* ---------------- Pairs ---------------- */

/** Students who share one device. Changing a pair ends it and starts a new one, so earlier work stays with
    the pair that did it. A one-day arrangement (`onlyOn`) sits on top of the regular pairs for that date. */
export interface Pair {
  id: string; classId: string; studentIds: string[];
  from: string;
  endedAt?: string;
  onlyOn?: string;
  by: string;
}

export type SyncState = "pending" | "synced" | "failed";
export type ReviewState = "understood" | "partly" | "unclear";
/** One answer given on a device, by a pair or one student. The system never says which member answered:
    `present` is who the device said was there. Question and options are copied in, so the answer still reads
    correctly after the lesson changes. One record per learner per item: answering again updates it. */
export interface PairResponse {
  id: string;
  learnerId: string;
  pairId?: string;
  present: string[];
  classId: string; lessonId: string; version: string; activityId: string;
  itemKey: string;
  kind: "choice" | "text" | "order";
  question: string;
  options?: string[];
  answer: string;
  /** Only for objectively checkable items: was the first answer right. Undefined = not checkable. */
  correct?: boolean;
  /** Right on a later try after a wrong first answer. */
  fixedLater?: boolean;
  correctAnswer?: string;
  explain?: string;
  concept?: string;
  tries: number;
  at: string;
  sync: SyncState;
  /** Teacher review of open answers. */
  review?: { state: ReviewState; by: string; at: string; note?: string };
  /** Started but not finished (e.g. two of three self-ratings given). */
  partial?: boolean;
  /** Earlier answers to this item, oldest first. The record itself holds the latest one. */
  history?: { answer: string; at: string }[];
}

/** confirmed: approved by the Curriculum Manager. proposed: drafted from the source plan or student content.
    to_confirm: the source is unclear; needs a curriculum decision. */
export type ConfirmStatus = "confirmed" | "proposed" | "to_confirm";

/** One screen in the Student Portal, pointing at a section of the lesson's student content.
    `items` picks concepts / steps / links by their stable id; `ref` names an interactive. */
export type ScreenKind = "story" | "discuss" | "interactive" | "concepts" | "predict" | "steps" | "links" | "tip" | "challenge" | "check" | "reflect";
export interface ScreenRef { kind: ScreenKind; ref?: InteractiveKey; items?: string[] }

/* Shared mock progress: one record per student per curriculum activity. No record = not started. */
export type ActivityStatus = "started" | "completed" | "needs_help" | "skipped";
export interface ActivityProgress {
  /** The learner: a pair id when the work was done as a pair (`pairId` set), otherwise the student's id. */
  studentId: string; lessonId: string; activityId: string;
  pairId?: string;
  status: ActivityStatus;
  /** Used a hint, “Show me”, or asked the teacher. */
  assisted?: boolean;
  /** Build steps ticked, by step id. */
  checked?: string[];
  at: string;
}
/** Where the teacher has taken the class. Students see it; nobody is moved or locked. */
export interface ClassPace { classId: string; lessonId: string; activityId: string; at: string }

export interface Lesson {
  id: string;
  number: number;
  title: string;
  partId: string;
  stageId: string;
  sessions: number;
  focus: string;
  concepts: string[];
  /** Framework competencies (CodeBrave CT framework ids) the lesson develops. */
  competencies: string[];
  hardware: string[];
  plan: TeachingPlan;
  sessionPlan: SessionPlan[];
  slides: Slide[];
  status: ContentStatus;
  version: string;
  updatedAt: string;
  /** Student content per language. English is the source. */
  student: Partial<Record<Lang, StudentLesson>>;
  translations: Record<Exclude<Lang, "en">, TranslationStatus>;
  checkEnabled: boolean;
  reflectEnabled: boolean;
  strategies: StrategyKey[];
  strategyContent: LessonStrategies;
  resources: LessonResource[];
  history: LessonVersion[];
  /** Lessons created in the studio have no source plan yet. */
  source: "Tech Sprouts lesson plan" | "Created in studio" | "Prototype draft";
  /** Activity-level flow with teaching modes. */
  flow?: FlowActivity[];
  /** Accepted co-author suggestions, newest last. */
  aiChanges?: AiChange[];
  /** Lesson-level fields written by the co-author and not yet marked reviewed. */
  aiFields?: AiLessonField[];
  /** Where students do this lesson in the new Student Portal, if they can. */
  portal?: { path: string; environment: string; format: string };
  /** Curriculum overrides for text that specialised portal lessons (Name Badge, Dancing Ballerina) otherwise
      keep in code, keyed e.g. "lesson.mission", "scene.d1.title", "moment.d2.4.title". */
  portalText?: Record<string, string>;
  planning?: LessonPlanning;
  /** Curriculum content of a specialised Student Portal runtime (the Dancing Ballerina live-coding lesson).
      Part of the lesson, so it is versioned and released with it; the runtime's interactions stay in code. */
  experience?: LessonExperience;
  /** Published versions, newest last. Students and teachers get a release, never the working draft. */
  releases?: LessonRelease[];
  /** Review comments on the lesson (Lesson Studio · Review). Not part of a release. */
  reviewComments?: ReviewComment[];
}

/** A specialised runtime and the curriculum content it reads. One runtime today: Scratch classroom live coding. */
export type LessonExperience = { runtime: "scratch-live"; content: import("./learn/live/content").LiveContent };

/** One learner's place and own work in a moment-based lesson, for one lesson version: where they are, what
    they did in each moment, and what they made. Saved on the device with the rest of the learner's records,
    so it belongs to the pair at the laptop. Answers themselves are PairResponses; status is ActivityProgress. */
export interface LessonRun {
  learnerId: string; pairId?: string; classId: string; lessonId: string; version: string;
  started: boolean; done: boolean;
  pos: string; furthest: string;
  /** Moment where the learner asked for help, while their hand is up. */
  hand?: string | null;
  moments: Record<string, MomentRun>;
  /** What the learner made (e.g. their dance). */
  work?: Record<string, unknown>;
  at: string;
}
/** done = by themselves, help = with help (hint, Show me or the teacher), skipped = moved on without doing it. */
export interface MomentRun {
  status?: "done" | "help" | "skipped";
  attempts: number;
  firstTry?: boolean;
  hint?: boolean; showMe?: boolean; askedTeacher?: boolean;
  /** Ran the simulated project at least once. */
  ran?: boolean;
  movedOn?: boolean;
  /** The moment's own screen state (choices, ticks), so the learner finds it as they left it. */
  data?: Record<string, unknown>;
}

export interface CurriculumPart { id: string; title: string; kit: string }
export interface Stage {
  id: string; title: string; sessions: number; grades: number[]; parts: CurriculumPart[]; lessonIds: string[]; status: "implementing" | "in_development"; frameworkId: string;
  /** Lessons tried out with selected classes (Klass.extraStageIds), outside a stage's schedule. */
  pilot?: boolean;
}

export interface Competency { id: string; strand: string; text: string }
export interface Framework { id: string; name: string; owner: string; kind: "internal" | "external"; note: string; competencies: Competency[] }

/** A curriculum document uploaded for alignment (e.g. Lebanese national curriculum documents). */
export interface CurriculumDoc {
  id: string; title: string; kind: "national" | "framework" | "reference";
  subject: string; grades: number[]; fileName: string; size: string; uploadedBy: string; date: string;
  /** Extracted text (txt/md upload or pasted). Without text the assistant cannot cite it. */
  text?: string;
  practice?: boolean;
}
export interface AlignmentSuggestion {
  id: string; lessonId: string; docId: string; outcome: string;
  kind: "alignment" | "gap" | "complementary";
  subject: string; grade: string;
  /** Quote from the uploaded document that the suggestion is based on. */
  excerpt?: string; line?: number;
  reasoning: string; suggestion: string;
  status: "pending" | "approved" | "rejected";
  edited?: boolean; decidedBy?: string;
}

/* ---------------- Assessment ---------------- */

export interface AssessmentQuestion { id: string; q: string; options: string[]; answer: number; concept: string }
export interface Assessment {
  id: string; title: string; kind: "pre" | "post"; stageId: string;
  /** The grade these questions are written for. Without it, the assessment is for every grade of the curriculum. */
  grade?: number;
  status: "draft" | "approved"; approvedBy?: string; questions: AssessmentQuestion[];
}
/** One student’s result. byQuestion lines up with Assessment.questions. */
export interface AssessmentResult { assessmentId: string; studentId: string; date: string; byQuestion: boolean[];
  /** The option chosen for each question, when the student answered in the Student Portal. */
  answers?: number[] }

/* ---------------- Programme: donors, projects, schools ---------------- */

export interface Donor { id: string; name: string; type: "UN agency" | "Foundation" | "Corporate" | "Government"; contact: string; reporting: "Monthly" | "Quarterly" | "Semi-annual"; since: string; notes?: string }
export interface Project {
  id: string; name: string; donorId: string; start: string; end: string;
  status: "active" | "planning" | "closed";
  schoolIds: string[];
  targets: { students: number; teachers: number; sessionsPerClass: number };
  pmId: string; sumId: string; summary: string;
}

export interface SchoolIssue { id: string; text: string; status: "open" | "resolved"; date: string; owner: string }
export interface School {
  id: string; name: string; nameAr: string; area: string; principal: string; phone: string;
  scheduleApproved: boolean; projectId: string;
  trainerId: string; pmId: string; sumId: string;
  issues: SchoolIssue[];
}
export interface Teacher { id: string; name: string; schoolId: string; experience: "beginner" | "some" | "experienced"; groupId: string; email: string; joined: string }
export interface Klass {
  id: string; schoolId: string; grade: number; section: string; teacherId: string; studentIds: string[]; day: string; time: string; room: string; openLessonId?: string; stageId: string;
  /** The assessment the teacher has opened for this class: each student answers it alone. */
  openAssessmentId?: string;
  /** Lesson version each lesson is taught at, fixed when the class starts the lesson. */
  lessonVersions?: Record<string, string>;
  /** Other stages this class also follows, such as a pilot (e.g. the Scratch live-coding pilot). Their lessons
      are part of the class's learning journey even while they are drafts being piloted. */
  extraStageIds?: string[];
}

export type Consent = "granted" | "not_granted" | "pending";
export type ConsentKey = "photos" | "videos" | "projectMedia" | "quotes";
export interface Student {
  id: string;
  /** Unique programme ID, e.g. CB-26-0041. */
  code: string;
  name: string; classId: string; lang: Lang;
  gender: "F" | "M";
  nationality: string;
  birthYear: number;
  guardian: { name: string; phone: string };
  consent: Record<ConsentKey, Consent> & { updated: string };
  /** Documented accommodation only (from the school or family). Never used to infer ability. */
  accommodation?: { documented: string; recommendations: string[]; source: string };
  supportRecords: { id: string; date: string; by: string; text: string }[];
}

export type SessionStatus = "planned" | "delivered" | "missed" | "rescheduled";
/** One official class session (from the school-approved schedule). */
export interface ClassSession {
  id: string; classId: string; date: string; time: string;
  lessonId: string; sessionNo: number;
  status: SessionStatus;
  enteredBy: string; approvedBySchool: boolean;
  /** Two states only: present or absent. */
  attendance?: Record<string, "P" | "A">;
  teacherNote?: string;
}

export interface ScheduleRequest { id: string; classId: string; sessionId?: string; from: string; reason: string; proposed: string; status: "open" | "approved" | "declined"; at: string }

export type FollowUpStatus = "pending_teacher" | "teacher_responded" | "under_review" | "resolved" | "further_follow_up";
/** Raised when a student’s absences reach the configurable threshold. Never classifies the student. */
export interface AttendanceFollowUp {
  id: string; studentId: string; classId: string; absences: number; sessionIds: string[];
  raisedAt: string; status: FollowUpStatus;
  teacherResponse?: string; respondedAt?: string;
  history: { at: string; by: string; text: string; status: FollowUpStatus }[];
}

/* ---------------- Training ---------------- */

export interface TrainingIntake {
  curriculum: string;
  grades: number[];
  materials: { label: string; kind: "curriculum" | "slides" | "guide" | "kit" }[];
  requirements: { text: string; done: boolean }[];
  receivedAt: string;
  from: string;
}

export interface TrainingSessionPlan {
  id: string;
  title: string;
  hours: number;
  date: string;
  mode: "In person" | "Online";
  topics: string[];
  lessonIds: string[];
  slides: string;
  status: "planned" | "delivered";
  /** What teachers can do after the session. */
  goal?: string;
  attendance?: Record<string, boolean>;
  /** Teachers who were absent and did the session later. It counts towards their hours. */
  caughtUp?: string[];
  /** Who marked the session as done, and when. */
  logged?: { at: string; by: string };
  notes?: string;
  /** Delivery materials */
  outline?: { minutes: number; what: string }[];
  activities?: string[];
  demos?: string[];
  resources?: string[];
}

/** One plan per group: all teachers in the group follow the same plan. */
export interface TrainingGroup {
  id: string;
  name: string;
  trainerId: string;
  teacherIds: string[];
  schoolIds: string[];
  profile: string;
  requiredHours: number;
  availableHours: number;
  implementationStart: string;
  constraints: string[];
  plan: TrainingSessionPlan[];
  planStatus: "draft" | "submitted" | "approved";
  reviewNote?: string;
}

/* ---------------- Teacher support ---------------- */

export interface CheckIn {
  id: string; teacherId: string; trainerId: string; date: string; week: number;
  status: "scheduled" | "done" | "missed";
  mode: "In person" | "Call";
  notes?: string;
  concerns?: string[];
  wellbeing?: "good" | "ok" | "stretched";
  actions?: string[];
}

export interface FollowUp { id: string; text: string; due: string; done: boolean; owner: "teacher" | "trainer" }

export type StrategyUse = "strong" | "developing" | "not_observed";
export type ObservedStrategy = Exclude<StrategyKey, "explore">;
export interface Observation {
  id: string; teacherId: string; trainerId: string; classId: string;
  date: string; lessonId: string; sessionNo: number;
  status: "scheduled" | "draft" | "shared";
  /** Optional 1–4 ratings per focus area; structure is configurable. */
  ratings?: Record<string, number>;
  /** How the teaching strategies were facilitated (optional). */
  strategyUse?: Partial<Record<ObservedStrategy, StrategyUse>>;
  strengths: string[];
  improvements: string[];
  feedback: string;
  recommendations: string[];
  followUps: FollowUp[];
  acknowledgedAt?: string;
  teacherResponse?: string;
}

/* ---------------- Trainer onboarding & supervision (School Upskilling Manager) ---------------- */

export interface Trainer { id: string; name: string; email: string; joined: string; schoolIds: string[]; background: string }
export interface OnboardingArea { id: string; title: string; description: string; resources: string[] }
export interface OnboardingItem {
  areaId: string; status: "not_started" | "in_progress" | "done";
  evidence?: string; reviewNote?: string; reviewedAt?: string;
}
export interface TrainerOnboarding {
  trainerId: string; assignedAt: string; targetDate: string;
  items: OnboardingItem[];
  readiness: "onboarding" | "review_requested" | "ready" | "needs_support";
  readinessNote?: string; confirmedAt?: string;
}
export interface SupervisionMeeting {
  id: string; trainerId: string; date: string; status: "scheduled" | "done";
  agenda: string[]; notes?: string; actions?: string[];
}
export interface TrainerNote { id: string; trainerId: string; date: string; kind: "development" | "strength" | "support"; text: string }
export interface SupportAssignment {
  id: string; title: string; kind: "Workshop" | "Coaching" | "Resource" | "Shadowing";
  trainerIds: string[]; date: string; reason: string; status: "planned" | "done";
}
export interface Practice { id: string; title: string; strategy: StrategyKey | "classroom"; from: string; lessonId?: string; text: string; date: string; sharedWith: ("trainers" | "teachers")[] }

/* ---------------- Classroom records ---------------- */

export interface StudentNote { id: string; studentId: string; classId: string; teacherId: string; date: string; kind: "progress" | "support" | "praise"; text: string; lessonId?: string;
  /** The teacher chose to show this note to the student on their home page. Other notes stay with staff. */
  shared?: boolean }
export type FeedbackCategory = "Too difficult for the grade" | "Concept hard to explain" | "Activity instructions" | "Teaching strategy guidance" | "Training materials" | "Timing" | "Other";
export interface LessonFeedback {
  id: string; lessonId: string; from: string; role: "teacher" | "trainer" | "sum"; date: string; text: string;
  status: "new" | "planned" | "done";
  category?: FeedbackCategory;
  evidence?: string; response?: string;
}
export interface SafeguardingReport { id: string; ref: string; submittedBy: string; at: string; status: "received" | "with_lead" }

export interface StudentProgress { studentId: string; lessonId: string; stage: "discover" | "understand" | "build" | "check" | "reflect" | "done"; checkScore?: number; reflection?: string }

export interface AIDraft { id: string; lessonId: string; kind: string; title: string; body: string[]; status: "pending" | "accepted" | "discarded"; at: string }
export interface PrepNote { id: string; teacherId: string; lessonId: string; classId?: string; title: string; items: string[]; date: string }

/** A curriculum given to a teacher, for chosen classes (and so grades). The trainer who supports that teacher gets it too. */
export interface CurriculumAssignment { id: string; stageId: string; schoolId: string; teacherId: string; trainerId: string; classIds: string[]; at: string; by: string }
export type EquipmentStatus = "needed" | "ordered" | "delivered" | "checked";
/** Equipment a school needs for the curriculum: how many, how many arrived, and whether somebody checked that they work. */
export interface EquipmentItem {
  id: string; schoolId: string; item: string; needed: number; delivered: number; working?: number;
  status: EquipmentStatus; due?: string; note?: string; updated: string; by: string;
}

export interface UpData {
  frameworks: Framework[];
  /** The stage being implemented in schools (Stage 1). */
  stage: Stage;
  /** Stages still in development in the studio. */
  otherStages: Stage[];
  lessons: Lesson[];
  docs: CurriculumDoc[];
  alignment: AlignmentSuggestion[];
  assessments: Assessment[];
  results: AssessmentResult[];
  donors: Donor[];
  projects: Project[];
  schools: School[];
  teachers: Teacher[];
  trainers: Trainer[];
  classes: Klass[];
  students: Student[];
  sessions: ClassSession[];
  scheduleRequests: ScheduleRequest[];
  attendanceFollowUps: AttendanceFollowUp[];
  settings: { absenceThreshold: number; sessionMinutes: number };
  intake: TrainingIntake;
  groups: TrainingGroup[];
  checkIns: CheckIn[];
  observations: Observation[];
  onboardingAreas: OnboardingArea[];
  onboarding: TrainerOnboarding[];
  supervision: SupervisionMeeting[];
  trainerNotes: TrainerNote[];
  supportAssignments: SupportAssignment[];
  practices: Practice[];
  notes: StudentNote[];
  lessonFeedback: LessonFeedback[];
  safeguarding: SafeguardingReport[];
  progress: StudentProgress[];
  /** Activity-level progress written by the Student Portal against curriculum activity ids. */
  activityProgress: ActivityProgress[];
  classPace: ClassPace[];
  /** Where each learner is in a moment-based lesson (see LessonRun). */
  lessonRuns: LessonRun[];
  pairs: Pair[];
  responses: PairResponse[];
  aiDrafts: AIDraft[];
  prepNotes: PrepNote[];
  curriculumAssignments: CurriculumAssignment[];
  equipment: EquipmentItem[];
  staff: Record<string, { name: string; title: string; email?: string }>;
}
