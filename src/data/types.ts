/* ==================================================================
   CodeBrave prototype: shared domain model.
   All four application surfaces read and write this one model.
   Every record is fictional.
   ================================================================== */

export type Program = "SU" | "FB";
/** "platform" = the School Upskilling Teaching & Learning Platform (current product direction). */
export type Surface = "platform" | "staff" | "student" | "tf" | "partner" | "teacher";

export type RoleKey =
  | "exec"
  | "su_pm"
  | "su_po"
  | "su_trainer"
  | "fb_pm"
  | "fb_po"
  | "fb_trainer"
  | "curriculum"
  | "ops_hr"
  | "fundraising"
  | "me"
  | "admin"
  | "safeguarding_lead"
  | "fb_student"
  | "tf"
  | "class_teacher"
  | "client"
  | "host"
  | "donor"
  | "up_student"
  | "up_teacher"
  | "up_sum";

export type DataClass =
  | "standard"
  | "staff-HR"
  | "learner-PII"
  | "minor-PII"
  | "pupil-data"
  | "safeguarding"
  | "financial";

export interface PersonaScope {
  schoolIds?: string[];
  classIds?: string[];
  tfCohortIds?: string[];
  fbCohortIds?: string[];
  orgId?: string;
  grantIds?: string[];
  studentId?: string;
  tfId?: string;
  teacherId?: string;
}

export interface Persona {
  id: string;
  name: string;
  title: string;
  role: RoleKey;
  surface: Surface;
  staffId?: string;
  grants: DataClass[];
  scope: PersonaScope;
  /** One-line description shown in the persona switcher. */
  summary: string;
  /** Signature demo moment for this persona (architecture report 6.5). */
  demoMoment: string;
  /** Supports Arabic / RTL (school-teacher-related experiences only). */
  bilingual?: boolean;
}

export interface Staff {
  id: string;
  name: string;
  title: string;
  department:
    | "Executive"
    | "School Upskilling"
    | "Future Builders"
    | "Curriculum"
    | "Operations & HR"
    | "Fundraising"
    | "M&E"
    | "Platform";
  role: RoleKey;
  email: string;
  managerId?: string;
  location: string;
  startDate: string;
}

/* ---------------- School Upskilling ---------------- */

export interface School {
  id: string;
  name: string;
  nameAr: string;
  region: string;
  grades: number[];
  status: "Active" | "Onboarding" | "Paused";
  mouStatus: "Signed" | "Renewal due" | "Draft";
  mouExpires: string;
  principal: string;
  poId: string;
  trainerId: string;
  joined: string;
}

export interface SchoolTeacher {
  id: string;
  name: string;
  nameAr: string;
  schoolId: string;
  subject: string;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  grade: number;
  section: string;
  /** Teacher of record: a deployed TF or a school-employed teacher. */
  teacherId: string;
  teacherType: "tf" | "school";
  subject: string;
  /** Weekday numbers (1=Mon to 5=Fri) the class meets for CodeBrave sessions. */
  days: number[];
  period: string;
  pupilIds: string[];
}

/** School pupils are records, never users. No accounts, no portal. */
export interface Pupil {
  id: string;
  classId: string;
  schoolId: string;
  code: string;
  firstName: string;
  firstNameAr: string;
  initial: string;
  initialAr: string;
  gender: "F" | "M";
}

export type AttendanceStatus = "P" | "A" | "L" | "E";
export type ExcusedReason = "Illness" | "Family" | "School activity" | "Transport" | "Other";

export interface AttendanceCorrection {
  id: string;
  index: number;
  from: AttendanceStatus | null;
  to: AttendanceStatus;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
  decidedBy?: string;
  decidedAt?: string;
}

/** One register shape shared by all three attendance workflows. */
export interface Register {
  id: string;
  kind: "pupil" | "fb" | "tf";
  /** classId (pupil), FB session id (fb) or training session id (tf). */
  contextId: string;
  date: string;
  attendeeIds: string[];
  /** null = not recorded yet. A register never defaults to present. */
  marks: (AttendanceStatus | null)[];
  reasons: Record<number, ExcusedReason>;
  lateMinutes: Record<number, number>;
  status: "missing" | "draft" | "submitted" | "pending_sync";
  recordedBy?: string;
  recordedAt?: string;
  syncedAt?: string;
  corrections: AttendanceCorrection[];
}

export interface TFCohort {
  id: string;
  name: string;
  status: "Recruiting" | "In training" | "Deployed";
  start: string;
  end: string;
  trainerIds: string[];
}

export type TFStage =
  | "Applied"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Onboarding"
  | "In training"
  | "Certified"
  | "Deployed"
  | "Alumni";

export interface TeachingFellow {
  id: string;
  name: string;
  nameAr: string;
  cohortId: string;
  stage: TFStage;
  email: string;
  schoolId?: string;
  preScore?: number;
  postScore?: number;
  certifiedAt?: string;
  appliedAt: string;
  background: string;
}

export interface TrainingSession {
  id: string;
  tfCohortId: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  trainerId: string;
  module: string;
}

export interface Visit {
  id: string;
  schoolId: string;
  date: string;
  officerId: string;
  tfId?: string;
  classId?: string;
  purpose: "Classroom observation" | "Coaching check-in" | "School meeting" | "Equipment check";
  status: "Planned" | "Completed" | "Report drafted" | "Report approved";
  score?: number;
  notes?: string;
  pendingSync?: boolean;
}

export interface FollowUp {
  id: string;
  title: string;
  program: Program;
  schoolId?: string;
  tfId?: string;
  studentId?: string;
  ownerId: string;
  due: string;
  status: "Open" | "In progress" | "Done";
  source: string;
  createdAt: string;
}

/* ---------------- Future Builders ---------------- */

export type Pathway = "ai" | "web" | "ent";

export interface FBCohort {
  id: string;
  name: string;
  status: "Admissions" | "Active" | "Graduated";
  start: string;
  end: string;
  trainerIds: string[];
  poId: string;
}

export interface Consent {
  participation: boolean;
  dataProcessing: boolean;
  media: boolean;
  portfolioSharing: boolean;
  internshipSharing: boolean;
  aiAssistant: boolean;
}

export interface FBStudent {
  id: string;
  name: string;
  firstName: string;
  age: number;
  cohortId: string;
  pathway: Pathway;
  status: "Pending consent" | "Active" | "Graduated" | "Withdrawn";
  guardianName: string;
  consent: Consent;
  teamId?: string;
  mentorId?: string;
  readiness: number;
  competencies: Record<string, number>;
}

export interface Applicant {
  id: string;
  name: string;
  age: number;
  school: string;
  pathwayPref: Pathway;
  stage: "Applied" | "Screening" | "Interview" | "Decision" | "Admitted" | "Waitlist" | "Declined";
  score?: number;
  appliedAt: string;
  guardianName: string;
  motivation: string;
}

export interface FBSession {
  id: string;
  cohortId: string;
  type: "Learning session" | "Workshop" | "Student meeting" | "Mentor meeting";
  title: string;
  date: string;
  time: string;
  leadId: string;
  pathway?: Pathway;
}

export interface Team {
  id: string;
  name: string;
  cohortId: string;
  pathway: Pathway;
  memberIds: string[];
  projectId: string;
}

export interface Milestone {
  id: string;
  title: string;
  due: string;
  status: "Not started" | "In progress" | "Submitted" | "Approved" | "Changes requested";
  feedback?: string;
}

export interface Project {
  id: string;
  kind: "team" | "client";
  title: string;
  teamId: string;
  clientId?: string;
  summary: string;
  milestones: Milestone[];
}

export interface Organization {
  id: string;
  name: string;
  type: "Client" | "Internship host" | "Donor" | "Partner";
  sector: string;
  contact: string;
  ownerId: string;
  safeguardingCheck?: "Passed" | "Pending" | "Not started";
}

export interface InternshipOpening {
  id: string;
  hostId: string;
  title: string;
  pathway: Pathway;
  seats: number;
  start: string;
  status: "Open" | "Matching" | "Filled";
}

export interface Placement {
  id: string;
  openingId: string;
  studentId: string;
  stage: "Shortlisted" | "Shared with host" | "Interview" | "Agreement" | "Placed" | "Completed";
  checkIns: { date: string; by: string; note: string; rating: number }[];
}

export interface PortfolioItem {
  id: string;
  studentId: string;
  title: string;
  kind: "Project" | "Assignment" | "Certificate" | "Reflection";
  visibility: "Private" | "Cohort" | "Shared with host" | "Public";
  endorsed: boolean;
  addedAt: string;
}

/* ---------------- Curriculum & Learning ---------------- */

export interface Competency {
  id: string;
  name: string;
  pathway?: Pathway;
}

export interface Objective {
  id: string;
  collection: Program;
  code: string;
  text: string;
  competencyId?: string;
}

export interface LessonPlan {
  objectives: string;
  activities: string[];
  materials: string;
  differentiation: string;
  assessment: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  objectiveIds: string[];
  plan?: LessonPlan;
  aiDrafted?: boolean;
}

export interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
  /** School Upskilling classroom curriculum is organised by grade (Program → Grade → Lessons). */
  grade?: number;
}

export type VersionStatus = "draft" | "in_review" | "approved" | "published";

export interface ReviewComment {
  id: string;
  authorId: string;
  text: string;
  at: string;
  target?: string;
  resolved?: boolean;
}

export interface CurriculumVersion {
  id: string;
  label: string;
  status: VersionStatus;
  modules: Module[];
  changeLog: string;
  createdAt: string;
  reviewerIds: string[];
  comments: ReviewComment[];
  approvedBy?: string;
  approvedAt?: string;
  publishedAt?: string;
}

export interface Curriculum {
  id: string;
  collection: Program;
  title: string;
  audience: string;
  pathway?: Pathway;
  ownerId: string;
  versions: CurriculumVersion[];
}

/** A published, immutable snapshot of a curriculum version inside a Learning Hub environment. */
export interface Course {
  id: string;
  env: "FB" | "TF";
  curriculumId: string;
  versionId: string;
  title: string;
  pathway?: Pathway;
  cohortIds: string[];
  publishedAt: string;
}

export interface LMSAssignment {
  id: string;
  courseId: string;
  title: string;
  due: string;
  points: number;
  rubric: { criterion: string; levels: string[] }[];
  /** The lesson this assignment belongs to (Pathway → Module → Lesson → Assignment). */
  lessonTitle?: string;
}

export interface LMSSubmission {
  id: string;
  assignmentId: string;
  learnerId: string;
  submittedAt: string;
  status: "Submitted" | "Graded" | "Returned";
  content: string;
  score?: number;
  feedback?: string;
  gradedBy?: string;
}

export interface LessonProgress {
  learnerId: string;
  courseId: string;
  completedLessonIds: string[];
}

/* ---------------- Assessment Hub ---------------- */

export type AssessmentType =
  | "Pre/post test"
  | "Quiz"
  | "Observation"
  | "Survey"
  | "Evaluation"
  | "Visit"
  | "Data collection";

export interface AssessmentForm {
  id: string;
  title: string;
  type: AssessmentType;
  program: Program | "Org";
  audience: "Pupils" | "Teaching Fellows" | "FB students" | "Staff" | "Schools" | "Hosts";
  questionCount: number;
  status: "Draft" | "Published" | "Archived";
  ownerId: string;
  updatedAt: string;
  objectiveIds: string[];
}

export type EntryStatus = "not_started" | "in_progress" | "submitted" | "pending_sync" | "failed";

export interface AssessmentEntry {
  subjectId: string;
  status: EntryStatus;
  score?: number;
  submittedAt?: string;
  device?: string;
  error?: string;
  /** Recorded during reconciliation when a subject has no valid submission. */
  resolution?: "Absent" | "Exempt" | "Paper copy entered" | "Retake scheduled";
}

export interface AssessmentSession {
  id: string;
  formId: string;
  title: string;
  phase: "pre" | "post" | "quiz";
  audience: "pupils" | "tf" | "fb";
  academicYear: string;
  schoolId?: string;
  classId?: string;
  cohortId?: string;
  date: string;
  conductedBy: string;
  status: "Scheduled" | "Live" | "Reconciling" | "Closed";
  entries: AssessmentEntry[];
  closedAt?: string;
  closedBy?: string;
  /** Kobo-style administration: pupils present on the attendance sheet on the day (expected to submit). */
  expectedIds?: string[];
  /** Pupils absent on the attendance sheet (not expected). */
  absentIds?: string[];
}

/** Aggregated pupil pre/post results per class and academic year (annual reporting). */
export interface PupilAnnualResult {
  academicYear: string;
  classId: string;
  schoolId: string;
  grade: number;
  preAvg: number | null;
  postAvg: number | null;
  assessedPre: number;
  assessedPost: number;
  enrolled: number;
}

/* ---------------- Organization ---------------- */

export interface Indicator {
  id: string;
  code: string;
  name: string;
  program: Program | "Org";
  unit: "%" | "#" | "score";
  target: number;
  baseline: number;
  series: { period: string; value: number }[];
  source: string;
  ownerId: string;
  grantIds: string[];
}

export interface Grant {
  id: string;
  donorId: string;
  title: string;
  program: Program | "Org";
  amount: number;
  currency: "USD" | "EUR";
  start: string;
  end: string;
  indicatorIds: string[];
  status: "Active" | "Closing" | "Closed";
  restrictions: string;
}

export interface Obligation {
  id: string;
  grantId: string;
  title: string;
  due: string;
  status: "Upcoming" | "Drafting" | "In review" | "Approved" | "Submitted";
  ownerId: string;
}

export interface FundOpportunity {
  id: string;
  title: string;
  funder: string;
  amount: number;
  deadline: string;
  stage: "Identified" | "Qualifying" | "Drafting" | "Submitted" | "Awarded" | "Declined";
  fit?: number;
  program: Program | "Org";
  ownerId: string;
  eligibility?: { item: string; met: boolean | null }[];
}

export interface ApprovalStep {
  role: RoleKey;
  label: string;
  status: "waiting" | "pending" | "approved" | "rejected";
  by?: string;
  at?: string;
}

export interface OpsRequest {
  id: string;
  type: "Leave" | "Equipment" | "Travel" | "Purchase" | "General" | "Curriculum" | "Program support";
  title: string;
  requesterId: string;
  /** Who the request is addressed to (chosen first in the request form). */
  destination?: RequestDestination;
  /** Type-specific answers from the adaptive form. */
  fields?: { label: string; value: string }[];
  /** Person responsible for fulfilling the request. */
  ownerId?: string;
  history?: { at: string; text: string; by?: string }[];
  aiFilled?: boolean;
  createdAt: string;
  amount?: number;
  details: string;
  chain: ApprovalStep[];
  status: "In approval" | "Approved" | "Assigned" | "Completed" | "Rejected";
  assigneeId?: string;
}

export interface RecordLink { kind: "school" | "project" | "grant" | "program" | "indicator" | "opportunity" | "obligation" | "request"; id: string; label: string }
export interface HistoryEntry { at: string; by?: string; text: string }

export interface Risk {
  id: string;
  title: string;
  area: string;
  likelihood: number;
  impact: number;
  ownerId: string;
  mitigation: string;
  /** "Closed" is shown to users as "Resolved". */
  status: "Open" | "Mitigating" | "Escalated" | "Closed";
  description?: string;
  category?: "Program delivery" | "Financial" | "Funding" | "Safeguarding" | "Operations" | "People" | "Reputation" | "Data & technology";
  reviewDate?: string;
  related?: RecordLink;
  history?: HistoryEntry[];
  source?: "Manual" | "AI suggestion";
}

export interface Decision {
  id: string;
  requestId?: string;
  obligationId?: string;
  opportunityId?: string;
  title: string;
  context: string;
  requestedBy: string;
  due: string;
  status: "Pending" | "Info requested" | "Approved" | "Declined" | "Deferred";
  link?: string;
  category?: "Budget" | "Funding" | "Program" | "Reporting" | "Operations" | "Strategy";
  department?: Staff["department"];
  priority?: "High" | "Medium" | "Low";
  /** Co-founder responsible for this decision (either co-founder can still decide). */
  ownerId?: string;
  background?: string;
  why?: string;
  impact?: { amount?: number; currency?: "USD" | "EUR"; text: string };
  implications?: { option: string; text: string }[];
  evidence?: { label: string; link: string }[];
  related?: RecordLink[];
  rationale?: string;
  decidedBy?: string;
  decidedAt?: string;
  meetingId?: string;
  history?: HistoryEntry[];
}

export interface KeyResult {
  text: string;
  /** When set, progress always comes from the live indicator. */
  indicatorId?: string;
  /** Manually tracked key results (no indicator): current vs target. */
  current?: number;
  target?: number;
  unit?: string;
  /** @deprecated Kept for compatibility; never displayed when an indicator or current/target exists. */
  progress: number;
}

export interface Priority {
  id: string;
  objective: string;
  ownerId: string;
  keyResults: KeyResult[];
  description?: string;
  deadline?: string;
  department?: Staff["department"];
  contributors?: string[];
  initiativeIds?: string[];
  history?: HistoryEntry[];
}

export interface KBArticle {
  id: string;
  title: string;
  category: "Policy" | "SOP" | "FAQ" | "Guide" | "Strategy" | "Template" | "Meeting record" | "Report" | "Partnership";
  ownerId: string;
  reviewDue: string;
  summary: string;
  body?: string;
  status?: "Draft" | "Published";
  updatedAt?: string;
  /** Who can read it. AI search follows the same rule. */
  audience?: "All staff" | "Leadership" | "Fundraising + Leadership";
  versions?: { version: number; at: string; by: string; note: string }[];
}

/** A leadership project in the organization portfolio (overview only; delivery is managed in each workspace). */
export interface OrgProject {
  id: string;
  name: string;
  purpose: string;
  program: Program | "Org";
  department: Staff["department"];
  ownerId: string;
  start: string;
  end: string;
  milestones: { title: string; due: string; status: "Done" | "In progress" | "Not started" | "Late"; decisionId?: string; obligationId?: string }[];
  /** Future Builders projects whose live milestones roll up into this portfolio item. */
  fbProjectIds?: string[];
  dependencies: string[];
  riskIds: string[];
  grantIds: string[];
  indicatorIds: string[];
  link?: string;
  /** Set when the delivery team flags a problem. */
  health?: "On track" | "At risk" | "Delayed" | "Completed";
  update?: string;
}

/** Organizational reports (board, management, donor, impact). */
export interface ExecReport {
  id: string;
  title: string;
  type: "Monthly management report" | "Quarterly program report" | "Annual impact report" | "Board report" | "Donor report" | "Partnership update";
  period: string;
  audience: string;
  status: "Draft" | "Under review" | "Approved" | "Published" | "Archived";
  ownerId: string;
  reviewerId?: string;
  updatedAt: string;
  createdWith: "AI" | "Manual";
  sections: { heading: string; body: string }[];
  indicatorIds: string[];
  missing?: string[];
  basedOn?: string[];
  obligationId?: string;
  history: HistoryEntry[];
}

/** A request for information, clarification or investigation sent by a leader to a responsible person. */
export interface InfoRequest {
  id: string;
  kind: "Investigation" | "Clarification" | "Missing evidence" | "Indicator update" | "Information" | "Co-founder input";
  topic: string;
  question: string;
  fromId: string;
  toId: string;
  createdAt: string;
  due: string;
  status: "Open" | "Answered" | "Closed";
  link: string;
  related?: RecordLink;
  thread: HistoryEntry[];
}

/** Level 4 governance: what each agent may do. Edited by leadership, enforced (in production) server-side. */
export interface AgentPolicy {
  id: string;
  name: string;
  purpose: string;
  workspace: string;
  level: 1 | 2 | 3 | 4;
  data: string[];
  modules: string[];
  canDo: string[];
  needsApproval: string[];
  prohibited: string[];
  paused: boolean;
}

export interface DashboardWidget { id: string; size: "s" | "m" | "l" }

/* ---------------- Work, Inbox, Notifications ---------------- */

export type InboxKind = "approval" | "task" | "grading" | "form" | "register" | "alert" | "mention" | "review";

export interface InboxItem {
  id: string;
  /** Optional reference to the record this item is about (decision, request, etc.). */
  ref?: string;
  /** Addressed to a role (everyone holding it) and/or a specific persona. */
  toRole?: RoleKey;
  toPersona?: string;
  kind: InboxKind;
  title: string;
  detail: string;
  link: string;
  createdAt: string;
  due?: string;
  status: "open" | "done";
  source: string;
  priority?: "high" | "normal";
  read?: boolean;
}

export interface Notification {
  id: string;
  toRole?: RoleKey;
  toPersona?: string;
  text: string;
  link?: string;
  at: string;
  read: boolean;
  tone: "info" | "success" | "warning" | "danger" | "ai";
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  text: string;
  area: string;
  link?: string;
}

/* ---------------- Supporting records (Phase B) ---------------- */

export interface Asset { id: string; tag: string; type: "Laptop" | "Tablet" | "Projector" | "Router" | "Phone"; model: string; status: "Available" | "On loan" | "In repair" | "Retired"; holder?: string; location: string; dueBack?: string }
export interface LeaveEntry { id: string; staffId: string; type: "Annual" | "Sick" | "Training" | "Unpaid"; from: string; to: string; status: "Approved" | "Pending" }
export interface MeetingFollowUp { id?: string; text: string; ownerId: string; done: boolean; due?: string; inboxId?: string }
export interface Meeting {
  id: string; title: string; date: string; attendees: string[];
  agenda: { item: string; source: string; link?: string; minutes?: number }[];
  decisions: string[]; followUps: MeetingFollowUp[]; status: "Upcoming" | "Held";
  kind?: "Leadership" | "Management" | "Board" | "Partner" | "Program review";
  start?: string; end?: string; location?: string; online?: boolean;
  purpose?: string; notes?: string; agendaBy?: "AI" | "Manual";
  decisionIds?: string[]; documents?: string[]; createdBy?: string;
}
export interface EvidenceItem { id: string; title: string; kind: "Story" | "Photo" | "Quote" | "Document"; program: Program; indicatorIds: string[]; consent: "Consented" | "Pending" | "Not required"; addedBy: string; date: string; excerpt: string }
export interface Resource { id: string; title: string; kind: "Video" | "Slides" | "Document" | "Dataset" | "Starter code"; collection: Program; objectiveIds: string[]; updatedAt: string }
export interface TrainerFeedback { id: string; curriculumId: string; lessonTitle: string; trainerId: string; source?: "Trainer" | "Teacher" | "Teaching Fellow"; rating: number; theme: "Timing" | "Difficulty" | "Materials" | "Engagement"; comment: string; date: string }
export interface BacklogItem { id: string; curriculumId: string; title: string; source: string; priority: "High" | "Medium" | "Low"; status: "Idea" | "Planned" | "In next version" | "Done" }
export interface Announcement { id: string; env: "FB" | "TF"; title: string; body: string; authorId: string; date: string }
export interface MentorSession { id: string; mentorId: string; studentId: string; date: string; focus: string; notes: string }
export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string; dataClass: DataClass }
export interface TemplateDoc { id: string; name: string; category: "Agreement" | "Certificate" | "Report" | "Letter"; fields: string[]; updatedAt: string }
export interface DocumentRec { id: string; title: string; context: string; type: "Google Doc" | "PDF" | "Sheet"; ownerId: string; updatedAt: string; access: string }
export interface SafeguardingCase { id: string; opened: string; category: string; program: Program; status: "Open" | "In follow-up" | "Closed"; leadId: string; actions: number }
export interface Vacancy { id: string; title: string; department: Staff["department"]; candidates: { name: string; stage: "Applied" | "Screening" | "Interview" | "Offer" | "Hired" }[]; status: "Open" | "Closed" }
export interface OnboardingRec { id: string; personName: string; kind: "Staff" | "Teaching Fellow"; startDate: string; steps: { label: string; done: boolean; owner: string }[] }

export type RequestDestination = "Operations & HR" | "School Upskilling Manager" | "Future Builders Manager" | "Curriculum Manager" | "Executive";

export type EventType = "School visit" | "Training" | "Future Builders" | "Meeting" | "Interview" | "Curriculum review" | "Deadline" | "Grant obligation" | "Leave";

/** A shared calendar event. Visits, sessions, obligations and leave also appear on the calendar from their own records. */
export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  date: string;
  start?: string;
  end?: string;
  location?: string;
  online?: boolean;
  /** Simulated Google Meet link (no real integration). */
  meetLink?: string;
  organizerId: string;
  participantIds: string[];
  /** Participants outside CodeBrave staff, e.g. a principal. */
  externalParticipants?: string[];
  agenda?: string;
  description?: string;
  related?: { kind: "school" | "cohort" | "project" | "department" | "grant" | "curriculum"; id: string; label: string };
}

/** Evidence gathered about a published lesson after delivery, and the AI-assisted improvement it leads to. */
export interface LessonInsight {
  id: string;
  curriculumId: string;
  lessonTitle: string;
  status: "Monitoring" | "Recommendation ready" | "Approved" | "Published" | "Dismissed";
  aiReview: { at: string; result: "Passed" | "Passed with notes"; notes: string[] };
  evidence: { kind: "Teacher feedback" | "Trainer feedback" | "Observation" | "Assessment"; text: string; by: string; date: string }[];
  recommendation?: { summary: string; changes: string[]; minutes: number; plan: LessonPlan; editedBy?: string };
  versionId?: string;
  decidedBy?: string;
}

/** Optional AI-generated interactive activity attached to a lesson (proposed capability, simulated). */
export interface InteractiveActivity { curriculumId: string; lessonTitle: string; format: string; status: "draft" | "published"; updatedAt: string }

/* ---------------- LMS foundation (proposed, simulated) ---------------- */

/** Which school or cohort teaches which curriculum version, and any approved local adaptation. */
export interface CurriculumAdoption {
  id: string;
  curriculumId: string;
  versionId: string;
  target: { kind: "school" | "cohort"; id: string };
  since: string;
  adaptations: { id: string; lessonTitle: string; change: string; reason: string; status: "Requested" | "Approved" | "Declined"; requestedBy: string; decidedBy?: string }[];
}

/** Class-level record that a lesson was delivered, with the teacher's implementation feedback. Never pupil-level. */
export interface LessonDelivery {
  id: string;
  classId: string;
  curriculumId: string;
  versionId: string;
  lessonTitle: string;
  date: string;
  teacherId: string;
  status: "Taught" | "Partly taught";
  engagement?: "Most pupils" | "About half" | "Few pupils";
  rating?: number;
  worked?: string;
  difficulty?: string;
  minutesNeeded?: number;
}

/** One submitted form record from the (simulated) Kobo export. Identity fields are separate from answers. */
export interface AssessmentRecord {
  id: string;
  sessionId: string;
  enteredId: string;
  enteredSchool: string;
  receivedAt: string;
  device: string;
  check: "verified" | "unknown_id" | "school_mismatch" | "duplicate" | "discarded";
  pupilId?: string;
  fixedBy?: string;
  /** Answer data. Only roles that analyse results see it, and only aggregated. */
  correct: number;
  total: number;
}

/** A learner's attempt at an interactive lesson (Future Builders). */
export interface LessonAttempt {
  learnerId: string;
  lessonKey: string;
  startedAt: string;
  completedAt?: string;
  exploredSteps: number;
  orderCorrectFirstTry?: boolean;
  orderTries: number;
  answers: Record<string, { correct: boolean; tries: number }>;
  hintsUsed: number;
  /** Where the learner stopped, so the lesson can resume (section index, explored scenarios, current order, question). */
  section?: number;
  scenarios?: string[];
  orderIds?: string[];
  questionIndex?: number;
}

export interface DemoData {
  adoptions: CurriculumAdoption[];
  deliveries: LessonDelivery[];
  assessmentRecords: AssessmentRecord[];
  lessonAttempts: LessonAttempt[];
  reports: ExecReport[];
  orgProjects: OrgProject[];
  infoRequests: InfoRequest[];
  agentPolicies: AgentPolicy[];
  interactives: InteractiveActivity[];
  events: CalendarEvent[];
  lessonInsights: LessonInsight[];
  assets: Asset[];
  leave: LeaveEntry[];
  meetings: Meeting[];
  evidence: EvidenceItem[];
  resources: Resource[];
  trainerFeedback: TrainerFeedback[];
  backlog: BacklogItem[];
  announcements: Announcement[];
  mentorSessions: MentorSession[];
  audit: AuditEntry[];
  templates: TemplateDoc[];
  documents: DocumentRec[];
  safeguardingCases: SafeguardingCase[];
  vacancies: Vacancy[];
  onboarding: OnboardingRec[];
  staff: Staff[];
  schools: School[];
  schoolTeachers: SchoolTeacher[];
  classes: SchoolClass[];
  pupils: Pupil[];
  tfCohorts: TFCohort[];
  tfs: TeachingFellow[];
  trainingSessions: TrainingSession[];
  visits: Visit[];
  followUps: FollowUp[];
  fbCohorts: FBCohort[];
  students: FBStudent[];
  applicants: Applicant[];
  fbSessions: FBSession[];
  registers: Register[];
  teams: Team[];
  projects: Project[];
  organizations: Organization[];
  openings: InternshipOpening[];
  placements: Placement[];
  portfolio: PortfolioItem[];
  competencies: Competency[];
  objectives: Objective[];
  curricula: Curriculum[];
  courses: Course[];
  lmsAssignments: LMSAssignment[];
  submissions: LMSSubmission[];
  progress: LessonProgress[];
  forms: AssessmentForm[];
  assessmentSessions: AssessmentSession[];
  pupilResults: PupilAnnualResult[];
  indicators: Indicator[];
  grants: Grant[];
  obligations: Obligation[];
  opportunities: FundOpportunity[];
  requests: OpsRequest[];
  risks: Risk[];
  decisions: Decision[];
  priorities: Priority[];
  kb: KBArticle[];
  inbox: InboxItem[];
  notifications: Notification[];
  activity: ActivityEvent[];
}
