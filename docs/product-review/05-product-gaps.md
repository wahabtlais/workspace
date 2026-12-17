# Product gaps

This document distinguishes capabilities evidenced in the prototype from gaps and recommendations. It does not assume CodeBrave's internal policies or operating model; process owners should confirm approvals, retention, reporting obligations and consent requirements before production design.

| Product area | Existing evidence | Observed gap | Potential value |
|---|---|---|---|
| Curriculum operations | Local lesson authoring, frameworks, assessments, alignment suggestions, versions/releases | No single authoritative curriculum system across the two platform surfaces; review ownership and release distribution are not production workflows | Prevent divergent lesson versions and make changes traceable |
| Programme/school management | Seeded donors/projects/schools/classes/people, delivery and reporting views | No shared server records, real assignment, communications, finance/budget reconciliation or audit history | Let PMs manage delivery against evidence rather than sample dashboards |
| Teacher development | Trainer groups, check-ins, observations, quality supervision and teacher feedback | No clearly closed coaching cycle; unclear data visibility, teacher response and distinction between support and evaluation | Make support timely and developmental while protecting trust |
| Classroom delivery | Lesson kit/player concepts, class routes, attendance and learner activities | Assignments, schedules, attendance and lesson versions are not one operational flow | Reduce teacher administration and increase delivery fidelity without rigid scripting |
| Student learning | Interactive lesson runtime, local progress/response, pair activity patterns | Narrow content coverage, no real accounts or cross-device records, limited evidence about actual learning transfer | Support meaningful practice and continuity across sessions |
| Assessment/reporting | Assessment/result models and local concept insights; older Workspace has tracker and indicator pages | No integrated evidence lineage, quality controls, denominator definitions or production exports | Improve instructional decisions and credible organizational reporting |
| Resource management | Lesson resources, documents and curriculum material concepts | No complete inventory/accessibility/rights/version/low-bandwidth workflow | Ensure classrooms can use reliable, approved resources |
| Accessibility | Some accessible primitives, structured content and RTL intent | No verified end-to-end WCAG conformance, full localization or accommodation workflow | Make participation possible for learners and staff with varied needs |
| AI assistance | Scripted assistance, local suggestions, alignment and draft concepts | No connected AI; no persistent governance/audit or demonstrated permission enforcement at service boundary | Reduce repetitive planning work only when grounded, reviewable and safe |
| Offline-first learning | IndexedDB local store in newer platform; pending/failed response status; broad simulated queue | No verified service worker/content cache, resilient upload, conflict resolution, encryption, shared-device privacy or sync observability | Enable real classroom work where connectivity is unreliable |
| Identity and privacy | Personas, client-side scopes, some restricted UI | No authentication, server authorization, consent workflow or secure safeguarding case handling | Required before any real learner/staff data is used |
| Integrations | External learning tools and simulated calendar/partner concepts | No identity provider, SIS/LMS, calendar, messaging, document or analytics integration | Reduce duplicate entry when organization systems are known |

## Educational-product assessment

The prototype represents multiple layers of an educational organization: curriculum authoring, programme operations, teacher support, classroom learning and leadership/reporting. The strongest educational signal is the intentional classroom lesson journey with active/pair learning and response capture. However, breadth currently exceeds demonstrated organizational integration. The platform does not yet establish one dependable source of evidence from curriculum version to class delivery to learner response to teacher interpretation to programme outcome.

Before production, establish with stakeholders:

- Which learner outcomes and assessment decisions the organization actually needs to support.
- Who owns curriculum approval and what constitutes release readiness.
- Which teacher observations are developmental, evaluative or both, and who sees each record.
- Which data is necessary for donor/program reporting and how it is verified.
- What connectivity, device sharing, language and accessibility conditions are typical in target schools.
- Which existing tools are authoritative for identities, calendars, finances and communications.

## AI and organizational workflow boundaries

AI should support bounded tasks such as drafting lesson variants, summarizing teacher feedback or explaining aggregated evidence. A production design needs citations to authorized records, user review, explicit confirmation for writes, logs, evaluation and an easy non-AI path. None of those controls should be inferred from the presence of a simulated assistant.

## Offline boundary

Local IndexedDB is a promising implementation foundation, not an offline-first product. Offline capability requires cached lesson content/assets, explicit unsent status, retry/backoff, idempotent submission, conflict rules, device storage/privacy policy, sync diagnostics and tests on actual school hardware/network conditions.

