# Prioritized recommendations

Priorities reflect risk and value evidenced in the prototype. “Prototype” means improve the demo or its clarity; “Production” means build only after requirements and governance are confirmed.

## Critical issues

| Recommendation | Problem | Who it affects | Why it matters | Proposed improvement | Destination |
|---|---|---|---|---|---|
| C1. Treat all demo data as fictional and block real-data use | No authentication/backend; persona and scope controls are client-side | Learners, teachers, staff, partners | A polished UI can invite users to enter real child/staff information without protection | Keep a prominent demo-data boundary and make no production-use claim; before launch implement identity, server authorization, privacy, retention and audit controls | Prototype clarification now; production foundation before real pilot |
| C2. Reconcile the two platform surfaces and state stores | Overlapping curriculum, school, teacher, assessment and learning features live in separate models/stores | All five roles and decision-makers | “Connected platform” may be misunderstood; duplicative records will undermine trust | Document an explicit target boundary and map canonical entities; do not present cross-store transitions as complete | Prototype clarity now; shared domain/backend in production |
| C3. Separate local demo success from real workflow completion | Local mutations/toasts can imply a task was shared, notification delivered or data synced | Teachers, trainers, PMs, curriculum staff | False confirmation can obscure what remains to be done | Label local save, simulated notification, pending sync and confirmed server receipt distinctly; retain honest failure state | Prototype |
| C4. Establish a safeguarding and minor-data model before pilot | A safeguarding route or restricted page is not a secure case process; no server authorization exists | Students, families, teachers, safeguarding staff | Sensitive concerns need safe capture, routing, access, follow-up and retention | Confirm organizational policy and build a dedicated audited intake/case service with restricted access and appropriate response guidance | Production; prototype may show a clearly labelled concept only |
| C5. Retest prior authorization and data-integrity findings in the broad Workspace | A November assessment reported scope leaks through AI/detail views, self-approval, discarded safeguarding intake, unresolved assessment closure and an invented-score path | Learners, teachers, staff, safeguarding team | If still present, these can expose sensitive data or create false records | Reproduce each finding against the current working tree; fix and document closure before using the broad Workspace for stakeholder decisions. Treat prior results as historical until retested | Prototype verification/fix; production safeguards remain required |

## High-value prototype improvements

| Recommendation | Problem | Who it affects | Why it matters | Proposed improvement | Destination |
|---|---|---|---|---|---|
| H1. Build one complete curriculum-to-classroom walkthrough | Many pages exist, but the relationship between release, assignment, teacher delivery, learner response and feedback is not demonstrated end to end | Curriculum Manager, PM, Trainer, Teacher, Student | This is the core educational operating promise | Select one lesson and make every handoff explicit, with real state changes within the demo store and visible provenance | Prototype |
| H2. Explain role boundaries in teacher support | Trainer, quality manager, teacher and PM all have adjacent follow-up functions | Teacher, Trainer, PM, quality lead | Ambiguous ownership creates duplicate or evaluative-feeling records | Represent one shared support item, owner, visibility, response and closure state; validate with staff | Prototype |
| H3. Replace ambiguous status copy | “Saved,” “submitted,” “synced” and “notified” can mean different things in local-only behavior | All roles, especially field staff | Users need to know whether they can leave the device or must retry | Adopt a consistent state vocabulary and show the recipient and timestamp when relevant | Prototype |
| H4. Add evidence provenance to metrics and feedback | Seeded/sample summaries can look authoritative | PM, Curriculum Manager, leadership | Decisions need dates, denominator and source records | Show whether each value is illustrative or derived, its period, definition and source link | Prototype |
| H5. Validate the five role journeys with actual users | Current inspection could not freshly test the five screens or task success | Non-technical staff and learners | Source structure cannot establish comprehension, discoverability or accessibility | Run moderated tasks and capture desktop/mobile screenshots for all five roles; prioritize observed failures | Prototype research |

## Medium-priority enhancements

| Recommendation | Problem | Who it affects | Why it matters | Proposed improvement | Destination |
|---|---|---|---|---|---|
| M1. Improve teacher “today” flow | Preparation, delivery, attendance and feedback are separate routes | Teachers | Reduces class-time context switching and missed records | Present an ordered class session checklist with one-click return/resume | Prototype |
| M2. Improve curriculum change-impact view | Drafting and version concepts exist, but adoption impact is not a unified decision view | Curriculum Manager, PM, Trainers, Teachers | Helps avoid teaching mismatched versions | Show affected stages/classes, release readiness and required communication in a concept/demo flow | Prototype |
| M3. Test accessibility and localization across both surfaces | RTL/multilingual intent exists; broad assessment reports prior issues; new routes unverified | Students and multilingual staff | Essential for equitable use and staff confidence | Audit keyboard, screen reader, contrast, zoom/reflow, language completeness, RTL and media alternatives | Prototype and ongoing engineering |
| M4. Define assessment evidence quality | Assessment models exist, but full verified evidence flow is not established across surfaces | Teachers, PM, M&E | Weak data lineage leads to misleading conclusions | Demonstrate version, participation denominator, correction, missingness and aggregation rules | Prototype concept; production later |

## Future roadmap items

| Recommendation | Problem | Who it affects | Why it matters | Proposed improvement | Destination |
|---|---|---|---|---|---|
| R1. Shared backend, identity and authorization | Client state cannot support collaboration or secure access | Every role and external stakeholder | Foundation for any organizational operation | Build canonical API/domain, role and scope enforcement server-side, audit, tenancy and secure records after policy discovery | Future production |
| R2. Offline-first delivery and conflict handling | IndexedDB/local queues are not proven durable sync | Teachers, trainers, students in low-connectivity schools | Prevents lost classroom evidence and interrupted learning | Cache assigned content, queue idempotently, expose retries/conflicts and test on target devices/networks | Future production |
| R3. Governed assessment/reporting pipeline | No single source-to-indicator lineage | Teachers, PM, funders, leadership | Supports instructional adjustment and credible reporting | Version instruments, reconcile class participation, validate results, define aggregation and export traceable reports | Future production |
| R4. Accessible localized product system | Full WCAG/language support is not verified | Learners and staff | Accessibility is a participation requirement | Build accessibility acceptance criteria, localization workflow, captions/transcripts and support for shared-device use | Future production |
| R5. AI assistance with permissions and evidence | Current AI is scripted/local | Staff and learners | Potential to reduce planning/admin time; risk of unsupported or exposed advice | Only add connected AI after scoped retrieval, citations, evaluations, human approval, monitoring and audit are designed | Future production |
| R6. Integrations with confirmed systems | Current calendar, identity and external tool connections are absent/simulated | Operations, PM, teachers, partners | Integration can reduce duplicate entry | Select integrations only after identifying authoritative existing systems and data ownership | Future production |

## Recommended sequence

1. Preserve the current demo boundary and label local/simulated behavior honestly.
2. Resolve and explain the two-surface architecture; choose the one end-to-end journey stakeholders should evaluate.
3. Test the five role workflows with educators and programme staff, including mobile and accessibility checks.
4. Agree data governance, safeguarding process, outcomes, and system-of-record decisions before backend scope is set.
5. Build shared identity/domain/workflow foundations before adding more feature breadth or connected AI.

