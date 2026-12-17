# Lesson architecture and data model

## Existing model

The newer platform's domain model is in `src/upskilling/types.ts`; state is held in `src/upskilling/store.ts` (`useUp`, Zustand + Immer) and seeded by `src/upskilling/seed.ts` plus curriculum content modules.

### `Lesson`

The main `Lesson` record includes metadata (`title`, `focus`, `stageId`, `sessions`, `concepts`, `competencies`, `hardware`), a `TeachingPlan`, `SessionPlan[]`, `Slide[]`, status/version/history, language-specific `StudentLesson`, translation statuses, `FlowActivity[]`, resources/strategies, planning goals/prerequisites, optional specialized `LessonExperience`, and published `LessonRelease[]` snapshots.

### `FlowActivity`

An activity includes stable ID, stage/title, kind, teaching mode, teacher facilitation text, students-as-audience text, questions/resources/hints/evidence/time/session, objective, student wording/completion, screen refs, confirmation status, optional generic `Interaction`, accessibility data, goal IDs, phase and experience type. This is a rich schema, though no formal runtime schema validator is present in the inspected TS definitions.

### Student content/screens

`StudentLesson` is a fixed pedagogical content shape: `discover` hook/story/question, `understand` concepts/interactives/predict MCQ, `build` project/steps/links/tip/challenge, optional check MCQs and reflection prompts. It is not a general-purpose page tree.

`ScreenRef` is a declarative reference with fixed `ScreenKind` plus optional interactive key and selected item IDs. `ScreenBody` in `learn/project/ProjectLesson.tsx` resolves the kind through a switch. Concepts/steps/links pull content by stable IDs; story, quiz, checklist and reflection use hard-coded renderer logic. Interactive embeds resolve through the closed `INTERACTIVES` registry.

### Generic format and specialized runtime

`Interaction` is a discriminated-ish interface with `type` and optional type-specific fields. `InteractionView` dispatches through conditional branches for quiz/order/events/visual/code/open. It is an effective small reusable format set, but types do not enforce at compile time that the selected subtype's required config exists; `interactionGaps()` supplies limited editorial checks.

`LessonExperience` currently has only `{ runtime: "scratch-live", content: LiveContent }`. The live lesson shares some data/content between preview and student runtime, while its interaction mechanics remain code-specific. This is a legitimate escape hatch for specialized experiences but not a no-code authoring route.

## State and authoring mutations

- `createLesson()` initializes a new lesson with blank plan/outcomes/flow, a default Discover/Understand/Build student structure and portal URL.
- `StudioNew` can start from an idea, template, framework or blank. “Idea” calls deterministic `draftLesson()`; it does not call an AI service.
- `LessonStudio` steps mutate `UpData` via `upUpdate()`. Individual activity edits are locally staged then `save()` persists the lesson and updates its history via `markEdited()`.
- Materials embeds `StudentTab`, `StudentScreens`, slide, strategy, resource, translation and feedback editors.
- The Zustand persistence adapter writes to IndexedDB (localStorage fallback). This is device-local state, not collaborative authoring.

## Runtime and versioning

`ProjectOverview`/`ProjectPlayer` obtains the class version through `useClassLesson()` (`versions.ts`). `snapshotOf()` copies the lesson fields into `LessonRelease`; `lessonAt()` combines a release snapshot with a lesson view. `recordResponse()` records the version and copies question/options/explanation so historical response data remains interpretable after later edits.

This is a useful client-side model for versioned content. It is not a server transaction or cryptographically immutable snapshot; another browser/user does not receive the same changes. The editor guards students conceptually to the release, but production access/version guarantees do not exist.

There is also a concrete snapshot coverage risk: `LessonRelease.snapshot`/`snapshotOf()` include title, focus, plan, flow, student content, flags, sessions, slides, resources, strategies, planning and experience, but omit fields such as `concepts`, `competencies`, `hardware` and `portal`. `lessonAt()` begins with the current live lesson object and overlays a snapshot. Therefore, edits to omitted fields can appear in a class's older release view instead of remaining pinned to that release. This is **Code-confirmed** and should be addressed before claiming complete version immutability. `versionUse()` also counts only classes with an explicit `lessonVersions` entry, so its “where used” result may omit implicit latest-release use.

## Extension opportunities

**Can extend without redesigning everything:**

- Extend `Interaction` with additional typed formats and add a form/runtime renderer pair.
- Add more data-driven student screen types to `ScreenKind` and `ScreenBody`.
- Add a registry around existing format metadata/renderers instead of expanding conditionals.
- Add a media asset reference model and authoring control; existing resource links are a starting point.
- Add explicit activity-level feedback/hints and completion policies to existing `FlowActivity`.
- Add typed validation and authoring schemas as a source shared by editor, AI output validation and runtime.

**Current structural limits:**

- Closed screen-kind switch and interactive key registry require code for novel interactions.
- `StudentLesson` fixes content organization to one lesson template; sessions/phases in flow are parallel concepts rather than one normalized structure.
- Editor's six generic formats do not express all reusable pedagogical patterns (for example, multi-step branching simulation, image hotspots, matching, audio response, collaborative authored artifacts).
- Specialized experiences are versioned as data, but still require bespoke components.
- Some seed mappings are tied to lesson-specific activity IDs (`es-*`, `nb-*`) and stable content IDs. New lesson creation does not automatically derive a thoughtful student-flow mapping from authored content.
- English content is source; translation array alignment is positional for several item types. Structural content changes can complicate translation maintenance.
- Current TS types are permissive optional fields; malformed interaction combinations can reach runtime unless review checks catch them.

## Overall assessment

The architecture is already data-driven enough to support a visual authoring system for **bounded reusable activity types**. It is not yet a generic visual screen builder. The smallest coherent extension is to formalize a typed activity/experience registry, keep the current shared player and generic formats, and add only high-value renderers and media types validated by actual educator scenarios. A registry is helpful at this boundary; a full plugin architecture is not justified by the current prototype.

