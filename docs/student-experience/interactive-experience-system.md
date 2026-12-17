# Interactive Experience system: findings and recommendation

Status: recommendation for review. This page separates what was **inspected in the code**, what was **checked in official documentation** (but not tested in our schools), and what is **recommended**.

Update (Phase 2): step 3 of the suggested order (Ballerina) is now built. Section 5 describes what changed and what can be reused. Where Sections 1 and 3 describe Ballerina's old state (per-tab session store, text in code, overrides from the working copy), Section 5 replaces them. Name Badge and MakeCode are unchanged.

Related: [interactive-activities-and-offline.md](interactive-activities-and-offline.md).

## 1. What exists today (inspected in the code)

All student lessons open from one Student Portal (`/learn-next`). There are three runtimes behind it.

| Runtime | Lessons | Where | How a lesson is defined |
|---|---|---|---|
| **Moment player (six-stage)** | Name Badge | `learn/Player.tsx`, `learn/model.ts`, `learn/moments-*.tsx` | Data: 6 stages → scenes → moments (`SCENES`, `MOMENT_DEF`). Each moment's screen is a hand-built React component in a registry keyed by moment id (`DISCOVER_MOMENTS`, `UNDERSTAND_MOMENTS`, `MAKE_MOMENTS`). |
| **Live-coding player** | Dancing Ballerina | `learn/live/Live.tsx`, `live/model.ts`, `live/moments.tsx`, `live/scratch.tsx` | Data: 6 scenes → 18 moments (`LIVE_SCENES`). Each moment has an activity type (explain, demo, question, code-along, fix, explore) and a typed **companion**: preview, sprite, costumes, sandbox, or code (a block script to demo, build or fix). Each moment's screen is a component in `LIVE_MOMENTS`. |
| **Lesson player** | Emoji Story!, Step Counter, Classroom Buddy, lessons made in the Lesson Studio | `learn/project/ProjectLesson.tsx` | Fully from curriculum data. Each `FlowActivity` lists `screens` built from the lesson's student content (story, concepts, predict, steps, links, check, reflect, and `interactive` by key) and an optional `interaction` (quiz, order, events, visual, code, open). |

### Shared already
- **Curriculum layer.** Every lesson has a `Lesson.flow` of `FlowActivity`. That flow holds the mode (teacher-led, guided or independent), the teacher text, student text, questions, evidence and accessibility. The Teacher Portal run sheet, the Curriculum Manager and the student mode ribbon all read it.
  - The two moment lessons connect to it through `FlowActivity.moments` (the moment ids an activity covers).
- **Progress.** All three runtimes write the same per-pair `ActivityProgress` records. The moment players do it through `useSyncMomentProgress`, which turns moment status into activity status. Class pace (`classPace`) is shared too.
- **Kit.** `learn/kit.tsx` (buttons, choices, feedback), `learn/art.tsx` (micro:bit and LED art, guide portrait), `learn/help.tsx`, the mode ribbon in `flowui.tsx`, and the simulated micro:bit interactives in `interactives.tsx` (9, chosen by `InteractiveKey`).

### Not shared (separate copies)
- `Player.tsx` and `Live.tsx` are two players with the same shape:
  - top bar with progress,
  - mode ribbon,
  - "I need help",
  - teacher-pace banner,
  - earlier-moments list,
  - local store with per-moment `rec` and `data`.
- Their stores are separate (`useLearn`, `useLive`). Both use **sessionStorage**: they are per browser tab, not per pair, and they are lost when the tab closes.

### Dancing Ballerina: configurable vs hard-coded
- **Configurable by the Curriculum Manager today:**
  - Through `portalText`: the lesson title, line and intro; scene titles and goals; moment titles and guide lines.
  - Through the lesson flow (curriculum data, marked "Prototype draft"): teacher instructions, student instructions, questions and evidence for each activity.
- **Data in code (structured, but not editable in the app):**
  - Scenes and moments, and each moment's activity type and companion.
  - The block scripts (`S_FLAG`, `S_MOVE10` … `S_FOREVER`, `S_BUGGY`).
  - Sandbox options and the four challenge ideas with their tests.
  - Backdrops and costumes.
- **Hard-coded in the moment components:**
  - Question prompts, options and correct answers (e.g. "Your teacher clicks the green flag. What happens?").
  - Setup and build step lists.
  - The reflection scale.
- **Runtime:** `scratch.tsx` draws Scratch-style blocks and a small stage simulator that runs those scripts in the browser. **It is not connected to Scratch.** Students build in the real Scratch editor through a link (`scratch.mit.edu/projects/editor`).
- **Teacher side:**
  - The run sheet in the Teacher Portal comes from the flow.
  - Live pacing writes the shared class pace.
  - The live "teacher view" (`LiveTeacherView`) exists only in the Student Portal's prototype menu, as a simulation.
- **Data:**
  - Predictions, sandbox and reflection live only in the tab's sessionStorage. They are **not** saved as pair answers, so they don't appear in class insights.
  - Activity status reaches the shared records.

### Name Badge
- The same pattern as Ballerina, with a richer per-lesson state: the badge plan, Option A or B, and the test result.
- **Teacher verification** ("Badge checked") is a local state set from the simulated teacher view.
- **`SimMakeCode`** is a picture of MakeCode clearly labelled "Simulated", with hotspots for a tour. Students code in the real MakeCode in another tab.

### MakeCode in the code
- **There is no embedded MakeCode** (no `<iframe>` anywhere).
- MakeCode appears in three ways:
  1. **Shared-project links** (`makecode.microbit.org/_…`), stored as lesson resources, build links (`kind: "makecode"`) or the "code task" interaction URL. All open in a new tab.
  2. **MakeCode-style blocks** drawn in code (`CodeLine`) and a **simulated micro:bit** (`interactives.tsx`, `SimStep`).
  3. The labelled **SimMakeCode** picture (Name Badge).
- **No project is connected.** Nothing reads a student's MakeCode code, simulator state or downloads. Completion of a build is self-reported ("I've finished coding") or checked by the teacher.

### Versioning gaps found
- **Lesson player:** uses the class's release (correct).
- **Moment players:** read their structure from code, `portalText` from the **working copy**, and the activity mapping from the working flow. A curriculum text edit therefore reaches students before it is published. This should be fixed when these lessons move to the new model (section 3).

## 2. Integrations: documented capabilities (not tested by us)

| Tool | What the official docs say | Not established |
|---|---|---|
| **MakeCode (micro:bit)** | An installable app for Windows and Mac (makecode.microbit.org/offline). The web editor "is automatically cached locally … when first viewed". After that it works without internet. Extensions need internet unless downloaded and imported by hand. C++ extensions need cloud compilation. Sign-in is unavailable offline (microbit.org offline guide). Shared links are snapshots that anyone can copy and edit; "there is no way to share a read-only project". The Share dialog offers an embed of the code, a read-only editor, or the simulator alone (makecode.microbit.org/share). | Whether an embedded project or simulator runs offline. Any official API to read a student's code or results back (none found). Behaviour on our school laptops and networks. |
| **Scratch** | The offline-editor and developer pages returned no readable content when checked. | Offline app, platforms, embedding and its requirements: **all unverified**. |
| **H5P** | Not re-checked here (see the related doc). | As in the related doc. |

So for planning, treat MakeCode and Scratch as **external environments**. The portal gives instructions, the classroom workflow and reflection around them. It cannot see inside them. Offline use is possible for MakeCode if the editor (or app) is prepared on each laptop beforehand, and must be tested per school.

## 3. Recommended architecture

Keep three things apart: **authoring** (what the Curriculum Manager edits), **runtime** (what students use) and **data** (what is saved for the pair).

### 3.1 One activity model, typed by experience
A `FlowActivity` keeps everything it has today (mode, teacher and student text, accessibility, goals). It gains one field, `experience`, which says what students use:

| `experience.kind` | Runtime | Config (authored, versioned with the lesson) |
|---|---|---|
| `native` | Lesson player: screens and interaction formats | What exists today (`screens`, `interaction`) |
| `custom` | A registered experience component | `{ id: "ballerina.scene", version, config }`, where the config schema is declared by the component |
| `simulation` | A registered simulation (e.g. `interactives.tsx`) | `{ id: "microbit.events", config }` |
| `external` | Opens a tool beside the lesson | `{ tool: "makecode" or "scratch", projectUrl, embed: "none", "simulator" or "editor", offline note, what to hand in }` |

### 3.2 Experience registry (runtime)
`registerExperience({ id, title, configSchema, defaultConfig, Student, Preview?, Teacher? })`.
- `Student` receives `{ config, saved, save(answer), complete(status) }`. It never touches stores directly.
- `Preview` is the same component with no saving, for the Studio and the teacher's Student view.
- **Ballerina fits this without rebuilding its runtime:**
  - The companions (preview, costumes, code demo, build or fix, sandbox) become registered experiences.
  - The `Script` arrays, ideas and backdrops become their config.
  - The hard-coded question prompts move into config. They could also become native `quiz` screens, which then record pair answers.
- **Name Badge** follows later. It has the most lesson-specific state, so it should move last.

### 3.3 Authoring in the Lesson Studio
- **The activity editor shows a form generated from the experience's `configSchema`.** That covers fields, lists, block scripts as a small block picker, and choices. Next to it sits the **real runtime in preview**, the same component students get.
- **Ballerina:** the CM edits instructions, teacher guidance, scene goals and question text, picks scripts from the supported blocks, edits challenge ideas, and previews the actual animation.
- **MakeCode:** the CM pastes a share link. The Studio:
  - validates the URL format;
  - shows the simulator embed when online (the Share dialog's embed option);
  - offers fields for instructions, goals, "what students hand in" (a photo, a short answer, or the teacher checks) and the classroom workflow (demo, then pairs build, then the teacher checks).
- **Versioning:** experience configs are stored inside the lesson, so releases snapshot them and classes stay on their version. `portalText` goes away once its fields are in configs.

### 3.4 Data
- **One pair-level store.** `ActivityProgress` (status) plus `PairResponse` (answers), as now.
- Custom experiences save through `save()` with stable item keys (`exp.<activityId>.<key>`), so their answers appear in class insights like any other answer.
- The per-tab `useLearn` and `useLive` stores are replaced by per-pair experience state in IndexedDB. That also fixes work following the laptop instead of the pair.
- **External tools:** we record only what the classroom workflow records (self-report, teacher check, uploaded photo, reflection). We never claim to read MakeCode or Scratch.

### 3.5 Suggested order (each step usable on its own)
1. Add `experience` to `FlowActivity` and a registry. Wrap the lesson player's existing formats as `native` (no behaviour change).
2. **MakeCode as `external`** with link validation, an optional simulator embed and the hand-in step (small, high value).
3. **Ballerina:** move the moment questions into config, recorded as pair answers. Register companions as `custom` experiences with config forms and a live preview. Move its state per pair.
4. Merge `Live.tsx` and `Player.tsx` chrome into one moment-player shell.
5. Name Badge on the same model.

## 4. Offline risks
- **Inside our app:** native, custom and simulation experiences can work offline once a service worker caches the app (not built yet).
- **MakeCode:**
  - Offline needs the editor loaded beforehand or the desktop app installed, and extensions imported by hand.
  - An embedded simulator must be treated as **online only** until tested.
  - Share links need internet to open (implied by the docs, not stated).
- **Scratch:** treat it as online only until the offline editor is verified on school laptops.
- **Anything external:** the lesson must still work without it. Show the instructions and steps, a "build it in MakeCode/Scratch on this laptop" note, and a hand-in step that saves locally.

## 5. Phase 2: Dancing Ballerina on the shared system (built)

Ballerina's animation, Scratch-style stage, companions and moment order are unchanged. What changed is where its content, state and answers live.

### 5.1 What is now shared
- **Content is lesson data.** `Lesson.experience = { runtime: "scratch-live", content }` holds every student-facing word: titles, guide lines, instructions, steps, questions, options, right answers, hints, explanations, challenge ideas, likes and reflection statements. Text in code was moved over word for word (`learn/live/content.ts`). The code keeps only structure and behaviour (`learn/live/model.ts`).
- **One store, per pair.** A `LessonRun` record in the upskilling store (IndexedDB, synced like everything else) replaces the per-tab session store. It is keyed by learner (pair), lesson and version. Changing pairs never takes work along; moving work is an explicit "we picked the wrong pair" option, off by default.
- **Answers are ordinary pair responses.** Each question has a stable item key (`live.<moment>`). Answers go through `recordResponse` with the question text and options as a snapshot, the version, who was at the laptop, and earlier answers (`history`).
  - **Objective questions** are marked automatically. The first answer counts, and a later right answer sets "fixed later".
  - **The poll** has no right answer, so it is never marked.
  - **The challenge summary** is kept for teacher review, with no score.
  - **Self-ratings** are saved as "incomplete" until every statement is rated.
- **Progress and completion** use the shared `ActivityProgress` sync, so the class "where is the class" strip and completion work as for any lesson.
- **Teacher insights.** Class learning lists pilot lessons. It shows the poll as an answer distribution and marks objective answers right or wrong. Written answers wait for review (understood / partly / unclear), and incomplete answers are flagged. Insights count answers in the class's version.

### 5.2 Versioning
- `experience` is part of the release snapshot. Students read the version their class is on (`useClassLesson`), never the working copy.
- The first edit opens a draft (x.y-draft). Publishing goes through the usual Submit → Approve → Publish flow and adds an immutable release.
- Classes stay on their version until the Project Manager moves them. Answers and runs carry their version, so old answers stay attached to the version they were given in.
- Ballerina is seeded as **published v0.1, a pilot release**, and both pilot classes are pinned to it. Existing browsers are migrated once (store version 2): any Ballerina text a curriculum manager had overridden is carried into the content.
- Publish checks: the student-experience check accepts lesson content. For lessons in a **pilot stage**, missing slides, session split and Arabic translation are shown but do not block, as with the first release.

### 5.3 Authoring
Lesson Studio → Materials → Student screens → **Lesson content** has three columns:
- a list of scenes and moments;
- a form for the selected moment, with the moment's teacher guidance and student instruction;
- a **live preview** of the draft, using the real moment components in preview mode (nothing is saved).

The page states what is fixed in code: stage, blocks, scripts, moment order and kinds, how a challenge idea is recognised, and button labels.

### 5.4 Pilot participation
The Project Manager's curriculum page has a **Pilot** panel. It lets the PM add or remove classes (with confirmation; work is kept) and move each class to a newer pilot version. It uses the existing class fields (`extraStageIds`, `lessonVersions`). Students outside the pilot see "This lesson isn't open to your class".

Recommendation: keep pilot participation PM-owned. Later, teachers could *request* to join from the Teacher Portal, and the PM approves.

### 5.5 Reusable for the Interactive Experience framework
| Piece | Built for Ballerina | How it generalises |
|---|---|---|
| Configuration | `Lesson.experience` with a typed `content`, and `MOMENT_PARTS` listing which parts each moment has | One `runtime` tag per experience. Each runtime declares its content shape and parts. |
| Runtime registration | `LIVE_MOMENTS` maps moment kind → component | A registry `runtime → { player, parts, items }` |
| Student view | `LiveSessionProvider` resolves class, pair, version and content, and gives moments `useMoment` / `useLiveSave` | The same provider for any runtime. Moments never touch the store directly. |
| CM authoring | Field kinds (text, list, question, steps, pairs) driven by the moment's parts | Reusable form fields. A runtime lists its parts, and the form builds itself. |
| Live preview | `preview` mode: in-memory run, no saving, real components | Any runtime that uses the provider gets a preview for free |
| Pair persistence | `LessonRun` (position, moment status, per-moment data) | The same record for any moment-based lesson (Name Badge next) |
| Teacher review | `liveItems(content)` → `ItemDef[]` → `classInsights` | A runtime exports its items. Insights and review need no change. |
| Versioning | `experience` in `snapshotOf` / `lessonAt` | Automatic for anything stored on the lesson |

### 5.6 Still hard-coded, and why
- **Scratch stage, block rendering, scripts per moment, how challenge ideas are detected (`IDEA_TESTS`), reflection blocks, moment order and kinds.** These are behaviour, not wording. A form for them would be a block editor, which is out of scope. The CM can turn ideas off and rewrite them, but not invent new detectable ones.
- **Button labels and the companion chrome:** shared UI text, translated with the app.
- **The teacher's live view** (`LiveTeacherView`) still simulates the class. It is not connected to real pair runs.
- **No full-page draft preview** of the intro and completion pages, only per moment.
- **Name Badge** still uses its per-tab store and reads its text overrides from the working copy (marked as a known gap in `portalText.ts`). It is the next candidate for the same model.
