import type { Decision, FundOpportunity, Grant, Indicator, KBArticle, Obligation, Priority, Risk } from "../types";

const P = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const s = (vals: number[]) => vals.map((value, i) => ({ period: `${P[i]} 2026`, value }));

export const indicators: Indicator[] = [
  { id: "ind-su-reach", code: "SU-01", name: "Pupils reached in partner schools", program: "SU", unit: "#", target: 900, baseline: 610, series: s([640, 640, 640, 702, 778, 790]), source: "Class rosters (School Upskilling)", ownerId: "s-mira", grantIds: ["gr-1", "gr-2"] },
  { id: "ind-su-gain", code: "SU-02", name: "Average pupil learning gain (pre → post, points)", program: "SU", unit: "score", target: 20, baseline: 14, series: s([22.4, 22.4, 22.4, 22.4, 22.4, 22.4]), source: "Assessment Hub: pupil pre/post 2025–26", ownerId: "s-mira", grantIds: ["gr-1"] },
  { id: "ind-su-att", code: "SU-03", name: "Pupil classroom attendance rate", program: "SU", unit: "%", target: 85, baseline: 80, series: s([0, 0, 0, 0, 88, 86]), source: "Attendance service: pupil registers (aggregated)", ownerId: "s-mira", grantIds: ["gr-1"] },
  { id: "ind-su-reg", code: "SU-04", name: "Class register completion rate", program: "SU", unit: "%", target: 95, baseline: 90, series: s([0, 0, 0, 0, 96, 93]), source: "Attendance service: scheduled vs submitted registers", ownerId: "s-mira", grantIds: [] },
  { id: "ind-su-cert", code: "SU-05", name: "Teaching Fellows certified (cumulative)", program: "SU", unit: "#", target: 26, baseline: 0, series: s([12, 12, 12, 12, 12, 12]), source: "SU certification decisions", ownerId: "s-maya", grantIds: ["gr-1", "gr-2"] },
  { id: "ind-su-obs", code: "SU-06", name: "Average classroom observation score (1–4)", program: "SU", unit: "score", target: 3, baseline: 2.6, series: s([2.9, 2.9, 2.9, 2.8, 2.9, 2.8]), source: "Assessment Hub: observation rubric", ownerId: "s-maya", grantIds: ["gr-2"] },
  { id: "ind-su-visit", code: "SU-07", name: "Schools visited this month", program: "SU", unit: "%", target: 100, baseline: 80, series: s([90, 40, 0, 100, 100, 70]), source: "Visits & observations", ownerId: "s-maya", grantIds: [] },
  { id: "ind-fb-active", code: "FB-01", name: "Active Future Builders students", program: "FB", unit: "#", target: 30, baseline: 18, series: s([14, 14, 0, 24, 24, 24]), source: "FB enrolments", ownerId: "s-tarek", grantIds: ["gr-3"] },
  { id: "ind-fb-att", code: "FB-02", name: "FB session attendance rate", program: "FB", unit: "%", target: 85, baseline: 78, series: s([86, 0, 0, 91, 88, 84]), source: "Attendance service: FB registers", ownerId: "s-tarek", grantIds: ["gr-3"] },
  { id: "ind-fb-intern", code: "FB-03", name: "Internship placements (academic year)", program: "FB", unit: "#", target: 12, baseline: 6, series: s([6, 8, 9, 0, 0, 0]), source: "FB internships", ownerId: "s-hala", grantIds: ["gr-3", "gr-4"] },
  { id: "ind-fb-client", code: "FB-04", name: "Client projects delivered", program: "FB", unit: "#", target: 6, baseline: 3, series: s([4, 4, 4, 0, 0, 0]), source: "FB client projects", ownerId: "s-tarek", grantIds: ["gr-4"] },
  { id: "ind-fb-grad", code: "FB-05", name: "Graduates in education, training or work (6 months)", program: "FB", unit: "%", target: 80, baseline: 70, series: s([0, 0, 0, 0, 0, 79]), source: "Alumni follow-up survey", ownerId: "s-mira", grantIds: ["gr-3"] },
];

export const grants: Grant[] = [
  { id: "gr-1", donorId: "org-do-1", title: "Digital Skills in Public Schools, Phase 2", program: "SU", amount: 420000, currency: "USD", start: "2025-09-01", end: "2027-08-31", indicatorIds: ["ind-su-reach", "ind-su-gain", "ind-su-att", "ind-su-cert"], status: "Active", restrictions: "Restricted to School Upskilling delivery and TF training." },
  { id: "gr-2", donorId: "org-do-2", title: "Teacher Capacity for Digital Learning", program: "SU", amount: 260000, currency: "EUR", start: "2026-01-01", end: "2027-12-31", indicatorIds: ["ind-su-cert", "ind-su-obs", "ind-su-reach"], status: "Active", restrictions: "TF training, coaching and observation only." },
  { id: "gr-3", donorId: "org-do-3", title: "Future Builders: Youth Pathways to Work", program: "FB", amount: 180000, currency: "USD", start: "2026-03-01", end: "2027-02-28", indicatorIds: ["ind-fb-active", "ind-fb-att", "ind-fb-intern", "ind-fb-grad"], status: "Active", restrictions: "FB cohort delivery, mentorship and internships." },
  { id: "gr-4", donorId: "org-do-4", title: "Tech for Good Client Projects", program: "FB", amount: 75000, currency: "USD", start: "2025-10-01", end: "2026-12-31", indicatorIds: ["ind-fb-client", "ind-fb-intern"], status: "Closing", restrictions: "Client project delivery and student stipends." },
];

export const obligations: Obligation[] = [
  { id: "obl-1", grantId: "gr-1", title: "Semi-annual narrative & indicator report", due: "2026-12-15", status: "Drafting", ownerId: "s-joelle" },
  { id: "obl-2", grantId: "gr-4", title: "Final report & financial statement", due: "2026-12-31", status: "Upcoming", ownerId: "s-bassel" },
  { id: "obl-3", grantId: "gr-3", title: "Quarterly indicator update", due: "2026-11-30", status: "In review", ownerId: "s-bassel" },
  { id: "obl-4", grantId: "gr-2", title: "Annual learning report (pupil pre/post results)", due: "2027-01-31", status: "Upcoming", ownerId: "s-joelle" },
  { id: "obl-5", grantId: "gr-1", title: "Donor field visit (two schools)", due: "2027-02-10", status: "Upcoming", ownerId: "s-maya" },
  { id: "obl-6", grantId: "gr-3", title: "Q3 indicator update", due: "2026-08-31", status: "Submitted", ownerId: "s-bassel" },
];

export const opportunities: FundOpportunity[] = [
  { id: "opp-1", title: "Girls in Tech Futures call 2027", funder: "Meridian Tech for Good", amount: 120000, deadline: "2027-01-20", stage: "Identified", program: "FB", ownerId: "s-joelle" },
  { id: "opp-2", title: "Education Resilience Window", funder: "Horizon Education Fund", amount: 350000, deadline: "2027-02-15", stage: "Qualifying", fit: 82, program: "SU", ownerId: "s-joelle",
    eligibility: [{ item: "Registered non-profit for 3+ years", met: true }, { item: "Works in public schools", met: true }, { item: "Teacher training component", met: true }, { item: "Audited accounts for last 2 years", met: true }, { item: "Co-funding of at least 10%", met: null }] },
  { id: "opp-3", title: "Youth Employability Grants", funder: "Blue Harbor Bank Foundation", amount: 60000, deadline: "2026-12-05", stage: "Drafting", fit: 76, program: "FB", ownerId: "s-bassel" },
  { id: "opp-4", title: "Community Innovation Fund", funder: "Atlas Community Trust", amount: 40000, deadline: "2026-11-28", stage: "Drafting", fit: 68, program: "Org", ownerId: "s-bassel" },
  { id: "opp-5", title: "Digital Classrooms Challenge", funder: "Northbridge Foundation", amount: 200000, deadline: "2026-10-30", stage: "Submitted", fit: 88, program: "SU", ownerId: "s-joelle" },
  { id: "opp-6", title: "Responsible AI Education Pilot", funder: "Meridian Tech for Good", amount: 90000, deadline: "2026-09-15", stage: "Awarded", fit: 90, program: "FB", ownerId: "s-joelle" },
  { id: "opp-7", title: "Rural Connectivity Fund", funder: "Civic Futures Alliance", amount: 150000, deadline: "2026-08-01", stage: "Declined", fit: 45, program: "SU", ownerId: "s-bassel" },
  { id: "opp-8", title: "Mentorship Matters", funder: "Atlas Community Trust", amount: 35000, deadline: "2027-03-01", stage: "Identified", program: "FB", ownerId: "s-carla" },
];

export const risks: Risk[] = [
  { id: "rsk-1", title: "Declining pupil attendance at one partner school", area: "School Upskilling", category: "Program delivery", likelihood: 4, impact: 3, ownerId: "s-maya", status: "Open", reviewDate: "2026-11-24",
    description: "Pupil attendance at Stonebridge Public School has fallen across the term. If it continues, pupils miss practice time and the school pulls down the attendance figure (SU-03) reported to Northbridge.",
    mitigation: "PO investigation, principal meeting, timetable review.", related: { kind: "school", id: "sch-08", label: "Stonebridge Public School" },
    history: [{ at: "2026-11-10", by: "s-karim", text: "Raised in the management meeting; investigation assigned to Maya" }, { at: "2026-11-12", by: "s-maya", text: "Follow-up created for Lina Farah (visit and principal meeting)" }] },
  { id: "rsk-2", title: "Two TFs below the certification attendance threshold", area: "School Upskilling", category: "People", likelihood: 3, impact: 3, ownerId: "s-maya", status: "Mitigating", reviewDate: "2026-11-28",
    description: "Two Teaching Fellows in Cohort 2026–27 are below the 80% training attendance needed for certification.",
    mitigation: "Catch-up sessions; individual check-ins with trainer.", related: { kind: "project", id: "op-tf", label: "TF Cohort 2026–27 training & certification" },
    history: [{ at: "2026-11-14", by: "s-maya", text: "Catch-up sessions scheduled; extension of one week requested (decision pending)" }] },
  { id: "rsk-3", title: "Grant gr-4 closes Dec 31 with one client project still open", area: "Fundraising", category: "Funding", likelihood: 3, impact: 4, ownerId: "s-joelle", status: "Open", reviewDate: "2026-11-30",
    description: "Tech for Good Client Projects (USD 75,000) ends on 31 December. One client project is still in delivery and the final report and financial statement are due the same day.",
    mitigation: "Agree a no-cost extension or reallocate to gr-3.", related: { kind: "grant", id: "gr-4", label: "Tech for Good Client Projects" },
    history: [{ at: "2026-11-05", by: "s-joelle", text: "Risk opened after the grant review" }] },
  { id: "rsk-4", title: "Internship host safeguarding checks incomplete", area: "Future Builders", category: "Safeguarding", likelihood: 2, impact: 5, ownerId: "s-nadine", status: "Mitigating", reviewDate: "2026-12-01",
    description: "Some internship hosts have not completed safeguarding checks. Students are minors, so no placement can start before the checks pass.",
    mitigation: "No placements with hosts until checks pass (enforced by platform).", related: { kind: "program", id: "FB", label: "Future Builders internships" },
    history: [{ at: "2026-10-30", by: "s-nadine", text: "Platform rule enabled: placements blocked until host checks pass" }] },
  { id: "rsk-5", title: "Field devices unreliable for offline data collection", area: "Operations", category: "Data & technology", likelihood: 3, impact: 3, ownerId: "s-ziad", status: "Open", reviewDate: "2026-11-20",
    description: "Several field tablets fail during offline collection, which delays observation and register uploads.",
    mitigation: "Device audit; replace 6 tablets; offline spike in build stage.", related: { kind: "request", id: "REQ-0007", label: "REQ-0007 · 6 replacement field tablets" },
    history: [{ at: "2026-11-08", by: "s-ziad", text: "Device audit completed: 6 tablets to replace" }] },
  { id: "rsk-6", title: "MoU renewals due at two schools", area: "School Upskilling", category: "Operations", likelihood: 2, impact: 3, ownerId: "s-maya", status: "Mitigating", reviewDate: "2026-12-15",
    description: "Two partner school agreements (MoUs) are due for renewal.", mitigation: "Renewal meetings scheduled.", related: { kind: "program", id: "SU", label: "School Upskilling partner schools" },
    history: [{ at: "2026-11-01", by: "s-maya", text: "Renewal meetings scheduled with both principals" }] },
];

export const decisions: Decision[] = [
  { id: "dec-1", obligationId: "obl-1", title: "Approve semi-annual report to Northbridge Foundation", context: "Draft prepared by Fundraising with indicator figures verified by M&E.", requestedBy: "s-joelle", due: "2026-12-10", status: "Pending", link: "/executive/reports/rp-5",
    category: "Reporting", department: "Fundraising", priority: "High", ownerId: "s-rana",
    background: "Northbridge Foundation funds Digital Skills in Public Schools, Phase 2 (gr-1, USD 420,000). The semi-annual narrative and indicator report is due on 15 December.",
    why: "Donor reports need co-founder approval before submission. Approving by 10 December leaves time for the submission step.",
    impact: { amount: 420000, currency: "USD", text: "Keeps the gr-1 grant in good standing (USD 420,000, active until Aug 2027)." },
    implications: [{ option: "Approve", text: "The report is marked approved and the obligation moves to Approved, ready to submit." }, { option: "Decline", text: "The report returns to Drafting with your comments for Joelle." }, { option: "Defer", text: "Stays pending; the 15 December deadline does not move." }],
    evidence: [{ label: "Report draft (Reports)", link: "/executive/reports/rp-5" }, { label: "Grant gr-1 and its indicators", link: "/fundraising/grants/gr-1" }, { label: "SU-01 Pupils reached", link: "/results/ind-su-reach" }, { label: "SU-05 Teaching Fellows certified", link: "/results/ind-su-cert" }],
    related: [{ kind: "grant", id: "gr-1", label: "Digital Skills in Public Schools, Phase 2" }, { kind: "obligation", id: "obl-1", label: "Semi-annual narrative & indicator report" }],
    history: [{ at: "2026-11-15", by: "s-joelle", text: "Sent for approval" }] },
  { id: "dec-2", opportunityId: "opp-2", title: "Go / no-go: Education Resilience Window (USD 350k)", context: "Eligibility 4 of 5 criteria met; co-funding to confirm.", requestedBy: "s-joelle", due: "2026-11-25", status: "Pending", link: "/fundraising/opportunities/opp-2",
    category: "Funding", department: "Fundraising", priority: "High", ownerId: "s-rana",
    background: "Horizon Education Fund’s Education Resilience Window funds teacher training in public schools. Application deadline: 15 February 2027.",
    why: "A go decision starts proposal drafting now. The open question is the 10% co-funding requirement (USD 35,000).",
    impact: { amount: 350000, currency: "USD", text: "Potential USD 350,000 for School Upskilling. Needs USD 35,000 co-funding (10%)." },
    implications: [{ option: "Go", text: "Opportunity moves to Drafting; Joelle starts the proposal. Co-funding must be confirmed before submission." }, { option: "No-go", text: "Opportunity is marked Declined and removed from the pipeline." }, { option: "Defer", text: "Stays in Qualifying. Drafting time before the deadline shrinks." }],
    evidence: [{ label: "Opportunity and eligibility checklist", link: "/fundraising/opportunities/opp-2" }, { label: "SU-06 Observation score", link: "/results/ind-su-obs" }],
    related: [{ kind: "opportunity", id: "opp-2", label: "Education Resilience Window" }],
    history: [{ at: "2026-11-16", by: "s-joelle", text: "Eligibility check completed (4 of 5 met); go / no-go requested" }] },
  { id: "dec-3", title: "Extend TF cohort 2026–27 training by one week", context: "Requested by SU PM to accommodate catch-up sessions.", requestedBy: "s-maya", due: "2026-11-24", status: "Pending", link: "/school-upskilling/teaching-fellows",
    category: "Program", department: "School Upskilling", priority: "Medium", ownerId: "s-karim",
    background: "Two Teaching Fellows are below the 80% training attendance threshold needed for certification (risk rsk-2).",
    why: "One extra week lets both catch up instead of failing certification. Certification would move one week later than the planned 18 December.",
    impact: { text: "Certification for the whole cohort moves one week later. No budget figure was attached to the request." },
    implications: [{ option: "Approve", text: "Training calendar extends by a week; both TFs can still certify." }, { option: "Decline", text: "Certification stays on 18 December; the two TFs may not certify this cohort." }, { option: "Defer", text: "Catch-up planning is on hold until you decide." }],
    evidence: [{ label: "Teaching Fellows and attendance", link: "/school-upskilling/teaching-fellows" }, { label: "SU-05 Teaching Fellows certified", link: "/results/ind-su-cert" }, { label: "Risk: two TFs below threshold", link: "/executive/risks?r=rsk-2" }],
    related: [{ kind: "project", id: "op-tf", label: "TF Cohort 2026–27 training & certification" }],
    history: [{ at: "2026-11-14", by: "s-maya", text: "Requested" }] },
  { id: "dec-4", requestId: "REQ-0007", title: "Budget for 6 replacement field tablets", context: "Ops request REQ-0007 above the line-manager approval limit.", requestedBy: "s-ziad", due: "2026-11-20", status: "Pending", link: "/operations/requests",
    category: "Budget", department: "Operations & HR", priority: "High", ownerId: "s-rana",
    background: "The November device audit found 6 field tablets that fail during offline data collection. Finance approved the request on 12 November.",
    why: "Purchases above USD 1,000 need a co-founder. Field teams depend on the tablets for observations and registers.",
    impact: { amount: 2100, currency: "USD", text: "USD 2,100 from the operations budget." },
    implications: [{ option: "Approve", text: "REQ-0007 is approved and Operations can order the tablets." }, { option: "Decline", text: "REQ-0007 is rejected; the device risk (rsk-5) stays open." }, { option: "Defer", text: "The request waits at the executive step." }],
    evidence: [{ label: "Request REQ-0007", link: "/operations/requests" }, { label: "Risk: field devices unreliable", link: "/executive/risks?r=rsk-5" }, { label: "Assets register", link: "/operations/assets" }],
    related: [{ kind: "request", id: "REQ-0007", label: "REQ-0007 · 6 replacement field tablets" }, { kind: "project", id: "op-tab", label: "Field device replacement" }],
    history: [{ at: "2026-11-11", by: "s-ziad", text: "Request submitted" }, { at: "2026-11-12", by: "s-ghassan", text: "Finance step approved" }] },
  { id: "dec-5", title: "Adopt annual pupil pre/post assessment as standard", context: "Agreed with all partner schools for 2026–27.", requestedBy: "s-maya", due: "2026-09-10", status: "Approved",
    category: "Program", department: "School Upskilling", priority: "Medium", ownerId: "s-karim", decidedBy: "s-karim", decidedAt: "2026-09-08",
    rationale: "One comparable measure of learning across all schools. Partner schools agreed; M&E owns the method.",
    history: [{ at: "2026-09-02", by: "s-maya", text: "Requested" }, { at: "2026-09-08", by: "s-karim", text: "Approved" }] },
];

export const priorities: Priority[] = [
  { id: "pri-1", objective: "Every pupil in partner schools gains measurable digital skills", ownerId: "s-karim", department: "School Upskilling", deadline: "2027-06-30", contributors: ["s-maya", "s-mira"], initiativeIds: ["op-prepost", "op-net"],
    description: "Reach more pupils in partner schools and show real learning gains, measured with the same annual pre/post assessment everywhere.",
    keyResults: [
    { text: "Average pre→post gain of 20 points", indicatorId: "ind-su-gain", progress: 0 },
    { text: "Reach 900 pupils in 2026–27", indicatorId: "ind-su-reach", progress: 0 },
    { text: "Pupil attendance at or above 85%", indicatorId: "ind-su-att", progress: 0 } ] },
  { id: "pri-2", objective: "Build a certified, well-supported Teaching Fellow corps", ownerId: "s-karim", department: "School Upskilling", deadline: "2027-06-30", contributors: ["s-maya", "s-jad", "s-nour"], initiativeIds: ["op-tf"],
    description: "Certify Teaching Fellows to a consistent standard and support them with coaching once they are deployed in schools.",
    keyResults: [
    { text: "Certify 26 TFs cumulatively", indicatorId: "ind-su-cert", progress: 0 },
    { text: "Average observation score ≥ 3.0", indicatorId: "ind-su-obs", progress: 0 } ] },
  { id: "pri-3", objective: "Future Builders graduates move into work, study or enterprise", ownerId: "s-karim", department: "Future Builders", deadline: "2027-06-30", contributors: ["s-tarek", "s-hala"], initiativeIds: ["op-fbc", "op-gr4"],
    description: "Give young people real project and internship experience that leads to work, further study or their own enterprise.",
    keyResults: [
    { text: "12 internship placements", indicatorId: "ind-fb-intern", progress: 0 },
    { text: "6 client projects delivered", indicatorId: "ind-fb-client", progress: 0 },
    { text: "80% of graduates in education, training or work", indicatorId: "ind-fb-grad", progress: 0 } ] },
  { id: "pri-4", objective: "Diversify and grow funding", ownerId: "s-rana", department: "Fundraising", deadline: "2027-08-31", contributors: ["s-joelle", "s-bassel"], initiativeIds: ["op-gr4"],
    description: "Reduce dependence on a few donors and keep every donor relationship in good standing.",
    keyResults: [
    { text: "Win two new funding awards in 2026–27", current: 1, target: 2, unit: "awards", progress: 0 },
    { text: "All donor reports submitted on time", current: 1, target: 1, unit: "reports due so far", progress: 0 } ] },
];

export const kb: KBArticle[] = [
  { id: "kb-1", title: "Child Safeguarding Policy (summary)", category: "Policy", ownerId: "s-nadine", reviewDue: "2027-03-01", summary: "How to recognise and report a safeguarding concern, and who is designated to handle cases." },
  { id: "kb-2", title: "How to take a class register (teachers)", category: "Guide", ownerId: "s-maya", reviewDue: "2027-01-15", summary: "Mark every pupil, use excused categories only, and submit even when offline." },
  { id: "kb-3", title: "Running annual pupil pre/post assessments", category: "SOP", ownerId: "s-maya", reviewDue: "2027-05-01", summary: "Scheduling, live tracking, handling failed uploads and reconciling before closure." },
  { id: "kb-4", title: "Attendance corrections and approvals", category: "SOP", ownerId: "s-maya", reviewDue: "2027-01-31", summary: "Correction windows, who approves late changes, and why original marks are kept." },
  { id: "kb-5", title: "Equipment and laptop requests", category: "FAQ", ownerId: "s-ziad", reviewDue: "2027-02-01", summary: "What to request, approval limits and expected turnaround." },
  { id: "kb-6", title: "Staff Laptop Policy (summary)", category: "Policy", ownerId: "s-ziad", reviewDue: "2027-06-01", summary: "Care, security and return of CodeBrave devices." },
  { id: "kb-7", title: "Leave policy and requesting time off", category: "Policy", ownerId: "s-reem", reviewDue: "2027-01-01", summary: "Leave types, balances and the approval chain." },
  { id: "kb-8", title: "Guardian consent: what we collect and why", category: "Guide", ownerId: "s-nadine", reviewDue: "2027-04-01", summary: "Consent types for Future Builders students and how activation is gated." },
  { id: "kb-9", title: "Publishing a curriculum version", category: "SOP", ownerId: "s-yasmin", reviewDue: "2027-02-15", summary: "Review, approval and publishing to the Student or TF portal; pinned cohort versions." },
  { id: "kb-10", title: "Writing a donor report with indicator evidence", category: "Guide", ownerId: "s-joelle", reviewDue: "2027-03-15", summary: "Using the report builder, citing indicators and getting approval." },
];
