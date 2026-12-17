# Visual Lesson Studio requirements

Legend: **Existing** = usable capability visible in current model/code; **Extendable** = credible extension of existing model/runtime; **New** = substantial missing authoring/runtime capability. Classification is based on static source inspection, not browser verification.

## Planning and curriculum structure

| Capability | Status | Evidence / reasoning |
|---|---|---|
| Blank lesson creation | Existing | `StudioNew` → `createLesson()` |
| Grade, age, topic, duration | Existing | `LessonPlanning` fields and `PlanStep` |
| Goals/outcomes/prerequisites | Existing | goals with IDs, outcomes and prerequisite strings |
| Stage/framework competency links | Existing | Framework/stage model and `CompetencyPicker` |
| Sessions and activity sequencing | Existing, partial | `SessionPlan[]`, `FlowActivity.session`, phase/order UI; session structure and phase structure are separate and should be made clear |
| Prerequisite sequencing / dependency rules | New | No runtime dependency graph or conditional release rules found |

## Activity authoring

| Capability | Status | Evidence / reasoning |
|---|---|---|
| Add activities in phases | Existing | Five `Phase` values and `DesignStep` |
| Reorder and move phase | Existing | Drag/drop and arrow move controls in DesignStep |
| Edit/remove activity | Existing | ActivityEditor and confirm removal |
| Duplicate activity | New | No per-activity duplicate action found |
| Select activity experience type | Existing, bounded | `ExperienceType` maps to predefined types; six `InteractionType`s cover current formats |
| Configure student instructions/question/options/expected answer/explanation | Existing, bounded | `ActivityEditor` / `InteractionForm` |
| Configure general hints, retries, branching, feedback states | Extendable/New | Some generic hints and MCQ feedback exist; no schema for flexible rules/branches |
| Activity-to-goal alignment | Existing | `goalIds`, goal picker and review findings |
| Activity-level completion criteria | Existing, partial | `studentDone`, flow action “Done, next”; semantics are mostly editorial, not enforced by each format |
| Reuse/share activity templates | New | Whole-lesson copy is present; no activity library found |

## Student experience and media

| Capability | Status | Evidence / reasoning |
|---|---|---|
| Edit fixed Discover/Understand/Build content | Existing | `StudentTab` inside Materials |
| Select/reorder fixed screen references by activity | Existing, bounded | `StudentScreens` and `ScreenRef` |
| Preview per-activity rendering | Existing | `StudentCard` with `InteractionView` |
| Preview complete lesson | Existing, partial | StudentTab preview and ReviewStep activity traversal; verify full navigator/runtime fidelity in browser |
| Images, diagrams, audio, video upload | New | Emoji/caption visual frames and external resource URLs only |
| Reusable image hotspot/matching/sorting/artifact interactions | Extendable/New | Extend renderer registry; bespoke sorters exist but are hard-coded |
| Rich animation or simulation config | New | No general declarative animation/simulation schema; bespoke components are source-coded |
| Language-aware content editing/review | Existing, partial | EN/AR/FR student content and translation statuses; source/translation workflows are separate and positional in places |
| Accessibility fields | Existing, partial | `ActivityAccess` includes captions, visual steps and sign-language link; runtime/validation coverage is limited |

## Teacher experience and quality gates

| Capability | Status | Evidence / reasoning |
|---|---|---|
| Separate teacher guidance from student content | Existing | `FlowActivity.teacher` vs `.studentText` / StudentLesson |
| Materials, timing, classroom notes and expected responses | Existing, partial | TeachingPlan, PlanBlock, resources, questions, evidence; not all fields are accessible in the same editor step |
| Reusable teacher facilitation template | Extendable | Current flow fields can support a consistent plan/run sheet |
| Lesson completeness checks | Existing, partial | `reviewLesson()` checks goals, phases, wording, age heuristic, video captions, interaction gaps and completion text |
| Validate malformed schemas/accessibility/media rights | New | Current checks are rule-based and limited; no general schema, rights, alt-text, transcript or learning-validity checks |
| Human review and approval | Existing as demo state, simulated as organization | Status/history mutation exists; no actual identity/role separation or server workflow |
| Before/after publication impact/version | Existing, partial | Release snapshots/use references; no real notifications or distributed publication |

## Recommended editor design principles

1. Keep the current Plan → Design → Activities → Review flow; it matches curriculum work better than a blank canvas alone.
2. Make the content/runtime boundary visible: the editor edits structured config; preview uses the same renderer that learners use.
3. Add media only with a small, coherent asset model (alt text, caption/transcript, language, rights/source, audience and version).
4. Validate required data and accessibility deterministically; use AI for drafting/critique, not schema correctness.
5. Provide keyboard-accessible move/reorder controls; don't make drag-and-drop the only route.
6. Avoid building a general page-designer until real authoring tasks show the existing bounded schema is insufficient.

