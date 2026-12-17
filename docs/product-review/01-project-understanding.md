# CodeBrave prototype: project understanding

**Inspection date:** 17 December 2026  
**Scope:** repository working tree as found; inspection only.  
**Evidence:** source, route configuration, product documentation, an existing November workspace assessment, and supplied repository screenshots. No fresh browser session was available here. “Working” below means the behavior is implemented in client code; live-service behavior is not implied.

## Executive architecture view

This is a React 19 single-page application built with Vite, TypeScript 7, React Router 8, Tailwind CSS 4, Zustand 5 and Immer. It has no server API or database. The package scripts provide local development, typecheck/build and static preview. The deployment guide correctly describes static hosting and warns against real personal data.

There are two related but distinct School Upskilling product surfaces in the same bundle:

1. **The broad CodeBrave Workspace** at `/`, `/school-upskilling`, `/curriculum`, `/learning`, `/teacher`, `/tf`, `/student`, `/partner`, and related routes. It has a shared `DemoData` model, a persona/access configuration, a staff shell and separate portals. This is the surface described by `README.md` and most of `CODEBRAVE_PLATFORM_GUIDE.md`.
2. **The newer School Upskilling teaching and learning platform** at `/studio`, `/programme`, `/quality`, `/trainer`, `/teach`, and `/learn-next`. It has its own `UpData` model, role navigation and Zustand store, and a lesson runtime with pair/learner response records. This is where the five requested Curriculum Manager, Project Manager, Trainer, Teacher and Student workspaces are most directly represented. It overlaps conceptually with the broad Workspace's curriculum, SU, TF and teacher pages, but is not yet one integrated domain/store.

This coexistence is a major product and information-architecture fact. The demo bar switches between personas from both sets, but switching identities does not unify their records. A route or UI existing in one product surface should not be treated as a connected workflow in the other.

## Structure and routing

- `src/App.tsx` composes the prototype bar, persona switcher, guided demo, notifications and router.
- `src/routes/` composes the broad staff route groups. `/student`, `/tf`, `/teacher`, `/partner` and `/field` use distinct portal/field layouts.
- `src/upskilling/routes.tsx` defines the second set of routes: learner (`/learn-next`), teacher (`/teach`), trainer (`/trainer`), quality manager (`/quality`), curriculum (`/studio`) and project manager (`/programme`).
- Shared UI includes page headers, workspace wrappers, stat tiles, status badges, tables/boards, dialogs, toasts, shell navigation and the newer platform's own layout/components. Both areas use React and common UI ideas, but have separate navigation and state conventions.
- The main visual system is built from Tailwind utility classes and local primitives; Radix primitives support some dialogs and menus. There is no documented formal token package or component catalog.

## State, models and persistence

### Broad workspace

`src/data/types.ts` defines a large shared domain model (people, schools, classes, students, lessons, versions, assessments, registers, requests, indicators, visits, partners, etc.). `src/data/seed/` assembles deterministic fictional data. `src/store/demoStore.ts` applies Immer updates through Zustand, with sessionStorage persistence (`codebrave-demo-v9`), reset-to-seed behavior, a fixed demonstration date, simulated sync queue and UI notices. Other action modules (`src/store/*Actions.ts`) perform client-side transitions. Some selectors/metrics derive values from this state; other dashboard values are explicitly illustrative or seeded.

The shared shape is a useful demonstration of intended entity relationships, but it is not a database schema with server constraints, transactions, migrations across deployments, or enforced authorization. Session persistence is per browser tab and is not shared with another user/device.

### New School Upskilling platform

`src/upskilling/types.ts` holds a second model (`UpData`) for stages, lesson content and release snapshots, schools/classes/teachers/students/trainers, training groups, observations, assessment results, feedback, pair seats/responses, progress and lesson runs. `src/upskilling/seed.ts` builds a separate fictional dataset. `src/upskilling/store.ts` uses Zustand/Immer and persists to `deviceStorage` in `src/upskilling/offline.ts`; this is IndexedDB-backed when available, with browser-storage fallback. The store has explicit schema migration steps and reset wiring to the broad demo reset.

Student response records and lesson runs are separated: responses represent answer evidence; progress/run structures represent location and activity completion. Several learning views also retain local/session state, so “all learner work is shared and durable” is too broad a claim. Browser storage is still local to that device/profile, not a backend or cross-device account.

### Relationships and cross-workspace flow

Within the newer platform, IDs connect lessons to stages and releases, classes to schools and teachers, students to classes, trainers to groups/schools, and activity responses to learner/pair/class/lesson. Release snapshots and per-class lesson versions are represented in types and helper code. This permits credible local demonstrations of version-aware learning and reporting.

Between the two platforms, same-named concepts are often separately seeded or separately mutated. There is no API/event bus/integration layer joining their records. Shared persona switching and reset are coordination points, not evidence of a single source of truth.

## Data and AI reality

- People, schools, classes, outcomes and activity are fictional seed data.
- Broad-workspace AI is scripted/rule-based (`src/ai/`), and newer-platform assistance is local/template logic (`src/upskilling/assist.ts`, `studioAI.ts`). There is no model endpoint, provider, retrieval service, telemetry or AI safety backend.
- AI suggestions/actions are therefore **Simulated**. Where a confirmation action mutates the client store, that mutation is still demo-local and does not create a real organizational task.
- Some workflows have stateful client-side behavior, while calendar invitations, notifications between real users, email, file processing, account access and organizational approvals have no external service.
- “Offline” means simulated online/offline flags and local browser persistence/queued state. It does not establish service-worker caching, conflict resolution across devices, secure local storage, durable synchronization or real classroom operation during outages.

## Documentation and product decisions found

- `README.md` and `docs/CODEBRAVE_PLATFORM_GUIDE.md`: broad organization platform, personas, demonstration scenarios, simulated-data caveats and capability register.
- `docs/DEPLOYMENT.md`: static SPA hosting; explicitly no backend/database/authentication and not for real data.
- `docs/student-experience/`: interaction architecture and offline/third-party-tool limits; distinguishes authored lesson content, runtime and learner data.
- `docs/demo/demo-story.md`: current demonstration script, one lesson from idea to classroom and back (`grade6-events-demo.md` is the earlier version).
- `docs/assessment/2026-11-20-workspace-assessment.md`: prior broad Workspace inspection with browser-tested issues and findings. It covers a prior state and should be rechecked against current changed files before treating every defect as current.
- `docs/meeting-preparation/roles/CO-FOUNDER.md`: role-specific product assumptions and open questions.

These docs contain valuable intent, but are not a substitute for current product requirements or acceptance criteria. Some claims (for example, “one shared data store”) describe the broad workspace only and do not accurately describe the two-store current bundle.

The prior assessment also records high-risk issues in the broad Workspace that deserve explicit retesting: AI and detail views exposing data beyond intended scopes; named learner information in aggregate-only contexts; self-approval; safeguarding intake that did not create a case; assessment closure despite unresolved checks; and a paper-entry path that could invent a score. These are **prior findings, not newly reproduced in this inspection**. The current working tree is heavily modified, so their current status is unverified until browser and code-path retesting.

## Evidence limits

No browser-control tool was available in this inspection session. The repository contains screenshots of legacy Staff Curriculum and Future Builders Student pages; those were inspected as visual references, not captured during this session, and do not cover all five newer workspaces. Static code inspection establishes route definitions, state transitions and local persistence mechanisms, but does not verify rendering quality, responsive behavior or successful end-to-end interaction in the current running build. The prior November assessment reports extensive browser checks for the broad Workspace; those findings are labelled as prior evidence where relevant.
