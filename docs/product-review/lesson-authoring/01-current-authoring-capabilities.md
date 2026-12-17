# Current lesson-authoring capabilities

**Scope:** newer School Upskilling platform only (`/studio` and direct lesson runtime dependencies). Source inspection only. No source changes. Browser inspection was unavailable, so UI and interaction claims below are classified from code paths and remain subject to browser verification.

## Verdict

**Partially.** A Curriculum Manager can create a blank lesson, enter planning data, arrange generic activities into five phases, configure several built-in student interactions, preview an activity and complete lesson, edit student content, and move local lesson state through draft/review/approval/publish labels. This is a substantial base for authoring.

She cannot independently recreate every aspect of Emoji Story! from blank using only the main Lesson Studio workflow. Its predefined whole-lesson screen sequence, bespoke learning interactions (the computer sorter/events explorer/loop visual), exact story-to-build progression and multilingual reference content are represented in source-controlled seed/mapping/component data. The MakeCode project is an external artifact; the prototype does not author its code. Generic authored interactions can cover some educational intent, but not that exact bespoke experience.

## Current workflow and evidence

`src/upskilling/routes.tsx` routes `/studio/new` to `StudioNew` and `/studio/lessons/:lessonId` to `LessonStudio`. The editor describes Plan → Design the experience → Build activities → Review → Approve & publish, with Materials as a companion step.

| Capability | Classification | Evidence and boundary |
|---|---|---|
| Create blank lesson | **Working (local)** | `StudioNew` offers “Blank lesson”; `createLesson()` in `pages/Studio.tsx` builds a draft with default planning/student structures and a portal path. No persistence beyond device/browser store or production account. |
| Create from existing lesson/template | **Partial/Working (local)** | `StudioNew` offers a template path; existing lesson structures are copied and statuses reset. The available templates are seeded lessons, not a user-managed template library. |
| Create from plain-language idea | **Simulated** | `draftLesson()` and `draftInteraction()` in `studioAI.ts` use local concept lookup/rules and fixed patterns; there is no model call. Output is editable before creating the draft. |
| Lesson title, focus, grade, age, duration, goals, outcomes, prerequisites | **Working (local)** | `PlanStep` in `pages/LessonStudio.tsx`; goals have stable IDs. `Lesson.planning` and `TeachingPlan.outcomes` persist to `UpData`. |
| Framework competency mapping | **Working (local)** | `CompetencyPicker` in `pages/Studio.tsx`; ties competency IDs to lesson records. |
| Five learning phases | **Working (local)** | `Phase` in `types.ts`; `DesignStep` groups activities and supports drag between phases and arrow reorder. `placeInPhase()` groups phase order. |
| Add/edit/remove generic activities | **Working (local)** | `DesignStep.add/remove/shift`; `ActivitiesStep` and `ActivityEditor` save editable `FlowActivity` fields. |
| Duplicate activity | **Missing** | No duplicate action found in the Lesson Studio activity list/editor. Template-copying a whole lesson is a different operation. |
| Delete lesson | **Unverified / not found** | No lesson-delete action was found in the inspected creation/editor path. |
| Activity fields and teacher guidance | **Working (local)** | `ActivityEditor`: title/type/phase/mode, teacher notes, student instructions, student completion line, materials/resources and time. AI guidance buttons are deterministic scripted helpers. |
| Associate activity with goal | **Working (local)** | `goalIds` toggles in `ActivityEditor`; `reviewLesson()` flags goals not served by activities. |
| Student interaction formats | **Partial/Working (local)** | `Interaction` and `InteractionForm` support quiz, order, events, visual frames, external code link and open text. `InteractionView` renders the same core format components in editor preview and student runtime. The set is fixed in code. |
| Questions, choices, expected answer, explanation | **Working (local)** | Quiz schema/form/runtime; options capped in editor UI and one correct option. Order format has ordered items and explanation. There are no general configurable branching rules or arbitrary feedback states. |
| Hints and completion | **Partial** | Student hints exist on flow activities, and `studentDone` is editable. Completion can still be the generic “Done, next”; format-specific completion and required/optional rules are limited. |
| Visual/media assets | **Partial** | Visual format uses emoji and captions; resources can be linked (documents/slides/video/MakeCode/etc.). No in-editor image/diagram/audio/video upload or drawing/animation authoring is evidenced. |
| Teacher/student content separation | **Working (data model)** | `FlowActivity.teacher`, `.students`, `.studentText`, `.studentDone`; student runtime explicitly reads student-facing wording, while teacher run sheet uses facilitation fields. |
| Preview | **Partial/Working** | `StudentCard` previews a single activity and `ReviewStep` has student/teacher previews. `MaterialsStep` includes StudentTab preview. Preview uses local components/data; does not replace end-to-end browser verification against a class release. |
| Save draft | **Working (local)** | `save()`/`upUpdate()` mutate Zustand state; storage is IndexedDB with localStorage fallback. Not a cloud draft or collaborative save. |
| Review / approve / publish labels | **Simulated workflow over working local state** | `PublishTab`/`PublishStep` updates status/history/release snapshots. It is not protected by authentication, a real reviewer identity or server-side authorization. |
| Version-aware runtime | **Partial** | `LessonRelease`, `snapshotOf`, `lessonAt` and `useClassLesson` support snapshots and class version selection. Snapshot coverage omits fields such as concepts, competencies, hardware and portal; `lessonAt()` overlays the snapshot on the current lesson, so some edits can leak into older releases. Browser-local only. |

## Current user capabilities in practice

The clearest supported authoring unit is a **flow activity with one of six native interaction formats**. The Curriculum Manager can author text and some structured content and preview how that generic activity renders. She can also edit a project-format student lesson (Discover → Understand → Build) in Materials and choose which content screens appear on which flow activity.

There are effectively two authoring levels:

1. **Generic Lesson Studio:** flow phases, activities, teacher/student wording, outcomes, goal links, generic interaction formats, validation and local review/publish concepts.
2. **Student content and screen mapping:** the fixed `StudentLesson` shape (hook/story/concepts/predict/build steps/links/check/reflection) and `ScreenRef` kinds. This creates reusable narrative/checklist/quiz/reflection screens, but is not a freeform screen builder.

Specialized lesson components are an additional level, not a capability the blank editor exposes. `Lesson.experience` currently has one specialized runtime variant (`scratch-live`), and its interaction structure remains code-defined. Name Badge also uses fixed-in-code custom interactions. This establishes the current ceiling on “comparable quality and variety.”

## Main limitations

- No general-purpose screen composer for arbitrary layouts, reusable media, branching or stateful simulations.
- Generic built-in `events` is a click → event → response card interaction, not editable execution logic, animation or a device simulator.
- The bespoke `InteractiveKey` components are selected from a closed code registry and their internal content/logic is hard-coded.
- Images, diagrams, audio/video are not authored/uploaded as first-class media; visual frames are emoji/caption pairs and external resources are links.
- Lesson duplication exists as a whole-lesson template path; activity duplication and a full lifecycle delete/archive are not evident.
- “Review/publish” changes local statuses and snapshots; there is no true review queue, independent identity, notification, audit service or deployment.
- Most AI affordances are scripts/templates, not connected AI. They can suggest drafts but do not provide open-ended co-authoring.
- No fresh browser run verified layout, form affordances, preview fidelity, or actual persistence behavior.

