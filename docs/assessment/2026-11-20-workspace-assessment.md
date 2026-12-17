# CodeBrave Workspace: consolidated multi-agent assessment

**Date:** 20 November 2026
**Scope:** the whole CodeBrave Workspace prototype, on branch `prototype/foundation`, uncommitted working tree after the unified-architecture change.
**Method:** six specialist reviews, each run independently, then one lead review that consolidated them:

1. UI/UX and readability
2. Role experience and permissions
3. Workflow and business logic
4. Functional QA
5. Accessibility and responsive design
6. Product architecture and AI

Each specialist read the code and tested the running app (`localhost:5180`) in its own browser tab, with its own demo state. This was an assessment only: **no source code, navigation or permissions were changed.**

**How to read the finding IDs.** Consolidated findings are numbered `C-01`, `C-02`, and so on. Each one lists the specialist findings it merges:

| Prefix | Specialist |
|---|---|
| `UX-` | UI/UX and readability |
| `RP-` | Role experience and permissions |
| `WF-` | Workflow and business logic |
| `QA-` | Functional QA |
| `A11Y-` | Accessibility and responsive design |
| `ARCH-`, `AI-` | Product architecture and AI |

**How to read the confidence labels:**
- **Confirmed:** reproduced in the browser.
- **Code-confirmed:** traced in the source code but not clicked through.
- **Assumption:** depends on a CodeBrave business rule that has not been confirmed.

**Important context.** This is a front-end prototype. All data is fictional seed data, there is no backend, and the AI is a rule-based simulation. A permission "leak" here means the prototype shows the *intended design* exposing data that a real deployment must not expose. In production, every rule has to be enforced on the server.

---

## 1. Executive summary

### Overall assessment
The Workspace is a polished, broad, demo-grade prototype. One shell, one sidebar, one access matrix and one connected data store serve 16 staff personas, 7 portal personas, and field mode. The unified direction (one platform, with the learning management system, or LMS, as the first and clearly identified section) is correctly implemented: no leftovers of the abandoned Organization/Learning switcher remain. Typecheck and production build pass. All 176 routes resolve. No page crashed with a bad record ID, and no console errors appeared across the more than 100 routes sampled.

### Biggest strengths
- **Coherent shell and visual language.** Every staff page uses the same wrapper, which gives the same breadcrumbs, title, sub-navigation and "Your access" badge.
- **Sidebar visibility matches the access matrix for every staff role,** and every area-level page is guarded. In particular, **Teacher Trainers do not see Executive, Fundraising, Operations or Admin in the sidebar, and those pages are blocked when the URL is typed directly.** The product owner's concern does not reproduce at the sidebar level; it does reproduce through other channels (see C-01 and C-10).
- **Rich, realistic workflows that really run in the store:**
  - curriculum versions moving through draft, review, approval and publication, and showing where each version is used;
  - Kobo-style assessment administration with identity checks;
  - Teaching Fellow (TF) certification rules;
  - Future Builders (FB) admissions with a consent gate;
  - rubric grading;
  - executive decisions linked to requests and donor obligations;
  - offline field observations that sync and create coaching follow-ups.
- **AI interaction design is strong:**
  - answers show their sources and a "How I got this" panel;
  - every proposed action is two-phase ("nothing changes until you confirm");
  - AI produces drafts only and cannot publish curriculum;
  - every AI surface is labelled "Simulated AI".
- **Accessibility foundations:**
  - accessible dialog and menu components (Radix);
  - named icon buttons;
  - page landmarks;
  - announcements for toasts;
  - keyboard alternatives to drag-and-drop in the lesson and the dashboard editor;
  - deliberate right-to-left (RTL) work in the teacher pages.

### Most serious weaknesses
1. **Data-level authorization is the platform's weak point.** Page-level guards work, but inside pages "scoped" (own assignments) and "aggregate" are only partly enforced. The AI engine, global search, the activity feed, the calendar and several detail pages bypass them. Named minors, out-of-scope schools, leadership decisions and staff sick leave reach roles that should not see them.
2. **The AI is a permission bypass.** It answers about schools outside the user's scope, gives leadership briefings to trainers, and gives program data to the Platform Administrator, whose role has no data access. It also offers write actions to roles that cannot perform them in the normal interface. All the while it states that it "uses only what you are allowed to see".
3. **Several control workflows are broken in ways that matter for a real organization:**
   - an employee can approve their own request;
   - an assessment session can be closed with unresolved identity checks;
   - "Paper copy entered" invents a score;
   - a safeguarding concern is discarded rather than recorded;
   - the audit log records AI actions only, although the interface promises that human actions and views are logged.
4. **The same number is calculated differently on different pages** (assessment completion, high risks, Inbox count, percent of target). This undermines trust in leadership dashboards.
5. **The information architecture is close to overloaded for broad roles:**
   - a co-founder has 20 top-level sidebar items and four "overview" surfaces;
   - there are about eight overlapping analytics pages;
   - there are nine task-like record types with no single "my work" model;
   - sub-navigation is duplicated, appearing both in the sidebar and as pill tabs.

### Product maturity
Strong *demonstration* maturity, with honest simulation labels in most places. Low *operational* maturity:

- no backend seam (the code has no defined boundary where a real backend could plug in);
- no automated tests;
- no lint;
- a single 2.28 MB JavaScript bundle;
- hard-coded seed IDs in pages and AI.

This is normal for a prototype at this stage. The priority before any pilot is to **centralize authorization and fix the control workflows**, not to add features.

---

## 2. Architecture and information architecture

### Unified platform
- **Correct and intact:** `App.tsx` mounts one staff layout with one sidebar, one top bar, one AI panel and one global search.
- **Portals and field mode** have their own layouts and share the same data and permissions.
- **No workspace switcher, workspace store or workspace breadcrumbs remain.** The old `/organization` route redirects to `/`.
- **Keep this structure.**

### Navigation structure (`src/config/navigation.ts`)

| Block | Items |
|---|---|
| Top | Overview, Inbox, AI Workspace (with 4 sub-pages) |
| **Learning & Programs** | Learning overview, School Upskilling, Future Builders, Curriculum, Learning Hub, Assessments, Learning analytics |
| **Organization & Management** | Executive, Results & Indicators, Fundraising & Partnerships, Operations & HR, Administration |
| **My work** | Calendar, My requests, Field mode |
| **Shared services** | Knowledge, Safeguarding |

**Strengths:**
- Sections hide when the role has no access to anything in them.
- Per-role sub-menus (`ROLE_CHILDREN`) exist for co-founders and trainers.
- The LMS comes first and is recognisable.

**Weaknesses:**
- Co-founders see 20 top-level items.
- Sub-menus are long: FB 14, Curriculum 12, School Upskilling 11, Operations & HR 10.
- `ROLE_CHILDREN` does not cover scoped roles under School Upskilling or Future Builders, so trainers see Team & assignments, Trainers and Reports, and FB teachers see Admissions, Clients and Internships.
- "Shared services" is internal jargon.
- "Field mode (mobile)" is a device mode, not a destination.
- AI governance pages (Agents & permissions, AI & your data) sit in the daily-use top block.
- Child links are not filtered by access, so "Cases (restricted)" appears to every role.
- Labels are inconsistent: "Overview" is used three ways, three siblings start with "Learning", and the access-denied messages use different names than the menu (UX-17, RP-13, RP-15, ARCH-05).

### Module organization and duplication
- **Overviews:** there are four landing surfaces for co-founders:
  - `/` (customisable dashboard);
  - `/executive` (Executive overview);
  - `/learning` (Learning overview);
  - executive-only overviews behind `/school-upskilling` and `/future-builders`.
- **Performance and analytics:** at least eight overlapping surfaces:
  - `/executive/programs`, `/results`, `/learning/analytics`, `/assessments/analytics`;
  - the School Upskilling and Future Builders reports pages;
  - `/curriculum/outcomes`;
  - the co-founder dashboard widgets.
- **Work items:** nine task-like record types: inbox items, follow-ups, requests (with approval chains), decisions, information requests, organization projects, Future Builders projects, backlog items and meeting follow-ups. Operations "Projects & tasks" is described as the shared task list, but it only lists School Upskilling and Future Builders coaching follow-ups.
- **Same URL, different page:**
  - Co-founders get separate components behind School Upskilling and Future Builders URLs, implemented as a parallel page set: the executive school profile is 31 KB and executive cohorts is 30 KB.
  - Operational lists redirect co-founders to a hard-coded cohort.
  - This was a deliberate earlier design to give co-founders school- and cohort-centred views. It now creates two implementations of the same entity pages.
- **Lesson pages:** the same lesson exists at `/curriculum/lessons/:cur/:key` (design), `/learning/teach/:cur/:key` (teach) and in the teacher and TF portals.
- **Assessment authoring** happens in two places: Assessments › Forms library, and Curriculum › Assessments & rubrics.
- **Agent registries:** there are three that disagree:
  - the seed data's agent policies list 8 agents;
  - the Admin Agent Hub has a static list of 7 with invented costs;
  - the AI engine uses its own agent labels.

### LMS positioning
Clearly identifiable as the first section, which satisfies the mandate. Internally the LMS is fragmented across Curriculum, Learning Hub, Assessments and Learning analytics, with overlapping lesson and analytics pages (ARCH-06). A clearer internal model would be:

1. **Library:** curricula, lessons, resources, assessment forms.
2. **Delivery:** courses, teaching, grading, certificates, announcements.
3. **Assessment administration.**
4. **Insights.**

This can be done without leaving the unified sidebar.

### Complexity and maintainability
- **No data-access layer.** `useData()` returns the whole dataset to 244 call sites, and each page filters for permissions itself. This is the root cause of the inconsistent enforcement (ARCH-01, ARCH-10).
- **Store actions are a usable command seam,** and indicators are derived live (a good single source of truth).
- **Hard-coded seed context in about 25 places:** current cohorts (`fbc-2`, `tfc-2`), the `cur-career` curriculum, academic-year strings, owner `s-hala`, and persona-ID special cases such as `p-fb-teacher` (ARCH-07, ARCH-08).
- **Two dashboard frameworks:** a customisable widget grid for co-founders and fixed panels for everyone else (ARCH-07).
- **Code health:**
  - lines up to 1,064 characters;
  - files named `*Pages2/3/4`;
  - dead code (`AskPages.tsx`, `LessonPlans`, `/ask/*` section entries);
  - no tests, no lint, no route-level code splitting (ARCH-09, QA-20).

---

## 3. Role-by-role assessment

"Landing" is the page at `/`. The matrix in section 4 has item-level detail.

| Role (personas) | Landing and dashboard usefulness | Missing functionality | Main access concerns |
|---|---|---|---|
| **Co-founder** (Rana, Karim) | Customisable dashboard: indicators, decisions, risks, donor deadlines, Learning outcomes widget. Useful. Some figures disagree with other pages (C-24). | None major | Learning Hub shows named FB minors and TFs, and allows grading (C-03); global search finds students by name (C-10); the audit log shows staff AI prompts (C-10); class pages show score bands below 5 learners (C-44). |
| **Upskilling Manager** (Maya) | Program queue: schools below 80% completion, approvals. Useful, but summary figures sit far down the page (C-27). | Follow-ups do not update or escalate (C-11) | Executive, Fundraising and Operations are "own assignments" in name only. She sees all decisions, the full donor pipeline, and **every staff member's leave and sick days** (C-09). She sees individual pupil scores without the pupil-data grant (Assumption, C-45). |
| **SU Project Officer** (Omar) | Visits, records to check, field mode. Good. | Trimmed sub-menu | Opens individual pupil registers at a school outside his scope (C-08). Opens the FB quiz with student names and "End session" (C-08). |
| **Teacher Trainer** (Jad, Nour) | Records to check, missing forms, training register, grading. Relevant. | Trimmed School Upskilling sub-menu; side-by-side duplicate review (C-42) | **No organizational sections in the sidebar, all blocked by URL.** But organizational information leaks through AI (donor obligations, leadership briefing), the activity feed (fundraising moves), the Calendar "Organization" view (decisions, sick leave) and search (all schools) (C-01, C-10). Jad opens Nour's school and its live tracker (C-08). Pupil scores are correctly hidden from trainers. |
| **FB Project Manager** (Tarek) | Admissions, consent, grading, at-risk students. Good. | None major | Same organization-wide Executive, Operations and Fundraising exposure as Maya (C-09). Can manage the School Upskilling pupil tracker (C-08). |
| **FB Project Officer** (Hala) | Absence and consent follow-ups. Good. | Trimmed sub-menu | Can admit or reject applicants (C-29). Opens student records outside her cohort (C-08). Can grade with view-only access (C-03). |
| **FB Teacher / Trainer** (Dana, Sami) | Dana: teaching panel and class insight. Sami: grading and at-risk students. Good. | Pathway scoping; resubmission; overdue handling (C-29) | Can admit or reject applicants; opens a graduated student with guardian details outside scope; can manage the School Upskilling tracker (C-08, C-29). |
| **Curriculum Manager** (Yasmin) | Evidence, adaptation requests, publish-ready versions. Strong. | Multi-reviewer review; correct version states (C-15) | Sees all of Executive and the full donor pipeline (Assumption). Can grade learner work (C-03). |
| **Operations & HR** (Ziad) | Request approvals, expense anomaly. Good. | General task creation; assignee picker (C-17, C-19) | Holds "scoped" Assessments access for no stated reason: he can end sessions and see FB minors' names (C-08). Sees the full audit log (C-10). Learning overview is low value for him. |
| **Fundraising** (Joelle) | Obligations, eligibility, aggregated outcomes. Good. | Saved donor report drafts; a real M&E verification step (C-40) | "Scoped" Assessments lets her manage and end pupil sessions (C-08). Class score bands below 5 (C-44). |
| **M&E** (Mira) | Indicator verification. Good. | Report verification task (C-40) | Learning Hub names learners and allows grading (C-03). The Responses page shows 654 individual pupil scores, by roster code, across the organization (Assumption, C-45). |
| **Platform Administrator** (Elie) | Configuration tiles. Fine, but the activity feed shows program data, contradicting "Admins configure; they don't see data" (C-10). | **Real user and role management** (Admin is read-only); cannot pause agents (C-18) | AI returns FB at-risk attendance and offers "Create check-in tasks" (C-01). `/learning` opens by URL (C-35). |
| **Safeguarding Lead** (Nadine) | Case tiles. Good. | **A working case lifecycle** (C-04); case-linked access to the student or school context | Operations "view" exposes leave, sick days, onboarding and recruitment (Assumption, C-09). |
| **Class teacher** (Salma, portal) | Today, classes, lessons, record delivery, Arabic. Good and calm. | Arabic coverage (C-25); labelled assessment counts (C-36) | Can reconcile and close assessment sessions and sees individual scores (Assumption, C-36). No "Report a concern" (C-37). |
| **Teaching Fellow** (Layla deployed, Rami in training) | Training, certificate, deployment. Correct own-class scoping. | Menu that adapts to training stage (C-37); Arabic beyond one page (C-25) | Correct. |
| **FB student** (Jana, portal) | Own learning, assignments, the interactive lesson with resume. Good. | Only one interactive lesson; other lessons are self-reported "mark complete" | Correct: own record only. **The lesson overflows the screen on phones** (C-22). |
| **Partners** (client, host, donor) | Role-specific portal home. | — | Routes are not gated by partner type: clients and hosts see the donor report archive. The host indicators page crashes (C-30). |

---

## 4. Role–Navigation Access Matrix

The complete matrix, with every staff role and every sidebar item including notable sub-pages, plus the portal roles, is in **Appendix A**.

**How it was built.** "Current visibility" was read from the live sidebar in the browser for each persona. "Page access" was tested by typing each URL directly.

**Lead review:**
- **Coverage is complete:** all 11 staff role types (16 personas) and 7 portal personas are included.
- **Visibility and authorization are consistent at the *area* level for every role.**
- **The mismatches are at the *data* level** and in child links that are not filtered.

### Permission risks found by the matrix
1. **Learning Hub ignores aggregate and view levels:** co-founders, M&E, Project Officers and the Curriculum Manager see named learners and can grade (RP-01, RP-02).
2. **Detail pages ignore scope:** schools, classes, students and the assessment tracker detail (RP-03, RP-04).
3. **"Scoped" (own assignments) is not implemented for program managers** in Executive, Operations and Fundraising (RP-07).
4. **Areas granted with no stated reason:** "scoped" Assessments for Operations & HR and Fundraising (RP-06); Operations "view" for the Safeguarding Lead (RP-08, Assumption); Administration "view" for co-founders, which includes the audit log (RP-09).
5. **Child links not filtered by access:** "Cases (restricted)" is shown to everyone (RP-15).
6. **Shared tools that are not scoped:** AI, global search, the activity feed, the calendar's Organization view and the Knowledge document list (RP-05, RP-10, RP-11, RP-12, RP-18).
7. **Partner routes are not gated by partner type** (RP-16).
8. **`/learning` has no page guard** (RP-17).

**A note on defaults.** Areas a role's row does not mention default to the everyone-defaults: Overview, Inbox, Calendar, Requests and AI at full access, Safeguarding reporting at full, Knowledge at view. That is intentional for shared services. But it means **AI access is granted to every role, including the Platform Administrator**, without a decision about what that role's AI may read (RP-21, ARCH-10).

---

## 5. UI/UX assessment

### General consistency
- **Strong:**
  - one page wrapper;
  - consistent cards, badges and status pills;
  - clear, honest copy about AI and privacy;
  - calm portals.
- **Weak:**
  - about 20 arbitrary font sizes, with heavy use of 10–12 px text;
  - three different dashboard headers;
  - inconsistent progress-bar colour meanings (UX-20, UX-21).

### Page-specific issues

| ID | Issue | Pages | Priority | Effort |
|---|---|---|---|---|
| UX-01 | Scroll position carries over when moving between pages; users land mid-page | All staff pages | High | S |
| UX-02 | A section's own overview page is never highlighted in the sidebar or the pills (a path-matching bug in `findNav`) | /school-upskilling, /executive, /fundraising, /safeguarding and others | High | S |
| UX-03 | Section sub-navigation shown twice (sidebar sub-menu plus pill bar); the pills overflow | All sections with sub-pages | High | S |
| UX-04 | Lifecycle stage names and stat-tile captions cut off ("De…", "14 schools & c…") | /learning, dashboards, co-founder widget | High | S |
| UX-05 / UX-06 | Same measure counted differently; indicator cards hard to read ("94.1% of 85%", "On track · 100%") | Co-founder dashboard, /results, /inbox | High | S |
| UX-07 / UX-08 | Dashboards repeat facts; the role's own panel is pushed about 1,500 px down; section overviews put details before the summary | `/` for all non-co-founder roles; /school-upskilling | Medium | M |
| UX-09 | Chart axis labels collide; bar labels cut off; a trend chart with only 2 points | /results | Medium | S |
| UX-11 | "Report a concern" is one text box: no urgency guidance, structure or reference number | /safeguarding | Medium | M |
| UX-12 | AI Workspace autofocus scrolls past the page header | /ai | Medium | S |
| UX-13 | "Due In 3 days"; past dates read "Due 2 days ago" instead of "Overdue" | Student portal, Inbox widget | Medium | S |
| UX-15 | Teacher Today shows a period time under "No class today"; assessment counts are bare icons | /teacher | Medium | S |
| UX-16 | Three or four overlapping "what needs me" indicators (sidebar Inbox, top-bar Inbox, bell, dashboard card) | Shell | Medium | S |
| UX-17 | Too many "Overview" and "Learning …" labels; names in the menu and the access-denied messages disagree | Sidebar, access-denied messages | Medium | S |
| UX-18 | The admin dashboard says "Admins don't see data" next to an activity feed full of program data | `/` (admin) | Medium | S |
| UX-19 | Faded lifecycle stages fall below WCAG contrast and look disabled | /learning, dashboards | Medium | S |
| UX-22–26 | Sticky-sidebar gap; access chip shown only on hover; truncated "Fundraising & Partne…"; search has no empty-state suggestions; toasts auto-dismiss after 4.2 s; greeting is always "Good morning" | Shell | Low | S |

**Lead note on UX-04.** The cut-off labels on `/learning` were introduced in the previous implementation round. The lifecycle labels were truncated to prevent overflow at eight columns. It should be fixed by moving to two rows of four on `/learning` as well, which the compact version already does.

### Confusing or overloaded screens
- The co-founder dashboard: dense indicator cards and a widget grid with uneven gaps.
- `/school-upskilling`: 13 school cards before the summary.
- `/results`: overlapping charts.
- Non-co-founder role dashboards: attention list, lifecycle, AI cards, role panel, requests and activity, all stacked.

---

## 6. Workflow and business logic assessment

### End-to-end journeys

| # | Journey | Works | Breaks or missing |
|---|---|---|---|
| 1 | Curriculum Manager creates, reviews and publishes | AI draft; send for review; PM approves; publish updates the course; improvement loop | Older version stays "published"; the adoption ("where used") record is not updated; the publish dialog for School Upskilling material wrongly says "TF cohort pinned, learners notified"; the other reviewer's task stays open; the improvement loop creates an *approved* version without review, copied from the latest version, which may be a draft (C-15) |
| 2 | School teacher prepares, delivers and records feedback | Lesson kit, adaptations, class-level delivery record, trainer notified, stored in English when the teacher works in Arabic | Free-text note is not screened for pupil names; no edit or undo; duplicate recordings possible; not linked to that day's attendance register (C-36) |
| 3 | Teacher Trainer verifies submissions and identity | Expected, verified and missing counts; closest-match identity fix; set aside duplicate; resubmission follow-up; AI refuses to show scores | "Expected" is not derived from the attendance register; the Tracker and Administration pages reconcile differently; a session can be closed with open checks; wrong matches cannot be undone; actions remain on closed sessions (C-06, C-11, C-42) |
| 4 | Upskilling Manager monitors and follows up | Lowest completion first; "Coordinate follow-up" creates a follow-up and an Inbox task for the right trainer | Completion % differs from Results; follow-ups never close when records arrive; no escalation (C-11) |
| 5 | FB Teacher manages activities and progress | Rubric grading; student notified; class insight with small-group hiding | Grading Inbox item never closed; every FB trainer is notified of every submission; queue not scoped by pathway; scores always shown out of 100; no resubmission (C-29) |
| 6 | FB student completes an activity | Interactive lesson saves and resumes; completion notifies the teacher | Only one interactive lesson; others are self-reported "mark complete"; the lesson overflows on phones (C-22) |
| 7 | Co-founder reviews insights | Live vs illustrative indicators labelled; aggregated learning; decisions update linked records | Figures disagree across pages (C-24); named minors in Learning Hub (C-03); some home text is hard-coded |
| 8 | Employee submits a request; manager reviews | Approval chain shown on the form; approvals in Inbox and Requests; requester history | **Self-approval** (C-05); leave not linked to the leave register (C-14); a purchase with no amount skips co-founder approval (C-16); fulfilment hard-wired to one assignee and always a laptop (C-17); "requester notified" is false for some personas (C-13) |
| 9 | Manager assigns and tracks work | Meeting follow-ups, "Ask owner" information requests, risk owners | **No general "create task"**; "Projects & tasks" is a read-only list of coaching follow-ups; organization projects and milestones cannot be created or edited (C-19) |

### Broken or incomplete processes
- **Safeguarding (C-04):** the concern text is thrown away. No case record is created, and the Cases page is read-only. The UI promises follow-up within one working day.
- **Audit (C-12):** only the AI writes to the audit log. "Every view is logged" is not implemented. Several actions are logged under a hard-coded person's name: "Omar Haddad" for any observation, "Maya Saleh" for certification, "Joelle Matar" for donor report submission.
- **Donor reporting (C-40):** the draft is kept only on screen. "Verify figures (M&E)" just shows a toast. The submitted content is not stored. A separate executive report lifecycle exists in parallel for the same grant.
- **Field observations (WF-16, QA-17):**
  - Two entry points implement different logic: field mode notifies the PM, the visits dialog does not.
  - Data captured offline appears at head office before it syncs.
  - Form tasks are closed by matching the school's first word in Inbox titles.
- **Attendance corrections (WF-17):** approving one correction closes every open correction task for that role.

### Data relationship issues
- **Assessment completion:** one KPI with three formulas. Results counts submitted ÷ roster; Administration counts verified ÷ expected; the Tracker counts submitted ÷ entries. **Every school's figure differs between pages** (WF-02).
- **Course vs adoption:** the course and the adoption record point to different versions after a publish (WF-09).
- **Leave:** requests are not linked to leave records or the calendar (WF-06, QA-01).
- **Inbox links by title text:** Inbox items are linked to records by matching title text instead of by ID (QA-22).
- **Identifiers and names:**
  - request IDs are derived from the list length (WF-25, QA-23);
  - the requester's persona is found from a hard-coded list (QA-07);
  - School filter options are hard-coded names (QA-24).

### Assumptions requiring validation (not CodeBrave requirements)
See section 12. The most important:
- who approves curriculum versions;
- whether running schools and cohorts move to a new version;
- whether "expected" pupils come from the attendance register;
- who may close a pupil assessment session;
- reporting lines and spending thresholds for approvals;
- what the safeguarding intake must capture.

**Domain-rule checks:**
- **No School Upskilling homework or student-assignment workflow was found.** The teacher kit explicitly says "no homework".
- `/assessments/assignments` lets staff schedule any form for any pupil class on any date, and creates no expected list. It is named "Assignments", which could be confused with homework (WF-18, Assumption).

---

## 7. Functional QA

### Working (verified)
- **Typecheck and build:** pass. Typecheck has no errors; the build has one bundle-size warning. There is no lint script.
- **Routing:**
  - 176 routes; every sidebar link and sub-page resolves.
  - More than 100 staff routes loaded without crashes or console errors.
  - Bad record IDs show a "not found" page.
- **Field mode:** offline observation → queue → survives reload → sync → follow-up, Inbox item and PM notification.
- **Approvals:**
  - an Inbox approval (with confirmation) updates the request;
  - an executive decision updates its linked request;
  - the Demo Center "request" scenario works end to end, including asset allocation.
- **Demo Center:** all 60 scenario steps load for their personas.
- **Student lesson:** auto-save and resume after reload work.
- **Forms and search:** request forms block submission while required fields are empty; Ctrl+K search filters by permission.

### Broken or incomplete

| ID | Finding | Confidence |
|---|---|---|
| QA-01 / WF-06 | Approving leave does not update the leave register | Confirmed |
| QA-02 / WF-07 | Safeguarding report discarded | Code-confirmed |
| QA-04 | The admin's only Inbox task links to `/admin/users`, which does not exist, so it opens the "Scaffolded in Phase A" placeholder | Confirmed |
| QA-05 | A purchase request with no amount skips co-founder approval | Confirmed |
| QA-06 | A leave request "10 Dec → 1 Dec" is accepted; no minimum on numbers | Confirmed |
| QA-12 | "Mark done" on an approval item closes it without a decision; the request is stuck | Confirmed |
| QA-15 / QA-16 | Unknown sub-paths show "Scaffolded in Phase A" instead of "Page not found"; some detail routes ignore a bad parameter | Confirmed |
| QA-18 | One Demo Center check is already satisfied by seed data; the "Eleven walkthroughs" copy is wrong (there are 14) | Confirmed |
| QA-21 | No error boundary: a runtime error would show the router's developer error screen | Suspected |
| RP-16 | Host `/partner/indicators` crashes with a TypeError | Confirmed |
| ARCH-11 | `/operations/workload` is guarded as "executive", so the Ops sub-page dead-ends for roles with Ops but not Executive access | Code-confirmed |

### Simulated vs real, and whether the UI labels it honestly

| Capability | Reality | Labelled honestly? |
|---|---|---|
| Backend and persistence | In-browser store in sessionStorage, **one copy per browser tab** | Partly: the "simulated backend" label is shown, but per-tab state is not explained (QA-19) |
| AI | Rule-based scripts; actions only after confirmation | Yes ("Simulated AI") |
| Offline sync, Meet links | Simulated | Yes |
| Kobo import, device activity | Invented records and random activity | Yes, in context |
| Audit log | AI actions only | **No** (C-12) |
| Attendance policy "Save" | Toast only, values reset | **No** (QA-09) |
| "Verify figures (M&E)" | Toast only | **No** (QA-10) |
| Safeguarding report | Generic notification; text lost | **No** (C-04) |
| Request assignment "assignee received a task" | No task created | **No** (QA-11, WF-08) |
| "Attendance sheet was corrected", "reminders scheduled", "immutable snapshot" | Not implemented | **No** (WF-04, WF-09, WF-18) |

### Important testing limitations
- **Browser instability:** the shared browser restarted twice, so testing was targeted rather than exhaustive.
- **Not exercised hands-on in the browser** (read in code only):
  - Calendar create and edit;
  - Knowledge editing;
  - executive risks and meetings forms;
  - FB admissions and consent;
  - TF and partner portal actions;
  - curriculum review and publish (except Agent 3's checks).
- **Demo Center:** only 1 of 14 scenarios was run end to end.

---

## 8. Accessibility and responsive design

**Verdict: partial, approaching WCAG 2.2 AA; does not yet conform.**
- Lighthouse scores: 88 on the co-founder home (desktop) and 89 on field mode (mobile).
- No screen reader (NVDA or VoiceOver) was used. Screen-reader findings come from the accessibility tree, ARIA attributes and Lighthouse.

| ID | Finding | WCAG | Priority | Effort |
|---|---|---|---|---|
| A11Y-01 | **The interactive lesson overflows at phone width** (624 px content in a 375 px viewport). The lesson grid has no single-column template below the large breakpoint | 1.4.10 | Critical | S |
| A11Y-02 | The `text-subtle` colour (#8a94a3) is used 146 times at 2.8–3.1:1 contrast. It causes 40 of the 45 Lighthouse contrast failures | 1.4.3 | High | S (token) |
| A11Y-03 | Sidebar group labels and footer text are 3.2–3.7:1 on the dark sidebar | 1.4.3 | High | S |
| A11Y-04 | Focus is lost (it goes to the top of the page) after closing Global Search or the Ask AI panel | 2.4.3 | High | S |
| A11Y-05 | The mobile navigation drawer is not a dialog: Escape does not close it, focus does not move into it or stay trapped, and there is no close button | 2.1.1, 4.1.2 | High | S–M |
| A11Y-06 | No skip link; 28 tab stops before the main content | 2.4.1 | High | S |
| A11Y-07 | Dashboard edit mode leaves 54 hidden controls reachable with Tab | 4.1.2 | High | S |
| A11Y-08 / 09 / 10 | Arabic is incomplete: the teacher assessments page is mostly English; the TF portal is an English page with an Arabic island; dates are always en-GB; mixed English/Arabic text reorders incorrectly | 3.1.2 | High | M–L |
| A11Y-11 | Lesson ordering and progress feedback shown by colour only; no announcements | 1.4.1, 4.1.3 | Medium | S |
| A11Y-12 | The curriculum backlog Kanban board can only be changed by dragging | 2.5.7 | Medium | M |
| A11Y-13 | Weak or removed focus indicators on search inputs, menu items and form inputs | 2.4.7 | Medium | S |
| A11Y-14 | Prototype-bar buttons have no accessible names on mobile | 4.1.2 | Medium | S |
| A11Y-15 / 16 | Global search has no combobox semantics or arrow-key navigation; clickable table rows work by mouse only; no sort state exposed | 2.1.1, 1.3.1 | Medium | M |
| A11Y-17–23 | Heading levels skip and the lesson page has no main heading; unnamed progress bars; repeated "Evidence →" links; register radios lack arrow-key support; program badge colours below 4.5:1; no reduced-motion support | various | Low–Medium | S |
| A11Y-19 | `/fundraising` and `/curriculum` overflow at 320–375 px (stat tile missing `min-w-0`) | 1.4.10 | Medium | S |

**Done well:**
- accessible dialog and menu components;
- 85 accessible labels on buttons and links;
- page landmarks and current-page markers;
- toast announcements;
- keyboard alternatives to drag-and-drop;
- radio semantics in the teacher register;
- logical (direction-aware) spacing in RTL;
- an Arabic font.

---

## 9. AI experience assessment

### Useful and well designed
- **One engine for every surface:** a single `respond()` serves the AI Workspace, the side panel, inline AI and contextual menus.
- **Answers are structured:** sources, "How I got this", and follow-up suggestions.
- **The Discover page is grounded and specific.** For example, it relates observation quality to learning gain and shows its source.
- **Human approval is kept:**
  - proposed actions are two-phase;
  - drafts say "nothing is sent automatically";
  - AI cannot publish curriculum;
  - the student assistant gives hints, not answers.
- **No autonomous decisions** were found affecting students, staff, safeguarding or budgets. Autonomy level 4 is limited to reminders and indicator refreshes.
- **Simulation is labelled everywhere.**

### Problems (browser-tested by Agents 2 and 6)

| ID | Finding | Priority | Effort |
|---|---|---|---|
| AI-01 / RP-05 | **AI does not apply area access or scope.** Examples: Jad got a full summary of Stonebridge, a school outside his scope. The Admin got FB at-risk attendance, TF certification blockers and mentorship data. Nadine got TF certification blockers. The lead reviewer confirmed in code that the school summary handler has no scope check, and `suScope` returns all schools for any role other than trainer, PO, teacher or TF. | Critical | M |
| AI-03 | "Brief me" / "What changed" returns leadership decisions ("waiting for you") and donor obligations to any role | High | S |
| AI-02 | Confirming a proposed action runs it with no permission check. A trainer was offered "Apply checklist to the opportunity" (a fundraising write); check-in tasks are hard-coded to one owner | High | S–M |
| AI-04 | Pausing an agent does not stop the chat engine; three agent registries disagree | High | M |
| AI-05 | Intent and governance rely on substring matching. "I need a summary of the board meeting" became a laptop request. "Show the scores of each pupil" (co-founder) got no permission notice, while "List the pupils" was refused | Medium | M |
| AI-06 | "How I got this" always says "only records you are allowed to see were used"; the school summary claims pupil data was not used while listing "pupil-data"; refusals are audited under the wrong data class | Medium | S |
| AI-07 | No structured page context: the global Ask AI passes nothing, contextual menus pass a free-text label, and schools are matched by their first word | Medium | S–M |
| AI-08 | About 8 AI surfaces and 4 names for the assistant ("AI Workspace", "AI assistant", "Ask CodeBrave", "Ask AI"); inline AI drops sources and actions; duplicate entry points on Home | Medium | S |

**Verdict.** Keep the interaction model. Before any pilot, put a **policy check in front of every AI handler and every proposed action**, sharing one permission and scope resolver with pages and search. Make the explanations and audit entries reflect the check that was actually applied.

---

## 10. Prioritized improvement roadmap

### Consolidated findings register
**P:** priority (Crit = Critical, High, Med = Medium, Low). **E:** effort (S = small, M = medium, L = large).

| C-ID | Finding | Sources | Roles | Type | P | E |
|---|---|---|---|---|---|---|
| C-01 | AI bypasses area access and scope; briefings leak leadership and financial data | AI-01, AI-03, RP-05 | All | Permission/security | **Crit** | M |
| C-02 | AI proposed actions are not permission-checked on confirm | AI-02 | All | Permission/security | High | S–M |
| C-03 | Learning Hub ignores aggregate and view access, and program scope: named minors are shown and view roles can grade | RP-01, RP-02 | exec, me, su_po, fb_po, curriculum, SU staff | Permission/security | **Crit** | M |
| C-04 | Safeguarding concern discarded; no case record or lifecycle; thin intake form | WF-07, QA-02, UX-11 | All; Safeguarding Lead | Defect / Workflow | **Crit** | M |
| C-05 | Approvals routed by role rather than reporting line, so self-approval is possible | WF-01 | All staff | Defect | **Crit** | M |
| C-06 | Assessment session can be closed with open identity checks and missing forms | WF-05 | Trainer, teacher | Defect | **Crit** | S |
| C-07 | "Paper copy entered" or a retry invents a score that feeds annual results | WF-13 | Trainer, teacher | Defect (data integrity) | High | S |
| C-08 | Record-level scope not enforced on detail pages or the tracker detail; Ops and Fundraising hold "scoped" Assessments | RP-03, RP-04, RP-06 | su_po, su_trainer, fb_*, ops, fundraising | Permission/security | High | M |
| C-09 | Program managers' "scoped" Executive, Operations and Fundraising show the whole organization, including all staff leave and sick days; Safeguarding Lead has Ops view | RP-07, RP-08 | su_pm, fb_pm, safeguarding | Permission/security (RP-08 Assumption) | High | M |
| C-10 | Shared tools not scoped: activity feed, Calendar "Organization" (sick leave), global search (minors, all schools), Knowledge document titles, audit log visible to exec and Ops | RP-09–12, RP-18, QA-13, UX-18 | All | Permission/security | High | S each |
| C-11 | Assessment completion and reconciliation inconsistent: 3 formulas; "expected" not taken from the register; Tracker vs Administration differ; follow-ups never close | WF-02–04 | PM, trainer, exec, M&E | Defect | High | M |
| C-12 | Audit log records only AI actions while the UI claims logging; hard-coded actor names | WF-15, QA-03, QA-08 | Admin, safeguarding, all | Defect | High | M |
| C-13 | Success messages over-claim ("requester notified", "assignee received a task", "Verify figures", "Save policies", "sheet corrected", "reminders scheduled") | QA-07, QA-09–11, WF-04, WF-08, WF-18 | Various | Defect / honesty | High | S |
| C-14 | Leave requests not linked to the leave register or calendar | WF-06, QA-01 | Employees, HR | Defect | High | S |
| C-15 | Curriculum versioning: several "published" versions; adoptions not updated; wrong School Upskilling publish dialog; reviewer task left open; improvement loop bypasses review | WF-09, WF-11, WF-12, WF-23 | Curriculum, PMs, trainers | Defect / Workflow | High | M |
| C-16 | Purchase with no amount skips co-founder approval; date and number validation missing | QA-05, QA-06 | All staff | Defect | High | S |
| C-17 | Request fulfilment hard-wired (one assignee, always a laptop); only Ops can assign | WF-08, QA-11 | Ops, owners | Workflow | Med | M |
| C-18 | AI agent governance not connected (pause ignored by chat; 3 registries); admin cannot pause agents | AI-04, RP-23 | exec, admin | Defect / Architecture | High | M |
| C-19 | Work-item fragmentation (9 types); no general task creation; "Projects & tasks" mislabelled | ARCH-04, WF-10 | Managers | Architecture | High | L |
| C-20 | No data-access or policy layer (root cause of C-01, C-03, C-08, C-10); access model granularity | ARCH-01, ARCH-10, RP-21 | — | Architecture | High | L |
| C-21 | Navigation behaviour: scroll not reset; section overview not highlighted; duplicated sub-navigation; child links not filtered by access; sub-menus not trimmed for scoped roles | UX-01–03, UX-10, RP-13, RP-15 | All | Defect / Usability | High | S |
| C-22 | Flagship lesson overflows at phone width; other pages overflow at 320–375 px | A11Y-01, A11Y-19 | Student, all on mobile | Responsive defect | **Crit** (lesson) | S |
| C-23 | Systemic accessibility: subtle-text contrast, sidebar contrast, focus loss, mobile drawer, skip link, hidden-but-focusable controls | A11Y-02–07 | All | Accessibility | High | S–M |
| C-24 | Numbers disagree (risks, Inbox, % of target) and KPI cards are hard to read; cut-off lifecycle labels; chart label collisions | UX-04–06, UX-09 | exec, M&E, learning roles | Defect / Usability | High | S |
| C-25 | Arabic only partially delivered (teacher assessments and help pages, TF portal, dates, mixed-direction text) | UX-14, A11Y-08–10, ARCH-12 | Teacher, TF | Usability / Accessibility | High | M–L |
| C-26 | Overlapping overview and analytics surfaces; same URL renders a different page for co-founders; duplicate lesson pages and assessment authoring | ARCH-02, ARCH-03, ARCH-06, UX-17 | exec, PMs, curriculum | Architecture | Med | M–L |
| C-27 | Dashboards repetitive; summaries buried; two dashboard frameworks; persona-ID special cases | UX-07, UX-08, ARCH-07 | All | Usability / Architecture | Med | M |
| C-28 | AI reliability and clarity: phrase-matching misfires, inaccurate explanations, no structured context, redundant surfaces and names | AI-05–08 | All | Defect / Usability | Med | S–M |
| C-29 | FB workflow gaps: grading tasks not closed, all trainers notified, no resubmission, admissions decisions not limited to the FB Project Manager, consent all-or-nothing | WF-20, WF-21, RP-14 | FB roles | Workflow / Permission | High (RP-14) / Med | S |
| C-30 | Partner routes not gated by partner type; host indicators page crashes | RP-16 | Partners | Permission / Defect | Med | S |
| C-31 | Admin Inbox task links to a missing route; "Scaffolded in Phase A" placeholder shown for unknown paths; bad parameters ignored | QA-04, QA-15, QA-16 | Admin, all | Defect | Med | S |
| C-32 | "Mark done" closes approvals without a decision; overlapping Inbox, bell and dashboard indicators | QA-12, UX-16 | All | Usability | Med | S |
| C-33 | Engineering health: no tests or lint; 2.28 MB single bundle; no error boundary; dead code; hard-coded seed IDs and academic years | ARCH-08, ARCH-09, QA-20, QA-21 | — | Architecture | Med | M |
| C-34 | Demo state is per browser tab (new tab = fresh data), not explained | QA-19 | Demo users | Usability | Med | S |
| C-35 | `/learning` unguarded; `/operations/workload` guarded with the wrong area | RP-17, ARCH-11 | admin, safeguarding, ops-only roles | Defect | Low | S |
| C-36 | Teacher portal: class teacher can close sessions and see scores (Assumption); delivery note not screened for names; "No class today" next to a time; assessment counts not labelled | WF-14, UX-15, WF journey 2 | Class teacher | Assumption / Usability | Med | S |
| C-37 | No "Report a concern" in any portal; TF menu not adapted to training stage | RP-22, RP-24 | Portal users | Enhancement | Med | S |
| C-38 | Other accessibility (colour-only lesson feedback, drag-only board, focus styles, search combobox, clickable rows, headings, progress names, badge contrast, reduced motion) | A11Y-11–18, A11Y-20–23 | All | Accessibility | Med–Low | S–M |
| C-39 | Minor UX (due-date wording, toasts, greeting, sidebar affordances, search empty state, type scale, colour meaning) | UX-13, UX-20–26 | All | Usability / Preference | Low | S |
| C-40 | Donor report drafts not saved; M&E verification is a toast; report lifecycle duplicated | WF-19, QA-10 | Fundraising, M&E, exec | Workflow | Med | M |
| C-41 | `/assessments/assignments` allows ad-hoc pupil assessments with no expected list (could be read as homework) | WF-18 | Trainer, PM | Assumption | Med | S |
| C-42 | Duplicates and wrong identity matches cannot be compared or undone; actions remain after close | WF-22 | Trainer | Workflow | Med | M |
| C-43 | Co-founders see named TF observation scores on school pages | WF-27 | exec | Assumption | Low | S |
| C-44 | Small-group suppression missing in the class learning profile (band counts below 5) | RP-20 | exec, fundraising | Permission | Low | S |
| C-45 | Rules for individual pupil results are inconsistent (PM without grant; M&E sees 654 rows; Responses not scoped) | RP-19 | su_pm, me, su_po | Assumption | Med | S |
| C-46 | Field observations: two entry points with different logic; offline data visible before sync; title-matching task closure | WF-16, QA-17, QA-22 | PO, PM | Defect | Med | S |
| C-47 | Attendance correction approval closes unrelated correction tasks and overrides the reason | WF-17 | PM, PO | Defect | Med | S |

### Suggested order

**Phase 0: immediate guard-rails (Small, mostly independent)**
- **AI:** gate every AI handler and proposed action with `access()` plus a scope check, as a stop-gap before C-20 (C-01, C-02).
- **Learning Hub:** aggregate rendering and read-only grading for view and aggregate roles; filter by program (C-03).
- **Approvals:** block requester = approver and route by `managerId` (C-05).
- **Assessment sessions:** block closing while checks or missing forms are open (C-06); remove invented scores (C-07).
- **Safeguarding:** persist the concern as a restricted case (C-04, minimal version).
- **Access matrix:** remove "scoped" Assessments for Ops and Fundraising; filter child links; trim sub-menus for scoped roles (C-08 partial, C-21).
- **Responsive and accessibility quick wins:** the lesson's single-column grid; the subtle-text colour token; skip link; focus return; scroll reset; highlighting the section overview (C-22, C-23, C-21).
- **Messages:** correct the over-claiming success messages, or implement the claim (C-13).

**Phase 1: consistency and honesty (Small–Medium)**
- One completion metric and one reconciliation service (C-11).
- One high-risk rule and one Inbox count (C-24).
- Leave ↔ leave register (C-14).
- Curriculum version states and adoption updates (C-15).
- Real audit writes from every state-changing action (C-12).
- Request validation and the purchase amount (C-16).
- Scoping for shared tools: activity feed, calendar, search, Knowledge, audit log (C-10).
- Partner route gating and the crash (C-30).
- Not-found pages and an error boundary (C-31, C-33 partial).

**Phase 2: structural (Medium–Large)**
- **C-20, a data-access and policy layer:** scoped queries and a single scope resolver, shared by pages, search and AI. *Dependencies:* it makes C-01, C-03, C-08 and C-10 durable rather than patched, and it is the backend seam.
- **C-19:** one work-item and approval service feeding the Inbox.
- **C-18:** one agent registry honoured by the engine.
- **C-26 / C-27:**
  - consolidate overviews and analytics;
  - one entity page per school or cohort with role-adaptive sections;
  - one canonical lesson page;
  - one dashboard framework with role default layouts.
- **C-25:** an Arabic scope decision and an i18n library if Arabic extends beyond the teacher portal.

**Phase 3: longer-term opportunities**
- Configuration for the academic year and active cohorts.
- An activity timeline per school, cohort, TF or student.
- Real integrations: Sheets/Kobo imports, Google Calendar.
- Notification preferences and digests.
- Automated permission tests (persona × route × AI prompt).
- Code splitting and lint.
- A test suite for store actions and `respond()`.

**Dependencies to note:**
- The Phase 0 AI and Learning Hub fixes should be written so they can later move into C-20.
- C-11 depends on confirming where "expected" pupils come from.
- C-05 and C-17 depend on confirming reporting lines.
- C-04's full form depends on the safeguarding intake policy.

---

## 11. Assessment coverage and limitations

### Inspected
- **Code:**
  - all route files and the shell;
  - the access, navigation and persona configuration;
  - every store action module;
  - the AI engine and scripts;
  - the seed data relevant to each workflow;
  - most pages in every module.
- **Browser:**
  - the sidebar for all 16 staff personas, and sub-menus for 12 roles;
  - about 21 restricted URLs per staff role;
  - dashboards for all staff roles;
  - more than 100 routes loaded as co-founder, admin and Upskilling Manager;
  - AI probes as Jad, Elie, Rana and Nadine;
  - portal personas against staff and cross-portal URLs;
  - field offline → sync;
  - the request approval scenario;
  - leave approval;
  - session close with open checks;
  - curriculum publish (version and adoption);
  - the student lesson resume;
  - the teacher portal in English and Arabic;
  - the TF portal in Arabic;
  - a responsive sweep at 375 and 320 px;
  - Lighthouse on 2 pages.

### Tested end to end
Field observation, the request approval chain, leave approval, an executive decision, curriculum publish, session close, the student lesson resume, and a self-approval reproduction.

### Not verified
- **Not exercised in the browser:**
  - Calendar create and edit;
  - Knowledge editing;
  - executive risks and meetings forms;
  - FB admissions and consent;
  - TF certification UI;
  - internships;
  - partner portal actions.
- **Accessibility tooling not used:** a real screen reader; 200%/400% zoom; forced colours; tablet layouts.
- **Demo Center:** 13 of the 14 scenarios were not run end to end.
- **AI:** the notification popover content per role; the AI in assessment administration and on lesson pages (code only).
- **Performance:** nothing beyond bundle size.
- **Production:** there is no backend, so server-side enforcement could not be assessed. Every permission finding describes the intended design shown by the prototype.

### Areas requiring CodeBrave feedback
See the questions in section 12.

---

## 12. Discussion brief for ChatGPT

### The 15 most important findings
1. **AI bypasses permissions (C-01, C-02).** It answers about out-of-scope schools, gives leadership briefings to trainers, gives program data to the Platform Administrator, and offers write actions the role cannot perform. It claims to use "only what you are allowed to see".
2. **Learning Hub exposes named minors to aggregate-only roles** (co-founders, M&E) and lets view-only roles grade (C-03).
3. **The safeguarding concern is discarded,** with no case record (C-04).
4. **Self-approval is possible,** because approvals route by role, not reporting line (C-05).
5. **Assessment sessions can be closed with unresolved identity checks,** and "paper copy" invents scores, which then feed annual results (C-06, C-07).
6. **Record-level scope is not enforced:** trainers and Project Officers open other schools; FB teachers open other cohorts; Ops can end FB sessions (C-08).
7. **Program managers see organization-wide HR leave and sick days,** decisions and the donor pipeline through "scoped" access that is not implemented (C-09).
8. **Shared tools leak organizational information** to roles without access: the activity feed, the Calendar "Organization" view (sick leave), search (minors) and the audit log. This is how Teacher Trainers still see organizational information despite a correct sidebar (C-10).
9. **Assessment completion has three formulas** and every school's figure differs between pages; "expected" pupils are not taken from the attendance register (C-11).
10. **The audit log records only AI actions,** while the UI promises that views and actions are logged (C-12). Several success messages claim outcomes that do not happen (C-13).
11. **There is no data-access or policy layer.** Each page, search and the AI each implement permissions separately. This is the root cause of findings 1, 2, 6, 7 and 8, and the main obstacle to a backend (C-20).
12. **Curriculum versioning is inconsistent:** several "published" versions, adoptions not updated, and an improvement loop that bypasses review (C-15).
13. **The work model is fragmented:** nine task-like record types and no general "create task" (C-19).
14. **The flagship interactive lesson breaks on phones,** and systemic contrast and keyboard issues block WCAG AA (C-22, C-23).
15. **The information architecture is overloaded for broad roles:** 20 sidebar items, four overviews, eight analytics surfaces and duplicated sub-navigation (C-21, C-26).

### Recommendations that deserve discussion
- **Phase 0 patches vs going straight to a policy layer:** a quick `access()` check in AI handlers and Learning Hub, or building the policy layer (C-20) first.
- **Whether the AI should be allowed to answer cross-area questions at all** for roles with narrow access, or always narrow to the role's own data.
- **One work-item model** (tasks, follow-ups, requests, decisions, information requests) with the Inbox as its personal view.
- **One completion metric** and a single reconciliation service for pupil assessments.
- **Whether non-co-founder dashboards should become customisable** using the co-founder widget framework.

### Potentially controversial architectural decisions
- **Retire the "same URL, different page for co-founders" pattern** in favour of one role-adaptive entity page per school and cohort. It was a deliberate earlier design; Agent 6 recommends removing it.
- **Remove "Learning overview" and "Executive overview" as separate sidebar items.** The Learning overview would become the landing page of the Learning & Programs section header. The Executive overview would be merged into the co-founder dashboard.
- **Demote the AI governance pages** (Agents & permissions, AI & your data) into Administration and help, and reduce the number of AI entry points, even though AI is a showcase.
- **Make Field mode a device toggle** rather than a sidebar destination.
- **Retire Operations "Projects & tasks"** unless it becomes the real organization-wide task list.

### Business assumptions requiring confirmation
1. Who approves curriculum versions (program PM, as built, or the Curriculum Manager), and how many reviewers are required?
2. When a version is published, do running schools and cohorts move immediately or stay pinned until next term?
3. Is "expected" taken from the class attendance register on the assessment day? What happens if no register exists?
4. Who may close a pupil assessment session (class teacher, trainer, PM), and must identity checks be zero first?
5. Who keys in paper forms, and may that person see the score?
6. Is `staff.managerId` the source of reporting lines? What are the spending thresholds? Who approves the PMs' and the Ops Lead's own requests?
7. May School Upskilling staff schedule ad-hoc pupil quizzes, or only the annual pre/post assessment?
8. What must the safeguarding intake capture, who is notified, what is the response target, and what does the reporter see afterwards?
9. Guardian consent: which items are mandatory, what evidence is required, and how is consent revoked?
10. Do co-founders see individual TF observation scores, or aggregates only? Should M&E see record-level (pseudonymised) pupil scores? Should the Upskilling Manager see individual pupil scores without the pupil-data grant?
11. Should Operations & HR or the Safeguarding Lead see leave balances and sick-leave types? Should program managers see organization-wide Executive and Fundraising data?
12. Should the Platform Administrator's AI see any program data?
13. Is Arabic required beyond the teacher portal (TF portal, field staff, staff pages)?
14. Which external systems remain the source of truth (HR and payroll, finance, Google Workspace, Kobo)?
15. Can a request's owner (Curriculum Manager, Upskilling Manager) fulfil or assign it directly, rather than through Ops?

### Areas where specialists disagreed (preserved)
- **Learning overview in the sidebar:**
  - Agent 6: remove it as an item and use it as the section header's landing page.
  - Agent 2: keep it for learning roles and hide it for Operations & HR.
  - Agent 1: keep it but rename the items and sub-group the LMS within the section.
- **The co-founder same-URL pattern:**
  - Agent 6: remove it (two implementations will drift).
  - Agent 2: found that the redirects work correctly as a privacy control.
  - The lead view: the privacy behaviour is valuable; the duplication is the problem. A single role-adaptive page could keep both.
- **Lifecycle on dashboards:**
  - Agent 1: it repeats panel figures and should be optional or collapsible.
  - It was added last round to connect organization and learning.
  - The lead view: keep it on `/learning`; make it collapsible or remove the duplicate tiles on Home.
- **Duplicated sub-navigation:** Agent 1 proposes pills only on mobile. Agent 5's mobile drawer findings mean the mobile pattern needs fixing either way.
- **Severity of the lesson overflow:** Agent 5 rates it Critical, since it is the flagship student experience and students use phones. It is a one-line fix. The lead kept it Critical for demo credibility.
- **Everyone-default access (RP-21 vs design intent):** Agent 2 flags that it is not deny-by-default. The lead view: intentional for shared services, but AI access for every role needs an explicit decision (see question 12).

### Questions to discuss before implementation
1. Should the next task be **Phase 0 guard-rails only** (small, low risk), or Phase 0 plus the **policy layer**?
2. Is the prototype going to be used with **real staff** (a pilot) soon? If yes, server-side enforcement and real audit logging become prerequisites, not enhancements.
3. Which **overview and analytics pages** should survive consolidation, and who owns each number (Results for indicators and donors, Learning analytics for delivery and understanding)?
4. Should the **work-item consolidation** (C-19) happen before or after adding more workflows?
5. What is the **target device mix** (phones for students and field staff, tablets in schools)? That decides how much responsive work comes first.
6. **How far should Arabic go,** and should it use an i18n library now?

---

## Appendix A: Role–Navigation Access Matrix (full)

Produced by the Role Experience and Permissions specialist from the live sidebar and direct-URL tests, and reviewed by the lead for completeness. RP-xx references are explained in sections 4 and 10.

Sources: "Current visibility" comes from the live sidebar, read in the browser per persona (nav[aria-label=Main]), and the submenus were read with each parent item active. "Page access" is the direct-URL result in the browser (DENIED means the AccessDenied card was shown; OK means the page rendered). The code references are src/config/access.ts (MATRIX + EVERYONE fallback), src/config/navigation.ts (STAFF_NAV, ROLE_CHILDREN, visibleNav), Guard.tsx and Workspace.tsx.

Legend: Y = shown in sidebar; N = not shown; (lvl) = access-level chip; URL = reachable by typing the URL; RP-xx = finding ID in the report.
Common to ALL staff roles (EVERYONE defaults, access.ts:17-19): Overview, Inbox, AI Workspace (+Workspace/Discover/Agents & permissions/AI & your data), Calendar, My requests, Knowledge (view; full for exec/curriculum/ops_hr), Safeguarding (Report a concern + "Cases (restricted)" child shown to all).

### exec (p-exec Rana, p-exec-2 Karim)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| exec | Overview (ExecDashboard) | Yes | Y | Yes: aggregated, customisable | Keep |
| exec | Inbox | Yes | Y (4) | Yes | Keep |
| exec | AI Workspace | Yes | Y | Partly: AI scripts not permission-checked (RP-05) | Keep; fix AI scoping |
| exec | Learning overview | Yes | Y | Yes (aggregate) | Keep |
| exec | School Upskilling (Overview, Schools, TF cohorts, Reports) | Yes | Y (View) | Mostly. The class detail /school-upskilling/classes/:id is not redirected and shows score-band counts below 5 (RP-20) | Redirect class detail or suppress small cells |
| exec | Future Builders (Overview & cohorts, Reports) | Yes | Y (View) | Yes: student URLs redirect to cohort | Keep; but global search lists student names (RP-12) |
| exec | Curriculum (Overview, Lesson library, Where used) | Yes | Y (View) | Yes | Keep |
| exec | Learning Hub (Courses, Lessons & teaching) | Yes (aggregate) | Y (Aggregated only) | NO: /learning/grading, /learning/progress and /learning/certificates show named FB minors and TFs, and grading is possible (RP-01) | Enforce the aggregate level on all Learning Hub pages |
| exec | Assessments (Assessment completion, Session totals) | Yes (aggregate) | Y (Aggregated only) | Yes: tracker detail is aggregate-only and responses are totals | Keep |
| exec | Learning analytics (+Assessment results) | Yes | Y (Aggregated only) | Yes (aggregated) | Keep |
| exec | Executive (9 sub-pages) | Yes | Y | Yes | Keep |
| exec | Results & Indicators | Yes | Y | Yes | Keep |
| exec | Fundraising & Partnerships (7 sub-pages, no Proposals) | Yes | Y | Yes | Keep |
| exec | Operations & HR (Directory, Org chart, Requests, Assets, Policies) | Yes (view) | Y (View) | Partly: /operations/leave and /operations/recruitment are open by URL | Confirm whether co-founders see leave balances (Assumption) |
| exec | Administration (all 8 incl. Audit log) | Questionable | Y (View) | Audit log exposes other staff's AI prompts and pupil-data access events (RP-09) | Hide Admin or limit it to a read-only access matrix; restrict the audit log to admin/DPO |
| exec | Field mode | No | N | /field shows the "for POs and Trainers" card | OK |
| exec | Safeguarding > Cases (restricted) | No | Child link visible; page DENIED | Page yes | Hide the child for non-leads (RP-15) |

### su_pm (p-su-pm Maya)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| su_pm | Overview | Yes | Y | Yes: useful program queue | Keep |
| su_pm | Learning overview | Yes | Y | Yes | Keep |
| su_pm | School Upskilling (all 11) | Yes | Y (Manage) | Yes | Keep |
| su_pm | Future Builders | No | N | URL DENIED | OK |
| su_pm | Curriculum | Yes (view) | Y (View) | Yes | Keep |
| su_pm | Learning Hub (all 6) | Yes | Y (Manage) | Partly: Progress and Grading include FB minors (cross-program, RP-02) | Filter to the TF environment |
| su_pm | Assessments (all 7 incl. Responses) | Yes | Y (Manage) | Partly: individual pupil scores without the pupil-data grant (RP-19); FB quiz tracker opens (RP-03) | Filter by program; confirm the score rule |
| su_pm | Learning analytics | Yes | Y | Yes | Keep |
| su_pm | Executive (all 9) | Partial (program view) | Y (Own assignments) | NO: "scoped" is not implemented, so all decisions, risks, meetings and teams are visible (RP-07) | Implement a program-scoped view or remove it |
| su_pm | Results & Indicators | Yes (view) | Y (View) | Yes | Keep |
| su_pm | Fundraising (all 8) | Partial (own grants/obligations) | Y (Own assignments) | NO: full donor and opportunity pipeline | Scope to grants and obligations linked to SU |
| su_pm | Operations & HR (all 10) | Partial (team approvals) | Y (Own assignments) | NO: org-wide leave balances, sick days and recruitment (RP-07) | Limit to Requests for own team plus own team's leave |
| su_pm | Administration | No | N | DENIED | OK |
| su_pm | Field mode | Optional | N | Card says not for PM | OK (confirm) |
| su_pm | Safeguarding > Cases | No | Child visible; DENIED | Page yes | RP-15 |

### su_po (p-su-po Omar)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| su_po | Overview | Yes | Y | Yes: visits, records to check | Keep |
| su_po | Learning overview | Yes | Y | Yes | Keep |
| su_po | School Upskilling (ALL 11 incl. Team & assignments, Trainers, Reports) | Yes, trimmed | Y (Own assignments) | NO: out-of-scope school sch-08 and class cls-08-6A open with individual registers and correction approval (RP-04) | Enforce scope.schoolIds on detail routes; trim the submenu (RP-13) |
| su_po | Future Builders | No | N | DENIED | OK |
| su_po | Curriculum (Lesson library, Resources) | Yes | Y (View) | Yes; /curriculum/publishing opens by URL | Hide or guard the authoring pages for view roles |
| su_po | Learning Hub (Courses, Cohort progress) | Questionable | Y (View) | NO: Cohort progress lists FB minors; /learning/grading lets a "view" role grade TF work (RP-01/02) | Filter by program; make it read-only |
| su_po | Assessments (Pupil admin, Live tracker, Forms) | Yes | Y (Own assignments) | Partly: the FB quiz tracker opens with FB student names and "End session" (RP-03); Responses not school-scoped and shows names (pupil-data grant) for all schools | Scope by audience and school |
| su_po | Learning analytics | Yes | Y (View) | Yes (scoped by suScope) | Keep |
| su_po | Executive / Fundraising / Operations / Admin | No | N | All DENIED | OK |
| su_po | Results & Indicators | Optional | Y (View) | Yes (aggregated) | Confirm need (Low) |
| su_po | Field mode | Yes | Y | Yes | Keep |
| su_po | Safeguarding > Cases | No | Child visible; DENIED | Page yes | RP-15 |

### su_trainer (p-su-trainer Jad, p-su-trainer-2 Nour): owner's concern checked
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| su_trainer | Overview | Yes | Y | Yes: records to check, training register, grading | Keep (remove ActivityFeed, RP-10) |
| su_trainer | Learning overview | Yes | Y | Yes (org-wide lifecycle numbers) | Keep |
| su_trainer | School Upskilling (ALL 11 incl. Team & assignments, Trainers, Reports, Field activities) | Yes, trimmed to Schools/Classes/TFs/Training/Visits | Y (Own assignments) | NO: Nour's school sch-08 profile and live tracker open with "End session & reconcile" and "Retry upload" (RP-03/04) | Add ROLE_CHILDREN for su_trainer under /school-upskilling; enforce scope |
| su_trainer | Future Builders | No | N | DENIED, but FB students' progress is visible via /learning/progress (RP-02) | Filter Learning Hub by program |
| su_trainer | Curriculum (Lesson library, Resources, Feedback) | Yes | Y (Own assignments) | Yes | Keep |
| su_trainer | Learning Hub (Lessons & teaching, Grading, Courses) | Yes | Y (Own assignments) | Partly: grading is TF-only (OK), but Cohort progress by URL shows FB minors | Filter by program |
| su_trainer | Assessments (Pupil admin, Live tracker, Forms) | Yes | Y (Own assignments) | Partly: Responses shows totals, with "Not shown to trainers" for pupil scores (correct), but TF responses are not cohort-scoped and the session list covers all schools | Scope to own schools and cohort |
| su_trainer | Learning analytics (+Assessment results) | Yes | Y (Own assignments) | Partly: "Assessment results" is org-wide (pre/post, item analysis) | Scope or relabel |
| su_trainer | Executive / Results / Fundraising / Operations / Administration | No | N (whole "Organization & Management" section absent) | All DENIED by URL | OK: sidebar concern NOT reproduced. Org info still leaks via ActivityFeed, Calendar "Organization", AI and Search (RP-05/10/11/12) |
| su_trainer | Field mode | Yes | Y | Yes | Keep |
| su_trainer | Safeguarding > Cases | No | Child visible; DENIED | Page yes | RP-15 |

### fb_pm (p-fb-pm Tarek)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| fb_pm | Overview | Yes | Y | Yes | Keep |
| fb_pm | Learning overview | Yes | Y | Yes | Keep |
| fb_pm | Future Builders (all 14) | Yes | Y (Manage) | Yes | Keep |
| fb_pm | School Upskilling | No | N | DENIED | OK |
| fb_pm | Curriculum | Yes (view) | Y (View) | Yes | Keep |
| fb_pm | Learning Hub (all 6) | Yes | Y (Manage) | Partly: TF submissions mixed in for some lists (Progress) | Filter by program |
| fb_pm | Assessments (all 7) | Yes | Y (Manage) | Partly: SU pupil tracker sch-08 opens with management actions (RP-03) | Scope by audience |
| fb_pm | Learning analytics | Yes | Y | Yes | Keep |
| fb_pm | Executive (all 9) | Partial | Y (Own assignments) | NO: org-wide (RP-07) | As for su_pm |
| fb_pm | Results | Yes (view) | Y (View) | Yes | Keep |
| fb_pm | Fundraising (all 8) | Partial | Y (Own assignments) | NO: full pipeline | Scope |
| fb_pm | Operations & HR (all 10) | Partial | Y (Own assignments) | NO: org-wide HR | Scope |
| fb_pm | Admin / Field | No | N | DENIED | OK |

### fb_po (p-fb-po Hala)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| fb_po | Overview | Yes | Y | Yes | Keep |
| fb_po | Future Builders (ALL 14 incl. Admissions, Reports) | Yes, trimmed | Y (Own assignments) | Partly: Admissions admit/reject not role-gated (RP-14); out-of-scope fbc-1 student 360 opens (RP-04) | Trim; gate decisions to fb_pm; enforce cohort scope |
| fb_po | Curriculum (Lesson library, Resources) | Yes | Y (View) | Yes | Keep |
| fb_po | Learning Hub (all 6) | Partial | Y (View) | NO: a "view" role can grade (RP-01) | Read-only |
| fb_po | Assessments (all 7) | Partial | Y (Own assignments) | Partly: SU pupil tracker opens with manage actions (RP-03) | Scope; trim the menu |
| fb_po | Learning analytics | Yes | Y (View) | Yes | Keep |
| fb_po | Results | Optional | Y (View) | Yes | Confirm |
| fb_po | Executive / Fundraising / Operations / Admin / SU / Field | No | N | DENIED | OK |

### fb_trainer (p-fb-teacher Dana, p-fb-trainer Sami)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| fb_trainer | Overview | Yes | Y (Dana has her own FbTeacherPanel) | Yes | Keep |
| fb_trainer | Future Builders (ALL 14 incl. Admissions, Clients, Internships, Reports) | Yes, trimmed to Cohort/sessions, Students (own), Attendance, Projects, Portfolios, Mentorship | Y (Own assignments) | NO: can admit/reject applicants (RP-14); opens out-of-scope graduated student fbs-30 with guardian (RP-04) | Add ROLE_CHILDREN; enforce cohort and pathway scope |
| fb_trainer | Curriculum (Lesson library, Resources) | Yes | Y (Own assignments) | Yes | Keep |
| fb_trainer | Learning Hub (Lessons, Grading, Courses, Announcements) | Yes | Y (Own assignments) | Yes (FB env), not pathway-scoped | Scope to own pathway |
| fb_trainer | Assessments (Live tracker, Forms) | Yes | Y (Own assignments) | Partly: SU pupil tracker sch-08 opens with manage actions (RP-03) | Scope by audience |
| fb_trainer | Learning analytics | Yes | Y (Own assignments) | Yes | Keep |
| fb_trainer | Executive / Results / Fundraising / Operations / Admin / SU / Field | No | N | All DENIED (Results DENIED too) | OK |

### curriculum (p-curriculum Yasmin)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| curriculum | Overview | Yes | Y | Yes | Keep |
| curriculum | School Upskilling (ALL 11) | Aggregate entry only | Y (Aggregated only) | Partly: class pages are aggregated; the full operational submenu is shown | Use exec-style children |
| curriculum | Future Builders (ALL 14) | Aggregate entry only | Y (Aggregated only) | Yes: Student 360 says "Restricted"; search excludes students | Trim the submenu |
| curriculum | Curriculum | Yes | Y (Manage) | Yes | Keep |
| curriculum | Learning Hub (all 6) | Yes | Y (Manage) | Partly: can grade FB/TF learner work (RP-01) | Read-only grading for curriculum |
| curriculum | Assessments (all 7) | Yes | Y (Manage) | Yes: Responses shows totals only | Keep |
| curriculum | Learning analytics | Yes | Y | Yes | Keep |
| curriculum | Executive (all 9) | Questionable | Y (View) | All decisions, risks, teams and meetings | Confirm or limit to Programs & impact (Assumption) |
| curriculum | Results | Yes (view) | Y (View) | Yes | Keep |
| curriculum | Fundraising (all 8) | Questionable | Y (Own assignments) | Full donor and opportunity data | Limit to Evidence & stories |
| curriculum | Operations / Admin / Field | No | N | DENIED | OK |
| curriculum | Knowledge | Yes | Y (Manage) | Yes | Keep |

### ops_hr (p-ops Ziad)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| ops_hr | Overview | Yes | Y | Yes: requests and approvals | Keep |
| ops_hr | Learning overview | No | Y (because SU/FB are visible) | Low value | Hide |
| ops_hr | School Upskilling (ALL 11) | Questionable (schools for logistics only) | Y (View) | Partly: pupil data restricted correctly | Limit to a Schools directory |
| ops_hr | Future Builders (ALL 14) | No | Y (View) | NO: FB minors' names in the tracker and global search (RP-03/12); Student 360 "Restricted" | Remove FB access (Assumption) |
| ops_hr | Assessments (ALL 7) | No | Y (Own assignments) | NO: manages and ends FB/SU sessions and sees FB minors' names (RP-06) | Set assessments to none |
| ops_hr | Executive (all 9) | Partial | Y (View) | Questionable | Confirm |
| ops_hr | Operations & HR | Yes | Y (Manage) | Yes | Keep |
| ops_hr | Administration (ALL 8 incl. Audit log) | Partial (request types, attendance policies) | Y (Own assignments) | NO: audit log incl. safeguarding/pupil-data events (RP-09) | Limit to Request types |
| ops_hr | Results / Fundraising / Learning Hub / Field | No | N | DENIED | OK |
| ops_hr | Knowledge | Yes | Y (Manage) | Yes | Keep |

### fundraising (p-fundraising Joelle)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| fundraising | Overview | Yes | Y | Yes: deadlines, eligibility, aggregated outcomes | Keep |
| fundraising | School Upskilling (ALL 11) | Aggregate entry only | Y (Aggregated only) | Partly: class learning profile band counts below 5 (RP-20) | Exec-style children |
| fundraising | Future Builders (ALL 14) | Aggregate entry only | Y (Aggregated only) | Yes: Student 360 Restricted | Trim |
| fundraising | Assessments (ALL 7) | No | Y (Own assignments) | NO: can manage and end pupil sessions (RP-06) | Set to none (results come via Results) |
| fundraising | Executive (all 9) | Partial | Y (View) | Questionable | Confirm |
| fundraising | Results | Yes | Y (View) | Yes | Keep |
| fundraising | Fundraising | Yes | Y (Manage) | Yes | Keep |
| fundraising | Curriculum / Learning Hub / Learning analytics / Ops / Admin / Field | No | N | DENIED | OK |

### me (p-me Mira)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| me | Overview | Yes | Y | Yes | Keep |
| me | School Upskilling / Future Builders | Yes (view) | Y (View) | Yes: Student 360 Restricted | Trim submenus |
| me | Curriculum | Yes (aggregate) | Y (Aggregated only) | Yes | Keep |
| me | Learning Hub | Aggregate | Y (Aggregated only) | NO: named grading queue and progress, and can grade (RP-01) | Enforce aggregate |
| me | Assessments (all 7) | Yes | Y (Manage) | Assumption: 654 individual pupil scores (roster codes) org-wide in Responses (RP-19) | Confirm the pseudonymised record-level need |
| me | Learning analytics | Yes | Y (Aggregated only) | Yes | Keep |
| me | Executive | Partial | Y (View) | Questionable | Confirm |
| me | Results | Yes | Y (Manage) | Yes | Keep |
| me | Fundraising (all 8) | Partial (reports/evidence) | Y (Own assignments) | Full pipeline | Limit to Reports and Evidence |
| me | Operations / Admin / Field | No | N | DENIED | OK |

### admin (p-admin Elie)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| admin | Overview | Yes | Y | Yes: config tiles; ActivityFeed leaks program/fundraising activity (RP-10) | Remove the feed |
| admin | Administration (all 8) | Yes | Y (Manage) | Yes, but read-only (no user management) | Add user and role management |
| admin | All Learning & Programs and Organization items except Admin | No | N | All DENIED; /learning (unguarded) opens (RP-17) | Guard /learning |
| admin | AI Workspace | Yes | Y | NO: answers FB at-risk attendance and offers "Create check-in tasks" (RP-05) | Gate scripts by area |
| admin | AI > Agents & permissions | Yes (manage) | Y | Cannot pause agents (only exec) (RP-23) | Allow admin |
| admin | Field | No | N | DENIED | OK |

### safeguarding_lead (p-safeguarding Nadine)
| Role | Sidebar item | Should be visible? | Current visibility | Page access appropriate? | Recommended action |
|---|---|---|---|---|---|
| safeguarding_lead | Overview | Yes | Y | Yes: case tiles | Keep |
| safeguarding_lead | Safeguarding > Cases (restricted) | Yes | Y | Yes (OK) | Keep |
| safeguarding_lead | Operations & HR (ALL 10) | Questionable (safer-recruitment checks only) | Y (View) | NO: leave balances, sick days, onboarding, full recruitment (RP-08) | Limit to Recruitment checks |
| safeguarding_lead | Future Builders / School Upskilling | Need-to-know context for cases | N | DENIED (Student 360 has a Safeguarding tab only the lead may use, but the lead cannot reach it) | Grant case-linked access (Enhancement) |
| safeguarding_lead | Learning overview | No | N | /learning opens by URL (RP-17) | Guard |
| safeguarding_lead | Executive / Results / Fundraising / Admin / Field | No | N | DENIED | OK |

### Portal roles (shorter)
| Role / persona | Portal nav | Landing | Attempted staff/other URLs | Assessment |
|---|---|---|---|---|
| class_teacher (Salma, /teacher) | Today, My classes, My lessons, Assessments, Help (EN/AR) | /teacher "Good morning, Salma" | /, /executive, /ai → "Staff Workspace isn’t available"; /tf, /student → surface mismatch; /field → "for POs and Trainers"; /teacher/classes/cls-01-5A and cls-08-6A → "This class isn’t yours" | Correct. No "Report a concern" (RP-22) |
| tf deployed (Layla, /tf) | Home, My training, Training attendance, Assessments, Certificate, My deployment, My classes, Classroom lessons, Observations & coaching, Resources | /tf deployment summary | /tf/classes/cls-01-6A → "isn’t yours"; cls-01-5A (own) OK; /teacher, /inbox → mismatch | Correct |
| tf in training (Rami, /tf) | Same 10 items | /tf "Welcome back, Rami" | /tf/classes empty; /tf/deployment "assigned after certification" | Nav not adapted to stage (RP-24) |
| fb_student (Jana, /student) | Home, My learning, Assignments, Team project, Portfolio, Career & internships, Announcements, Learning Assistant, Profile & privacy | /student "Hi Jana" | /future-builders/students/fbs-02 → mismatch; /partner → mismatch | Correct; only own record (scope.studentId) |
| client (Nabil, /partner) | My project, Milestones, Feedback | /partner project | /partner/reports opens the donor "Approved reports" archive; /partner/candidates opens (empty) | Route not gated by partner type (RP-16) |
| host (Rita, /partner) | Overview, Openings, Candidates, Interns & check-ins | /partner org | /partner/reports opens the donor archive; /partner/indicators CRASHES (TypeError indicatorIds) | RP-16 |
| donor (Helen, /partner) | Overview, Reports, Indicators, Milestones | /partner grant | /partner/candidates opens (empty); /partner/feedback shows the client feedback form; /partner/projects renders blank; /fundraising → mismatch | RP-16 |
| exec in portals | n/a | n/a | /student, /teacher, /partner → surface mismatch | Correct |
