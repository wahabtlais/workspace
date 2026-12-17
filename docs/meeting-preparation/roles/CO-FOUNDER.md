# Co-Founder / Executive Role — Meeting Preparation

> **Purpose.** A detailed walkthrough of what the Co-Founder / Executive Director sees and can do in the current CodeBrave prototype. It was written to prepare for a conversation with CodeBrave.
>
> **Based on:** the application source code (`src/`) and the live demo values the prototype calculates on its fixed demo date, **Tuesday 17 November 2026**. Nothing here is invented: where a figure is calculated from records, the calculated value is given; where a figure is hard-coded or illustrative, that is said.
>
> **Scope:** the Co-Founder role only. Other roles are mentioned only where the Co-Founder's work passes through them, for example when a decision creates a task for a manager.
>
> All people, schools, organizations and figures are **fictional demo data**.

---

## Contents

1. [Role overview](#1-role-overview)
2. [The dashboard (Home = Executive cockpit)](#2-the-dashboard-home--executive-cockpit)
3. [Navigation](#3-navigation)
4. [Features and workflows, section by section](#4-features-and-workflows-section-by-section)
5. [The demo data and how it connects](#5-the-demo-data-and-how-it-connects)
6. [AI for the Co-Founder](#6-ai-for-the-co-founder)
7. [What is implemented, simulated or conceptual](#7-what-is-implemented-simulated-or-conceptual)
8. [A normal working day: real-world scenarios](#8-a-normal-working-day-real-world-scenarios)
9. [Improvements and open questions](#9-improvements-and-open-questions)
10. [Glossary](#10-glossary)
11. [Where this lives in the code](#11-where-this-lives-in-the-code)

---

## 1. Role overview

### Who the persona is

| Field | Value (from `src/config/personas.ts`) |
|---|---|
| Persona | **Rana Khoury**, *Co-founder & Executive Director* (persona id `p-exec`, staff id `s-rana`) |
| Role key | `exec` |
| Surface | Staff Workspace, the internal staff application |
| Data permissions ("grants") | `standard` (general organizational data) and `financial` (budgets, grants, amounts) |
| Scope | Organization-wide: not limited to particular schools or cohorts |
| Summary shown in the persona switcher | "Org indicators, decisions, risks and obligations" |
| Intended demo moment | "Approves a donor report, assigns a risk follow-up, drills into a program" |

The prototype has a second co-founder in the data, **Karim Nassar** (*Co-founder & Programs Director*, also role `exec`). He has no persona of his own. He appears as a line manager, a strategic-priority owner and a meeting attendee.

Rana is the **default persona**: the prototype opens as her.

### What the role is responsible for (as the prototype models it)

The Co-Founder is the person the organization escalates to. The workspace is built around four responsibilities:

1. **Know how the organization is doing.** Program health against targets for School Upskilling, Future Builders and the organization as a whole, with figures calculated from the same records the programs keep.
2. **Make the decisions that only leadership can make.** Approving donor reports, go / no-go on funding opportunities, budget approvals above the line-manager limit, and program changes such as extending training.
3. **Own risk and accountability.** The risk register, management-meeting agendas and follow-ups, and asking the responsible manager to investigate when something is off track.
4. **Represent the organization outward.** Donor obligations, board reports, fundraising pipeline and evidence for funders.

### What the workspace is designed to help with

The cockpit says so in its footer: *"Operational detail stays in each workspace; this view shows only what needs leadership."* The design idea is **exception-based leadership**:
- Do not show the Co-Founder everything.
- Show only decisions waiting, indicators off track and high risks.
- Give each item a **"Why"** line, a link to the **evidence** and a one-click way to **act**: approve, decline, defer, explain or ask someone to investigate.

### What the Co-Founder can access

Access follows a *role × scope × data class* model (`src/config/access.ts`). For the Co-Founder:

| Area | Access level | Shown in the sidebar as |
|---|---|---|
| Home, Inbox, Calendar, My requests, AI Workspace | Full | — |
| **Executive** | **Manage** | — |
| **Results & Indicators** | **Manage** | — |
| **Fundraising & Partnerships** | **Manage** | — |
| **Knowledge** | **Manage** | — |
| School Upskilling, Future Builders, Curriculum, Assessments, Operations & HR, Admin | View (read-only) | "View" label on hover |
| Learning Hub | Aggregated only | "Aggregated only" label on hover |
| Safeguarding: report a concern | Full (everyone can report) | — |
| Safeguarding: cases | **No access** (designated leads only) | — |
| Field mode (mobile) | **No access** (hidden from the sidebar) | — |
| Pupil (child) attendance and results | **Aggregated only** ("Aggregated school- and grade-level figures only") | — |

This is deliberate. Even the most senior person **cannot see individual pupils, staff HR records or safeguarding cases**, and the AI assistant inherits exactly the same limits.

---

## 2. The dashboard (Home = Executive cockpit)

When Rana opens the platform (`/`), Home shows:
- A greeting.
- The **Executive cockpit**, the same component as `/executive`, minus one card.
- A right-hand column with the Inbox preview and recent activity.

Unlike other roles, the Co-Founder's Home does **not** show the "AI found something useful in your work" cards. Those are suppressed for `exec` in `Home.tsx` because the cockpit has its own AI insights.

### 2.1 Page header

| Element | Demo value | Meaning |
|---|---|---|
| Greeting | "Good morning, Rana" | — |
| Date line | "Tuesday, 17 November 2026 · You have 3 items waiting in your Inbox." | The fixed demo date and the open Inbox count |
| Badge | "Co-founder & Executive Director" | The persona's title |
| Button **What can AI do for me?** | → `/ai/discover` | Opens AI Discover (see §6) |

### 2.2 Program health cards

Two cards, one per program, each linking to that program's workspace:

**School Upskilling: badge "2 off track"** (red when there are two or more)

| Indicator shown | Value / target | Status |
|---|---|---|
| Pupils reached in partner schools | 762 / 900 | 85% of target: off track |
| Average pupil learning gain (pre → post, points) | 22.4 / 20 | Above target |
| Pupil classroom attendance rate | 94.1% / 85% | Above target |

**Future Builders: badge "3 off track"**

| Indicator shown | Value / target | Status |
|---|---|---|
| Active Future Builders students | 24 / 30 | 80%: off track |
| FB session attendance rate | 92.6% / 85% | Above target |
| Internship placements (academic year) | 2 / 12 | 17%: off track |

How to read these cards:
- **"Off track" means below 95% of target**: `current / target < 0.95`.
- The badge counts **all** of the program's indicators, but the card **displays only the first three**. On the SU card the second off-track indicator, *Teaching Fellows certified 14 / 26*, is not visible. On the FB card the third, *Client projects delivered 4 / 6*, is not visible.
- Progress bars are green at 95% of target or more, blue at 80–94% and amber below 80%.
- A footnote reads: *"\* Illustrative figure, not calculated from platform records. All other figures are live."*
- The code also supports an "Organization" card, but there are no organization-level indicators in the data, so only two cards appear.

### 2.3 "Your briefing" (simulated AI)

A purple AI card: *"Generated today at 08:00 from live records · Simulated AI"*. Its four bullets are calculated from the records:

1. "4 decisions waiting for you, the most urgent: 'Approve semi-annual report to Northbridge Foundation' (due 10 Dec)."
2. "5 indicators are more than 10% below target: Pupils reached in partner schools, Teaching Fellows certified (cumulative), Active Future Builders students." The bullet lists only the first three of the five.
3. "2 donor obligations due in the next 30 days." These are the Quarterly indicator update (30 Nov) and the Semi-annual report (15 Dec).
4. "Insight: schools with stronger classroom observations show a higher pupil learning gain (+23.6 vs +17.8 points)."

Below the bullets are source chips: **Results & Indicators (live)**, **Decisions** and **Obligations**. Each links to its page.

Buttons:
- **Refresh**: updates the timestamp to the current clock time and shows a "Briefing refreshed" toast.
- **Discuss in AI Workspace**: opens `/ai` with the prompt "Give me this week's executive briefing".

> ⚠ The "most urgent" decision is simply the **first in the list**, not the one due soonest. The tablet budget is due 20 Nov, three days away, yet the briefing names the 10 Dec report. See §9.

### 2.4 "Needs your attention"

Subtitle: *"Only what needs leadership: decisions, off-track indicators and high risks. Details stay in each workspace."* It lists three kinds of items, in this order.

**Pending decisions**, sorted by due date (4 items):

| Decision | Due | Requested by | Evidence link |
|---|---|---|---|
| Budget for 6 replacement field tablets | 20 Nov ("In 3 days") | Ziad Hamdan (Operations & HR Lead) | Operations requests board |
| Extend TF cohort 2026–27 training by one week | 24 Nov | Maya Saleh (SU Project Manager) | — (none) |
| Go / no-go: Education Resilience Window (USD 350k) | 25 Nov | Joelle Matar (Fundraising Lead) | Opportunity detail (⚠ placeholder page) |
| Approve semi-annual report to Northbridge Foundation | 10 Dec | Joelle Matar | Grant page for gr-1 |

Each has a **Why** line, for example *"Ops request REQ-0007 above the line-manager approval limit."*, and the buttons **Approve**, **Decline**, **Defer** and **See evidence**. What these buttons do is described in §4.4.

**Off-track indicators** (5 items):

| Indicator | Value / target | % of target | Owner |
|---|---|---|---|
| SU-01 Pupils reached in partner schools | 762 / 900 | 85% | Mira Chahine (M&E) |
| SU-05 Teaching Fellows certified (cumulative) | 14 / 26 | 54% | Maya Saleh |
| FB-01 Active Future Builders students | 24 / 30 | 80% | Tarek Daher |
| FB-03 Internship placements (academic year) | 2 / 12 | 17% | Hala Rizk |
| FB-04 Client projects delivered *(illustrative)* | 4 / 6 | 67% | Tarek Daher |

Each item has three actions:
- **Explain**: opens the AI side panel with a prepared prompt.
- **See evidence**: opens the indicator's detail page.
- **Ask [owner] to investigate**: sends a task to the owner's Inbox (see §4.1).

**High risks**: open risks whose score (likelihood × impact) is 12 or more (2 items):

| Risk | Score | Owner | Mitigation |
|---|---|---|---|
| Declining pupil attendance at one partner school | 12 (L4 × I3) | Maya Saleh | PO investigation, principal meeting, timetable review |
| Grant gr-4 closes Dec 31 with one client project still open | 12 (L3 × I4) | Joelle Matar | Agree a no-cost extension or reallocate to gr-3 |

Each has two actions: **Risk register** and **Ask [owner] to investigate**.

### 2.5 "Insights from AI"

Two cross-workspace patterns, each with its evidence.

**1. "Observation quality and learning gain move together"**
- Text: schools averaging 3.0+ in classroom observations gained **+23.6 points** last year, against **+17.8** in the others. *"This is a relationship, not proof of cause."*
- A small bar chart of learning gain by school: Cedar Hill 24, Riverside 24.6, Olive Grove 24.7, Hilltop 24.6, Sunrise 20, Lighthouse 24. A ▲ marks schools whose observation average is below 3.0.
- Actions: **Explain** and **Ask Maya to investigate**.

**2. "Web development has the lowest Future Builders attendance"**
- Text: *"Average 89% against 92% (AI & ML) and 96% (Entrepreneurship)."* This is calculated for active students in cohort fbc-2.
- Actions: **Explain** and **Ask Tarek to investigate**.

### 2.6 "Coming up in the next 30 days"

The list merges four sources:
- Donor obligations that are not yet submitted.
- Rana's own calendar meetings and deadlines.
- Client-project milestones.
- A fixed "Future Builders Demo Day" (16 Dec), which falls outside the visible top 7.

It is capped at 7 items:

| Date | Item | Type |
|---|---|---|
| 19 Nov | Ministry liaison follow-up | Meeting |
| 20 Nov | Online ordering site for Mount Pine Bakery: Working prototype | Client milestone |
| 24 Nov | Board update preparation | Meeting |
| 26 Nov | Quarterly results review | Meeting |
| 30 Nov | Quarterly indicator update | Donor obligation |
| 4 Dec | Board papers circulated | Deadline |
| 4 Dec | Recycling demand forecast for Green Steps: Model v1 | Client milestone |

The weekly "Management team weekly" meeting is deliberately filtered out so that it does not crowd the list.

### 2.7 Right-hand column

**Inbox preview "Needs your attention"**, 3 open items:

| Item | Kind | From |
|---|---|---|
| Approve: 6 replacement field tablets (USD 2,100) | Approval, high priority | Operations & HR |
| Decide: Education Resilience Window go / no-go | Approval | Fundraising |
| Off-track: average observation score 2.8 (target 3.0) | Alert | Results & Indicators |

> ⚠ This alert says 2.8, but the live indicator SU-06 now calculates **3.0 / 3.0**, which is on track. The alert also links to `/results/indicators`, which shows "Indicator not found". See §9.

**Recent activity**, the 6 latest events across workspaces:
- Dana Issa recorded attendance for a Web learning session (Future Builders, yesterday).
- Lina Farah submitted an observation for Stonebridge, score 1.9 (School Upskilling, yesterday).
- Yasmin Awad sent AI & ML Pathway v1.3 for review (Curriculum).
- Jad Mansour requested an attendance correction for a TF.
- Joelle Matar moved Youth Employability Grants to Drafting (Fundraising).

New items appear here whenever Rana decides something.

### 2.8 Top bar (on every staff page)

| Element | What it does |
|---|---|
| **Search records, documents, knowledge… (Ctrl K)** | Global search across what the persona can see |
| **Ask AI** | Opens the AI side panel, aware of the current page |
| Bell icon (**1**) | Notifications. Rana has one unread: "Monthly indicators refreshed for November" |
| Inbox icon (**3**) | Open Inbox count |
| Avatar menu | Shows Rana Khoury · Co-founder & Executive Director |

The dark **PROTOTYPE** bar above it reads "Fictional data · simulated backend & AI". It also holds the **Demo Center**, the **Viewing as** persona switcher, an Online/Offline toggle and **Reset demo**.

---

## 3. Navigation

The sidebar is filtered by the access model. Here is everything Rana sees, top to bottom; "Field mode (mobile)" is hidden for her.

### My Work

| Item | Path | Purpose for the Co-Founder |
|---|---|---|
| Home | `/` | The Executive cockpit (§2) |
| Inbox (badge 3) | `/inbox` | Approvals, tasks and alerts addressed to her or to the `exec` role |
| AI Workspace → Workspace / Discover / AI & your data | `/ai`, `/ai/discover`, `/ai/trust` | The full-page assistant, role-specific AI ideas, and what AI may use for her |
| My calendar | `/calendar` | Shared calendar. For an executive it **opens on the Organization view** |
| My requests | `/requests` | Her own requests (leave, travel, equipment…), with AI form-filling. Empty for Rana in the demo |

### Programs (view only)

| Item | Purpose |
|---|---|
| School Upskilling (11 sub-pages: Overview, Schools, Classes & rosters, Teaching Fellows, Trainers, Training & TF attendance, Visits & observations, Follow-ups & coaching, Field activities, Team & assignments, Reports) | Partner schools, Teaching Fellow (TF) lifecycle, visits, coaching, results. She can drill in but not edit |
| Future Builders (14 sub-pages: Overview, Admissions, Cohorts & sessions, Students, Attendance, Pathways & competencies, Projects, Clients, Portfolios, Career readiness, Mentorship, Internships, Graduation & alumni, Reports) | The youth program: admissions, cohorts, attendance, client projects, internships |

### Learning (view / aggregated)

| Item | Purpose |
|---|---|
| Curriculum (11 sub-pages) | Curriculum quality, review pipeline, publishing, trainer feedback, improvement backlog |
| Learning Hub (5 sub-pages) | Courses running, cohort progress: aggregated only for her |
| Assessments (7 sub-pages) | Forms library, live tracker, analytics, sync monitor |

### Organization

| Item | Access | Purpose |
|---|---|---|
| **Executive** (9 sub-pages) | Manage | The leadership workspace. See §4.2–4.10 |
| **Results & Indicators** (5 sub-pages + indicator detail) | Manage | Official figures with provenance. See §4.11 |
| **Fundraising & Partnerships** (8 sub-pages) | Manage | Pipeline, grants, obligations, donor reports. See §4.12 |
| Operations & HR (10 sub-pages) | View | People directory, org chart, requests board, assets, workload, policies |
| **Knowledge** (3 sub-pages) | Manage | Policies, SOPs, guides, templates, documents |
| Safeguarding: Report a concern / Cases (restricted) | Report only | She can report; the case list shows "You don't have access to safeguarding cases" |

### Admin (view only)

Admin has 8 sub-pages: Users & roles, Programs & cohorts, Attendance policies, Request types & approvals, Integrations, Agent Hub, Audit log, Data protection. For the Co-Founder this is mainly useful for the **permission matrix**: who can see what, evaluated live by the same rules that drive navigation.

---

## 4. Features and workflows, section by section

### 4.1 Cross-cutting action: "Ask [manager] to investigate"

This button appears on the cockpit beside off-track indicators, high risks and AI insights.

What happens when Rana clicks it (`requestInvestigation` in `Cockpit.tsx`):
1. The owner gets a **high-priority Inbox task** titled "Investigate: [topic]". The task carries the reason (for example "762 against a target of 900") and a link to the evidence.
2. The owner gets a **notification**: "Rana Khoury asked you to investigate: …".
3. The request is written to the **AI audit log** as a leadership request.
4. A toast confirms: "Sent to [name]. They have an Inbox task with the evidence attached. You'll be notified when they respond."
5. The button changes to a green "Sent to [first name]" badge.

*Example:* Rana sees *Internship placements 2 / 12* and clicks **Ask Hala to investigate**. Hala Rizk (FB Project Officer) receives "Investigate: Internship placements (academic year) below target" with a link to `/results/ind-fb-intern`.

> The toast says "You'll be notified when they respond", but the prototype has **no response loop**: nothing notifies Rana back automatically.

### 4.2 Executive → Overview (`/executive`)

**Title:** "Executive cockpit". This is the same cockpit as Home, plus one card:

- **Organizational developments**: the 6 latest activity events, with a relative date.

The header has an **AI actions** menu with four prepared prompts:
- Generate executive briefing.
- Explain indicator changes.
- Identify risks and opportunities.
- Suggest strategic actions.

### 4.3 Executive → Programs & impact (`/executive/programs`)

Two cards list every indicator per program, each with its value, target and a progress bar. Each row links to the indicator's detail page, and **Open program** goes to the program workspace.

| School Upskilling | Value / target | Future Builders | Value / target |
|---|---|---|---|
| Pupils reached | 762 / 900 | Active FB students | 24 / 30 |
| Learning gain | 22.4 / 20 | FB session attendance | 92.6% / 85% |
| Pupil attendance | 94.1% / 85% | Internship placements | 2 / 12 |
| Register completion | 93.5% / 95% | Client projects delivered *(illustrative)* | 4 / 6 |
| TFs certified | 14 / 26 | Graduates in education, training or work *(illustrative)* | 79% / 80% |
| Observation score (1–4) | 3 / 3 | | |
| Schools visited this month | 100% / 100% | | |

*Use:* before a board meeting, the full picture per program on one screen.

### 4.4 Executive → Decisions (`/executive/decisions`)

*"Everything waiting on leadership, with context and one-click decide."* Every decision appears as a card with its title, context, requester, due date and **Open context** link. There are 5 in the data: the 4 pending ones in the table in §2.4, plus one already approved, *"Adopt annual pupil pre/post assessment as standard"* (requested by Maya, 10 Sept).

**Buttons:** **Defer**, **Decline** and **Approve**. They appear only for the `exec` role; other roles see the status badge.

**What a decision does** (`decideDecision` in `src/store/execActions.ts`):

| Effect | Approve | Decline | Defer |
|---|---|---|---|
| Decision status | Approved | Declined | Deferred |
| Related Inbox items closed | ✓ | ✓ | ✓ |
| Linked **donor report** (obligation) | → "Approved" (ready to submit) | → back to "Drafting" | → back to "Drafting" |
| Linked **funding opportunity** | → stage "Drafting" | → "Declined" | unchanged |
| Linked **operations request** (where the executive is the pending approver) | Moves to its next step | Rejected | unchanged |
| Activity feed entry | ✓ | ✓ | ✓ |
| Follow-up Inbox task for the requester's role | "Act on approved decision: …" | "Decision declined: …" | none |
| Notification to the requester's role | ✓ | ✓ | ✓ |

> Deferring a decision linked to a donor report also moves that report back to "Drafting", because the code treats anything other than Approved that way. Whether a deferral should change the report's status at all is a question worth asking.

**Practical examples with the demo data:**
- **Approve "Budget for 6 replacement field tablets".**
  - REQ-0007 (USD 2,100, above the USD 1,000 executive threshold) moves past its "Executive (over USD 1,000)" step.
  - Ziad's role gets a follow-up task.
  - The toast reads "The linked request moved to its next step."
- **Approve "Go / no-go: Education Resilience Window".**
  - Opportunity opp-2 (Horizon Education Fund, USD 350k) moves from Qualifying to **Drafting**.
  - Fundraising gets a task.
- **Approve "Semi-annual report to Northbridge".**
  - Obligation obl-1 becomes **Approved**.
  - The toast reads "The report is approved and ready to submit to the donor."
- **Approve "Extend TF training by one week".** This changes only the decision status and creates a follow-up task for the SU PM role. No training dates change.

### 4.5 Executive → Strategic priorities (`/executive/priorities`)

*"Objectives → key results → linked indicators and projects."* There are four objectives (OKR-style). Each shows its owner, an average-progress badge and its key results, with a progress bar and a link to the indicator code.

| Objective | Owner | Avg | Key results (progress) |
|---|---|---|---|
| Every pupil in partner schools gains measurable digital skills | Karim Nassar | 94% | Gain of 20 points **SU-02** (100%) · Reach 900 pupils **SU-01** (88%) · Attendance ≥ 85% **SU-03** (95%) |
| Build a certified, well-supported Teaching Fellow corps | Maya Saleh | 63% | Certify 26 TFs **SU-05** (46%) · Observation ≥ 3.0 **SU-06** (80%) |
| Future Builders graduates move into work, study or enterprise | Tarek Daher | 71% | 12 internships **FB-03** (50%) · 6 client projects **FB-04** (66%) · 80% graduates in work/study **FB-05** (98%) |
| Diversify and grow funding | Joelle Matar | 75% | Two new multi-year donors (50%) · All donor reports on time (100%) |

> ⚠ Key-result percentages are **stored values, not calculated from the live indicators**, so they disagree with other screens:
> - Internships show 50% here, but the live indicator is 2 / 12 = 17%.
> - TF certification shows 46% here, but the live figure is 14 / 26 = 54%.
> - Observation shows 80% here, but SU-06 is on target.
>
> This is the most likely question to come up in front of an executive audience.

### 4.6 Executive → Teams & workload (`/executive/teams`)

*"Derived from assignments in the platform (schools, sessions, follow-ups, approvals), not timesheets."* The table has the columns Person, Department, Schools, Sessions, Open follow-ups, Approvals and **Load %**. It is sorted by load and colour-coded: red at 75% or more, amber at 50% or more, green below.

Top of the list in the demo:

| Person | Dept | Schools | Sessions | Follow-ups | Approvals | Load |
|---|---|---|---|---|---|---|
| Lina Farah | SU | 6 | 0 | 3 | 0 | 100% |
| Jad Mansour | SU | 6 | 15 | 0 | 0 | 100% |
| Omar Haddad | SU | 6 | 0 | 2 | 0 | 98% |
| Nour Aziz | SU | 6 | 7 | 0 | 0 | 88% |
| Rana Khoury / Karim Nassar | Exec | 0 | 0 | 0 | 2 | 66% |
| … | | | | | | |

How the load is calculated:
- Formula: schools × 9 + follow-ups × 12 + sessions × 2 + pending approvals × 8, plus a fixed base of 20 (or 50 for executives), capped at 100.
- It is a **heuristic for demonstration**, not a validated workload model.
- "Approvals" counts pending approval steps for the person's **role**, not the person. That is why every Operations & HR staff member shows 2.

*Use:* spotting that the School Upskilling field team is saturated before agreeing to new schools.

### 4.7 Executive → Projects & milestones (`/executive/projects`)

*"Cross-organization milestones. Slipped items are highlighted in red."* One table (Milestone, Area, Due, Status) combines four sources:
- Future Builders client-project milestones that are not yet approved.
- Fundraising obligations that are not submitted.
- A fixed SU milestone: "TF Cohort 2026–27 certification", 18 Dec, In progress.
- A Curriculum milestone: "Entrepreneurship Pathway v1.0 publication", 20 Nov. It becomes "Completed" once the curriculum is actually published.

The table has 20 rows. The overdue ones, shown in red, are:
- *Recycling demand forecast for Green Steps: Exploratory analysis* (10 Nov, Changes requested).
- *Visitor booking pilot for Old Port Tours: Pilot plan* (13 Nov, Submitted).

There are no filters or actions on this page.

### 4.8 Executive → Risks & issues (`/executive/risks`)

- **Heat map**: a 5 × 5 grid with likelihood in the rows (5 at the top) and impact in the columns. Cells are coloured red for a score of 15 or more, amber for 8 or more and green below. The number in a cell is the count of open risks in it, and hovering shows the details.
- **Add risk**:
  - Type a description and click **Add risk**.
  - The new risk is created with fixed values: likelihood 4, impact 3, owner Rana, mitigation "To be defined", status Open.
  - Because its score is 12, it immediately appears on the cockpit and on the next meeting's agenda.
  - The toast says: "It will appear on the next management meeting agenda."
- **Register**: 6 risks, each with title, area, owner, mitigation, an L×I badge (red at 12 or more) and a status.

| Risk | Area | L × I | Owner | Status |
|---|---|---|---|---|
| Declining pupil attendance at one partner school | SU | 4 × 3 = 12 | Maya Saleh | Open |
| Two TFs below the certification attendance threshold | SU | 3 × 3 = 9 | Maya Saleh | Mitigating |
| Grant gr-4 closes Dec 31 with one client project still open | Fundraising | 3 × 4 = 12 | Joelle Matar | Open |
| Internship host safeguarding checks incomplete | FB | 2 × 5 = 10 | Nadine Fares | Mitigating |
| Field devices unreliable for offline data collection | Operations | 3 × 3 = 9 | Ziad Hamdan | Open |
| MoU renewals due at two schools | SU | 2 × 3 = 6 | Maya Saleh | Mitigating |

What the page cannot do: risks cannot be edited, re-scored, reassigned or closed here. Likelihood and impact are not chosen when a risk is added.

### 4.9 Executive → Meetings (`/executive/meetings`)

*"Agendas built automatically from open risks, pending decisions and off-track indicators."* Each meeting card shows the date, attendees and status, and three columns: Agenda, Decisions and Follow-ups.

**Upcoming: Management meeting, Tuesday 24 November.** Attendees are Rana, Karim, Maya, Tarek, Joelle and Ziad. The **agenda is generated live** and has 10 items:
- 4 × "Decide: …", one per pending decision.
- 2 × "Risk: …", the high risks.
- 4 × "Off track: …", for example "Pupils reached in partner schools (762 vs 900)". Only *live* indicators are included, so the illustrative FB-04 is left out.

Decisions: "To be recorded in the meeting." Follow-ups: "None yet."

**Held: Management meeting, Tuesday 10 November** (Rana, Karim, Maya, Tarek, Joelle)
- Agenda: TF cohort 2026–27 progress; FB admissions cycle.
- Decisions: "Start FB 2027–28 admissions on 25 Oct"; "Adopt the annual pupil pre/post assessment in all partner schools".
- Follow-ups, with **checkboxes that can be ticked**: "Investigate Stonebridge attendance decline" (Maya Saleh); "Prepare tablet replacement budget" (Ziad Hamdan).

The page cannot record minutes, add decisions during a meeting or create new meetings. The description says "Minutes create follow-up tasks", but there is no minutes input.

### 4.10 Executive → Reports (`/executive/reports`)

There are four report cards, each with a status:

| Report | Date | Status |
|---|---|---|
| Board report Q3 2026 | 15 Oct | Approved |
| Monthly management report: October | 4 Nov | Approved |
| Monthly management report: November | 30 Nov | Draft |
| Annual impact report 2025–26 | 30 Sept | Published |

The reports are a hard-coded list: they cannot be opened.

The header button **Draft November report** asks the AI for a draft. The answer is a highlights list built from live figures, such as pupils reached 762 of 900, gain +22.4 and TFs certified 14 of 26, together with a **"Save as draft document"** action.

### 4.11 Results & Indicators (`/results`, Manage access)

This is the single source of truth for figures. Everything the cockpit shows comes from here.

**Dashboard (`/results`)** filters by program (All / SU / FB) and grade (5–8). A legend separates *"Live: calculated from records"* from *"\* Illustrative sample figure"*. It has these panels:

- **Targets vs actuals**: all 12 indicators as a % of target, with ▲ below 95%:
  - SU-01: 85% ▲
  - SU-02: 112%
  - SU-03: 111%
  - SU-04: 98%
  - SU-05: 54% ▲
  - SU-06: 100%
  - SU-07: 100%
  - FB-01: 80% ▲
  - FB-02: 109%
  - FB-03: 17% ▲
  - FB-04: 67% ▲ *
  - FB-05: 99% *
- **Pupil learning gains by school** and **by grade**: pre vs post, 2025–26.
- **Attendance trend**: weekly, for Future Builders, pupils and TF training.
- **Assessment completion by school**: 2026–27 pre-assessment. Meadowview is at 64% ▲.
- **Visit and observation coverage**: Stonebridge 1.9 ▲ and Meadowview 2.2 ▲; the others score 3.0–3.4.
- **Teaching Fellow certification by stage**: All 36 · In training 14 · Certified 0 · Deployed 12.
- **FB learning progress**: AI & ML 47%, Web 49%.
- **Internship outcomes by stage**: Shortlisted 1 · Shared 1 · Interview 1 · Agreement 1 · Placed 0 · Completed 2.
- **Historical trend**: earlier months are recorded snapshots; the latest point is live.

Every panel ends with a "Source: … · drill down" line.

**Indicator library (`/results/library`)**: a table of all 12 indicators with code, name, a Live/Illustrative tag, current value, target, data source and owner. It can be filtered by program.

**Indicator detail (`/results/:id`, for example `/results/ind-su-obs`)** shows:
- The trend against the target.
- Current value, baseline, owner and computation ("Live from platform records").
- The grants that use the indicator.
- The definition: what it measures, how it is calculated and the period.
- **Provenance**, the records behind the number, for example "10 schools · 31 classes · last updated 17 Nov".
- Data checks, for example "No duplicates · 0 rejected rows".
- An **Explain this variance** AI button.

**Targets (`/results/targets`)**: committed targets **per grant**. For example, Northbridge's grant commits to pupils reached, learning gain, pupil attendance and TFs certified.

**Annual results (`/results/annual`)** covers the annual pupil assessment:
- **2025–26 average gain**: +22.4 (pre 48.3 → post 70.7, target +20).
- **Pupils assessed**: 648 of 679 enrolled.
- **2026–27 baseline average**: 49.6 (597 pupils, closed sessions only).
- **Pre-assessment coverage**: 26 / 31 classes closed.
- A by-grade table and the status of every 2026–27 pre-assessment session (Live, Reconciling, Scheduled, Closed).
- The rule shown on the page: *"A class counts in reporting only after its session is reconciled and closed."*

**Evidence library (`/results/evidence`)**: consented stories, photos and quotes, each tagged with its program and indicator. There are 5 items. The Team Pixel bakery photo is "Pending" consent, with faces blurred.

### 4.12 Fundraising & Partnerships (Manage access)

**Overview (`/fundraising`)**

| Tile | Demo value |
|---|---|
| Open pipeline | **USD 805k**, "5 opportunities before submission" (⚠ the amount also includes the USD 200k already submitted; the five opportunities total USD 605k) |
| Active grants | 4 (2 School Upskilling · 2 Future Builders) |
| Obligations next 45 days | 3 |
| Next deadline | 28 Nov, Community Innovation Fund |

There is also a "Pipeline by stage" chart and an "Upcoming obligations" list with a **Draft donor report** action. The AI actions menu offers Research funding opportunities, Analyze eligibility, Draft a proposal and Prepare a donor report.

The other sub-pages:
- **Donors & partners**: 7 organizations (5 donors, 2 partners), each with relationship owner, active grants, pipeline and contact.
- **Opportunities**: a kanban board (Identified, Qualifying, Drafting, Submitted, Awarded, Declined). Cards can be dragged between stages, and opening a card runs an eligibility check.
- **Proposals**: 3 proposals, with section-by-section status (Drafted / To do).
- **Grants**: 4 grants, each with amount, period, number of indicators and open obligations. The grant page (for example gr-1) shows time elapsed (61%), restrictions, live committed indicators, obligations and linked documents.
- **Obligations calendar**: reports, audits and visits owed to donors, by month. It states that "Reminders go out at 30, 14 and 7 days."
- **Reports (report builder)**: choose a grant, then **Draft report** from live indicators and consented evidence. Drafts are sent to the Executive for approval, which is where Rana's decision comes in.
- **Evidence & stories**: the same evidence library as in Results.

### 4.13 Inbox (`/inbox`)

*"One place for everything that needs you."* The tabs are All (3), Approvals & reviews (2), Tasks (0), Grading (0), Registers & forms (0) and Alerts (1). A **Show completed** toggle shows finished items.

Each item has **Open** and **Mark done**. Request approvals also have **Approve** and **Reject** in place, for example on REQ-0007.

> Approving REQ-0007 **from the Inbox or the Operations board** moves the request on, but **does not update the linked executive decision**. "Budget for 6 replacement field tablets" stays pending on the cockpit. The reverse path, approving the *decision*, does update the request. See §9.

### 4.14 My calendar (`/calendar`)

This is one shared calendar of meetings, school visits, trainings, Future Builders sessions, interviews, curriculum reviews, deadlines, grant obligations and leave.

- **Scope switch**: Mine / My team / Organization. **Executives open on "Organization"**, so the November month view is dense with every school observation and coaching check-in.
- **Views**: Month / Week / Day. Event types can be filtered.
- **New event**: create an event with participants and a simulated Google Meet link.
- **"Google Calendar sync: simulated"** label: there is no real Google connection.

Rana's own meetings this period include Ministry liaison follow-up (19 Nov), Board update preparation (24 Nov), Quarterly results review (26 Nov) and Board papers circulated (4 Dec, deadline).

### 4.15 My requests (`/requests`)

Rana has no requests in the demo ("You have no requests yet"). **New request** opens a wizard. She can describe the need in a sentence and AI fills the form for her to review. The request then follows its approval chain.

### 4.16 Read-only program workspaces

These pages are relevant to her as drill-down targets:

- **School Upskilling overview**:
  - Per-school cards showing region, PO, trainer, status, attendance, observation score, last visit, open follow-ups, next visit, MoU status and assessment status. For example, *Cedar Hill: on track, 94.5% attendance, Obs. 3.1/4, visited 12 Nov.*
  - "Your access: View".
  - ⚠ The section is headed "My schools — the schools assigned to you", which is odd wording for an executive.
- **Future Builders overview**:
  - Active students: 24.
  - Session attendance: 92.6% (target 85%).
  - Projects in flight: 6 (3 for real clients).
  - Internship pipeline: 4.
  - Per-pathway cards: AI & ML, Web and Entrepreneurship, 8 students each. Entrepreneurship has "No published course yet".
- **Curriculum overview**:
  - Awaiting review: 1.
  - Lessons reviewed by AI: 49.
  - Published lessons: 36.
  - Teacher and trainer feedback: 10.
  - A recurring difficulty is flagged: *"My first animation": 4 reports, avg 2.3/5.*
- **Operations & HR → People directory**: 22 staff. **Requests** shows every request, for example "In approval: 8 · Approved: 1 · Assigned: 2 · Completed: 3". Rana can approve REQ-0007 and REQ-0012 here because she is the pending approver, even with View access.
- **Admin → Users & roles**: the live permission matrix.

---

## 5. The demo data and how it connects

### 5.1 People the Co-Founder deals with

| Person | Title | Relationship to Rana in the demo |
|---|---|---|
| Karim Nassar | Co-founder & Programs Director | Fellow co-founder. Line manager of the SU PM, FB PM, Curriculum Manager and M&E Officer. Owns strategic priority 1 |
| Maya Saleh | PM, School Upskilling | Requests 2 decisions. Owns 3 risks, SU-05/06/07 and priority 2 |
| Tarek Daher | PM, Future Builders | Owns FB-01/02/04 and priority 3 |
| Joelle Matar | Fundraising & Partnerships Lead (reports to Rana) | Requests the donor-report and go / no-go decisions. Owns the gr-4 risk and priority 4 |
| Ziad Hamdan | Operations & HR Lead (reports to Rana) | Requests the tablet budget. Owns the field-devices risk |
| Mira Chahine | M&E Officer | Owns SU-01/02/03/04 and FB-05. Verifies figures before donor reports |
| Hala Rizk | PO, Future Builders | Owns FB-03 internships |
| Nadine Fares | Safeguarding Lead (reports to Rana) | Owns the host safeguarding-checks risk. The only person who sees safeguarding cases |
| Bassel Najjar | Grants Officer | Owns several obligations and drafting opportunities |

### 5.2 The two programs

- **School Upskilling (SU).** CodeBrave trains and certifies **Teaching Fellows (TFs)**, who teach digital skills in **public partner schools**.
  - There are 12 schools: 10 active and 2 onboarding (Almond Valley, Springfield).
  - There are 762 enrolled pupils. Pupils are children and have **no accounts**.
  - Results are measured with an **annual pupil pre/post assessment** (the learning gain) and **classroom observations** (a 1–4 rubric).
- **Future Builders (FB).** A program for young people aged 15–18 with three pathways: AI & Machine Learning, Web Development and Entrepreneurship.
  - The 2026–27 cohort has 24 active students.
  - Students work on **real client projects**, for example a website for Mount Pine Bakery, and move on to **internships**.

### 5.3 The 12 indicators

| Code | Indicator | Current / target | Live? | Owner | Used in grants |
|---|---|---|---|---|---|
| SU-01 | Pupils reached in partner schools | 762 / 900 | Live | Mira | gr-1, gr-2 |
| SU-02 | Average pupil learning gain (points) | 22.4 / 20 | Live | Mira | gr-1 |
| SU-03 | Pupil classroom attendance rate | 94.1% / 85% | Live | Mira | gr-1 |
| SU-04 | Class register completion rate | 93.5% / 95% | Live | Mira | — |
| SU-05 | TFs certified (cumulative) | 14 / 26 | Live | Maya | gr-1, gr-2 |
| SU-06 | Average classroom observation score (1–4) | 3.0 / 3.0 | Live | Maya | gr-2 |
| SU-07 | Schools visited this month | 100% / 100% | Live | Maya | — |
| FB-01 | Active FB students | 24 / 30 | Live | Tarek | gr-3 |
| FB-02 | FB session attendance rate | 92.6% / 85% | Live | Tarek | gr-3 |
| FB-03 | Internship placements (academic year) | 2 / 12 | Live | Hala | gr-3, gr-4 |
| FB-04 | Client projects delivered | 4 / 6 | **Illustrative** | Tarek | gr-4 |
| FB-05 | Graduates in education, training or work (6 months) | 79% / 80% | **Illustrative** | Mira | gr-3 |

"Live" means the figure is recalculated from the shared records (`src/lib/indicators.ts`). If someone takes a register, certifies a TF or places an intern in another role, the Co-Founder's figures change.

### 5.4 Grants, donors and obligations

| Grant | Donor | Amount | Period | Status | Open obligations |
|---|---|---|---|---|---|
| gr-1 Digital Skills in Public Schools, Phase 2 | Northbridge Foundation | USD 420,000 | Sept 2025 – Aug 2027 | Active | Semi-annual report (15 Dec, Drafting) · Donor field visit (10 Feb) |
| gr-2 Teacher Capacity for Digital Learning | Horizon Education Fund | EUR 260,000 | Jan 2026 – Dec 2027 | Active | Annual learning report (31 Jan) |
| gr-3 Future Builders: Youth Pathways to Work | Atlas Community Trust | USD 180,000 | Mar 2026 – Feb 2027 | Active | Quarterly indicator update (30 Nov, In review) |
| gr-4 Tech for Good Client Projects | Meridian Tech for Good | USD 75,000 | Oct 2025 – Dec 2026 | **Closing** | Final report & financial statement (31 Dec) |

**Funding pipeline** (8 opportunities):

| Opportunity | Funder | Amount | Deadline | Stage |
|---|---|---|---|---|
| Girls in Tech Futures call 2027 | Meridian Tech for Good | USD 120k | 20 Jan | Identified |
| Mentorship Matters | Atlas Community Trust | USD 35k | 1 Mar | Identified |
| Education Resilience Window | Horizon Education Fund | USD 350k | 15 Feb | Qualifying (fit 82%, eligibility 4/5) |
| Youth Employability Grants | Blue Harbor Bank Foundation | USD 60k | 5 Dec | Drafting |
| Community Innovation Fund | Atlas Community Trust | USD 40k | 28 Nov | Drafting |
| Digital Classrooms Challenge | Northbridge Foundation | USD 200k | 30 Oct | Submitted |
| Responsible AI Education Pilot | Meridian Tech for Good | USD 90k | 15 Sept | Awarded |
| Rural Connectivity Fund | Civic Futures Alliance | USD 150k | 1 Aug | Declined |

### 5.5 How the records connect: one chain, end to end

```
Classroom register (teacher)   ─┐
Observation (Project Officer)  ─┼─►  Live indicators (Results)  ─►  Cockpit health cards & "off track"
TF certification (SU PM)       ─┤            │                         │
Internship placement (FB PO)   ─┘            ▼                         ▼
                                     Grant targets (gr-1…gr-4)   "Ask owner to investigate" → owner's Inbox
                                             │
                                             ▼
                         Donor report drafted from live figures (Fundraising)
                                             │
                                             ▼
                         Executive decision "Approve report…" (Rana)
                                             │
                                             ▼
                      Obligation → Approved → submitted to donor → donor portal
```

Concrete links in the data:
- **Decision dec-1** is linked to **obligation obl-1**, the Northbridge semi-annual report for **grant gr-1**. Gr-1 commits to SU-01, SU-02, SU-03 and SU-05.
- **Decision dec-2** is linked to **opportunity opp-2** (Horizon, USD 350k).
- **Decision dec-4** is linked to **request REQ-0007** (6 tablets, USD 2,100). It is also connected to **risk rsk-5** ("Field devices unreliable…", whose mitigation is "replace 6 tablets") and to the 10 Nov meeting follow-up "Prepare tablet replacement budget".
- **Risk rsk-1** (declining pupil attendance at one school) is the Stonebridge story:
  - The 10 Nov meeting follow-up is "Investigate Stonebridge attendance decline".
  - Stonebridge's observation score is 1.9, the lowest of any school.
  - The SU PM was notified that "Stonebridge pupil attendance is down 18 pts over 6 weeks".
  - Request REQ-0014 is for "Extra coaching support for Stonebridge".
- **Risk rsk-3** (gr-4 closing with an open client project) connects to the grant closing on 31 Dec and to the client milestones still running into January.

---

## 6. AI for the Co-Founder

**All AI in the prototype is simulated.** Answers are produced by rule-based code from the demo records (`src/ai/`). No AI model or provider is connected. The interface labels this throughout ("Simulated AI").

### 6.1 Where AI appears for this role

| Place | What it does now |
|---|---|
| **Your briefing** card (cockpit) | Four calculated bullets: decisions, off-track indicators, obligations, one insight. Refresh; discuss in the AI Workspace |
| **Insights from AI** card (cockpit) | Two cross-workspace patterns with charts and "Explain" / "Ask … to investigate" |
| **Explain** buttons (cockpit, indicator detail) | Opens the AI side panel with a prepared question about that indicator |
| **AI actions** menu on Executive Overview | Briefing · Explain indicator changes · Risks and opportunities · Suggest strategic actions |
| **Draft November report** (Executive → Reports) | Draft highlights from live figures, with "Save as draft document" |
| **Ask AI** (top bar) | Side panel that knows which page you are on |
| **AI Workspace** (`/ai`) | Full-page assistant with saved conversations. Rana's seeded ones are "Weekly briefing" (Mon) and "Board deck outline" (last week) |
| **AI Discover** (`/ai/discover`) | "Found in your work": the observation/learning-gain pattern (7 schools at 3.0+, 2 below) and "Your weekly briefing is ready to generate" (4 pending decisions). Then four role recommendations |
| **AI & your data** (`/ai/trust`) | What AI may use for Rana, plus her AI activity log |
| Fundraising AI actions | Research opportunities, eligibility check, draft proposal, draft donor report |

### 6.2 What the simulated AI can actually answer for Rana

| Prompt (as offered in the UI) | Response |
|---|---|
| "Give me this week's executive briefing" | The four-bullet briefing, with sources and suggested follow-ups |
| "Explain the change in observation scores and learning gain" | Text comparing +23.6 and +17.8 points, a per-school chart, a "relationship, not proof of cause" note, three source links, and a proposed action **"Ask Maya Saleh to investigate"** that creates her Inbox task once Rana confirms |
| "What are our top risks and opportunities?" / "Suggest strategic actions" | A table of the top 3 risks, a table of 2 active opportunities and three suggested actions |
| "Create a board presentation outline for December" | A six-slide outline (Where we are; Learning results; Teaching Fellows; Future Builders; Risks & decisions; Next quarter), speaker notes for slide 2, and **"Create the slides in Google Slides (simulated)"**, which saves a document record |
| "Draft the monthly management report" | Highlights from live indicators and "Save as draft document" |
| Suggested chips: "How are we doing on our strategic priorities?", "Summarise open requests", "Which TFs are ready for certification?" | Scripted answers from records |
| General tasks: analyze a spreadsheet, draft an email, summarize meeting notes, translate (Arabic ⇄ English), brainstorm, plan my week, extract dates and amounts | Generic simulated answers. Some use sample fictional files |

**Every answer shows its working:**
- The "agent" that produced it, for example *Reporting & Insights Agent*.
- The steps it followed.
- Its **sources**, as links.
- Its reasoning.
- The data classes used.

Proposed actions **never apply without Rana confirming**.

### 6.3 Governance: what AI refuses for her

These rules are enforced in `governance()` in `src/ai/engine.ts`, before any answer is produced:

- **Safeguarding cases or incidents.** Refused for everyone, *"including leadership"*. The AI points to "Report a concern" and the Safeguarding Lead.
- **Individual pupil information**, for example "which pupils…" or "pupil names". Refused because Rana lacks the `pupil-data` grant. The AI offers class- or school-level figures instead.
- **Salaries or payroll.** Refused because Rana lacks the `staff-HR` grant.

**AI & your data** shows Rana's table:

| Information | Can AI use it? |
|---|---|
| General organizational information | Yes |
| Financial information | Yes |
| Staff HR records | No |
| Learner records (Future Builders, Teaching Fellows) | No |
| Information about students under 18 | No |
| School pupil data (children) | Limited: aggregated only |
| Safeguarding records | No (never, for any role) |

Her recent AI activity shows: *16 Nov 09:05 · Answered: "Give me this week's executive briefing" · Results & Indicators (live) · standard.*

### 6.4 AI capabilities that could be valuable to an executive (conceptual, not built)

These ideas follow from the existing design and data and stay within the same governance rules:

1. **Decision memos.** For each pending decision, a one-page brief covering options, cost, impact on indicators and grants, risks, and the requester's case, drafted before Rana opens it.
2. **"What changed since I last looked?"** A real diff of indicators, risks and decisions since her last visit, instead of a fixed weekly briefing.
3. **Forecasting against targets.** For example: "At the current rate, internship placements will reach X by August; the target of 12 needs Y more placements per month."
4. **Grant-compliance watch.** Spend and indicator progress compared with each grant's commitments and restrictions, with early warning before obligations fall due. This fits risk rsk-3 (gr-4 closing).
5. **Meeting copilot.** Pre-read packs for the auto-generated agenda, live note-taking that records decisions into the Decisions log, and follow-ups as Inbox tasks. This would close the "Minutes create follow-up tasks" gap.
6. **Board and donor narrative.** A full board deck or donor narrative assembled from live figures and consented evidence, with every number cited.
7. **Escalation tracking.** Following up "Ask … to investigate" requests that have not been answered, and summarising responses when they arrive.
8. **Scenario questions.** For example: "If we add two schools in January, what happens to PO workload and the visit-coverage indicator?", using the Teams & workload data.

---

## 7. What is implemented, simulated or conceptual

**Implemented:** works in the prototype on the fictional data and changes shared demo state for the session.
**Simulated:** looks and behaves like the real thing, but nothing real happens behind it.
**Conceptual:** described or implied in the interface, but not built.

| Capability | Status | Notes |
|---|---|---|
| Role-based navigation and access levels (Manage / View / Aggregated / none) | Implemented | Enforced in the interface only. There is no server |
| Cockpit: health cards, attention list, upcoming list | Implemented | Live calculations from demo records |
| Live indicators recalculating when other roles act | Implemented | 10 of 12 are live; FB-04 and FB-05 are illustrative |
| Approve / Decline / Defer decisions with downstream effects | Implemented | Updates obligation, opportunity, request, Inbox, notifications, activity |
| "Ask … to investigate" → Inbox task and notification for the owner | Implemented | No reply loop back to Rana |
| Risk register, heat map, Add risk | Implemented | Add only. No edit, re-score or close |
| Auto-built meeting agenda; tick-off follow-ups | Implemented | No minutes capture, no new meetings |
| Strategic priorities page | Implemented (display) | Progress values are static, not linked to live indicators |
| Teams & workload | Implemented (heuristic) | Load % is a demonstration formula |
| Projects & milestones | Implemented (display) | Two rows are hard-coded |
| Executive reports list | Static | A hard-coded list. Reports cannot be opened |
| Results dashboard, indicator library, detail with provenance, targets, annual results, evidence | Implemented | Pupil data aggregated |
| Fundraising pipeline, grants, obligations, report builder | Implemented | Opportunity detail page (`/fundraising/opportunities/opp-2`) is still a Phase A placeholder |
| Inbox, calendar (Organization view for executives), My requests | Implemented | Google Calendar sync and Meet links are simulated |
| Briefing, insights, Explain, board outline, report drafts | **Simulated AI** | Rule-based text from real demo figures. No AI model |
| "Create the slides in Google Slides", "Save to Documents" | **Simulated** | Creates a document record in the demo only |
| Donor submission, reminders at 30/14/7 days | **Simulated / conceptual** | Status changes only. Nothing is emailed |
| Persistence | Session only | Data lives in the browser tab and **Reset demo** restores it. Nothing is saved to a server |
| Real login, real permissions service, audit storage | **Conceptual** | The AI & your data page says production would enforce these server-side |
| Decision memos, forecasting, compliance watch, meeting copilot | **Conceptual** | See §6.4 |

---

## 8. A normal working day: real-world scenarios

**08:00 — Morning check (Home).**
1. Rana opens the platform and reads **Your briefing**: four decisions waiting, five indicators more than 10% below target and two donor obligations within 30 days.
2. She scans **Needs your attention**. The tablet budget is due in 3 days, so she starts there.

**08:15 — Clear an urgent decision.**
1. On the tablet budget she clicks **See evidence** and reads REQ-0007 on the Operations board: USD 2,100, already approved by Finance, waiting on the "Executive (over USD 1,000)" step. She remembers risk rsk-5 about unreliable field devices.
2. Back on the cockpit she clicks **Approve**.
3. Results: the request moves to its next step, Ziad's team gets a follow-up task, and the activity feed records the decision.

**08:30 — Act on an off-track indicator.**
1. *Internship placements 2 / 12* is the worst figure.
2. She clicks **Explain**, then **See evidence** (`/results/ind-fb-intern`) to see the trend and source.
3. She then clicks **Ask Hala to investigate**. Hala gets a high-priority Inbox task with the evidence link.

**09:00 — Understand a pattern before talking to the SU team.**
1. Under **Insights from AI** she reads that schools with stronger observations gained 23.6 vs 17.8 points.
2. She opens **Results → Visit and observation coverage** and sees Stonebridge at 1.9 and Meadowview at 2.2.
3. She asks Maya to investigate so that coaching is prioritised before the post-assessment.

**11:00 — Ministry liaison follow-up** (calendar). She uses **Programs & impact** to quote the SU figures: 762 pupils, +22.4-point learning gain and 94.1% attendance.

**14:00 — Funding.**
1. In **Fundraising → Opportunities** she reviews the Education Resilience Window: Horizon Education Fund, USD 350k, fit 82%, 4 of 5 eligibility criteria met, co-funding still to confirm.
2. She decides **go** in **Decisions**. The opportunity moves to Drafting and Joelle gets the task.

**15:00 — Prepare the board.**
1. In the **AI Workspace** she asks for "Create a board presentation outline for December" and gets six slides with speaker notes.
2. In **Executive → Reports** she clicks **Draft November report** for the monthly management report highlights.

**16:30 — Prepare next Tuesday's management meeting.**
1. She opens **Executive → Meetings**. The 24 Nov agenda already lists every pending decision, both high risks and the four live off-track indicators.
2. She ticks off the 10 Nov follow-up "Prepare tablet replacement budget", now done.
3. She adds a new risk she heard about today in **Risks & issues**. It appears on the agenda automatically.

**Later in the week — Approve the donor report.**
1. After Joelle drafts the Northbridge semi-annual report from live indicators and sends it for approval, Rana approves it in **Decisions**.
2. Obligation obl-1 becomes "Approved, ready to submit".
3. This flow is the Demo Center scenario *"Winning and reporting a grant"*.

**Demo Center scenarios that involve the Co-Founder:**
- *"Running the organization"*: spot what is off track, drill to evidence, add a risk, decide the tablet budget, and see the agenda build itself.
- *"Winning and reporting a grant"*: Fundraising → Co-founder → Donor.
- *"AI that works for everyone"*: starts with the co-founder's cockpit and "Ask a manager to act".

---

## 9. Improvements and open questions

### 9.1 Inconsistencies a co-founder would notice (fix first)

1. **Strategic priorities disagree with live indicators.**
   - Internships show 50% on the priorities page but 17% everywhere else. TF certification shows 46% here but 54% elsewhere. Observation shows 80% here while the indicator is on target.
   - Key results linked to an indicator should calculate their progress from that indicator.
2. **The observation-score alert is stale and its link is broken.**
   - The Inbox alert says "2.8 (target 3.0)" but SU-06 is now 3.0 / 3.0.
   - Its link `/results/indicators` shows "Indicator not found". It should point to `/results/ind-su-obs`, and the alert should be generated from the live value.
3. **The briefing's "most urgent decision" is not the most urgent.** It names the first decision in the list (due 10 Dec) instead of the soonest due (tablets, 20 Nov). It should sort by due date, as the attention list already does.
4. **Approving a request in two places gives two different results.** Approving REQ-0007 from the Inbox or the Operations board does not resolve decision dec-4, so the cockpit still asks for it. One approval should close both.
5. **The pipeline tile mislabels its total.** "USD 805k · 5 opportunities before submission" adds in the USD 200k already submitted. The five open opportunities total USD 605k.
6. **The go / no-go "See evidence" link goes to a placeholder.** `/fundraising/opportunities/opp-2` shows "Scaffolded in Phase A". It should open the opportunity card with its eligibility checklist.
7. **The health cards hide the off-track item.** The SU card says "2 off track" but shows only one of them, because TF certification is not among the first three indicators. Off-track indicators should be shown first.
8. **The TF certification chart reads "Certified 0"** next to SU-05 "14 certified". The chart counts current stage (certified TFs who are now deployed count as "Deployed"). The labels need clarifying, for example "Certified, awaiting deployment".
9. **A few wording mismatches:**
   - "You'll be notified when they respond" (there is no response loop).
   - "Minutes create follow-up tasks" (there are no minutes).
   - "My schools — the schools assigned to you" shown to an executive.
   - The suggested strategic action "Decide on the laptop refresh" when the pending decision is about tablets.
   - The Demo Center step that refers to "Indicators against target" on Home, a heading that no longer exists.

### 9.2 Missing functionality an executive would expect

- **A decision record.** A comment or rationale when approving, declining or deferring, and a searchable decision log. Today a decision changes only its status.
- **A full risk lifecycle.** Choose likelihood, impact and owner when adding a risk; edit, re-score, escalate and close risks; keep a history per risk.
- **Escalation tracking.** A "Sent by me" view of investigation requests with their status and responses.
- **Meetings.** Create meetings, capture minutes and decisions live, and generate follow-up tasks (as the page description promises).
- **Openable reports.** Board and management reports that open, with an approve / publish step like donor reports.
- **Finance view.** Budget against actuals and burn rate per grant. Rana has the `financial` grant, but there is no organization-level finance summary.
- **Trend and comparison.** Period-over-period change on the cockpit ("SU-01 +12 since last month"), not just current against target.
- **Delegation.** Assign a decision to Karim (the second co-founder), or note that the decision needs both co-founders.
- **Export and print.** A board pack PDF with the cockpit snapshot.

### 9.3 Information that may be unnecessary for this role

- The **Organization** calendar view as the default is very dense: every observation and coaching check-in appears. "Mine" plus leadership events (deadlines, obligations, board) may be a better default for an executive.
- **Teams & workload** lists everyone, including roles with no assignments, each at a 20% base. A filtered "people at or above 75%" view would be more actionable.
- **Admin** and the deep program sub-pages (rosters, sync monitor, form builder) are visible but rarely useful to a co-founder. They could be folded behind "Explore programs".

### 9.4 Opportunities that preserve the current design and vision

- Keep the **"only what needs leadership"** principle, and add a **"why now"** ranking to the attention list that combines urgency, financial size and the grant at stake.
- Connect the **Strategic priorities** to live indicators and to the attention list, for example "Priority 3 at risk: internships 17%".
- Make each **Explain** answer end in a concrete choice: ask the owner, add a risk, or put the item on the meeting agenda.
- Show the **provenance badge**, Live or Illustrative, everywhere a number appears, as the Results pages already do.

### 9.5 Questions to ask in the meeting

1. Which decisions truly need a co-founder today, and what are the real approval thresholds (the prototype uses USD 1,000)?
2. Do both co-founders decide together, or does each own specific areas (Executive Director vs Programs Director)?
3. Which indicators does the board actually track, and how often (monthly or quarterly)?
4. Should deferring a donor-report decision send the report back to drafting, as it does now?
5. How are risks managed today (likelihood × impact? who scores them? how often reviewed)?
6. What does the weekly management meeting produce today: minutes, decisions, action lists? Where are they kept?
7. Which finance information should the co-founder see in the platform, and which stays in the finance system?
8. What would make the weekly briefing genuinely useful? What would it need to replace?

---

## 10. Glossary

| Term | Meaning |
|---|---|
| **Cockpit** | The executive dashboard: health, decisions, off-track items, risks, upcoming |
| **Indicator** | A measured figure with a target, for example "Pupils reached". Codes: SU-xx for School Upskilling, FB-xx for Future Builders |
| **Live vs illustrative** | Live figures are calculated from platform records; illustrative ones are fixed sample values, marked with \* |
| **Off track** | Below 95% of target on the cockpit. The briefing uses "more than 10% below target" |
| **Baseline** | The starting value before the current period |
| **Provenance** | The records a number comes from, and when they were last updated |
| **Learning gain** | Average post-assessment score minus pre-assessment score for pupils, in points |
| **Observation score** | A rating from 1 to 4 of a Teaching Fellow's lesson, recorded during school visits |
| **TF (Teaching Fellow)** | A trained, certified teacher deployed to a partner school by School Upskilling |
| **PM / PO** | Project Manager / Project Officer |
| **M&E** | Monitoring & Evaluation: the function that owns and verifies indicator figures |
| **Obligation** | Something owed to a donor (a report, audit or visit) by a due date |
| **Opportunity / pipeline** | A possible new grant, moving through the stages Identified → Qualifying → Drafting → Submitted → Awarded/Declined |
| **Go / no-go** | The decision whether to pursue an opportunity |
| **Fit** | How well an opportunity matches CodeBrave, as a % |
| **Restricted grant** | Funding that may be spent only on specified activities |
| **No-cost extension** | Extending a grant's end date without extra money |
| **MoU** | Memorandum of Understanding: the partnership agreement with a school |
| **Risk score (L × I)** | Likelihood (1–5) × impact (1–5). 12 or more counts as high on the cockpit |
| **OKR / key result** | Objective and measurable key results: the format of the Strategic priorities page |
| **Grant (permission)** | In access terms, a data permission such as `financial` or `pupil-data`, not a donor grant |
| **Aggregated** | Shown only as totals or averages (school, grade or class), never per child |
| **Reconciled / closed session** | An assessment session whose submissions have been checked. Only then does it count in results |
| **Simulated** | Behaves realistically in the prototype; nothing real happens behind it |

---

## 11. Where this lives in the code

| Topic | File |
|---|---|
| Persona definition | `src/config/personas.ts` |
| Access matrix | `src/config/access.ts` |
| Sidebar items | `src/config/navigation.ts` |
| Home (exec → cockpit) | `src/pages/staff/Home.tsx` |
| Cockpit, briefing, attention list, investigate action | `src/pages/exec/Cockpit.tsx` |
| Overview, Programs & impact, Priorities, Decisions | `src/pages/exec/ExecPages.tsx` |
| Teams & workload, Projects & milestones, Reports | `src/pages/exec/ExecPages2.tsx` |
| Risks, Meetings | `src/pages/exec/ExecPages3.tsx` |
| Decision effects | `src/store/execActions.ts` |
| Live indicator calculation | `src/lib/indicators.ts` |
| Indicators, grants, obligations, opportunities, risks, decisions, priorities | `src/data/seed/org.ts` |
| Staff, requests, Inbox, notifications, activity | `src/data/seed/people.ts`, `src/data/seed/work.ts` |
| Executive AI answers and governance | `src/ai/contextual.ts`, `src/ai/general.ts`, `src/ai/engine.ts`, `src/ai/discovery.ts` |
| Demo Center scenarios | `src/demo/scenarios.ts` |
