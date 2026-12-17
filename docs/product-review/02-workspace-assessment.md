# Workspace assessment

## Scope and classification

The five roles below refer to the newer School Upskilling platform because it has explicit role workspaces and routes for all five. The original broad Workspace has overlapping Curriculum, School Upskilling, Learning Hub and portals; it remains a separate surface and data store (see [01](01-project-understanding.md)).

**Working** = implemented behavior is evident in code; **Partial** = a meaningful subset exists; **Simulated** = behavior is scripted or demo-local; **Missing** = no implementation found; **Unverified** = insufficient evidence. No fresh browser interaction was available, so no visual or full end-to-end claim is upgraded based on source alone.

## 1. Curriculum Manager — `/studio`

**Purpose.** Develop and maintain the School Upskilling curriculum, align it to frameworks, create lessons and assessments, manage translations and inspect feedback/learning signals.

**Pages and workflows.** Route map includes overview, create lesson, lesson Studio, frameworks, assessments, alignment, translations and insights. The model represents lesson drafts, activity flows, curriculum stages, outcome frameworks, national/reference documents, alignment suggestions, assessments and immutable-looking release snapshots. Helpers connect a lesson to a student portal path; the PM curriculum page can inspect releases/adoption. Lesson Studio includes authored content and runtime preview concepts.

**Classification.** Draft/edit/review and local release concepts: **Partial**. Local lesson preview and student runtime: **Working** as client behavior by code structure. Alignment against uploaded/pasted text: **Simulated/Partial** (no external AI; suggestion logic runs locally and only extracted text can ground citations). Translation workflow: **Partial**. Formal multi-reviewer governance, production publishing and organizational release: **Missing**.

**Gaps and UX risks.** Editorial lifecycle ownership and release gates are not demonstrated as an organization-wide workflow. “Published” means a local state/snapshot; it cannot distribute a release to an actual school account. Insights and feedback depend on seed/demo responses. The broad Workspace also has a separate curriculum catalog and version flow, duplicating the concept without a shared record. Very large curriculum navigation areas risk making authoring tasks hard to scan; visual responsiveness and keyboard operation remain unverified.

**Opportunity.** Make the curriculum lifecycle legible through one authoritative version record, explicit evidence/review state, and a clear “where used” view that reconciles pilot vs scheduled classes.

## 2. Project Manager — `/programme`

**Purpose.** Operate the programme: donors/projects, schools, people, delivery, curriculum adoption, attendance, assessments, follow-ups and reporting.

**Pages and workflows.** Overview; donors and donor detail; projects and project detail; schools and school profile; people, teacher/student detail; delivery; attendance; assessments; follow-ups; reports; curriculum versions. `UpData` links projects to donors/schools/targets and school/class/staff/student records. UI action code mutates local delivery, attendance, follow-up and reporting state.

**Classification.** Overview and drill-downs: **Partial** (fictional roster and seeded indicators). Local updates to follow-ups and delivery records: **Working** as demo state. Donor reporting and organizational submission: **Simulated**. Real school assignment, communications, budgets, grant compliance and report export: **Missing**.

**Gaps and UX risks.** PM remit overlaps Curriculum Manager (curriculum assignment/release), Trainer (teacher support follow-up) and quality manager (monitoring), without a clearly evidenced ownership/escalation contract. Donor and project data are sample records; financial controls and audit trails are not established. The direct route list is extensive; users need a priority-oriented entry point and consistent traceability from a metric to source records. Responsive behavior and interactions were not browser-verified.

**Opportunity.** A delivery control view that connects planned assignments, actual class delivery, learner evidence, constraints and named owner/action would create real operational value without turning this role into a generic reporting dashboard.

## 3. Trainer — `/trainer`

**Purpose.** Plan and deliver teacher training, track teacher development, conduct check-ins/observations, provide feedback, and support lessons/classes in assigned scope.

**Pages and workflows.** Home; training groups; teachers and profiles; check-ins; observations and observation detail; schedule; lessons and lesson detail; classes and class detail; pair/class profiles. `trainerScope` derives assigned schools, groups, teachers, classes and check-ins from trainer identifiers. Observation/check-in records can feed follow-up/support actions in client state.

**Classification.** Scoped trainer views and local observation/check-in capture: **Partial/Working** in local state. Feedback and follow-up routing to a real teacher/manager: **Simulated**. Real notifications, supervision, travel planning and offline field capture: **Missing** as production capabilities.

**Gaps and UX risks.** Support records and formal performance/quality records can blur; define purpose, visibility, retention and teacher response rights. Observation scoring needs rubric anchors and evidence rather than only a score. Trainer tools overlap with quality management and PM follow-up ownership. Scope is derived client-side and cannot be treated as security. Mobile field usability, safe note capture and offline reconciliation are unverified.

**Opportunity.** Center the workflow on a cycle: agree focus with teacher, observe with evidence, discuss, agree next step, revisit. This is more actionable and less punitive than an uncontextualized observation archive.

## 4. Teacher — `/teach`

**Purpose.** Prepare and deliver assigned lessons, manage own classes, record attendance and learner notes, review feedback, use schedules and raise safeguarding concerns.

**Pages and workflows.** Today; classes and class detail; attendance and session detail; preparation; students; lesson library/details; schedule; notes; feedback; safeguarding. Routes and components show class curriculum, lesson kits/preparation, attendance register actions, student/pair records and feedback. Teacher scope is represented by persona scope and class/teacher relationships.

**Classification.** Lesson preparation/runtime launch, register capture and local notes: **Partial/Working** as client-side functions. Cross-role assignment delivery and immediate trainer/PM notification: **Simulated**. Safeguarding intake lifecycle and secure case management: **Missing/Unverified** in this newer surface. Arabic completeness and accessible class delivery: **Partial/Unverified**.

**Gaps and UX risks.** Preparation, delivery, attendance and after-class feedback are spread across separate route families. Notes need data minimization and clear visibility/retention, especially when student identifiers are involved. Attendance should reconcile against the class roster and session, not just mark a workflow complete. Teacher-facing assessment workflow and feedback loops require transparent status and correction path. Existing broad Class Teacher pages are another distinct experience with separate navigation; users can encounter duplicate teacher concepts.

**Opportunity.** A “today” flow should present one class at a time: prepare, teach, record attendance, capture learning evidence, request help. This reduces context switching and creates reusable operational evidence.

## 5. Student — `/learn-next`

**Purpose.** Participate in a classroom learning journey: explore a concept, respond to prompts, build/test, reflect, get help and resume work.

**Pages and workflows.** Learning home and lesson overview/player, project player, Name Badge activity, and Dancing Ballerina live lesson. Lesson model supports flows and interactive formats; run state tracks position, attempts, hints, completion and work. Pair responses are recorded against learner/pair/class/lesson; class/presence selection influences the response. `syncNow` marks local pending responses as synced/failed on a timer or online event.

**Classification.** Interactive activity logic and local answer/progress recording: **Working** as a local demo. Offline queue/status: **Simulated/Partial**; it does not prove durable server synchronization. External MakeCode/Scratch coding: **Missing as embedded integration**; docs describe opening external environments or a local simulation, and completion can be self-reported/teacher checked. Production student accounts, safeguarding-grade access control and cross-device progress: **Missing**.

**Gaps and UX risks.** Experience is concentrated in a small number of bespoke lessons, not a full lesson catalog with equivalent interactive depth. Pair-at-device assumptions need to be explicit for individual answer attribution. At least one existing screenshot shows the broad Student Portal, not this new workspace. Prior product docs call out a mobile overflow in a different lesson experience; current responsive behavior needs browser verification. Accessibility options are present in content design, but end-to-end keyboard, screen-reader, captions and low-literacy/low-bandwidth support are unverified.

**Opportunity.** Build around accessible, low-bandwidth, resumable learning sessions and teacher-visible evidence, while avoiding high-stakes learner ranking from sparse activity data.

## Cross-workspace summary

| Workspace | Strongest prototype evidence | Main boundary |
|---|---|---|
| Curriculum Manager | Editable lesson model, preview, frameworks/alignment/release concepts | No authoritative production publishing or shared curriculum system |
| Project Manager | Connected programme records and local follow-up/report views | No real organizational reporting, finance or school communications |
| Trainer | Assigned-support concepts and observation/check-in data | No dependable real task routing, offline field sync or agreed evidence governance |
| Teacher | Class, lesson, register and feedback routes | Work is split across routes and duplicate teacher surfaces |
| Student | Interactive lesson runtime and local progress/answer records | Narrow content set; local-only identity, storage and sync |

