# Emoji Story! technical audit

## Summary

Emoji Story! is a rich authored lesson assembled from several source layers. It is **not** wholly hard-coded: lesson plan, student-facing text, flow, screen references and many interactions are structured data, and the project-format student runtime is reusable. But its initial reference content and mappings are developer-authored seed data; some interactive experiences are fixed React components; the actual MakeCode project is external. The editor exposes only some of those layers generically.

**Could a Curriculum Manager recreate Emoji Story! from an empty lesson using only `/studio`? Partially, but not with the same complete screen experience.** She can create a new lesson, write equivalent objectives and activity text, configure generic formats and an external code link. She cannot author the exact `computer-or-not`, `events`, and `loops` bespoke interactive components or freely define their internal behavior/content from the editor. She also cannot create the referenced MakeCode sample project inside CodeBrave.

## Source map

| Lesson aspect | Source and path | Classification |
|---|---|---|
| Lesson identity/metadata | `src/upskilling/seed.ts`, `buildUpSeed()`, `lesson("l-emoji-story", ...)` | Seeded curriculum data, editable after creation |
| Original teaching plan | `src/upskilling/content/lessons.ts`, `PLAN_EMOJI_STORY` | Curriculum data in source; rendered/edited as plan fields, not created dynamically by runtime |
| Activity sequence and staff guidance | `src/upskilling/content/flows.ts`, `FLOW_EMOJI_STORY` | Curriculum data in source, mapped into `FlowActivity` records |
| Per-activity student prompts/completion | `src/upskilling/content/flows.ts`, `STUDENT` entries (`es-*`) | Source-authored content then stored on lesson flow; editable in Lesson Studio |
| Screen placement | `MAP_EMOJI_STORY` in `content/flows.ts` | Hard-coded lesson-specific configuration. `StudentScreens` permits editing screen refs/selection after seed, but cannot start from an arbitrary bespoke component. |
| Student lesson text | `src/upskilling/content/student.ts` (`EN`, `AR`, `FR`, key `l-emoji-story`) | Data-driven, seeded. English structure is editable; translated content/status is separate. |
| Stable item IDs | `src/upskilling/content/items.ts`, `ID_PREFIX`, `withIds()` | Runtime/data logic; preserves links between selected items/screens and reordered content |
| Generic story/project runtime | `src/upskilling/learn/project/ProjectLesson.tsx` | Reusable runtime driven by `Lesson`, `FlowActivity`, `ScreenRef`, `StudentLesson` |
| Screen renderer | `Screen` / `ScreenBody` in `learn/project/ProjectLesson.tsx` | Fixed renderer registry (`switch` on `ScreenKind`) with reusable behavior |
| Bespoke interactive catalog | `src/upskilling/interactives.tsx`, `INTERACTIVES`, `Interactive` | Hard-coded component registry and content/behavior |
| Generic interaction formats | `src/upskilling/activityFormats.tsx`, `InteractionView` | Reusable runtime for six structured interaction types |
| MakeCode sample link | `content/student.ts` link and `content/lessons.ts` plan resource | Static external URL/resource, not an embedded CodeBrave experience |
| Responses/progress | `src/upskilling/pairs.ts`, `progress.ts`, `store.ts` | Reusable local runtime logic, version-linked records |

## Lesson metadata and objectives

Seeded lesson record: title “Emoji Story!”, Lesson 2 in Stage 1, one session, focus “Events, loops, and interactive storytelling,” concepts Events/Loops/Input-output, micro:bit hardware. Framework competency IDs are attached in seed configuration. `PLAN_EMOJI_STORY` contains overview, outcomes, materials, warm-up, two activities, extension and wrap-up. The flow contains eight activity records:

1. `es-warm` — Computer or not? (teacher-led discussion + sorter)
2. `es-demo` — Watch the Emoji Story (teacher demo/story)
3. `es-events` — Events (explanation + concept cards/events explorer)
4. `es-loops` — Why loops? (questions, predict quiz, concept card, loop interactive)
5. `es-build` — Code Emoji Story! (guided steps, MakeCode link, tip)
6. `es-try` — Try it and transfer it (build-step screen and challenge)
7. `es-swap` — Guess each other's stories (discussion, no student screen)
8. `es-wrap` — Reflection time (knowledge check and written reflection; placement is flagged to confirm)

The activities are source-authored in `FLOW_EMOJI_STORY`, then `MAP_EMOJI_STORY` attaches `ScreenRef`s and `withStudent()` attaches student wording/completion guidance. This is an explicit mapping layer, not a student runtime that infers a bespoke learning sequence from objectives.

## Student-facing content

`content/student.ts` defines English/Arabic/French content. The English Emoji Story record contains:

- Discover hook: “Can you guess what your friend likes, only from emojis?”
- Four story frames: button A, music note repeats four times, countdown 3–2–1, answer “I like music!”
- Think question about how the micro:bit knows when to start.
- Understand concepts: event, input-vs-event, loop, each with idea and example.
- Prediction MCQ about using a repeat loop instead of copying code 100 times.
- Build project title/introduction, seven build steps, MakeCode sample link, pair tip and extension challenge.
- Two knowledge-check MCQs with correct answer/explanation and three reflection prompts.

The authored objective checks are:

1. Predict: “We want to show the note 100 times. What is the best way?” Options: copy blocks 100 times; use a repeat loop set to 100 (**correct**); press button A 100 times. Explanation: a loop repeats instructions and avoids time-consuming, messy copying.
2. Check: “Pressing button A to start your story is an…” Options: Event (**correct**); Loop; Output. Feedback explains that the program waits for the press and then runs.
3. Check: “Why do we use a loop?” Options: repeat instructions without rewriting (**correct**); store a number; connect a cable. Feedback says loops keep code short and tidy.

Language-specific question wording/options are stored in each language entry; correct-answer indexes are curriculum content data. The student runtime uses a fixed quiz renderer for selection, retry feedback and response capture.

Emoji characters are inline text data, not image files. Story/content and steps can be edited in StudentTab (embedded as Lesson Studio Materials → Student content). Stable item IDs maintain screen selections as concepts/steps reorder. Translation support is a separate data path and is not automatically generated by content edits.

## Interactions and screen behavior

The `MAP_EMOJI_STORY` values place:

- an `interactive` screen referencing `computer-or-not` on `es-warm`;
- a `story` screen on `es-demo`;
- concept cards plus the `events` interactive on `es-events`;
- predict screen, concept card and `loops` interactive on `es-loops`;
- steps, external link and tip on `es-build`;
- final step and challenge on `es-try`;
- no screens on `es-swap`;
- check and reflect screens on `es-wrap`.

`ScreenBody` in `ProjectLesson.tsx` is reusable by screen kind. The `interactive` kind calls `Interactive` with a key. `INTERACTIVES` in `interactives.tsx` maps keys to React components; choosing `computer-or-not`, `events` or `loops` only selects fixed implementations. Their internal object sets, instructional wording, response behavior and explanatory logic are not configured by Lesson Studio. A lesson author can edit screen placement, but the bespoke interaction itself requires code/data edits outside the authoring UI.

Separately, Lesson Studio's `Interaction` format supports generic `quiz`, `order`, `events`, `visual`, `code` and `open`. These are authored through `InteractionForm` and rendered by `InteractionView` in both StudentCard and actual project player. This is the reusable part of the system. Its events type allows editable emoji/label/event/response cards, but not arbitrary code execution, looping animation, physical micro:bit I/O, drag/drop or custom state machines.

The embedded bespoke components contain their own behavior and examples. `ComputerOrNot` has a source-defined list of everyday objects (phone, book, washing machine, chair, calculator, watch, car and micro:bit), each with a fixed computer classification and explanation; it keeps answers in component state. `Events` has fixed A/B/shake triggers and scripted micro:bit LED sequences. `Loops` has a slider, hard-coded block visualization, simulated loop playback and a comparison of copied blocks versus a loop. These are not parameterized by the lesson's `Interaction` config, and their component state is not saved as pair response data.

## Teacher-facing material

`PLAN_EMOJI_STORY` contains teacher overview, outcomes, materials, timed/written activity guidance, questions, and wrap-up. The flow also carries `teacher`, `students`, `ask`, `resources`, `evidence`, source and timing fields. `Teacher` and `students` wording are distinct from `studentText` and `studentDone`. The teacher run sheet is generated from flow data; the student runtime reads student content and student-facing activity fields.

Slides are separately seeded (`SLIDES`/seed lesson), and MakeCode materials point outside the platform. This lesson does not provide original static media or an in-app authored block program. The sample code is a linked project, not output of Lesson Studio.

## Progress, answers and completion

`ProjectPlayer` selects the class-assigned release via `useClassLesson`, marks activity started/completed/skipped through `recordActivity`, supports help state, and renders each configured screen. `lessonItems()` derives answerable predict/check/reflect and native interaction definitions. `recordResponse()` stores learner/pair, present learners, class, lesson, version, activity, item key, question/options/answer, attempts and sync status. Pair attribution is intentionally to the device/pair, not an individual member.

Completion is primarily flow-level: “Done, next” marks an activity complete, optional challenge may be skipped, and lesson completion checks every non-challenge flow activity. Some interactive screens capture quiz/reflection responses; many story/discussion/build/external MakeCode actions are not machine-verified. “Your story runs in the simulator” is a written completion criterion, not an observed result from MakeCode.

## What requires developer intervention to recreate precisely

1. Add/register `computer-or-not`, `events`, and `loops` content/components; editor config only selects existing keys.
2. Change their internal questions, object examples, behavior, validation and explanations; those are in React components/code.
3. Create or modify any micro:bit MakeCode project, its block program and link target. CodeBrave only stores/opens a URL.
4. Add new screen renderer kinds or branching/multimedia runtime behavior not present in `ScreenKind`/`InteractionType`.
5. Extend translation schema or create reviewed Arabic/French versions for a new lesson.

The author can independently create a **different** interactive lesson from blank with text, generic quiz/order/events/visual/open formats, student content and linked external code. She cannot create a full Emoji Story-equivalent suite of bespoke interactives from blank with the current editor alone.

