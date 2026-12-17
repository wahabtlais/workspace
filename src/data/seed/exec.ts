import type { AgentPolicy, ExecReport, InboxItem, InfoRequest, KBArticle, Meeting, OrgProject } from "../types";

/* Leadership records for the two co-founders. All fictional; every figure is either taken from
   another seed record (decisions, obligations, projects) or labelled as a dated snapshot. */

export const orgProjects: OrgProject[] = [
  { id: "op-tf", name: "Teaching Fellow Cohort 2026–27: training & certification", purpose: "Train and certify the 2026–27 Teaching Fellows so they can be deployed in partner schools.", program: "SU", department: "School Upskilling", ownerId: "s-maya", start: "2026-09-01", end: "2026-12-18",
    milestones: [{ title: "Recruitment and selection", due: "2026-08-15", status: "Done" }, { title: "Mid-training checkpoint", due: "2026-10-20", status: "Done" }, { title: "Catch-up sessions for 2 TFs", due: "2026-11-28", status: "In progress" }, { title: "Decision: one-week extension", due: "2026-11-24", status: "In progress", decisionId: "dec-3" }, { title: "Final assessments", due: "2026-12-11", status: "Not started" }, { title: "Certification decisions", due: "2026-12-18", status: "Not started" }],
    dependencies: ["Co-founder decision on the one-week extension (dec-3)", "Training venue availability in December"], riskIds: ["rsk-2"], grantIds: ["gr-1", "gr-2"], indicatorIds: ["ind-su-cert", "ind-su-obs"], link: "/school-upskilling/teaching-fellows",
    health: "At risk", update: "Two TFs are below the 80% training attendance threshold. Catch-up sessions are running; an extension is waiting for a decision." },
  { id: "op-ent", name: "Entrepreneurship Pathway v1.0 publication", purpose: "Replace the pilot materials with a reviewed, structured curriculum for the Entrepreneurship pathway.", program: "FB", department: "Curriculum", ownerId: "s-yasmin", start: "2026-07-01", end: "2026-11-20",
    milestones: [{ title: "Draft modules", due: "2026-10-05", status: "Done" }, { title: "Review and approval (FB PM)", due: "2026-11-10", status: "Done" }, { title: "Publish to the Student Portal", due: "2026-11-20", status: "In progress" }],
    dependencies: ["Curriculum Manager publishes the approved version"], riskIds: [], grantIds: ["gr-3"], indicatorIds: [], link: "/curriculum/cur-ent", update: "Approved on 10 November; ready to publish." },
  { id: "op-fbc", name: "Future Builders 2026–27: client projects", purpose: "Students deliver real projects for local organizations, leading to Demo Day on 16 December.", program: "FB", department: "Future Builders", ownerId: "s-tarek", start: "2026-09-15", end: "2027-01-15",
    milestones: [], fbProjectIds: ["prj-01", "prj-03", "prj-05"],
    dependencies: ["Client availability for sign-offs", "Grant gr-4 close-out (31 Dec)"], riskIds: ["rsk-3"], grantIds: ["gr-4", "gr-3"], indicatorIds: ["ind-fb-client", "ind-fb-intern"], link: "/future-builders/projects",
    update: "Milestones roll up live from the Future Builders projects workspace." },
  { id: "op-tab", name: "Field device replacement & offline reliability", purpose: "Replace failing field tablets so observations and registers upload reliably from schools.", program: "Org", department: "Operations & HR", ownerId: "s-ziad", start: "2026-11-01", end: "2027-01-15",
    milestones: [{ title: "Device audit", due: "2026-11-08", status: "Done" }, { title: "Budget approval (USD 2,100)", due: "2026-11-20", status: "In progress", decisionId: "dec-4" }, { title: "Procure and set up 6 tablets", due: "2026-12-05", status: "Not started" }, { title: "Offline sync test in two schools", due: "2027-01-10", status: "Not started" }],
    dependencies: ["Co-founder approval of the budget (dec-4)"], riskIds: ["rsk-5"], grantIds: [], indicatorIds: ["ind-su-reg"], link: "/operations/assets" },
  { id: "op-gr4", name: "Tech for Good grant close-out (gr-4)", purpose: "Close grant gr-4 cleanly: finish the open client project and submit the final report and financial statement.", program: "FB", department: "Fundraising", ownerId: "s-joelle", start: "2026-10-01", end: "2026-12-31",
    milestones: [{ title: "Agree no-cost extension or reallocation", due: "2026-11-30", status: "In progress" }, { title: "Final report & financial statement", due: "2026-12-31", status: "Not started", obligationId: "obl-2" }],
    dependencies: ["Donor response on a no-cost extension", "Client project delivery (Future Builders)"], riskIds: ["rsk-3"], grantIds: ["gr-4"], indicatorIds: ["ind-fb-client"], link: "/fundraising/grants/gr-4",
    health: "At risk", update: "One client project will not finish before the grant ends. Extension request is being prepared." },
  { id: "op-net", name: "Partner school network expansion", purpose: "Bring two onboarding schools (Almond Valley and Springfield) into the program for the next term.", program: "SU", department: "School Upskilling", ownerId: "s-maya", start: "2026-10-01", end: "2027-01-31",
    milestones: [{ title: "MoU drafts shared with principals", due: "2026-10-15", status: "Done" }, { title: "Needs assessments", due: "2026-11-30", status: "In progress" }, { title: "MoUs signed", due: "2026-12-20", status: "Not started" }, { title: "First Teaching Fellow deployment", due: "2027-01-12", status: "Not started" }],
    dependencies: ["Certified Teaching Fellows from Cohort 2026–27"], riskIds: ["rsk-6"], grantIds: ["gr-1"], indicatorIds: ["ind-su-reach"], link: "/school-upskilling/schools" },
  { id: "op-prepost", name: "Annual pupil pre/post assessment 2026–27", purpose: "Measure learning gain with the same assessment in every partner school (decision dec-5).", program: "SU", department: "M&E", ownerId: "s-mira", start: "2026-10-01", end: "2027-06-30",
    milestones: [{ title: "Pre-assessment window", due: "2026-11-28", status: "In progress" }, { title: "Reconcile failed uploads", due: "2026-12-10", status: "Not started" }, { title: "Post-assessment window", due: "2027-06-05", status: "Not started" }],
    dependencies: ["Field devices for offline collection (op-tab)"], riskIds: ["rsk-5"], grantIds: ["gr-1", "gr-2"], indicatorIds: ["ind-su-gain"], link: "/assessments/tracker" },
];

const sec = (heading: string, body: string) => ({ heading, body });

export const reports: ExecReport[] = [
  { id: "rp-5", title: "Semi-annual report: Northbridge Foundation (gr-1)", type: "Donor report", period: "Jun–Nov 2026", audience: "Northbridge Foundation", status: "Under review", ownerId: "s-joelle", reviewerId: "s-rana", updatedAt: "2026-11-15", createdWith: "AI", obligationId: "obl-1",
    indicatorIds: ["ind-su-reach", "ind-su-gain", "ind-su-att", "ind-su-cert"], basedOn: ["Annual impact report 2025–26"],
    sections: [
      sec("Summary", "Digital Skills in Public Schools, Phase 2 continued in all active partner schools this period. Figures below were verified by M&E on 15 November."),
      sec("Results against commitments", "• Pupils reached: 762 of a 900 target (SU-01)\n• Average learning gain 2025–26: +22.4 points against a target of 20 (SU-02)\n• Pupil attendance: 94.1% against 85% (SU-03)\n• Teaching Fellows certified: 14 of 26 cumulative (SU-05)"),
      sec("What we learned", "Schools with stronger classroom observation scores show higher learning gains. Coaching is being focused on the schools below 3.0."),
      sec("Next period", "Certification of Cohort 2026–27, two onboarding schools, and the annual pre-assessment."),
    ],
    missing: ["Financial expenditure summary (held by Finance, not in the platform)"],
    history: [{ at: "2026-11-12", by: "s-joelle", text: "Draft created with the Reporting Agent" }, { at: "2026-11-15", by: "s-mira", text: "Indicator figures verified" }, { at: "2026-11-15", by: "s-joelle", text: "Sent to Rana for review (decision dec-1)" }] },
  { id: "rp-3", title: "Monthly management report: November 2026", type: "Monthly management report", period: "November 2026", audience: "Management team", status: "Draft", ownerId: "s-rana", updatedAt: "2026-11-16", createdWith: "Manual",
    indicatorIds: ["ind-su-reach", "ind-su-cert", "ind-fb-active", "ind-fb-intern"], basedOn: ["Monthly management report: October 2026"],
    sections: [sec("Highlights", "To be completed."), sec("Program performance", "To be completed."), sec("Decisions and risks", "To be completed.")],
    missing: ["Program highlights from Maya and Tarek", "Fundraising pipeline update"],
    history: [{ at: "2026-11-16", by: "s-rana", text: "Draft started from the monthly template" }] },
  { id: "rp-2", title: "Monthly management report: October 2026", type: "Monthly management report", period: "October 2026", audience: "Management team", status: "Approved", ownerId: "s-rana", reviewerId: "s-karim", updatedAt: "2026-11-04", createdWith: "AI",
    indicatorIds: ["ind-su-reach", "ind-fb-active"], sections: [sec("Highlights", "TF Cohort 2026–27 passed the mid-training checkpoint. Future Builders 2026–27 started client projects."), sec("Decisions", "Start FB 2027–28 admissions on 25 October.")],
    history: [{ at: "2026-11-02", by: "s-rana", text: "Draft created" }, { at: "2026-11-04", by: "s-karim", text: "Approved" }] },
  { id: "rp-1", title: "Board report: Q3 2026", type: "Board report", period: "Jul–Sep 2026", audience: "Board of directors", status: "Approved", ownerId: "s-rana", reviewerId: "s-karim", updatedAt: "2026-10-15", createdWith: "Manual",
    indicatorIds: ["ind-su-gain", "ind-fb-grad"], sections: [sec("Strategic overview", "Both programs on plan for the new academic year."), sec("Funding", "Responsible AI Education Pilot awarded (Meridian Tech for Good).")],
    history: [{ at: "2026-10-10", by: "s-rana", text: "Draft created" }, { at: "2026-10-15", by: "s-karim", text: "Approved" }] },
  { id: "rp-4", title: "Annual impact report 2025–26", type: "Annual impact report", period: "Academic year 2025–26", audience: "Public, donors and partners", status: "Published", ownerId: "s-karim", reviewerId: "s-rana", updatedAt: "2026-09-30", createdWith: "Manual",
    indicatorIds: ["ind-su-gain", "ind-fb-grad"], sections: [sec("Our year", "The first year with a common pre/post assessment in all partner schools."), sec("Learning gain", "Pupils gained an average of +22.4 points between the pre- and post-assessment (SU-02).")],
    history: [{ at: "2026-09-20", by: "s-karim", text: "Approved" }, { at: "2026-09-30", by: "s-carla", text: "Published on the website" }] },
  { id: "rp-6", title: "Board report: Q2 2026", type: "Board report", period: "Apr–Jun 2026", audience: "Board of directors", status: "Archived", ownerId: "s-rana", updatedAt: "2026-07-14", createdWith: "Manual",
    indicatorIds: [], sections: [sec("Strategic overview", "End of the 2025–26 academic year.")], history: [{ at: "2026-07-14", by: "s-rana", text: "Archived after the board meeting" }] },
];

export const infoRequests: InfoRequest[] = [
  { id: "irq-2", kind: "Investigation", topic: "Stonebridge attendance decline", question: "What is behind the attendance decline at Stonebridge, and what do you need from us?", fromId: "s-karim", toId: "s-maya", createdAt: "2026-11-10", due: "2026-11-21", status: "Open", link: "/school-upskilling/schools/sch-08", related: { kind: "school", id: "sch-08", label: "Stonebridge Public School" },
    thread: [{ at: "2026-11-10", by: "s-karim", text: "Raised in the management meeting. Please investigate and report back before the next meeting." }, { at: "2026-11-12", by: "s-maya", text: "Lina is visiting this week and meeting the principal. I’ll share findings by Friday." }] },
  { id: "irq-1", kind: "Clarification", topic: "FB-05 graduate outcomes figure", question: "Where does the 79% graduate outcome figure come from, and when is it updated?", fromId: "s-rana", toId: "s-mira", createdAt: "2026-11-03", due: "2026-11-07", status: "Answered", link: "/results/ind-fb-grad", related: { kind: "indicator", id: "ind-fb-grad", label: "FB-05 Graduates in education, training or work" },
    thread: [{ at: "2026-11-03", by: "s-rana", text: "Where does the 79% come from?" }, { at: "2026-11-05", by: "s-mira", text: "From the alumni follow-up survey, run once a year. It is entered manually, which is why it shows as illustrative in the platform." }] },
];

export const execInbox: InboxItem[] = [
  { id: "ib-40", ref: "irq-2", toPersona: "p-su-pm", kind: "task", title: "Investigate: Stonebridge attendance decline", detail: "Requested by Karim Nassar · due 21 Nov", link: "/requests", createdAt: "2026-11-10T12:00:00", due: "2026-11-21", status: "open", source: "Executive", priority: "high" },
  { id: "ib-41", ref: "dec-3", toPersona: "p-exec-2", kind: "approval", title: "Decide: Extend TF cohort 2026–27 training by one week", detail: "Requested by Maya Saleh · due 24 Nov", link: "/executive/decisions/dec-3", createdAt: "2026-11-14T10:00:00", status: "open", source: "School Upskilling" },
  { id: "ib-42", ref: "rp-5", toPersona: "p-exec", kind: "review", title: "Review report: Semi-annual report to Northbridge", detail: "Under review · linked to decision dec-1", link: "/executive/reports/rp-5", createdAt: "2026-11-15T15:00:00", status: "open", source: "Fundraising" },
];

export const meetings: Meeting[] = [
  { id: "mt-1", title: "Management meeting", kind: "Management", date: "2026-11-24", start: "10:00", end: "11:30", location: "Head office, meeting room", attendees: ["s-rana", "s-karim", "s-maya", "s-tarek", "s-joelle", "s-ziad"], status: "Upcoming", agendaBy: "AI", createdBy: "s-rana",
    purpose: "Fortnightly management meeting: decisions, risks and program performance.",
    agenda: [
      { item: "Follow-up from 10 Nov: Stonebridge attendance decline (Maya)", source: "Previous meeting", link: "/school-upskilling/schools/sch-08", minutes: 10 },
      { item: "Decide: Extend TF cohort 2026–27 training by one week", source: "Decisions", link: "/executive/decisions/dec-3", minutes: 10 },
      { item: "Decide: Go / no-go, Education Resilience Window (USD 350k)", source: "Decisions", link: "/executive/decisions/dec-2", minutes: 15 },
      { item: "Risk: Grant gr-4 closes 31 Dec with one client project still open", source: "Risks", link: "/executive/risks?r=rsk-3", minutes: 10 },
      { item: "Off track: Internship placements, 2 of 12 (FB-03)", source: "Indicators", link: "/results/ind-fb-intern", minutes: 10 },
    ],
    decisions: [], followUps: [], documents: ["Monthly management report: October 2026"] },
  { id: "mt-3", title: "Co-founders’ weekly check-in", kind: "Leadership", date: "2026-11-19", start: "08:30", end: "09:15", location: "Online", online: true, attendees: ["s-rana", "s-karim"], status: "Upcoming", agendaBy: "Manual", createdBy: "s-karim",
    purpose: "Align on decisions that touch both co-founders’ responsibilities.",
    agenda: [{ item: "Teaching Fellow certification pace and the extension request", source: "Added by Karim" }, { item: "Board report Q4: outline and owners", source: "Added by Rana" }],
    decisions: [], followUps: [] },
  { id: "mt-4", title: "Board meeting: Q4 2026", kind: "Board", date: "2026-12-14", start: "16:00", end: "18:00", location: "Head office", attendees: ["s-rana", "s-karim"], status: "Upcoming", createdBy: "s-rana",
    purpose: "Quarterly board meeting. Agenda to be prepared.", agenda: [], decisions: [], followUps: [] },
  { id: "mt-2", title: "Management meeting", kind: "Management", date: "2026-11-10", start: "10:00", end: "11:30", location: "Head office, meeting room", attendees: ["s-rana", "s-karim", "s-maya", "s-tarek", "s-joelle"], status: "Held", agendaBy: "Manual", createdBy: "s-rana",
    agenda: [{ item: "TF cohort 2026–27 progress", source: "School Upskilling" }, { item: "FB admissions cycle", source: "Future Builders" }],
    notes: "Maya reported attendance concerns at Stonebridge. Tarek confirmed the admissions timeline. Ziad raised failing field tablets; a budget request will follow.",
    decisions: ["Start FB 2027–28 admissions on 25 Oct", "Adopt the annual pupil pre/post assessment in all partner schools"],
    followUps: [{ id: "fu-m2-1", text: "Investigate Stonebridge attendance decline", ownerId: "s-maya", done: false, due: "2026-11-21" }, { id: "fu-m2-2", text: "Prepare tablet replacement budget", ownerId: "s-ziad", done: true, due: "2026-11-12" }] },
];

const STD = ["Your role’s records", "Live indicators (aggregated)"];
export const agentPolicies: AgentPolicy[] = [
  { id: "ag-report", name: "Reporting Agent", purpose: "Drafts management, board and donor reports from approved indicators and earlier reports.", workspace: "Reports", level: 3, data: [...STD, "Earlier approved reports", "Grant terms"], modules: ["Results & Indicators", "Reports", "Fundraising (grants)"], canDo: ["Gather indicators and evidence", "Write a draft report", "List missing information"], needsApproval: ["Saving the draft to the report library", "Sending a report for review"], prohibited: ["Approving or publishing a report", "Using individual pupil data", "Inventing figures not in the platform"], paused: false },
  { id: "ag-meeting", name: "Meeting Agent", purpose: "Prepares agendas from open decisions, risks and off-track indicators, and extracts decisions and follow-ups from notes.", workspace: "Meetings", level: 3, data: [...STD, "Decisions, risks, previous minutes"], modules: ["Meetings", "Decisions", "Risks", "Calendar"], canDo: ["Propose an agenda", "Summarise notes", "Suggest decisions and follow-ups"], needsApproval: ["Replacing an agenda", "Creating follow-up tasks", "Sending invitations"], prohibited: ["Creating meetings on its own", "Recording a decision as made"], paused: false },
  { id: "ag-risk", name: "Risk Analysis Agent", purpose: "Spots possible risks in deadlines, indicators and grants, and suggests mitigations.", workspace: "Risks & issues", level: 3, data: [...STD, "Grant obligations", "Risk register"], modules: ["Risks", "Fundraising", "Results & Indicators"], canDo: ["Suggest new risks", "Explain risk factors", "Suggest mitigation options"], needsApproval: ["Adding a risk to the register", "Escalating a risk"], prohibited: ["Changing an owner or closing a risk", "Reading safeguarding cases"], paused: false },
  { id: "ag-research", name: "Research Agent", purpose: "Researches funding calls, checks eligibility against the organization profile, and drafts proposal sections.", workspace: "Fundraising", level: 3, data: ["Organization profile", "Opportunities", "Live indicators (aggregated)"], modules: ["Fundraising"], canDo: ["Pre-fill eligibility checklists", "Draft proposal sections", "Summarise a call"], needsApproval: ["Changing an opportunity’s stage", "Requesting a go / no-go decision"], prohibited: ["Submitting an application", "Contacting a funder"], paused: false },
  { id: "ag-insights", name: "Insights Agent", purpose: "Explains indicator changes and flags unusual movements or missing evidence.", workspace: "Results & Indicators", level: 2, data: STD, modules: ["Results & Indicators"], canDo: ["Explain a variance", "Flag missing or outdated data"], needsApproval: ["Sending a clarification request"], prohibited: ["Editing indicator values"], paused: false },
  { id: "ag-knowledge", name: "Knowledge Agent", purpose: "Answers questions from published documents you are allowed to read, and cites the source.", workspace: "Knowledge", level: 2, data: ["Published documents you can read"], modules: ["Knowledge"], canDo: ["Search and summarise documents", "Cite sources"], needsApproval: ["Creating a draft document"], prohibited: ["Reading drafts you cannot see", "Reading safeguarding cases", "Publishing documents"], paused: false },
  { id: "ag-obligations", name: "Donor deadline monitor", purpose: "Watches donor obligations and sends reminders to the responsible person at 30, 14 and 7 days.", workspace: "Fundraising", level: 4, data: ["Grant obligations", "Owners and due dates"], modules: ["Fundraising", "Inbox"], canDo: ["Send reminder tasks to obligation owners", "Notify the co-founders when an obligation is 7 days away and not approved"], needsApproval: ["Changing a due date"], prohibited: ["Submitting reports", "Contacting donors", "Changing obligation status"], paused: false },
  { id: "ag-indicators", name: "Indicator refresh", purpose: "Recalculates live indicators every night and posts a notice when monthly figures are refreshed.", workspace: "Results & Indicators", level: 4, data: ["Registers, results and placements (aggregated)"], modules: ["Results & Indicators", "Notifications"], canDo: ["Recalculate live indicators", "Post a refresh notification"], needsApproval: ["Changing a target"], prohibited: ["Editing source records", "Accessing individual pupil records"], paused: false },
];

const body = (summary: string) => `${summary}\n\nWho this is for\nAll CodeBrave staff unless stated otherwise.\n\nWhat to do\n1. Open the relevant workspace from the menu.\n2. Use the main action at the top of the page.\n3. Follow the on-screen checks. The platform blocks steps that need consent or approval.\n\nFictional prototype content: real CodeBrave policies are not reproduced here.`;

export function enrichKb(kb: KBArticle[]): KBArticle[] {
  const base = kb.map((k, i) => ({ ...k, body: k.body ?? body(k.summary), status: k.status ?? "Published", audience: k.audience ?? "All staff", updatedAt: k.updatedAt ?? `2026-${String(3 + (i % 7)).padStart(2, "0")}-1${i % 9}`, versions: k.versions ?? [{ version: 1, at: "2026-02-01", by: k.ownerId, note: "First published version" }] })) as KBArticle[];
  return [
    { id: "kb-11", title: "Delegation of authority: who decides what", category: "Policy", ownerId: "s-rana", reviewDue: "2027-01-31", status: "Draft", audience: "All staff", updatedAt: "2026-11-14",
      summary: "Which decisions sit with each co-founder, which with managers, and the approval limits (for example, purchases above USD 1,000 need a co-founder).",
      body: "Which decisions sit with each co-founder, which with managers, and the approval limits.\n\nCo-founder, Executive Director\nOrganizational direction, funding and partnerships, financial oversight, and purchases above USD 1,000.\n\nCo-founder, Programs Director\nProgram delivery, educational quality, curriculum and program teams.\n\nEither co-founder can decide when the responsible co-founder is unavailable, and records the reason.\n\nDraft for discussion: not yet published.",
      versions: [{ version: 1, at: "2026-11-14", by: "s-rana", note: "First draft" }] },
    { id: "kb-12", title: "Board report template", category: "Template", ownerId: "s-rana", reviewDue: "2027-06-30", status: "Published", audience: "Leadership", updatedAt: "2026-10-01",
      summary: "Standard structure for quarterly board reports: strategic overview, program results, funding, risks and decisions requested.",
      body: "Standard structure for quarterly board reports.\n\n1. Strategic overview\n2. Program results (from Results & Indicators)\n3. Funding and partnerships\n4. Top risks\n5. Decisions requested from the board", versions: [{ version: 1, at: "2026-04-02", by: "s-rana", note: "First version" }, { version: 2, at: "2026-10-01", by: "s-rana", note: "Added the risks section" }] },
    { id: "kb-13", title: "Management meeting record: 10 November 2026", category: "Meeting record", ownerId: "s-rana", reviewDue: "2027-11-10", status: "Published", audience: "Leadership", updatedAt: "2026-11-10",
      summary: "Decisions and follow-ups from the 10 November management meeting.", body: "Decisions\n• Start FB 2027–28 admissions on 25 Oct\n• Adopt the annual pupil pre/post assessment in all partner schools\n\nFollow-ups\n• Investigate Stonebridge attendance decline (Maya)\n• Prepare tablet replacement budget (Ziad, done)", versions: [{ version: 1, at: "2026-11-10", by: "s-rana", note: "Minutes recorded" }] },
    { id: "kb-14", title: "Donor relationship guidelines", category: "Partnership", ownerId: "s-joelle", reviewDue: "2027-03-01", status: "Published", audience: "Fundraising + Leadership", updatedAt: "2026-08-20",
      summary: "How we communicate with donors, who owns each relationship, and what we share (approved, aggregated figures only).", body: body("How we communicate with donors, who owns each relationship, and what we share (approved, aggregated figures only)."), versions: [{ version: 1, at: "2026-08-20", by: "s-joelle", note: "First version" }] },
    ...base,
  ];
}
