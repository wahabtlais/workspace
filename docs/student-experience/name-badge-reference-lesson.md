# Name Badge: Student Experience Design (Reference Lesson)

| | |
|---|---|
| Status | Design specification for review (revision 3). Nothing in this document is implemented. |
| Scope | School Upskilling Student Portal (`/learn`), Stage 1, Lesson 1: Name Badge. Staff views change only where the student experience needs it (§6.4). |
| Source of truth | The Name Badge teaching plan, "Tech Sprouts – Digital Tech_Intro (26/27)", as transcribed in `src/upskilling/content/lessons.ts` (`PLAN_NAME_BADGE`). |
| Evidence | Screenshots of the current Student Portal in `student-portal-review/` (`SPR-xx`). |
| Date | 9 December 2026 |

How to read this document:

- **Parts 2 to 5** describe the student experience. **Part 6** is for the engineering team: implementation mapping, saved data, engine and authoring requirements, and technical dependencies. **Part 7** records the decisions made and the questions still open.
- Tags describe the relationship to the current code:
  - **[Existing]**: implemented today; keep.
  - **[Improve]**: exists today, but needs changes.
  - **[New]**: does not exist yet.
- Section headings marked **[R2]** or **[R3]** were added or substantially revised in that revision.
- Proposed student-facing text is in quotation marks. Text that needs the curriculum team's confirmation is marked **(to confirm, Qn)**.
- Screen IDs (S-01 to S-34) and asset IDs (A-00 to A-18) are stable content identifiers from revision 1. They are not a display order; §3.0 gives the order.

## Revision history

| Revision | Main change |
|---|---|
| Rev 1 | Audit, six-stage architecture, 34 screen specifications, educational design, UI guidelines, implementation mapping, open questions. |
| Rev 2 | Progressive Lesson Flow: scenes and learning moments, reveal and completion rules, visibility states, Curriculum Manager requirements. |
| Rev 3 | The agreed decisions (§7.1) are applied throughout: the warm-up moves into Discover; correctness gates give way to flexible progression that records whether help was used; numbered progress counters and moment dots are removed; MakeCode use adapts to the device; "Skipped" stays distinct from completion; teacher scene tracking becomes a future enhancement. The lesson now has 16 scenes. Implementation material moves to Part 6, and the open questions are re-sorted by what they block. Rev 2's 34-row screen review is merged into §3.0.3 and §3.0.5. |

---

## Contents

1. [Part 1: Existing implementation audit](#part-1-existing-implementation-audit)
2. [Part 2: Student experience architecture](#part-2-student-experience-architecture)
3. [Part 3: The complete Name Badge journey](#part-3-the-complete-name-badge-journey)
4. [Part 4: Educational design](#part-4-educational-design)
5. [Part 5: UI and UX guidelines](#part-5-ui-and-ux-guidelines)
6. [Part 6: Implementation mapping](#part-6-implementation-mapping)
7. [Part 7: Decisions and open questions](#part-7-decisions-and-open-questions)
8. [Appendix A: Visual asset list and illustration briefs](#appendix-a-visual-asset-list-and-illustration-briefs)
9. [Appendix B: Final review checklist](#appendix-b-final-review-checklist)

---

# Part 1: Existing implementation audit

## 1.1 Where the Student Portal lives

| Concern | Location | Notes |
|---|---|---|
| Routes | `src/upskilling/routes.tsx` | `/learn` → `StudentHome`; `/learn/:lessonId` → `StudentLessonPage`. Teachers preview the same player at `/teach/lessons/:lessonId/student` (preview mode, no progress saved). |
| Layout | `src/upskilling/Layout.tsx` → `StudentLayout` | Sticky header: logo, "My lessons" pill, language switch (EN/ع/FR), avatar. Sets `dir` and `lang` on the page. The avatar opens the prototype persona switcher, not a student profile. |
| Student pages | `src/upskilling/pages/Student.tsx` | `StudentHome`, `StudentLessonPage`, `LessonPlayer`, and the stage components `Discover`, `Understand`, `Build`, `CheckStage`, `Reflect`, `MCQCard`. |
| Lesson access | `lessonAccess()` in `Student.tsx` | A lesson is open if the class has a delivered session for it, or if the teacher has opened it (`class.openLessonId`). |
| Student content | `src/upskilling/content/student.ts` | One `StudentLesson` per language (EN, AR, FR). |
| Teaching strategies | `src/upskilling/content/strategies.ts` | PRIMM, pair programming and live-coding content per lesson, with translations. |
| Teaching plan | `src/upskilling/content/lessons.ts` | `PLAN_NAME_BADGE`, `SESSION_PLANS`, `SLIDES`. |
| Lesson record | `src/upskilling/seed.ts` | `l-name-badge`: 1 session; concepts Input, Processor, Output, Sequencing; hardware micro:bit; strategies explore, PRIMM, pair; AR and FR published. |
| Interactive activities | `src/upskilling/interactives.tsx` | Micro:bit simulator (`Microbit`, `useRunner`, `ICONS`, `textMs`), `Block`, and the activities `ComputerOrNot`, `IPO`, `Sequencing` (used by Name Badge), plus `Events`, `Loops`, `Accelerometer`, `Variables`, `SensorsIO`, `Conditional`. |
| Strategy views | `src/upskilling/strategyViews.tsx` | `CodeBlocks` (with an `active` highlight), `PrimmCard`, `PairCard`, `LiveCodingCard`, `liveSlides`. |
| Types | `src/upskilling/types.ts` | `StudentLesson`, `PrimmActivity`, `PairActivity`, `LiveCodingDemo`, `StudentProgress`. |
| UI text | `src/upskilling/i18n.tsx` | UI strings in EN, AR and FR, stage names and hints, `dir`. |
| Storage | `src/upskilling/store.ts` | zustand + immer, persisted to `sessionStorage` (key `codebrave-upskilling-v2`). "Reset demo" restores the seed. |
| Who sees student progress | `pages/Teacher.tsx`, `pages/PM.tsx` | The teacher's class table shows each lesson's stage or "done" with the check score; the teacher's student page lists lessons. The PM student profile counts lessons done. |

## 1.2 The current student journey

1. **Home** (`SPR-01`, `SPR-02`): "Hi Lea!", a large "Today's lesson" card with stage chips and a Start/Continue button, then "Your lessons", grouped by curriculum part. Completed lessons show a tick and score; locked lessons show a padlock and "your teacher will open this".
2. **Lesson page** (`SPR-03` to `SPR-07`): back link, lesson number and session count, title, strategy chips, then a five-tab stage bar: **Discover → Understand → Build → Check (optional) → Reflect**. Each stage is one scrolling page. Back and Next buttons sit at the bottom.
3. **Completion** (`SPR-08c`): "Lesson complete! Well done! … Score 3/3", with a button back to the lessons.

## 1.3 Name Badge content today, compared with the lesson plan

| Current stage | What the student gets now | Matches the plan? |
|---|---|---|
| Discover | Hook: "Did you know that computers come in different forms, shapes, and sizes?" A 4-card emoji story (Ali with a phone, washing machine and calculator), then "Which of these do you think is a computer? Why?", then the "Computer or not?" activity. | The hook and question are from the warm-up. The story is about computers in general, not the badge. |
| Understand | A Predict question about block order; concept cards (Input, Processor, Output, Sequencing); the IPO simulation; the Sequencing activity (reorder "My name is" / name / smiley); a PRIMM card. | Concepts match the outcomes. The PRIMM code (`show string "Lea"`, `show icon ♥`, `show icon 🙂`) differs from the plan's demo ("My name is" → "May" → smiley). |
| Build | Pair-programming card (5-minute switch, talk prompts), project card, 6 build steps, 2 sample MakeCode links and 1 video, a tip (the pair options) and a challenge (the extension). | Close to Activity 2. The MakeCode interface (toolbox, simulator, workspace) is not introduced to students. |
| Check | 2 questions: input, sequencing. | Consistent with the outcomes. |
| Reflect | 2 prompts from the wrap-up and a free-text box. | Partial: the plan also asks students to review the learning objectives. |

Not represented for students at all:

- **Activity 1, "Intro to Microbit".** Pairs find the parts on a real micro:bit and guess what each one does. Outcome 1 ("Identify the main components of the micro:bit") has no student activity.
- **The teacher's demonstration questions.** For example, "If no one presses button A, will anything appear on the screen? Why?"
- **The MakeCode interface**, and **transferring the program**, which is only a video link.
- **The "shows emotions" part of the outcome.** It appears only in the PRIMM Make task.

## 1.4 What works well and should be kept [Existing]

- **The simulated micro:bit** (`Microbit`, `useRunner`): convincing LED grid, scrolling text, A/B/shake buttons, highlight states for button, chip and LEDs. It is the backbone of every proposed interaction below.
- **`IPO` activity**: pressing A lights up Input → Processor → Output in order. It teaches exactly the plan's concept.
- **`Sequencing` activity**: students reorder "My name is" / name / smiley and see the result. It uses the plan's own example and is ideal for PRIMM Modify.
- **`ComputerOrNot` activity**: uses the plan's devices, gives a reason per answer, and is translated.
- **`PrimmCard`**: the five steps, with the prediction locked before running and a "your prediction was right / different" comparison. Its educational direction is right and is kept.
- **`PairCard`**: driver and navigator roles, swap timer, talk prompts.
- **`LiveCodingCard`**: "watch & predict" structure, step by step, with "code so far". It is reusable for teacher demonstrations.
- **`CodeBlocks`**: MakeCode-coloured blocks, always left-to-right in Arabic (correct, because MakeCode blocks are English).
- **Teacher-controlled access** (`openLessonId`) and **resume at the saved stage**.
- **Languages**: AR and FR content, right-to-left layout, and a fallback notice when a translation is missing (`SPR-09a`).
- **Progress is visible to teachers** in the class table.

## 1.5 Gaps and usability concerns

Learning design:

| # | Concern | Evidence |
|---|---|---|
| G1 | The story is not connected to the project. Students meet the badge only in Build. | Current `discover.story` |
| G2 | Outcome 1 (micro:bit components) and the Activity 1 pair task are missing. | §1.3 |
| G3 | The MakeCode interface is never introduced; the Build steps assume students know MakeCode. | `SPR-07a` |
| G4 | The PRIMM code does not follow the plan's demo, and the plan's demo questions are not used. | `strategies.ts` |
| G5 | The PRIMM Modify step says "Change the code", but nothing can be changed. | `SPR-06c/d` |
| G6 | Completion is a "Finish" click. There is no testing step, no comparison of expected and actual results, no troubleshooting, and no difference between "did the screens" and "the badge works on a real micro:bit". | `SPR-08c` |
| G7 | Reflection does not include the plan's "review the learning objectives". | §1.3 |

Experience:

| # | Concern | Evidence |
|---|---|---|
| G8 | Each stage is one long page with several tasks. Understand holds a question, 4 cards, 2 activities and the PRIMM card (about 2,600 px tall). Not one task at a time. | `SPR-04`, `SPR-05`, `SPR-06` |
| G9 | Emojis stand in for illustrations. | `SPR-03b` |
| G10 | No help, no learning guide, no lesson overview, no materials list. | All screens |
| G11 | "Next" skips anything. Activities record no result, so "guided progression" is not real. | `LessonPlayer` |
| G12 | Build-step ticks, PRIMM state and activity answers are lost when the student leaves the page. Leaving for MakeCode loses the checklist. | `Build`, `PrimmCard` |
| G13 | Instructions are long sentences, hard for Grade 4 beginners. For example: "Inside it, add 'show string' blocks: 'My name is', then your name." | `student.ts` |
| G14 | A stray "Run" label sits under "Run the code" in the PRIMM Run step. | `SPR-06b` |

Data and technical:

| # | Concern | Evidence |
|---|---|---|
| G15 | `StudentProgress` stores only `stage`, `checkScore` and `reflection`. | `types.ts` |
| G16 | Progress lives in `sessionStorage` (prototype only). | `store.ts` |
| G17 | The micro:bit LED display shows Latin characters only. Arabic text cannot appear on the badge, so the activity has to guide Arabic-speaking students. (The existing activity already keeps "My name is" in English for this reason.) | `interactives.tsx` |
| G18 | Content fields are fixed (`discover`, `understand`, `build`, `check`, `reflect`). A six-stage, step-by-step lesson needs a richer content model, and the Curriculum Studio would need to edit it. | `types.ts` |

---

# Part 2: Student experience architecture

## 2.1 Principles [R3]

1. **One learning focus at a time.** Exactly one learning moment is active. One screen (a scene) can hold several moments that appear in turn (§2.9).
2. **Progressive lesson flow.** Reveal the lesson one meaningful learning moment at a time. Content, questions and activities stay hidden until they are relevant, even within the same scene.
3. **Show, then name.** A familiar example first, then the visual, then the technical term.
4. **The project is visible early.** Discover ends with the student pressing button A on a working badge and accepting the mission.
5. **Everything traces to the plan.** Every concept, activity and question comes from `PLAN_NAME_BADGE`, or is marked as a proposed support (§3.0.2).
6. **Progress is not mastery.** Students move on after engaging with an activity, with help if they need it. Whether they did it on their own or with help is recorded, but it never holds them back (§2.10).
7. **The student sets the pace.** Nothing advances on a timer.
8. **The classroom is real.** The teacher demonstrates, pairs share a micro:bit, and the teacher confirms the physical badge. The portal supports the class; it does not replace the teacher.
9. **Not a game.** No points, coins, lives or countdowns. Encouragement is specific ("The smiley came last because it is the last block").

## 2.2 Student Home [Improve]

A focused dashboard: welcome, the one next action, the assigned lessons, progress and help. Specified in S-01.

## 2.3 Lesson Overview [New]

One screen between Home and the first stage: the project, the story teaser, the mission, what students will learn and make, what they need, and their partner. Specified in S-02.

## 2.4 The six stages [R3]

| Stage | Purpose | Name Badge content | Plan source | Current equivalent |
|---|---|---|---|---|
| 1 Discover | Set up the problem, connect it to what students already know, and motivate them to investigate | The coding-club story; the warm-up "Computers all around us"; the working badge and the mission | Warm-up (Icebreaker); a preview of Activity 2's demo | Discover (hook, story, question, "Computer or not?") |
| 2 Explore | Investigate the object the lesson is about | Meet the micro:bit: find the parts with a partner and guess what they do | Activity 1 | Missing |
| 3 Understand | Name and connect the concepts | Input, processor and output; the teacher's demonstration and its questions; sequencing | Warm-up explanation; Activity 2 demo and sequencing | Understand concept cards and IPO |
| 4 Experiment | Practise with the real code, then plan | PRIMM on the plan's badge code; "Plan your badge" | Activity 2 demo questions; pair options | PRIMM card and Sequencing activity |
| 5 Create | Build the real project | Your blocks, the MakeCode tour, pair roles, step-by-step building | Activity 2 (interface, guided steps) | Build |
| 6 Test & Reflect | Test, fix, transfer, show, check, reflect | Simulator test and fixes, download, show the teacher, quick check, reflection, extension | Activity 2 (test, download); Extension; Wrap-up | Check + Reflect |

Each lesson defines its own scenes and moments within the six stages. Another lesson may have a one-scene Explore and a three-scene Experiment.

Stage names and hints, as shown in the stage path (all need AR and FR translations):

| Stage | Hint |
|---|---|
| Discover | "The challenge" |
| Explore | "Look closely" |
| Understand | "The big ideas" |
| Experiment | "Try and predict" |
| Create | "Build it in MakeCode" |
| Test & Reflect | "Check and think" |

## 2.5 Moment kinds

A moment's kind decides how it looks and its default reveal, completion and feedback behaviour (§2.10). Part 6 maps the kinds to existing code.

| Kind | Used for |
|---|---|
| `story-frame` | One illustrated story moment |
| `concept` | A short idea, term or wrap-up line |
| `example-series` | Examples shown one at a time |
| `question` | A choice, ordering or tap question with feedback |
| `activity` | An interactive activity: sorting, hotspots, drag to slots, the simulator |
| `mission` | The mission card |
| `teacher-moment` | "Watch your teacher": predict before, explain after |
| `primm` | One PRIMM step |
| `pair` | Pair roles and the swap reminder |
| `build-step` | One MakeCode build step |
| `test` | Expected versus actual |
| `fix` | Troubleshooting cards |
| `transfer` | Sending the program to the micro:bit |
| `verify` | Show your teacher |
| `self-check` | Rating one "I can" statement |
| `reflect` | One reflection prompt |

## 2.6 Saving, resuming and completion [R3]

What the student can rely on:

- **Nothing is lost.** Answers, the badge plan, build progress and the current position are saved as the student goes, including when they switch to MakeCode, close the tab or come back another day. (Today's prototype keeps progress only for one browser tab; see §6.6, D1.)
- **Resume where you were.** Home and the Lesson Overview show "Continue: [stage] · [activity]". Opening the lesson returns to the exact moment the student was working on, with the earlier moments of that scene shown as summaries. The guide says one line about where they left off.
- **Looking back never resets anything.** Completed moments show the student's own answers (§2.12).

**Two completion states**, always shown separately:

| State | Meaning | What the student sees |
|---|---|---|
| **Lesson complete** | Every required moment in the six stages is done, independently or with help. Optional moments may have been skipped. | "Lesson complete!" |
| **Badge checked** | The teacher has confirmed that the badge works on a real micro:bit. Set only by the teacher. | "Badge checked by your teacher ✓", "Show your badge to your teacher", or "Your teacher asked you to try again" |

Lesson completion never waits for the teacher, and it never implies that the badge was checked.

## 2.7 Navigation model [R3]

- **Continue** moves forward when the active moment allows it (§2.10). **Previous** goes back. Both are always in the same place.
- **The stage path is always visible.** Completed stages show a tick and can be opened. The current stage is highlighted. Future stages are dimmed ("You'll get here soon") and can't be opened ahead of time.
- **Teacher moments never block.** The student continues with "I watched it".
- **Optional moments** are labelled "Optional" or "Extra challenge" and never block.
- **Teacher preview mode** opens every scene and moment freely, as the preview does today, and saves nothing.

The details are in §2.12.

## 2.8 Progressive support levels

The same content, with different amounts of scaffolding. Never assigned automatically by grade.

| Where | Guided | Supported | Independent |
|---|---|---|---|
| Build steps (C3) | One action per step, with an animated screenshot | Grouped steps (e.g. "Add the three blocks in this order"); the screenshot appears under "Show me" | The goal and the expected behaviour, with a list of goals; full steps under "Show me the steps" |
| Hints | A one-line hint is part of the feedback after a wrong try | A Hint button appears after a wrong try | A Hint button appears after a wrong try |
| "Why" explanations in Experiment | Shown after every answer | Shown after wrong answers, or on request | Shown on request |
| Badge planner (X2) | Pre-filled with the student's Modify program | Pre-filled with the student's Modify program | Empty |
| Reflection | Sentence starters shown | Starters on request | Open questions only |
| Guide messages | At each scene start, after feedback and on return | At stage starts and after mistakes | At stage starts only |

"Show me" is available at every level after a wrong try. Support levels change the amount of scaffolding, never what counts as complete.

**Proposed default:** Guided for Lesson 1, because it is the first lesson for everyone. The teacher can change it per student or per class. Who sets the level is open question Q5.

## 2.9 Scenes and learning moments [R2, R3]

The lesson is organised as **6 stages → scenes → learning moments → blocks**:

| Term | Meaning |
|---|---|
| **Scene** | What the student navigates between: one screen layout with one purpose, built around one shared object (the story, the devices, the board, a diagram, the code, the badge plan, the build steps). Changing scene is a deliberate transition. |
| **Learning moment** | One thing to notice, think about or do, with its own reveal and completion conditions (§2.10). Moments appear progressively inside a scene. |
| **Block** | What a moment is made of: text, an image, the simulator, code, a question, an activity, feedback. |

Why not one screen per task (revision 1): splitting one continuous thought across screens takes away what the student compares against (their prediction, the code, the diagram). It adds navigation and makes the lesson feel like a series of forms. Why not one long page (today's portal, G8): showing everything at once overwhelms beginners.

The rhythm "Discover → Explore → Think → Interact → Receive feedback → Continue" describes many scenes, but it is not a template. The warm-up runs "Look → Think → Try → Feedback"; the teacher demo runs "Predict → Watch → Explain"; the build runs "Do → Check → Next".

### When to start a new scene

A new scene starts when there is a meaningful change in at least one of these:

1. **Focus**: the shared object changes (from the story to everyday devices; from the given code to the student's own plan).
2. **Environment**: attention moves away from the screen, to the teacher (U2), to the real micro:bit and a partner (E1, T2), or to MakeCode (C3).
3. **Layout**: the task needs a different arrangement (a full-width story picture, the simulator, code beside a simulator, a compact companion beside MakeCode).
4. **Activity type**: the framing changes in a way students should feel (from answering questions in Quick check to "there are no wrong answers" in Reflect).
5. **Stage**: a stage ends.

Stay in the same scene when the next moment uses what is on screen now, continues a series of the same kind, or is feedback or a follow-up to what the student just did.

The Name Badge has 16 lesson scenes (§3.0.3). That number is a result of these rules, not a limit.

### How the next moment appears

| Pattern | What happens | Use for | Name Badge examples |
|---|---|---|---|
| **Reveal below** | The next moment appears under the current one. The finished moment compresses to a one-line summary. The page scrolls only enough to bring the new moment into view. | A follow-up that refers to what is on screen | The warm-up question below the devices (D2); the word "Sequencing" after the socks task (U3) |
| **Replace in place** | The activity area changes to the next moment. Finished moments stay reachable through Previous and "Earlier in this activity". | A series of same-shaped moments; full-size pictures | Story frames (D1); build steps (C3); the activity side of the PRIMM scene (X1) |
| **Expand** | An explanation, hint or "why" opens inside the current moment. | Optional depth; support levels | "Why?" after answers; "Stuck?"; the block cards (C1) |
| **Branch** | A moment appears only for some students, depending on what they did or chose. | Fixing mistakes; choices | Fix-it cards only after "Something was different" (T1); the option B build step (C3) |
| **Overlay** | A panel opens over or beside the scene; the active moment does not change. | Help, pinned items, Welcome back | Help panel; "My badge plan" during Build; Welcome back |
| **New scene** | A transition to another screen. | The five cases above | The story → "Computers all around us" (D1 → D2) |

**Bounded height.** In a reveal-below scene, only the active moment and the two before it are shown in full. Earlier moments compress to one-line summaries ("✓ Calculator: you explored it"). A scene never becomes a long scroll of open content.

### What stays available

- Completed moments: Previous, and "Earlier in this activity" (§2.12).
- Completed stages: the stage path.
- **My mission** (from D3) and **My badge plan** (from X2): pinned in the lesson bar for the rest of the lesson.
- The MakeCode tour (C2): reopenable from Help during Build.
- Help for the active moment: "Stuck?" on build steps at any time; Hint and Show me on questions after a wrong try; "Ask your teacher" always.

## 2.10 Progression, help and completion [R3]

**Reveal conditions**: when a moment becomes visible.

| Condition | Meaning | Name Badge example |
|---|---|---|
| On scene start | Shown when the scene opens | The first story frame |
| After previous (default) | The previous moment is complete **and** the student presses Continue (or the moment's own button) | The second warm-up device |
| After all of | A set of moments is complete, in any order | E1's closing line, after all five parts are explored |
| After an attempt | The student has answered, right or wrong | Feedback; the reveal after a guess; Hint and Show me |
| After a correct placement | A card is in the right place | The term label on each slot (U1) |
| On choice | The student picked a given option | Fix-it cards; the option B build step |
| On return | The portal becomes visible again after MakeCode was opened | Welcome back |
| Teacher action | A teacher records something | Badge status: checked, or try again |
| On request | The student opens it | "Stuck?", "Why?", Extra challenge |

**Completion conditions**: when a moment counts as done.

| Condition | Meaning | Name Badge example |
|---|---|---|
| Seen | Shown. No minimum time. | A story frame |
| Interacted | Used once | Pressing A on the preview; playing the sequencing animation |
| Engaged | At least one attempt made | Every question |
| All items engaged | Each item answered or opened at least once, right or wrong | All 8 warm-up cards (D2.4); all five parts (E1.2) |
| Practical result | A specific result that the learning depends on (see the table below) | Prediction locked before Run; the plan contains the three mission parts |
| Student confirms | The student says it is done | "I watched it"; "We talked about it"; "Done, next step" |
| Teacher verifies | Only for the physical badge | "Badge checked" (T2) |
| None | Optional moments | Extra challenge |

### Flexible progression for questions

Every question, including the concept questions that revision 2 gated (D2.4, U1.5, U2.4, U3.1, X1.3, X1.4, C2.2), works like this:

1. **Attempt.** The student answers.
2. **Feedback.** One or two short sentences that say whether it is right and why, specific to the answer chosen.
3. **Hint.** After a wrong try, a contextual hint (inline at the Guided level, a Hint button otherwise), and **Try again**.
4. **Show me.** Available after a wrong try. It shows the answer with a short explanation, using the simulator or a picture where possible.
5. **Continue.** Available after the first attempt. If the student continues before reaching the right answer and hasn't used Show me, the moment's summary shows the answer ("The answer: pressing button A."). No one leaves a question with a wrong idea uncorrected.

What is recorded for each question (in the student's progress, never shown as a score):

- **Completed independently**: the right answer was reached without a hint or Show me.
- **Completed with help**: a hint or Show me was used, or the student moved on before reaching the right answer.
- First-try result and number of attempts, as evidence of understanding.

### Practical activities: completion by purpose

Where a practical activity needs a stronger condition than "engaged", the condition follows from what the activity is for:

| Moment | Complete when | Why |
|---|---|---|
| D3.1 Press A | The badge has run once | Students need to see the target behaviour before they accept the mission |
| E1.2 The five parts | Each part has been opened and guessed (any guess) | Outcome 1 asks students to identify all the main parts. Guessing is the plan's own task ("guess their role"), so a wrong guess still counts. |
| U1.1 Everyday example | All three cards are placed, by the student or with Show me | The finished diagram is reused in U1.4 |
| U2.1 Prediction | Answered | A prediction only works before the demo |
| X1.1 Predict | The prediction is locked | PRIMM: predict before running |
| X1.6 to X1.8 Modify | The change is made and run. Show me can make the change; the student still runs it. | The point is to see the effect of a change |
| X2.2 Plan your badge | The plan has the three mission parts. Show me can add a missing part. | The plan is the build specification for C1, C3 and T1 |
| C3 Build steps | The student confirms "Done" | The portal cannot see inside MakeCode, so self-report is the only signal (§2.13) |
| T2.5 Does it work? | Answered, "Yes!" or "Not yet" | Hardware can fail for reasons the student can't fix; the teacher's check is separate |
| T4.1 Self-check | Each statement is rated | It covers every outcome |

In each case, using Show me records the moment as completed with help.

### Required, optional and teacher-led

- **Required**: must be completed, independently or with help, before Continue moves on. Required moments can't be skipped.
- **Optional**: offered, never blocks. The student can do it or skip it.
- **Teacher-led**: completes on the student's own confirmation and never waits for the teacher.

**Skipped** applies only to optional moments. A skipped moment:

- does not block progress or lesson completion;
- never counts as completed, and is not evidence of understanding;
- stays available as "Skipped · Try it";
- is listed on the completion screen: "You can still try: Extra challenge".

### Feedback timing

- **Immediate**: after each action (sorting, ordering).
- **On submit**: after the student confirms an answer.
- **Deferred**: on purpose, later. The PRIMM prediction is compared only after Run. The warm-up question is answered by the sorting that follows it.
- **None**: reflection and self-check.

The support level (§2.8) decides when explanations show and how hints are offered.

### Help without interruption

- Hints open inline inside the moment, never as a pop-up.
- Each layer is offered once per attempt; the guide does not repeat the feedback.
- "Ask your teacher" is always the last layer, never the first.

### No timers

Moments never advance on a timer, and there are no countdowns. The only timed element is the pair-programming swap reminder, an existing classroom routine (`PairCard`). It appears as a gentle message and never moves the lesson.

### Progress is not mastery

Completing a moment means the student engaged with it. Evidence of understanding is recorded separately: first-try answers, independent completion, quick-check answers, self-check ratings and the reflection. The portal never uses that evidence to hold a student back.

## 2.11 Visibility states [R2, R3]

| State | Meaning | What the student sees |
|---|---|---|
| Not yet revealed | The reveal condition is not met | Nothing. The moment is not on the page (screen readers don't reach it either), and it is not counted or named anywhere. |
| Available | Revealed but not started; the student chooses when | Normal look, no highlight. Examples: the five parts on the board, the Extra challenge. |
| Active | The current focus; one per scene | Full size, a highlighted edge, keyboard focus. The guide refers to it. |
| In progress | Started but not complete | As Active. Partial work is saved (sorted cards stay in their piles). |
| Completed | Done without a hint or Show me | ✓ and a one-line summary |
| Completed with help | Done after a hint or Show me, or after moving on before the right answer | The same ✓ and summary as Completed. The student never sees a lesser mark. |
| Skipped | An optional moment the student passed | "Skipped · Try it" |
| Awaiting teacher | The student's part is done; a teacher action is pending | "Waiting for your teacher". Never blocks. |

A moment moves from **Not yet revealed** to **Active** (or **Available**), then **In progress**, then **Completed** or **Completed with help**. **Awaiting teacher** applies only to the badge: it becomes **Badge checked** when the teacher confirms, or returns to the student as "try again".

Scenes and stages are complete when all their required moments are complete (in either form). "Completed with help" and "Skipped" are recorded in the student's progress; showing them to teachers is a future enhancement (§7.5, F1).

## 2.12 Navigation, progress and transitions [R2, R3]

**Progress, without counters or task lists**

- **Stage path**: the six stage names, always visible. Completed stages are ticked, the current stage is highlighted, and the current stage's segment fills gently as its required moments are completed. No numbers or percentages.
- **Current activity**: the lesson bar names the current scene ("Now: Meet the micro:bit"). Inside the scene, the active moment's heading says what to do now.
- **Completion feedback**: when a scene's required moments are done, one specific line confirms what the student did ("You found all five parts of the micro:bit."). Then Continue names the next activity ("Continue: Input, processor, output").
- **Never shown**: "Step 3 of 7", item counts such as "3 of 8", percentages, the number of moments in a scene, or the titles of future scenes, questions and activities. An activity may show its own materials (the five parts on the board, a small stack of cards still to sort), because those are the task, not a checklist.

**Moving forward and back**

- **Continue** is the only forward control. It is enabled when the active moment allows it (§2.10). When it is disabled, it says why ("Try an answer first"). Its label can name the next action ("Next device", "See your mission").
- **Previous** goes back one moment. In a replace-in-place scene it shows the previous moment; in a reveal-below scene it scrolls up and opens that moment's summary. From the first moment of a scene it goes to the last moment of the previous scene.
- **Earlier in this activity**: a small control that lists the completed moments of the current scene by title (completed ones only), to jump back.
- **Stage path**: completed stages open at their first scene.

**Revisiting.** Whenever the student is behind their furthest point, a banner says "You're looking back", with **Back to where I was**. Saved answers are shown. "Try again" lets the student redo an activity as practice. It doesn't change the recorded first result or the completion state, and later moments never hide again.

**Resume.** Opening the lesson goes to the active moment of the furthest scene, with that scene's completed moments as summaries. The guide says one line, for example "Welcome back! You were finding the parts of the micro:bit."

**Transitions**

| Change | Motion |
|---|---|
| Reveal below | Fade in with a small rise; the previous moment compresses (about 200 ms) |
| Replace in place | Crossfade; story frames slide in the reading direction, mirrored in Arabic (about 250 ms) |
| Expand | The area opens downward (about 150 ms) |
| New scene | Slide in the reading direction, with the scene title (about 300 ms) |
| Stage complete | The stage path ticks the stage, with the completion line in the scene. No full-screen interstitial and no confetti. |

With reduced motion, changes are instant, with the same focus behaviour.

**Focus and announcements.** When a moment is revealed, keyboard focus moves to its heading and a polite live region announces it ("New: Is it a computer?"). Feedback is announced politely. Focus never moves while the student is typing.

**Guide timing.** The guide speaks at the start of a scene, after feedback when it adds something, and on return. It does not narrate each reveal. It stays silent during predictions and while the teacher is demonstrating.

## 2.13 Working with MakeCode [R3]

Students build in MakeCode, a separate web app. The portal can't see or change what happens inside MakeCode. It guides, remembers and welcomes back, and it adapts to what the device allows instead of assuming one setup.

| Arrangement | When | What the student experiences |
|---|---|---|
| **Side by side** | The screen is wide enough for two windows, and the device can show two apps or windows at once | The portal shows the compact companion layout (one column: the current step, its check line, "Stuck?", My badge plan) next to MakeCode. Both stay visible; no switching. |
| **Switching** | Side by side is impractical: a small screen, a device without split view, or a student who prefers one app at a time | The portal uses its full layout. Before leaving, a "Your next step in MakeCode" card summarises what to do. "Open MakeCode" opens it, reusing the same MakeCode tab each time. Back in the portal, Welcome back shows exactly where the student was (S-25). |
| **Inside the portal** | Only if technical checks show MakeCode can be embedded on school devices and networks (§6.6, D4) | The same steps on one screen. Not assumed. |

How the portal adapts:

- The portal only knows its own window size. When its window is narrow (for example, after the student places it beside MakeCode), it switches to the compact layout automatically. When it is wide, it uses the full layout.
- The student can switch at any time with "Compact view" / "Full view"; the choice is remembered.
- A one-time helper, "Put the lesson and MakeCode side by side", is offered only on devices that support it. Its instructions depend on the device type (Q7).

What is preserved when switching:

- the exact scene, moment and build step;
- the badge plan, the finished steps and all answers;
- the guide's state and the student's layout choice.

The portal saves when MakeCode is opened and whenever the portal goes into the background, not only on Continue.

What the portal can't preserve: the MakeCode project itself, which MakeCode saves in the browser. Whether it survives on shared or managed school devices must be checked (§6.6, D6). Because the portal can't read the code, testing in T1 relies on the student's own report.

No nagging: the portal never prompts students to come back. Welcome back appears only when they return, and never in the side-by-side arrangement, where the portal never left view.

Pairs: one device per pair. The driver works in MakeCode and the navigator reads the portal. Side by side suits this best; switching works too.

---

# Part 3: The complete Name Badge journey

## 3.0 Scenes and moments [R2, R3]

### 3.0.1 How to read Part 3

- §3.0.2 shows where each plan activity sits in the lesson.
- §3.0.3 lists the 16 lesson scenes and the purpose of each.
- §3.0.4 walks through Discover moment by moment.
- §3.0.5 gives the reveal and completion conditions for every moment.
- §3.0.6 summarises where screen changes help and where they were removed.
- §3.1 holds the detailed specifications (S-01 to S-34): exact text, visuals, interactions, feedback and saved data. Each S-xx is one moment or a group of moments within a scene. §3.0.5 is the reference for progression.

### 3.0.2 Where each plan activity sits [R3]

| Plan item | Purpose | Scene | Notes |
|---|---|---|---|
| Warm-up: hook question; images of smartphones, cars, washing machines and calculators; "Which of these do you think is a computer? Why?" | Activate what students already know | D2 | In Discover, connecting the story's "tiny computer" to devices students know |
| Warm-up: "computers can be found in many devices, not just laptops and phones. A computer receives input, processes it, and gives an output." | Explain the idea | D2.5 (the idea, in plain words); U1 (the terms, with the diagram) | Discover keeps the plain idea; Understand names the terms with the plan's keyboard, brain and printer example. In class, the teacher still gives the warm-up explanation as planned (Q28). |
| Warm-up: "Connect these terms to the Name Badge project… the micro:bit, a tiny computer" | Introduce the challenge | D3 | The working badge and the mission |
| Activity 1: front and back; pairs find the parts and guess their role; LED grid, buttons, USB port, processor chip, sensors | Investigate | E1 | Explore |
| Activity 2: show the MakeCode interface (toolbox, simulator, workspace) | Prepare to build | C2 | Just before building, where students use it. Teachers can still show MakeCode before the demo, as the plan does (Q28). |
| Activity 2: demonstrate the badge; "What happened… What made it start… What output… If no one presses button A…" | Observe and explain | U2 | "If no one presses button A" is asked before the demo, as a prediction (Q28) |
| Activity 2: link to the warm-up: the input, processor and output of the badge | Connect | U1.4, U1.5, U2.3 | |
| Activity 2: "What came first, next, last?"; "Same blocks in a different order?" | Sequencing | U2.4, X1 | |
| Activity 2: introduce sequencing | Name the concept | U3 | |
| Activity 2: guided steps (new project, drag, sequence, test on the simulator, download) | Build, test, transfer | C3, T1, T2 | |
| Activity 2: pair options (both in the sequence, or one button each) | Choose | X2.1 | |
| Sample code and video links | Teacher support; download help | C3 "Stuck?" (Supported and Independent levels); T2 | |
| Extension: a longer story (colour, animal, hobby); explain the order | Early finishers | T4.5, optional | Q17 |
| Wrap-up: review the objectives; three questions; Wrap Up Card | Reflect | T4 | Q15 |

Proposed supports that are not in the plan: the coding-club story (D1), the device captions (D2.2), the socks-shoes-laces example (U3.1), hint lines, the fix-it cards (T1) and the quick-check question set (T3, two existing questions plus one from the wrap-up). They support the plan's concepts; none adds a new concept or learning objective. All are marked to confirm (Q2).

### 3.0.3 Lesson scenes [R3]

| Stage | Scene | Purpose | Screens | Layout | Why it is its own screen |
|---|---|---|---|---|---|
| (before) | Home | Know what to do next | S-01, S-34 | Dashboard | Entry point |
| (before) | Lesson Overview | Know what the lesson is about | S-02 | Picture and short lists | Framing before the lesson |
| Discover | **D1** The story | Set up the problem | S-03 to S-05 | Full-width story | Stage start |
| Discover | **D2** Computers all around us | Connect to devices students know (warm-up) | S-08 | Picture cards | Focus moves from the story to real devices |
| Discover | **D3** Your mission | See the working badge; accept the mission | S-06, S-07 | Simulator, then mission card | Focus returns to the micro:bit; simulator layout |
| Explore | **E1** Meet the micro:bit | Investigate the parts with a partner | S-09 | Board diagram | Stage start; attention moves to the real micro:bit |
| Understand | **U1** Input, processor, output | Name the three ideas; apply them to the micro:bit | S-10, S-11 | Diagram on top, activity below | Stage start |
| Understand | **U2** Watch your teacher | Predict, observe, explain | S-12 | Teacher focus (minimal screen) | Attention moves to the teacher |
| Understand | **U3** Order matters | Sequencing | S-13, S-14 | Activity, then code beside the simulator | A new concept |
| Experiment | **X1** Predict, run, investigate, modify | PRIMM on the badge code | S-15 to S-18 | Code on the left, activity on the right | Stage start; the code is the shared object |
| Experiment | **X2** Plan your badge | Design their own badge | S-19 | Planner beside the simulator | From given code to the student's own design |
| Create | **C1** Your badge, your blocks | See what to build and which blocks | S-20, S-21 | Simulator beside the code | Stage start |
| Create | **C2** Get ready for MakeCode | Learn the MakeCode screen; set pair roles | S-22, S-23 | Annotated screenshot | The object is another app |
| Create | **C3** Build | Build in MakeCode | S-24, S-25 | Compact companion or full (§2.13) | Works alongside MakeCode |
| Test & Reflect | **T1** Test and fix | Compare expected and actual; fix | S-26, S-27 | Expected beside actual | Stage start |
| Test & Reflect | **T2** On the real micro:bit | Transfer; show the teacher | S-28, S-29 | Picture steps | Attention moves to the hardware and the teacher |
| Test & Reflect | **T3** Quick check | Check the concepts | S-30 | Questions | Being checked |
| Test & Reflect | **T4** Reflect | Review the objectives; reflect | S-31, S-32 | Self-check, then prompts | "No wrong answers" framing |
| (after) | Lesson complete | Celebrate; what's next | S-33 | Celebration | End of the lesson |

There are 19 screens in all: Home, the Overview, 16 lesson scenes and the completion screen.

### 3.0.4 Worked example: Discover [R3]

Discover is one journey in three scenes: a problem students recognise, devices they already know, then the working badge and their mission. Each scene reveals one moment at a time.

```
D1.1 · first story frame
 Stage path   ◉ Discover ─ ○ Explore ─ ○ Understand ─ ○ Experiment ─ ○ Create ─ ○ Test & Reflect
 Now          The story
 ─────────────────────────────────────────────────────────────────────
 [ illustration A-03, about 60% of the area ]
 "It's the first day of coding club. The room is full of new faces."
 ─────────────────────────────────────────────────────────────────────
                                                          Continue →

D1.3 · last story frame
 Now          The story
 ─────────────────────────────────────────────────────────────────────
 [ illustration A-05 ]
 "The teacher holds up something small, with tiny lights and two buttons."
 Teacher: "This is a micro:bit. It's a tiny computer!"
 Guide: "A computer this small? Let's look at computers you already know."
 ─────────────────────────────────────────────────────────────────────
                                     Continue: Computers all around us →

D2.2 · the second device, after the student tapped it
 Now          Computers all around us
 ─────────────────────────────────────────────────────────────────────
 Seen: [phone]
 [ large picture: calculator ]
 "You press 7 + 5. It shows 12."
 ─────────────────────────────────────────────────────────────────────
                                                       Next device →

D2.3 · the question, revealed below the devices
 Seen: [phone] [calculator] [washing machine] [car]
 Which of these do you think is a computer? Why?
 [phone] [calculator] [washing machine] [car] [I'm not sure]
 Tell your partner why.
 ─────────────────────────────────────────────────────────────────────
                                                          Continue →

D2.4 · sorting, one card at a time, after a wrong answer
 ▸ You chose: phone, calculator                              (summary)
 Is it a computer? Tap Yes or No.
 [ card: book ]   You said: Yes
 "Look again. Does a book take in information and give something back?"
 Hint: "Can you tell a book to do something?"       [Try again] [Show me]
 Computer: [phone] [calculator]   Not a computer: (empty)   (stack still to sort)
 ─────────────────────────────────────────────────────────────────────
                                                         Next card →

D3.1 · the working badge, after the student pressed A
 Now          Your mission
 ─────────────────────────────────────────────────────────────────────
 "The tiny computer can be a Name Badge. Press button A to see May's badge."
 [ simulator, large ]
 [ My name is ] → [ May ] → [ smiley ]                         ↻ Replay
 Guide: "That's a badge that talks! Soon you'll make your own."
 ─────────────────────────────────────────────────────────────────────
                                                  See your mission →

D3.2 · the mission, revealed below
 ▸ May's badge  [ My name is ] → [ May ] → [ smiley ]     (compressed)
 Your mission
 Make your own Name Badge. When someone presses button A, it shows:
 1  My name is     2  your name     3  an icon that shows how you feel
 Guide: "To do this, you need to know how a computer works. Let's explore!"
 ─────────────────────────────────────────────────────────────────────
                                               I accept the mission →
```

The numbers 1 to 3 on the mission card are the badge's own order, not a progress count.

| Moment | On screen | Not shown yet |
|---|---|---|
| D1.1 to D1.3 | One story frame at a time | Everything after the story, including titles |
| D2.1 | Only the hook | The devices, the question, the sorting |
| D2.2 | One device at a time; seen devices in a tray | The question |
| D2.3 | The question below the tray | The sorting |
| D2.4 | One card at a time, the two piles, a small stack still to sort; the student's D2.3 choice as a summary line | The wrap-up |
| D2.5 | The wrap-up, with the student's D2.3 choices shown again | The mission |
| D3.1 | The simulator with button A; after the run, the frame strip and Replay | The mission |
| D3.2 | The compressed badge and the mission card | Explore and everything after it |

How the warm-up follows the progression from the brief:

| Step | Moment | What happens |
|---|---|---|
| 1. Introduce the concept | D2.1 | Only the hook (existing text): "Did you know that computers come in different forms, shapes, and sizes?" |
| 2. Show the first example | D2.2 | One large picture, the phone: "Tap it to see what it does." |
| 3. Explore it and continue | D2.2 | Tapping shows one line about what it does, then "Next device". The phone moves to the tray. |
| 4. Reveal the next examples | D2.2 | Calculator, washing machine, car, one at a time |
| 5. All examples explored | D2.2 done | The tray shows the four devices |
| 6. Reflection question | D2.3 | "Which of these do you think is a computer? Why?" No right or wrong yet. |
| 7. Try It | D2.4 | "Is it a computer?" One card at a time: the four devices, then micro:bit, book, chair and smart watch |
| 8. Feedback | D2.4, D2.5 | After each card: feedback and the existing reason; Hint, Try again and Show me after a wrong answer. Then the wrap-up, which shows the student's earlier choices next to the answer: all four devices are computers. |

"I accept the mission" completes Discover. The stage path ticks Discover, **My mission** is pinned in the lesson bar, and the lesson moves to E1.

### 3.0.5 Reveal and completion conditions, scene by scene

"After previous" means the previous moment is complete and the student presses Continue (or the moment's own button). "Engaged" means at least one attempt, with flexible progression (§2.10).

**Discover**

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| D1.1 Frame: new faces | S-03 | Replace in place | Scene start | Seen | Required |
| D1.2 Frame: who is who | S-04 | Replace in place | After previous | Seen | Required |
| D1.3 Frame: a tiny computer | S-05 | Replace in place | After previous | Seen | Required |
| D2.1 Hook | S-08 | Alone on screen | Scene start | Seen | Required |
| D2.2 Four devices, one at a time | S-08 | Replace in place (a series); seen devices go to a tray | After previous | All items opened | Required |
| D2.3 Which is a computer? Why? | S-08 | Reveal below the tray | After previous | Engaged (any answer, including "I'm not sure"); no feedback yet | Required |
| D2.4 Is it a computer? (8 cards) | S-08 | Replace in place; one card at a time | After previous | All items engaged: each card answered once | Required |
| D2.5 Wrap-up | S-08 | Reveal below | After previous | Seen | Required |
| D3.1 Press A | S-06 | New scene; simulator | Scene start | Practical result: the badge has run once | Required |
| D3.2 Your mission | S-07 | Reveal below; the badge compresses | After previous ("See your mission") | Student confirms ("I accept the mission") | Required. Then pinned as My mission. |

**Explore**

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| E1.1 Get your micro:bit | S-09 | Alone on screen | Scene start | Student confirms ("We have our micro:bit", or "No micro:bit? Explore on screen") | Required |
| E1.2 The five parts, in any order | S-09 | The board replaces the instruction; the parts are Available | After previous | Practical result: each part opened and guessed (any guess) | Required |
| E1.2a Guess, then reveal, for one part | S-09 | Expand on the tapped part | On request | Engaged | Part of E1.2 |
| E1.3 "You found all five parts!" | S-09 | Reveal below | After all of E1.2 | Seen | Required |

The board is the one place in the lesson where students choose the order. Free exploration matches the plan's Activity 1: "take turns to point out the different parts".

**Understand**

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| U1.1 Everyday example: drag to the slots | S-10 | The diagram stays on top for the whole scene | Scene start | Practical result: all three cards placed (by the student or with Show me) | Required |
| U1.2 Term label on each slot | S-10 | Inside U1.1 | After a correct placement | Part of U1.1 | Required |
| U1.3 "Your Name Badge will work the same way" | S-10 | Reveal below | After previous | Seen | Required |
| U1.4 The micro:bit example | S-11 | Replace in place: the simulator replaces the cards, under the same diagram | After previous | Interacted (pressed A or B) | Required |
| U1.5 "Tap the input" | S-11 | Reveal below | After previous | Engaged | Required |
| U2.1 Predict: "If no one presses button A…" | S-12 | Alone on screen | Scene start | Engaged | Required |
| U2.2 Eyes on your teacher | S-12 | Replace in place: a calm screen with only "I watched it" and the fallback link | After previous | Student confirms | Teacher-led |
| U2.3 "What made the micro:bit start?" | S-12 | Replace in place | After previous | Engaged (a wrong answer replays the demo) | Required |
| U2.4 First, next, last | S-12 | Replace in place | After previous | Engaged | Required |
| U2.5 Back to your prediction | S-12 | Reveal below; the U2.1 answer beside the explanation | After previous | Seen | Required |
| Fallback demo | S-12 | Overlay | On request | Completes U2.2 | Optional |
| U3.1 Socks, shoes, laces | S-13 | Alone on screen | Scene start | Engaged | Required |
| U3.2 The word "Sequencing" | S-14 | Reveal below; the cards shrink to a small picture beside the word | After previous | Seen | Required |
| U3.3 Blocks and simulator, top to bottom | S-14 | Replace in place | After previous | Interacted (played once) | Required |

**Experiment** (in X1 the code stays on the left throughout)

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| X1.1 Predict | S-15 | Right panel | Scene start | Practical result: prediction locked | Required |
| X1.2 Run | S-16 | Replace in place; the locked prediction stays visible | After previous | Interacted (ran once); feedback on the prediction is given here | Required |
| X1.3 Which block runs first? | S-17 | Replace in place | After previous | Engaged | Required |
| X1.4 What if the blocks are not inside "on button A pressed"? | S-17 | Reveal below | After previous | Engaged | Required |
| X1.5 Explain to your partner | S-17 | Reveal below | After previous | Student confirms | Required |
| X1.6 Modify 1: the smiley to the top | S-18 | Replace in place; the code becomes editable | After previous | Practical result: order changed and run | Required |
| X1.7 Modify 2: your name | S-18 | Replace in place | After previous | Practical result: name changed and run | Required |
| X1.8 Modify 3: your feeling icon | S-18 | Replace in place | After previous | Practical result: icon changed and run | Required |
| X1.9 "That's what programmers do!" | S-18 | Reveal below | After previous | Seen | Required |
| X2.1 Option A or B | S-19 | Alone on screen | Scene start | Engaged | Required |
| X2.2 Plan your badge (with a Preview button) | S-19 | Replace in place; pre-filled at the Guided and Supported levels | After previous | Practical result: the three mission parts are present | Required |
| X2.3 "Great plan!" | S-19 | Reveal below | After previous | Seen | Required. Then pinned as My badge plan. |

**Create**

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| C1.1 This is what you'll build | S-20 | Simulator beside the code | Scene start | Interacted (played) | Required |
| C1.2 Block by block | S-21 | Expand: the blocks are highlighted in turn; tapping one opens what it does and where to find it | After previous | All items opened (3 blocks, or 4 for option B) | Required |
| C2.1 MakeCode tour | S-22 | Parts highlighted in a fixed order: toolbox, workspace, simulator, Download | Scene start | All items opened | Required |
| C2.2 "Where do you drag blocks?" | S-22 | Reveal below | After previous | Engaged | Required |
| C2.3 Pair roles | S-23 | Reveal below | After previous | Student confirms ("We're ready") | Required |
| C3 Build steps, one at a time | S-24 | Replace in place; finished steps listed above the current one | After previous | Student confirms ("Done, next step") | Required |
| C3 Option B step | S-24 | Branch | On choice (option B in X2.1) | Student confirms | Required for option B |
| "Stuck?" / "Show me again" | S-24 | Expand | On request | None | Help |
| Welcome back | S-25 | Overlay | On return (switching arrangement only) | Any of its three buttons | None |
| Swap roles | S-23 | Gentle message | The pair reminder | None; never moves the lesson | None |

Unlike the board in E1, the MakeCode tour has a fixed order: students meet the parts of MakeCode in the order they will use them.

**Test & Reflect**

| Moment | From | How it appears | Revealed when | Done when | Type |
|---|---|---|---|---|---|
| T1.1 What should happen, and what happened? | S-26 | Expected beside actual | Scene start | Engaged ("Yes, the same!" or "Something was different") | Required |
| T1.2 Fix it | S-27 | Branch | On choice ("Something was different") | Student picks a problem and confirms trying the fix | Required in that branch |
| T1.3 "Did it work this time?" | S-27 | Reveal below | After previous | Engaged. "Still not working" shows "Ask your teacher" and still allows Continue. | Required in that branch |
| T2.1 Send it to the micro:bit, one step at a time | S-28 | Replace in place (the steps depend on Q7) | Scene start, then after previous | Student confirms each step | Required |
| T2.5 "Does it work on the real micro:bit?" | S-28 | Reveal below; "Not yet" opens tips (branch) | After previous | Practical result: answered | Required |
| T2.6 Show your teacher | S-29 | Reveal below | After previous | The student's part completes on Continue. The badge becomes Awaiting teacher until the teacher responds. | Required; never blocks |
| T3 Quick check, one question at a time | S-30 | Replace in place | Scene start, then after previous | Engaged (one retry; feedback with explanation) | Required |
| T4.1 Self-check, one statement at a time | S-31 | Reveal below; each rated statement compresses | Scene start, then after previous | Each statement rated | Required |
| T4.2 to T4.4 The plan's three prompts, one at a time | S-31 | Replace in place; each has Skip | After previous | At least one answered; the others may be skipped | One required, others optional |
| T4.5 Extra challenge | S-32 | Reveal below, as a choice | After previous | None | Optional |

A "Something looks wrong?" link stays available on T1 for every student and opens T1.2.

### 3.0.6 Where screen changes help, and where they were removed

Kept, because they help students change focus:

- From the story to devices students know (D1 → D2), and back to the micro:bit (D2 → D3).
- From the screen to the real micro:bit and a partner (D3 → E1).
- From an activity to the teacher (U1 → U2), and back (U2 → U3).
- From given code to the student's own design (X1 → X2).
- From the portal to MakeCode (C2 → C3).
- From the simulator to real hardware (T1 → T2).
- From being checked to reflecting (T3 → T4).
- Every stage boundary.

Removed, because they interrupted:

- Between story frames, and between the working badge and the mission.
- Between the devices, the warm-up question and the sorting.
- Between the everyday and micro:bit examples of input, processor and output.
- Between the socks task and the word "sequencing".
- Between Predict, Run, Investigate and Modify.
- Between the project preview and the block explanations.
- Between the MakeCode tour and choosing pair roles.
- Between build steps, and Welcome back as a screen of its own.
- Between testing and fixing, and between sending to the micro:bit and showing the teacher.
- The Extra challenge as a step of its own.

## 3.1 Screen specifications

Each specification uses this template:

| Field | Content |
|---|---|
| **Purpose** | Why it exists, and the plan reference |
| **Sees** | Layout and content |
| **Text** | Exact student-facing English |
| **Visuals** | Asset IDs (see Appendix A) |
| **Interactive** | What can be pressed, dragged or typed |
| **Student does** | The expected action |
| **System** | What happens |
| **Feedback** | For correct and incorrect actions |
| **Next** | "Done when" and the transition (as in §3.0.5) |
| **Saved** | What is kept |

The student in the examples is **Lea** (Grade 6A, from the seed data). The story characters are **May** (the plan's own demo name) and **Jad** (proposed; to confirm, Q2). The learning guide is called **"Guide"** in this document; its name and look are open question Q1. The recommended candidate is the existing CodeBrave Jungle Cat illustration (`public/brand/jungle-cat.png`).

The specifications are listed in lesson order. S-08 sits in Discover, between S-05 and S-06.

---

### S-01 Student Home [Improve]

| Field | Content |
|---|---|
| **Purpose** | Students immediately know what to do next. |
| **Sees** | Header: logo · "My lessons" · language switch · "Help" button. A welcome row with the Guide's portrait. **Next-lesson card**: project thumbnail (A-01), title, one-line mission, a subtle six-segment stage bar (no numbers), primary button. **Your lessons** list: one row per lesson with status. |
| **Text** | First visit: <br>• Welcome: "Hi Lea!" <br>• Guide: "Welcome to CodeBrave! Today you'll meet a tiny computer." <br>• Card kicker: "Your next lesson" <br>• Card title: "Name Badge" <br>• Mission line: "Make a tiny computer introduce you." <br>• Meta: "Lesson 1 · 1 class · with a partner" <br>• Button: "Start lesson" <br><br>Returning: <br>• Guide: "Welcome back! You were learning about input and output." <br>• Card meta: "Now: Understand · Input, processor, output" <br>• Button: "Continue learning" <br><br>List: <br>• Heading: "Your lessons" <br>• Status chips: "Next", "In progress", "Lesson complete", "Opens when your teacher starts it" <br>• Badge line on a completed lesson: "Badge checked by your teacher", "Show your badge to your teacher" or "Your teacher asked you to try again" <br><br>Help: <br>• Button: "Help" <br>• Panel title: "Need help?" <br>• Panel items: "How CodeBrave works" (3 short cards: the stage path, the Continue button, the Guide) and "Ask your teacher" (text: "Put your hand up. Your teacher will come to you.") |
| **Visuals** | A-00 Guide portrait; A-01 project thumbnail (micro:bit badge showing a smiley). |
| **Interactive** | Start/Continue button; lesson rows (only open lessons); Help; language switch. |
| **Student does** | Presses "Start lesson". |
| **System** | Opens the Lesson Overview (S-02). |
| **Feedback** | None needed. Locked rows show the reason on tap: "Your teacher will open this lesson in class." |
| **Next** | Button. |
| **Saved** | Nothing on view. |

Existing elements kept: the today's-lesson hero card, the lesson list grouped by part, and access rules. Changes: a six-segment stage bar without numbers replaces the 5 stage chips; the two completion states are shown separately; the Help button and the Guide are added; the persona avatar stays only in prototype mode.

---

### S-02 Lesson Overview [New]

| Field | Content |
|---|---|
| **Purpose** | Show what the lesson is about before it starts: project, mission, outcomes in student language, materials, partner. |
| **Sees** | Left: hero illustration (A-02). Right: title, story teaser, mission, three short lists, the stage path (six stage names, all dimmed but Discover), primary button. On a tablet in portrait, the illustration is on top. Activities are not listed. |
| **Text** | • Kicker: "Lesson 1" <br>• Title: "Name Badge" <br>• Teaser: "It's the first day of coding club. Nobody knows anyone's name yet." <br>• Mission: "Your mission: turn a micro:bit into a Name Badge. When someone presses button A, it says who you are and shows how you feel." <br><br>"You will learn" (one line per outcome; see §4.1): <br>• "What makes something a computer" <br>• "Input, processor and output" <br>• "The parts of the micro:bit" <br>• "Sequencing: putting instructions in order" <br>• "How to use MakeCode blocks" <br><br>"You will make": <br>• "A Name Badge on a real micro:bit" <br><br>"You need": <br>• "A laptop or tablet" <br>• "A micro:bit" <br>• "A USB cable" (to confirm, Q7) <br>• "A partner" <br><br>Button: "Start" (returning: "Continue: Understand · Input, processor, output") |
| **Visuals** | A-02 hero: two children; one presses button A on a micro:bit badge clipped to a lanyard; its LEDs show a smiley. |
| **Interactive** | Button; stage path (completed stages open; others show "You'll get here soon"). |
| **Student does** | Reads (or hears; Q11) and presses Start. |
| **System** | Opens D1 (S-03), or the student's current moment when returning. |
| **Feedback** | None. |
| **Next** | Button. |
| **Saved** | Lesson status "in progress", start time. |

---

## Stage 1: Discover

Discover has three scenes (§3.0.4). **D1 The story** (S-03 to S-05) sets up the problem. **D2 Computers all around us** (S-08) is the plan's warm-up. **D3 Your mission** (S-06, S-07) shows the working badge and gives the mission. Story frames use an illustration (about 60% of the area), one or two short lines, and Previous/Continue.

### S-03 Story frame 1: "New faces" [New]

| Field | Content |
|---|---|
| **Purpose** | A relatable situation: meeting people you don't know. Scene D1. |
| **Sees** | A-03, one line of text, Continue. |
| **Text** | "It's the first day of coding club. The room is full of new faces." |
| **Visuals** | A-03: a bright classroom; about eight children of mixed appearance; some wave shyly; a table with laptops and small boxes. |
| **Interactive** | Continue. |
| **Student does** | Looks and presses Continue. |
| **System** | Slides to the next frame. |
| **Feedback** | None. |
| **Next** | Done when shown. |
| **Saved** | Position. |

### S-04 Story frame 2: "Who is who?" [New]

| Field | Content |
|---|---|
| **Purpose** | The problem: names are unknown, and paper badges say very little. |
| **Text** | "May wants to say hello. But she doesn't know anyone's name." <br>"Jad wears a paper badge. It only says JAD. How does he feel today? May can't tell." |
| **Visuals** | A-04: May, looking curious, beside Jad, who wears a plain paper badge (the badge shows no readable text; the name is in the caption). |
| **Interactive** | Previous, Continue. |
| **Next / Saved** | As S-03. |

### S-05 Story frame 3: "A tiny computer" [New]

| Field | Content |
|---|---|
| **Purpose** | Introduce the micro:bit as a computer and lead into the warm-up. |
| **Text** | "The teacher holds up something small, with tiny lights and two buttons." <br>Speech bubble (teacher): "This is a micro:bit. It's a tiny computer!" <br>Guide: "A computer this small? Let's look at computers you already know." |
| **Visuals** | A-05: the teacher's hand holding a micro:bit (front side), LEDs glowing faintly; the children lean in. |
| **Interactive** | Previous, Continue. |
| **Next** | Done when shown. Continue reads "Continue: Computers all around us" and opens scene D2. |
| **Saved** | Position. |

### S-08 Computers all around us (the warm-up) [Improve: `ComputerOrNot`]

| Field | Content |
|---|---|
| **Purpose** | The plan's warm-up (Icebreaker): the hook, images of everyday devices, "Which of these do you think is a computer? Why?", and "computers can be found in many devices, not just laptops and phones." It activates what students already know before they investigate the micro:bit. Scene D2, moments D2.1 to D2.5. |
| **Sees** | Revealed in turn (§3.0.4): the hook alone; one device at a time, with seen devices collecting in a tray; the question below the tray; then "Is it a computer?", one card at a time, with two piles (Computer, Not a computer) and a small stack of cards still to sort; then the wrap-up. |
| **Text** | **Hook** (existing): "Did you know that computers come in different forms, shapes, and sizes?" <br><br>**Devices** (from the plan; captions are new copy, to confirm, Q2): <br>• Prompt: "Tap it to see what it does." <br>• Phone: "You tap the screen. It opens a game." <br>• Calculator: "You press 7 + 5. It shows 12." <br>• Washing machine: "You choose a program. It washes, then stops by itself." <br>• Car: "You press start. The lights and screens on the dashboard turn on." <br>• Button: "Next device" <br><br>**Question** (from the plan): "Which of these do you think is a computer? Why?" <br>• Choices: the four devices (any number) or "I'm not sure" <br>• Then: "Tell your partner why." <br>• Guide: "Let's find out!" <br><br>**Sorting** (existing items): <br>• Guide: "A micro:bit is a computer, but it doesn't look like a laptop! Which of these are computers too?" <br>• Instruction: "Is it a computer? Tap Yes or No." <br>• Cards: phone, calculator, washing machine, car, then micro:bit, book, chair, smart watch <br>• Correct: "Yes!" (or "That's right, it isn't.") plus the item's existing reason, e.g. "Input: 7 + 5. Processor: adds. Output: 12." <br>• Incorrect: "Look again. Does it take in information and give something back?" <br>• Hint (Guided level, inline; to confirm, Q2): "Can you tell it to do something? Does it do something back?" <br>• Buttons after a wrong answer: "Try again" · "Show me" <br>• Button after each card: "Next card" <br><br>**Wrap-up** (from the plan): <br>• "Computers are in many devices, not just laptops and phones. A computer takes in information, works on it, and gives something back." <br>• "All four devices are computers!", shown beside the student's own D2.3 choices <br>• Guide: "The micro:bit is a computer too. Let's see what a tiny computer can do." <br>• Continue: "Back to coding club" |
| **Visuals** | A-06 set: 8 object illustrations in one consistent style (replacing the emojis). The four devices reuse A-06 at a larger size. |
| **Interactive** | Tap a device; choice tiles; Yes/No; Hint; Try again; Show me; Next card; Continue. |
| **Student does** | Explores each device, says what they think, sorts the cards. |
| **System** | Moves seen devices into the tray. Reveals the question after all four, then the sorting after an answer. After each card, it marks the card (green tick for correct; amber and an icon for "not yet", never colour alone) and shows the reason. The card moves to the pile the student chose if right, or to the correct pile after Try again, Show me, or Next card (with the answer shown). |
| **Feedback** | As in Text. The question (D2.3) gets no feedback of its own: the sorting and the wrap-up answer it (deferred feedback). The existing reasons mention input, processor and output in passing; U1 names them properly. |
| **Next** | D2.2: all four devices opened. D2.3: any answer. D2.4: every card answered once (flexible progression, §2.10). D2.5: Continue opens scene D3. |
| **Saved** | The D2.3 choices; for each card, the first answer, the final answer and whether help was used. |

Kept: the existing items, reasons and translations. Changes: illustrations instead of emojis, explicit Yes/No labels instead of ✓/✗ icons, one card at a time with piles instead of a grid, hint, Try again, Show me, and a wrap-up that links back to the student's own answer.

### S-06 "Press A": the working badge [New]

| Field | Content |
|---|---|
| **Purpose** | Show the finished project before the mission. This previews the plan's demo ("Demonstrate the Name Badge project… Press only button A") and the warm-up's last step ("Connect these terms to the Name Badge project"). Scene D3, moment D3.1. |
| **Sees** | The simulated micro:bit (`Microbit`), large, with button A pulsing gently. Caption above, Guide below. |
| **Text** | • Caption: "The tiny computer can be a Name Badge. Press button A to see May's badge." <br>• After the run, the three frames appear as small thumbnails (scrolling "My name is", scrolling "May", smiley grid), rendered by the simulator rather than drawn. <br>• Guide: "That's a badge that talks! Soon you'll make your own." |
| **Visuals** | Simulator; three frame thumbnails generated from the same frames. |
| **Interactive** | Button A on the simulator; "Replay". |
| **Student does** | Presses A. |
| **System** | Plays the frames: scroll "My name is" → scroll "May" → smiley icon. |
| **Feedback** | If B is pressed: "Nothing happened! This badge only listens to button A." |
| **Next** | Done when it has run once. Continue reads "See your mission". |
| **Saved** | Preview played. |

### S-07 Mission [New]

| Field | Content |
|---|---|
| **Purpose** | A clear mission that names the success criteria. Scene D3, moment D3.2. |
| **Sees** | A mission card with three numbered parts (the badge's own order), each with a small picture, plus the Guide. |
| **Text** | • Title: "Your mission" <br>• "Make your own Name Badge. When someone presses button A, it shows:" <br>• "1. My name is" <br>• "2. your name" <br>• "3. an icon that shows how you feel" <br>• Guide: "To do this, you need to know how a computer works. Let's explore!" <br>• Button: "I accept the mission" |
| **Visuals** | Three mini LED-grid thumbnails (rendered by the simulator, not images). |
| **Interactive** | Button. |
| **Next** | The button completes Discover: the stage path ticks Discover, the mission is pinned as **My mission**, and the lesson moves to E1. |
| **Saved** | Mission accepted; Discover complete. |

---

## Stage 2: Explore

### S-09 Meet the micro:bit [New]

| Field | Content |
|---|---|
| **Purpose** | Activity 1: "Show images of the front and back… pairs find the different parts on their micro:bit… take turns to point out the different parts and guess their role." Outcome: identify the main components. Scene E1. |
| **Sees** | First, the pair instruction alone (E1.1). Then a large micro:bit illustration with a Front/Back toggle and five hotspots (gently pulsing dots, not numbers): LED grid, buttons (A and B), processor chip, USB port, sensors. A side card opens when a hotspot is tapped. Explored parts keep a small tick. |
| **Text** | • Instruction (E1.1): "With your partner: find each part on your real micro:bit. Take turns: one points, one guesses." Buttons: "We have our micro:bit" · "No micro:bit? Explore on screen" <br>• Hotspot card, step 1: "What do you think this part does?" with 3 choices (listed in §4.3) <br>• Hotspot card, step 2: the reveal <br><br>Reveals: <br>• LED grid: "25 tiny lights, 5 across and 5 down. They can show pictures and words." <br>• Buttons A and B: "You press them to tell the micro:bit something." <br>• Processor chip: "The micro:bit's brain. It follows the instructions in your program." <br>• USB port: "Connect a cable here to send your program from the computer and to give the micro:bit power." <br>• Sensors: "They notice things around the micro:bit, like movement. You'll use them in later lessons." <br><br>Feedback and end: <br>• Correct guess: "Good guess!" plus the reveal <br>• Incorrect guess: "Interesting idea! Here's what it really does:" plus the reveal <br>• End: "You found all five parts!" |
| **Visuals** | A-07 front and A-08 back: accurate, clean illustrations of the micro:bit, with no text inside the image (labels are UI). The version matters (V1 or V2, Q7). |
| **Interactive** | Instruction buttons; Front/Back toggle; five hotspots, in any order; a guess per hotspot. |
| **Student does** | Finds each part on the real micro:bit with their partner, taps it, guesses, and reads the reveal. |
| **System** | Marks each part as explored. Every guess, right or wrong, is followed by the reveal. |
| **Next** | Done when each of the five parts has been opened and guessed (any guess). Finishes Explore. |
| **Saved** | Parts explored; guesses and first-guess results. |

---

## Stage 3: Understand

### S-10 Input, processor, output (everyday example) [New]

| Field | Content |
|---|---|
| **Purpose** | The warm-up explanation: "A computer receives input, processes it, and gives an output… Input: like typing on a keyboard; Processor: the brain that interprets instructions; Output: like printing the typed text." |
| **Sees** | A three-slot diagram: Input → Processor → Output, with arrows. Three picture cards below it to drag into the slots. |
| **Text** | • Guide: "Every computer does three things. Let's see them with a keyboard and a printer." <br>• Instruction: "Drag each picture to the right box." <br>• Cards: "Typing on a keyboard" · "The computer's brain follows the instructions" · "The printer prints the words" <br>• Slot labels, which appear as **terms** after a correct drop: "Input: information that goes in" · "Processor: the brain that follows instructions" · "Output: what comes out" <br>• Correct feedback: "Yes! Typing is the input. It goes in." (and the matching line for each card) <br>• Incorrect feedback: "Not quite. Does this go in, get worked on, or come out?" (the card returns) <br>• End (Guide): "Input → processor → output. Your Name Badge will work the same way!" |
| **Visuals** | A-09 keyboard, A-10 "brain" chip (a stylised chip with a soft glow, not an anatomical brain), A-11 printer printing a page. On completion, an animated dot travels along the arrows. |
| **Interactive** | Drag and drop. On touch and keyboard: tap a card, then tap a slot. After a wrong drop: Hint, Try again and Show me. |
| **Next** | Done when all three cards are placed, by the student or with Show me, which places a card with a one-line reason (completed with help, §2.10). |
| **Saved** | First-try correct per card. |

### S-11 Input, processor, output on the micro:bit [Improve: `IPO`]

| Field | Content |
|---|---|
| **Purpose** | Apply IPO to the micro:bit ("Explain that students will program the micro:bit… to respond to inputs and produce outputs"). |
| **Sees** | The existing IPO activity (simulator plus 3 steps lighting up in turn), then one question. |
| **Text** | • Instruction: "Press button A or B. Watch the three steps light up." (existing, shortened) <br>• Question: "In your Name Badge, which part is the input? Tap it on the micro:bit." <br>• Correct feedback: "Yes! Pressing button A is the input. It starts your badge." <br>• Incorrect feedback (LEDs tapped): "The lights are the output. They show things. What do you press?" <br>• Incorrect feedback (chip tapped): "That's the processor. What do you press to start?" |
| **Visuals** | Simulator. |
| **Interactive** | Buttons A and B; tap on a micro:bit region (buttons, LED grid, chip); after a wrong tap, Hint, Try again and Show me (highlights button A). |
| **Next** | Done when the student has run it once and answered the question (flexible progression, §2.10). |
| **Saved** | Question attempts. |

### S-12 Watch your teacher: the Name Badge demo [New, teacher moment]

| Field | Content |
|---|---|
| **Purpose** | The plan's demonstration and its questions, as Predict → Observe → Explain. |
| **Sees** | Banner "Watch your teacher" with a teacher icon. One prediction question first; after "I watched it", the remaining questions as quick choices; the simulator as a fallback. |
| **Text** | • Banner: "Your teacher will show a finished Name Badge on a real micro:bit. Watch closely!" <br><br>Before the demo: <br>• Question: "If no one presses button A, will anything appear on the screen?" Choices: "Yes" / "No" / "I'm not sure" <br>• After choosing: "Now watch your teacher." Button: "I watched it" <br><br>After the demo (from the plan): <br>• "What made the micro:bit start?" Choices: "Pressing button A" / "Plugging it in" / "The smiley" <br>• "What did it show first? Next? Last?" Order three thumbnails ("My name is", "May", smiley) <br>• Reveal for the first question: "No. The badge waits. It only starts when someone presses button A." <br><br>Feedback: <br>• Correct: "Exactly!" plus a one-line explanation <br>• Incorrect: "Let's look again." The simulator replays the demo. <br><br>Fallback: <br>• Link: "No teacher demo? Watch it here." Plays the simulator. |
| **Visuals** | Teacher icon; simulator; frame thumbnails. |
| **Interactive** | Choices, ordering, "I watched it", fallback replay. |
| **Next** | Done when each question has been answered (flexible progression, §2.10). Never blocked by the teacher. |
| **Saved** | Prediction and answers. |

### S-13 Order matters (familiar example) [New]

| Field | Content |
|---|---|
| **Purpose** | Prepare for sequencing ("Sequencing means putting instructions in a specific order") with a familiar routine. The plan gives no everyday example, so this one is proposed (to confirm, Q2). |
| **Sees** | Three picture cards in the wrong order; the student orders them. |
| **Text** | • Guide: "Some things only make sense in the right order." <br>• Instruction: "Put these in order: what happens first, next and last?" <br>• Cards: "Put on your socks" · "Put on your shoes" · "Tie your laces" <br>• Correct feedback: "That's it! Socks, then shoes, then laces." <br>• Incorrect feedback: "Hmm, shoes before socks? Try a different order!" (with the playful A-12b image) |
| **Visuals** | A-12 a–c: socks, shoes, laces; A-12b: a funny "socks over shoes" result. |
| **Interactive** | Reorder (drag, or up/down buttons as in `Sequencing`); after a wrong order, Hint, Try again and Show me (puts the cards in order). |
| **Next** | Done after an ordering attempt (flexible progression, §2.10). The word "Sequencing" is then revealed below (S-14). |
| **Saved** | Attempts. |

### S-14 Sequencing [New concept screen]

| Field | Content |
|---|---|
| **Purpose** | The term and its micro:bit meaning ("The computer or micro:bit follows them from top to bottom"). |
| **Sees** | Left: the plan's badge blocks (`CodeBlocks`) with an animated arrow running top to bottom, each block highlighting in turn. Right: the simulator showing each frame in sync. |
| **Text** | • Term card: "Sequencing: putting instructions in a specific order." <br>• "The micro:bit follows your blocks from top to bottom." <br>• Button under the animation: "Play" <br>• Guide: "Remember the socks and shoes? Blocks work the same way." |
| **Visuals** | `CodeBlocks` with its `active` highlight (exists) synced to the runner. |
| **Interactive** | Play/Replay. |
| **Next** | Done when played once. Finishes Understand. |
| **Saved** | Viewed. |

---

## Stage 4: Experiment (PRIMM)

All PRIMM steps use the plan's badge code:

```
on button A pressed
    show string "My name is"
    show string "May"
    show icon (smiley)
```

The five PRIMM steps use two scenes: Predict, Run, Investigate and Modify in X1, and Make in X2 (§3.0.3). The existing PRIMM visual style stays, including the blue "P R I M M" strip, which names the current PRIMM step and is not a progress counter. In X1 the code stays visible on the left; the activity is on the right.

### S-15 Predict [Improve: `PrimmCard` predict]

| Field | Content |
|---|---|
| **Purpose** | Predict the sequence before running it. |
| **Text** | • Strip: "P Predict" <br>• Instruction: "Read the code. Someone presses button A. What will the micro:bit show? Put the pictures in order." <br>• Cards: "My name is" · "May" · smiley (shown as LED thumbnails) <br>• Button: "Lock my prediction" <br>• After locking: "Your prediction is saved. Let's run it!" |
| **Interactive** | Reorder 3 cards, then lock. |
| **Feedback** | None yet; it comes in Run. |
| **Next** | Done when locked. |
| **Saved** | The predicted order. |

### S-16 Run [Improve: `PrimmCard` run]

| Field | Content |
|---|---|
| **Purpose** | Run and compare with the prediction. |
| **Text** | • Instruction: "Press button A on the micro:bit to run the code." <br>• Matched: "Your prediction was right! The micro:bit followed the blocks from top to bottom." <br>• Different: "Different from your prediction. That's how we learn! Watch the blocks light up as they run." plus "Run again" |
| **Interactive** | Simulator A button; Run again. |
| **System** | Plays the frames, **highlighting each block as it runs** (new; uses the `CodeBlocks` `active` prop). Shows the prediction next to the result. Removes the stray "Run" label (G14). |
| **Next** | Done when run once. |
| **Saved** | Prediction correct or not. |

### S-17 Investigate [Improve: `PrimmCard` investigate]

| Field | Content |
|---|---|
| **Purpose** | Explain why, using the plan's questions. A pair discussion. |
| **Text** | • Banner: "Talk with your partner, then answer." <br><br>Q1: "Which block runs first?" <br>• The student taps a block in the code. <br>• Correct: "Yes, the top one: show string 'My name is'." <br>• Incorrect: "Look at the order. The micro:bit starts at the top." <br><br>Q2: "What would happen if the blocks were not inside 'on button A pressed'?" Choices: <br>• "They would not wait for button A" (correct) <br>• "Nothing would change" <br>• "The micro:bit would break" <br>• Explanation for the correct choice: "'on button A pressed' is like a door. The blocks inside only run when you press A." <br><br>Pair prompt: <br>• "Explain to your partner: why does the smiley appear last?" Button: "We talked about it" |
| **Interactive** | Tap a block; choices; after a wrong answer, Hint, Try again and Show me; pair-talk confirmation. |
| **Next** | Done when Q1 and Q2 have been answered (flexible progression, §2.10) and the talk is confirmed. |
| **Saved** | Answers and attempts. |

Q2 keeps the existing investigate question. In MakeCode, loose blocks outside an event are greyed out and never run. The explanation stays simple on purpose.

### S-18 Modify [Improve: makes Modify interactive, reusing `Sequencing`]

| Field | Content |
|---|---|
| **Purpose** | Answer the plan's question "If we put the same blocks in a different order, will the result change?" by doing it. Personalise the badge. |
| **Sees** | Editable blocks: reorder with up/down; name field; icon picker. The simulator. One task at a time (X1.6 to X1.8), with a check line that ticks automatically. Finished tasks stay as one-line summaries; later tasks are not shown. |
| **Text** | **Task 1: "Move the smiley to the top. Predict: what will show first now?"** <br>• Choices: "The smiley" / "My name is" <br>• After running: "Yes! The order changed, so the result changed." <br><br>**Task 2: "Change 'May' to your name."** <br>• Hint: "Use English letters. The micro:bit can only show English letters." (Q10) <br><br>**Task 3: "Pick an icon that shows how you feel today."** <br>• Icon picker labels: happy, sad, surprised, heart, asleep… (from MakeCode's icon list; the simulator needs matching icons) <br><br>End: <br>• "You changed the program, and you saw what happened. That's what programmers do!" |
| **Interactive** | Reorder, text input (max 12 characters, as now), icon picker, Run. |
| **Feedback** | Each task ticks when its condition is detected (order changed and run; name changed and run; icon changed and run). If a try doesn't tick: a hint, then Show me, which makes the change for the student to run (completed with help). |
| **Next** | Each task appears when the previous one is ticked. Done when all three tasks are ticked. |
| **Saved** | The modified program (order, name, icon). |

@@@END

### S-19 Make: Plan your badge [New, uses the simulator]

| Field | Content |
|---|---|
| **Purpose** | The Make step: design your own badge before building it. Uses the plan's pair options ("Include both in the sequence" or "One button per student"). Covers the outcome "Design and program a Name Badge that shows emotions". |
| **Sees** | First, the pair option (two picture cards). Then the badge planner: a vertical list of items (text or icon) per button, with add/remove/reorder, and a live preview on the simulator. At the Guided and Supported levels it opens pre-filled with the program the student made in Modify (X1.8), so planning starts from their own work; at the Independent level it opens empty. |
| **Text** | • Option question: "You and your partner share one micro:bit. How will your badge work?" <br>• Option A: "Both of us on button A: one name after the other." <br>• Option B: "One button each: A for me, B for my partner." <br><br>Planner: <br>• Title: "Plan your badge" <br>• Item buttons: "+ Words", "+ Icon" <br>• Placeholder: "Type a word or your name (English letters)" <br>• Check line (auto-ticks): "Your badge says 'My name is' · your name · an icon that shows how you feel" <br>• Button: "Preview" <br>• Done: "Great plan! Now let's build it for real in MakeCode." |
| **Interactive** | Option choice; add/edit/reorder items; Preview (button A, and B for option B). |
| **Feedback** | If the icon is missing: "Your mission says the badge shows how you feel. Add an icon!" |
| **Next** | Done when the plan has the three mission parts; Show me can add a missing part (completed with help). Finishes Experiment, and the plan is pinned as **My badge plan**. |
| **Saved** | `badgePlan`. |

@@@END

---

## Stage 5: Create

### S-20 Your project preview [New]

| Field | Content |
|---|---|
| **Purpose** | Students see exactly what they're about to build before going to MakeCode. |
| **Sees** | Left: the student's `badgePlan` running on the simulator. Right: the matching block program (`CodeBlocks`), generated from the plan. Below: a frame strip (1 → 2 → 3). |
| **Text** | • Title: "This is what you'll build" <br>• Guide: "In MakeCode, you'll put these blocks together. Then your real micro:bit will do this." <br>• Button: "Show me the blocks I need" |
| **Interactive** | Play the preview. |
| **Next** | Button. |
| **Saved** | Viewed. |

### S-21 The blocks you need [New]

| Field | Content |
|---|---|
| **Purpose** | Explain each block and where it lives in the MakeCode toolbox. |
| **Sees** | Three (or four, for option B) block cards in MakeCode colours. Each has: the block, what it does, and where to find it (category chip in the matching colour), plus a tiny animation of dragging it from the category. |
| **Text** | • "on button A pressed": "Waits for button A. The blocks inside run when you press it." Where: "Find it in Input." <br>• "show string": "Shows words, one letter at a time." Where: "Find it in Basic." <br>• "show icon": "Shows a picture on the lights." Where: "Find it in Basic." <br>• "on button B pressed" (option B only): "Same, but for button B." Where: "Find it in Input (change A to B)." <br>• Button: "Got it" |
| **Visuals** | A-13: three short looping screen captures (GIF/WebM, no text baked in) of dragging each block from its category. |
| **Next** | Button. |
| **Saved** | Viewed. |

### S-22 MakeCode tour [New]

| Field | Content |
|---|---|
| **Purpose** | The plan: "Show students the MakeCode interface. Point out the toolbox (block categories), simulator, and workspace." |
| **Sees** | An annotated MakeCode screenshot with 4 hotspots, then a one-tap check. |
| **Text** | Hotspots: <br>• Toolbox: "The toolbox: block families, each in its own colour." <br>• Workspace: "The workspace: drag blocks here to build your program." <br>• Simulator: "The simulator: a pretend micro:bit to test your code." <br>• Download button: "Download: sends your program to the real micro:bit." <br><br>Check: <br>• Question: "Where do you drag blocks to? Tap it." <br>• Correct: "Yes, the workspace!" <br>• Incorrect: "That's the [part]. Find the big empty space." |
| **Visuals** | A-14: a current MakeCode screenshot, cropped, with no labels inside the image. |
| **Next** | Done when the four parts have been opened, in their fixed order, and the check question answered (flexible progression, §2.10). |
| **Saved** | Done. |

### S-23 Pair up [Existing `PairCard`, adjusted content]

| Field | Content |
|---|---|
| **Purpose** | Organise pair programming for the build. |
| **Sees** | The existing PairCard: Driver and Navigator roles, swap timer, talk prompts. |
| **Text** | • Task (existing): "Build the Name Badge together on one computer, then test it on one micro:bit." <br>• Driver (existing): "Holds the mouse and drags the blocks" · "Says out loud what they are doing" <br>• Navigator (existing): "Reads the steps and checks every block" · "Spots mistakes and asks 'what happens if…?'" <br>• Prompt (new): "Decide who is Driver first." Button: "We're ready" <br>• Talk prompts (existing): "Which block should come first?" · "Shall we test it in the simulator before downloading?" |
| **Next** | "We're ready". |
| **Saved** | Ready. |

### S-24 Build step by step [New, replaces the Build list]

Scene C3. One build step is shown at a time; finished steps stay listed above it with ticks. Future steps are not listed or counted. At the Independent level, the scene lists every goal from the start, because planning the order is part of working independently. The layout adapts to the device (§2.13): a compact companion beside MakeCode, or the full layout with switching. The table shows the **Guided** level; see §2.8 for the others.

Before the first step, in the switching arrangement, a "Your next step in MakeCode" card summarises the current step and its check line. The same card appears each time the student opens MakeCode.

| ID | Step text | Check line | "Stuck?" hint |
|---|---|---|---|
| 1 | "Open MakeCode." Button: "Open MakeCode" (opens makecode.microbit.org, reusing the same MakeCode tab each time) | "MakeCode is open." | "Ask your teacher if the page doesn't open." |
| 2 | "Click New Project. Type the name Name Badge. Click Create." | "You see 'on start' and 'forever' blocks." | "Those two blocks come with every new project. You can leave them empty." |
| 3 | "Click Input. Drag 'on button A pressed' into the workspace." | "A pink block that says 'on button A pressed'." | "Input is pink. Look near the top of the toolbox." |
| 4 | "Click Basic. Drag 'show string' inside 'on button A pressed'. Type: My name is" | "'show string' clicks into place inside the pink block." | "Drop it so it snaps in. You'll hear a click." |
| 5 | "Add another 'show string' under it. Type your name." | "Two 'show string' blocks, one under the other." | "Your name in English letters." |
| 6 | "From Basic, add 'show icon' at the bottom. Pick your feeling icon." | "Three blocks inside, in your planned order." | "Click the small picture in 'show icon' to change it." |
| 6b (option B) | "Add 'on button B pressed' from Input, and build your partner's badge inside it." | "Two pink blocks, one for A and one for B." | "Click the 'A' in the block to change it to 'B'." |
| 7 | "Check the order. Does it match your plan?" (the plan is shown) | "The same order as your plan." | "The micro:bit runs blocks from top to bottom." |

The ID column is for the design team only. Students never see step numbers.

For every step:

- **Visuals:** the A-15 series, one short looping capture per step.
- **Interactive:** "Done, next step" · "Stuck?" · "Show me again" (replays the capture) · "My badge plan" (overlay) · "Compact view" / "Full view".
- **System:** adds the step to the finished list. Saves the position at once, and again whenever the portal goes into the background.
- **Feedback:** self-reported. The Guide responds specifically, without step numbers, e.g. "Nice! Your name is in."
- **Next:** each step is done when "Done, next step" is pressed. If "Stuck?" was opened, the step is recorded as completed with help. After the last step: "Let's test it!"
- **Saved:** finished steps, help used, the current step, and when MakeCode was last opened.

The sound and colour cues in the check lines describe today's MakeCode and must be checked against the version schools use.

### S-25 Welcome back [New]

| Field | Content |
|---|---|
| **Purpose** | A smooth return from MakeCode, or when the lesson is resumed another day. An overlay inside the build scene, not a separate screen. |
| **Trigger** | The portal becomes visible again after MakeCode was opened (switching arrangement), or the student resumes the lesson later. Not shown in the side-by-side arrangement, where the portal never left view, and never on a timer. |
| **Text** | • Guide: "Welcome back! You were adding your name." <br>• Buttons: "I finished this step" · "I need help with this step" · "Show me the step again" |
| **System** | Restores the exact step, the finished steps and the badge plan. "I finished this step" marks it done and shows the next one. "I need help" opens the step's "Stuck?" hint, then "Ask your teacher". |
| **Saved** | Unchanged. |

---

## Stage 6: Test & Reflect

### S-26 Test in the simulator [New]

| Field | Content |
|---|---|
| **Purpose** | Test, and compare expected with actual. |
| **Sees** | Left: "What should happen" (the badge plan frames). Right: "What happened?" with two choices. |
| **Text** | • Instruction: "In MakeCode, press A on the simulator. Watch it all the way to the end." <br>• Question: "Did it do what you planned?" <br>• Choices: "Yes, the same!" / "Something was different" |
| **Next** | "Yes" goes to S-28. "Something was different" goes to S-27. |
| **Saved** | `test` result. |

### S-27 Fix it [New]

| Field | Content |
|---|---|
| **Purpose** | Identify and correct mistakes. |
| **Sees** | Problem cards (pick one), each with a fix and a picture of the correct blocks. |
| **Text** | **"Nothing happens."** <br>• Fix: "Are your blocks inside 'on button A pressed'? Did you click A on the simulator?" <br><br>**"The order is wrong."** <br>• Fix: "Look at your blocks from top to bottom. Move them to match your plan." <br><br>**"I can't see all of my name."** <br>• Fix: "Words scroll one letter at a time. Wait until they finish." <br><br>**"The icon is wrong."** <br>• Fix: "Click the picture inside 'show icon' and choose again." <br><br>**"Something else."** <br>• Fix: "Show your partner, then ask your teacher." <br><br>After a fix: <br>• Prompt: "Try again. Did it work this time?" Choices: "Yes" / "Still not working" |
| **Visuals** | A-16 set: small block diagrams for each fix (rendered with `CodeBlocks`, not images). |
| **Next** | "Yes" goes to S-28. "Still not working" shows "Ask your teacher" and lets the student continue. |
| **Saved** | The problems chosen; fixed or not. |

### S-28 Send it to your micro:bit [New]

| Field | Content |
|---|---|
| **Purpose** | Outcome: "Transfer their program to a micro:bit". The method depends on the school's devices (Q7). |
| **Sees** | 3 to 4 picture steps and the existing video link. |
| **Text** | Laptop steps (to confirm, Q7): <br>• "Connect the micro:bit to the laptop with the USB cable." <br>• "In MakeCode, click Download." <br>• "Follow what your teacher shows you to send the file." <br>• "Press A on your real micro:bit!" <br><br>Link: <br>• "Watch how" (the existing video) <br><br>Question and replies: <br>• Question: "Does your badge work on the real micro:bit?" <br>• Choices: "Yes!" / "Not yet" <br>• "Yes!": "Amazing! Your tiny computer introduces you." <br>• "Not yet": "Check the cable. Try Download again. Then ask your teacher." |
| **Visuals** | A-17: illustrations of the USB connection and the Download button. |
| **Next** | Either answer continues. |
| **Saved** | `device` status. |

### S-29 Show your teacher [New]

| Field | Content |
|---|---|
| **Purpose** | Keep the completed digital activity separate from the physical project the teacher confirms. |
| **Sees** | A card with the student's badge plan and a status. |
| **Text** | • "Show your Name Badge to your teacher. Press A and let it introduce you!" <br>• Statuses: "Waiting for your teacher" · "Checked by your teacher ✓" · "Your teacher asked you to try again" (with the teacher's note) <br>• Button: "Continue" (does not need to wait) |
| **System** | Sets `verification: waiting`. The teacher confirms in their class view (§6.4). |
| **Next** | Continue. Never blocking. |
| **Saved** | `verification`. |

### S-30 Quick check [Improve: `CheckStage`]

| Field | Content |
|---|---|
| **Purpose** | A light check of the concepts. Evidence of understanding; never a gate. Scene T3. |
| **Sees** | One question at a time. |
| **Text** | • Intro: "A few quick questions. It's OK to make mistakes." <br>• Q1 (existing): "In the Name Badge, which part is the input?" <br>• Q2 (existing): "What is sequencing?" <br>• Q3 (new, from the wrap-up): "Which part of the micro:bit showed the output?" Choices: "The LED lights" (correct) / "Button A" / "The USB port" <br>• Correct: "✓ Correct!" plus the explanation (existing) <br>• Incorrect: "Not quite." plus the explanation; one retry |
| **Interactive** | Choices; Try again (once); Continue. |
| **Next** | Done when each question has been answered, right or wrong. |
| **Saved** | Answers and first-try results, as evidence. No score is shown (Q12). |

### S-31 Reflect [Improve: `Reflect`]

| Field | Content |
|---|---|
| **Purpose** | The plan's wrap-up: "Review the learning objectives. Ask students how they met each one", plus its three questions. Scene T4. |
| **Sees** | First the self-check: one statement at a time, each rated statement compressing to a summary row. Then the three prompts, one at a time, each with Skip. |
| **Text** | Self-check title: "What can you do now?" Scale: "Not yet" · "With help" · "On my own". Statements (from the outcomes): <br>1. "I can name the parts of the micro:bit." <br>2. "I can explain input, processor and output." <br>3. "I can explain sequencing." <br>4. "I can use MakeCode blocks to show icons." <br>5. "I made a Name Badge that shows how I feel." <br>6. "I sent my program to a micro:bit." <br><br>Prompts (from the plan): <br>• "What did you learn about how the micro:bit works?" <br>• "How is the micro:bit like other computers you know?" <br>• "Which part of the micro:bit was the input? Which part showed the output?" (tap on the micro:bit, then optionally write) <br><br>Sentence starters (Guided level): "I learned that…" · "The micro:bit is like a … because…" <br>Buttons: "Save my answer" · "Skip" |
| **Feedback** | No right or wrong. The Guide: "Thanks for thinking about your learning!" |
| **Next** | Done when every statement is rated and at least one prompt is answered. Prompts the student skips are recorded as skipped. |
| **Saved** | Self-check ratings; reflection answers; skipped prompts. |

### S-32 Extra challenge (optional) [Improve: existing `challenge`]

| Field | Content |
|---|---|
| **Purpose** | The plan's extension, for early finishers. The last, optional moment of the Reflect scene (T4.5). |
| **Text** | • Title: "Extra challenge" <br>• "Make your badge tell a longer story: add your favourite colour, animal or hobby." <br>• "Why did you choose that order? Tell your partner." <br>• Buttons: "I'll try it" · "Skip" |
| **System** | "I'll try it" opens the planner scene (X2) in extended mode; "Back" returns here. Whether the answers are stored depends on Q17. |
| **Next** | Either choice leads to Lesson complete. |
| **Saved** | Attempted, or skipped. Skipping never counts as done. |

### S-33 Lesson complete [Improve]

| Field | Content |
|---|---|
| **Purpose** | Celebrate, summarise and show what's next. |
| **Text** | • Title: "Lesson complete!" <br>• "You turned a tiny computer into a Name Badge." <br><br>"You learned:" <br>• "what makes something a computer" <br>• "input → processor → output" <br>• "the parts of the micro:bit" <br>• "sequencing" <br>• "MakeCode blocks" <br><br>Badge status (separate from lesson completion): <br>• "Badge checked by your teacher ✓", "Don't forget to show your badge to your teacher.", or "Your teacher asked you to try again" (with the teacher's note) <br><br>Skipped optional moments, if any: <br>• "You can still try: Extra challenge" <br><br>What's next: <br>• "Next: Emoji Story. It opens when your teacher starts it." <br>• Button: "Back to my lessons" |
| **Visuals** | A-18: the Guide celebrating (one short, subtle animation; reduced-motion safe). |
| **Saved** | Lesson status "complete". The badge status is kept separately (§2.6). |

### S-34 Home after completion [Improve]

The Name Badge row shows "Lesson complete" and the badge status. The next-lesson card shows the next open lesson, or: "No new lesson yet. Your teacher will open the next one."

---

# Part 4: Educational design

## 4.1 Learning outcomes → where they are met

| Plan outcome | Screens | Evidence saved |
|---|---|---|
| Identify the main components of the micro:bit | S-09, S-11 | Parts found; self-check 1 |
| Explain input, output and processor | S-08, S-10, S-11, S-12, S-30, S-31 | Answers; reflection |
| Explain sequencing in coding | S-13, S-14, S-15 to S-18, S-30 | Prediction; modify result |
| Use MakeCode blocks to display icons | S-21, S-22, S-24 | Build checklist |
| Design and program a Name Badge that shows emotions | S-18, S-19, S-24 | `badgePlan`; build; verification |
| Transfer their program to a micro:bit | S-28, S-29 | `device`; verification |

## 4.2 Story design [R3]

Discover is one journey in three scenes:

- **Situation** (D1): the first day of coding club, and the familiar feeling of not knowing names.
- **Problem** (D1): a paper badge says very little. You can't tell who someone is, or how they feel.
- **Turn** (D1): the teacher shows a tiny computer.
- **Connect** (D2, the plan's warm-up): computers come in many forms; students decide which everyday devices are computers.
- **Mission** (D3): the working badge, then the mission: make one that says who you are and shows how you feel.

How the story supports the objectives:

- The problem asks for exactly the two things the badge must do: who you are (`show string`) and how you feel (`show icon`). These are outcomes 4 and 5.
- "A tiny computer" leads straight into the warm-up and outcome 2 (input, processor, output).
- The micro:bit appears before Explore investigates its parts (outcome 1).

The story stays short (three frames) and doesn't interrupt any activity after Discover. The guide refers back to it only at the mission and on the completion screen ("You turned a tiny computer into a Name Badge").

It is self-contained and does not continue into Lesson 2, as agreed. The characters, setting and names are proposals (Q2).

## 4.3 Concept progression

| Concept | Simple first | Technical term | Visual | Example | Interaction | Link to the badge |
|---|---|---|---|---|---|---|
| A computer | "Takes in information, works on it, gives something back" | Computer | Everyday objects | Calculator 7 + 5 → 12 | S-08 sort | "Your badge is a tiny computer" |
| Input / processor / output | Keyboard → brain → printer | Input, Processor, Output | Three-slot diagram with a moving dot | Plan's keyboard/printer | S-10 drag | Button A → chip → LEDs (S-11) |
| Micro:bit parts | "Find it, guess it" | LED grid, buttons, processor chip, USB port, sensors | Annotated front and back | The real micro:bit | S-09 hotspots | The parts your badge uses |
| Program | "Instructions the micro:bit follows" (introduced lightly in S-09 and S-14) | Program | Block stack | The badge code | S-14 | "Your program is your badge's instructions" |
| Sequencing | Socks → shoes → laces | Sequencing | Blocks highlight top to bottom | Badge blocks | S-13 to S-18 | Order of name and icon |
| MakeCode blocks | "Blocks snap together like puzzle pieces" | Toolbox, workspace, simulator, block names | Block cards; annotated MakeCode | The 3 blocks | S-21, S-22 | What you'll drag |
| Transfer | "Send your program to the real micro:bit" | Download | Picture steps | USB cable | S-28 | The badge works for real |

Guess choices for S-09 (one correct choice per part):

| Part | Choices (correct first here; shuffle in the UI) |
|---|---|
| LED grid | "Shows pictures and words" · "Plays music" · "Measures heat" |
| Buttons | "You press them to tell it something" · "They turn it off" · "They charge it" |
| Processor | "Follows the instructions in your program" · "Lights up" · "Holds the battery" |
| USB port | "Connects a cable to send programs and power" · "A speaker" · "A button" |
| Sensors | "Notice things around it, like movement" · "Show words" · "Store pictures" |

The wrong choices must be checked against the micro:bit version: a V2 board does have a speaker and a temperature sensor (Q7, Q21).

**Terms deliberately not introduced:**

- **"Event"**: a formal concept in Lesson 2 (Emoji Story). In Lesson 1, "on button A pressed" is explained as "waits for button A" and connected to *input*, as the plan does.
- **"Loop"**: Lesson 2.
- **Sensor details**: the plan only names sensors; the accelerometer comes in Lesson 3.

## 4.4 PRIMM integration

| Step | Plan source | Student task | Learning outcome |
|---|---|---|---|
| Predict (S-15) | "What did the micro:bit show first? next? last?" | Order the three outputs | Read code as a sequence |
| Run (S-16) | The demonstration | Run; blocks highlight as they execute | See that execution is top to bottom |
| Investigate (S-17) | "What did I do to make the micro:bit start?", "If no one presses button A…" | Tap the first block; explain "on button A pressed"; pair talk | Input starts the program; blocks run in order |
| Modify (S-18) | "If we put the same blocks in a different order, will the result change?" | Reorder, rename, choose a feeling icon | Order changes results; personalisation |
| Make (S-19 → S-24) | "Code their own Name Badge" with the pair options | Plan the badge, then build it in MakeCode | Design and program a badge that shows emotions |

PRIMM is used once, for the concept it serves best (sequencing). It is not repeated for input/output, which is better learned through the IPO activities.

Changes from today: the code is aligned with the plan; the prediction is an ordering task; Investigate gives feedback instead of tick boxes; Modify is actually editable; Make flows into Create; and the state is saved.

Predict, Run, Investigate and Modify run as one scene (X1). The code stays on screen throughout, and the locked prediction stays visible during Run, so students compare without changing screens. Make is its own scene (X2), because students switch from analysing given code to designing their own.

## 4.5 Pair programming

It fits because the plan puts students in pairs in both activities ("Ask students to work in pairs…", "Since students are working in pairs…"), and pairs share a micro:bit.

- **Explore (S-09):** "one points, one guesses" (from the plan).
- **Investigate (S-17):** discuss, then answer.
- **Make (S-19):** choose a pair option together.
- **Create (S-23, S-24):** Driver and Navigator with the existing swap timer (5 minutes). At each swap the Guide says "Time to switch! Navigator, take the mouse."
- **Talk prompts** are shown at decision points ("Which block should come first?").

The open issue is whose account records progress when two students share one computer (Q9).

## 4.6 Live coding: evaluation

| Moment | Fit | Decision |
|---|---|---|
| The finished-badge demonstration (plan: "Demonstrate the Name Badge project on a physical micro:bit… Ask…") | Strong. A demonstration with prediction questions. | **Teacher moment S-12**: predict before, explain after. Simulator fallback. |
| Showing the MakeCode interface | Strong. First-time users need to see a person do it. | The teacher shows it live; the student screen S-22 mirrors it. |
| Full live coding with deliberate mistakes (as in Emoji Story and Step Counter) | Weak for Lesson 1. The program is only 3 to 4 blocks, students have never seen MakeCode, and the plan does not include it. A planted-mistake demo would add cognitive load. | **Not used.** The plan's "Guide students through the steps" is better served by a teacher **build-along**: the teacher does steps 1 to 3 of S-24 on the projector while students follow. |

This keeps the lesson's strategy chips as they are today (PRIMM, pair programming). The teacher demo appears as a "Watch your teacher" step, not as a "Live coding" badge.

## 4.7 MakeCode transition [R3]

The transition is: Your blocks (C1) → MakeCode tour and pair roles (C2) → Build (C3, with Welcome back) → Test (T1).

- Students see the result and the exact blocks before they open MakeCode.
- The arrangement adapts to the device (§2.13): side by side where possible, clear switching otherwise, and inside the portal only if technical checks allow it (Q13).
- The portal preserves the exact step, the plan and all answers. MakeCode keeps the project itself (§6.6, D6).
- Sample code links from the plan (both options) are available to the **teacher**, and in "Stuck?" hints at the Supported and Independent levels. They are not offered at the Guided level, where they would replace building.

## 4.8 Testing, reflection and completion [R3]

- **Test:** expected (their own plan) versus actual (self-report), with targeted fixes for the four most likely problems.
- **Transfer and demonstrate:** the student downloads to the micro:bit and shows the teacher. The teacher's confirmation is recorded separately ("Badge checked").
- **Check:** three questions with explanations. Evidence, never a gate.
- **Reflect:** self-check against the plan's outcomes, plus the plan's wrap-up questions. This can replace or complement the Wrap Up Card (Q15).
- **Completion** means the student engaged with every required moment, with or without help. Understanding is shown separately: first-try answers, independent completion, the quick check, the self-check and the reflection. The badge is confirmed separately by the teacher.

---

# Part 5: UI and UX guidelines

## 5.1 Lesson workspace layout [R3]

Laptop (1024 px wide and above):

```
┌───────────────────────────────────────────────────────────────────────┐
│ Logo · My lessons                       Language · Help · (avatar)    │ header
├───────────────────────────────────────────────────────────────────────┤
│ ← Name Badge   ✓Discover ─ ✓Explore ─ ◉Understand ─ ○Experiment ─ …   │ lesson bar
│                Now: Input, processor, output            My mission    │
├──────────────────────────────────────────────────┬────────────────────┤
│                                                  │  [Guide portrait]  │
│                 MAIN ACTIVITY                    │  "Every computer   │
│      (the active moment; fits in one screen)     │   does three       │
│                                                  │   things."         │
│                                                  │  ───────────────   │
│                                                  │  Earlier in this   │
│                                                  │  activity          │
├──────────────────────────────────────────────────┴────────────────────┤
│ ← Previous                                             Continue →     │ footer
└───────────────────────────────────────────────────────────────────────┘
```

Compact companion layout (Build, side by side with MakeCode, §2.13):

```
┌──────────────────────────┐ ┌──────────────────────────────────────┐
│ Name Badge · Build       │ │                                      │
│ ✓ Open MakeCode          │ │                                      │
│ ✓ New project            │ │              MakeCode                │
│ ▸ Drag 'on button A      │ │   (a separate app; the portal        │
│   pressed' into the      │ │    cannot see or control it)         │
│   workspace.             │ │                                      │
│   Check: a pink block.   │ │                                      │
│ Stuck? · Show me again   │ │                                      │
│ My badge plan            │ │                                      │
│ [ Done, next step ]      │ │                                      │
└──────────────────────────┘ └──────────────────────────────────────┘
```

Tablet in portrait (under 1024 px): the guide panel becomes a slim bar above the footer ("[portrait] Every computer does three things."), expandable. The stage path collapses to stage icons plus the current stage name.

Rules:

- The main activity fits **without scrolling** on a 1280×720 laptop and a 1024×768 tablet, in landscape. Exceptions (long build captures) scroll inside the activity area, not the page.
- The footer is fixed. **Continue** is disabled only until the active moment allows it, with a short reason on hover or tap ("Try an answer first").
- The lesson bar shows the stage path, "Now:" with the current activity, and the pinned **My mission** (from Discover) and **My badge plan** (from Experiment onwards), which open as overlays. No step numbers, item counts or progress dots.
- "Earlier in this activity" lists only the completed moments of the current scene.
- In a reveal-below scene, only the active moment and the two before it are shown in full; earlier ones compress to one-line summaries (§2.9).
- **Compact companion layout:** a single column that still works at about 400 px wide. It turns on automatically when the portal's window is narrow, and the student can switch with "Compact view" / "Full view". The step text, the check line and the buttons stay visible without scrolling.

## 5.2 Navigation

- The stage path is clickable for completed stages. The current stage's segment fills gently as its required moments are completed (§2.12). No numbers.
- The back arrow next to the lesson title returns to Home. It never loses progress.
- No modal dialogs in the flow. Hints and "Show me" open inline inside the moment. Only the Help panel, the pinned items and Welcome back appear as overlays.

## 5.3 Learning guide

- **One recurring character** (Q1). It appears in a fixed place (the side panel), with a small set of expressions: neutral, pointing, thinking, celebrating.
- **What it says:** at most 2 short sentences. It explains at scene starts, encourages after mistakes ("Mistakes help us learn. Try a different order!"), confirms what was done when an activity is completed, and welcomes back.
- **What it never does:** cover the activity, pop up unannounced, block input, talk during PRIMM Predict (thinking time) or the teacher's demo, narrate each newly revealed moment, repeat the feedback, or give generic praise ("Great job!") without saying what was good.
- Students can mute the guide ("Hide guide") at any time; the setting is remembered.

## 5.4 Contextual help

Three layers, always in the same place, and offered rather than forced:

1. **Hint:** a nudge. At the Guided level it is part of the feedback after a wrong try; otherwise a Hint button appears.
2. **Show me:** the answer, or an animation, after a wrong try. Using it records the moment as completed with help; the student is never told off for it.
3. **Ask your teacher:** what to do in class. Always available, always the last layer.

On build steps, "Stuck?" is available at any time. The Help button in the header explains the portal itself.

## 5.5 Writing for Grade 4

- At most 12 words per sentence where possible, and one idea per sentence.
- Address the student as "you". Use the present tense and verbs first ("Drag…", "Press…").
- Introduce a term once, in bold, with its simple meaning attached ("Input: information that goes in").
- MakeCode block names in single quotes, exactly as in MakeCode.

## 5.6 Visual style

- Illustrations teach: every image shows the thing being explained. No decorative scenes inside activities.
- **No text inside images** (translation and RTL; see §5.8).
- **One illustration style** across the lesson (brief in Appendix A): flat vector, soft shapes, the CodeBrave palette from the existing theme tokens (`cb-deep`, `cb-green`, `cb-mint`), and diverse, age-appropriate children.
- LED states are rendered by the simulator, never drawn as images.
- Motion only to explain (a dot travelling input → processor → output; blocks highlighting), with `prefers-reduced-motion` respected.

## 5.7 Accessibility

- WCAG 2.2 AA contrast; targets at least 44×44 px; keyboard operable (every drag has a tap-to-place and up/down alternative, as `Sequencing` already does).
- All images have alt text in content (localised).
- Feedback is never conveyed by colour alone (an icon and text too).
- Text can be resized to 200% without loss.
- When a moment is revealed, keyboard focus moves to its heading and a polite announcement names it. Moments not yet revealed are not on the page, so screen readers don't reach them (§2.12).
- Read-aloud for low readers is recommended but not decided (Q11).

## 5.8 Language support

- **EN, AR, FR** for all UI strings (`i18n.tsx`) and lesson content (`student.ts`, `strategies.ts`).
- **Arabic RTL**: the page mirrors; arrows rotate (already done with `rtl:rotate-180`). **MakeCode blocks and the micro:bit simulator stay LTR**, as now (`dir="ltr"`).
- **Badge text:** the micro:bit display shows English letters only. AR and FR screens must say so (Q10).
- **Text expansion:** allow 35% for French. Buttons wrap; no fixed widths on labels.
- **Numerals:** decide on Western or Arabic-Indic digits in Arabic and use them consistently (the current content mixes both; `SPR-09e`).
- New content triggers re-translation: the lesson's `translations` go back to `in_review`, with the existing fallback notice until they are published.

## 5.9 Responsive behaviour

- Target devices: laptops (1280×720 and up) and tablets (1024×768 landscape, 768×1024 portrait).
- Phones are not a target for lessons. The layout must not break, but the build steps assume a second screen (MakeCode).
- The two-panel layout (activity + guide) becomes one panel with a guide bar under 1024 px.
- Simulator size switches between `md` and `sm` (already supported).

---

# Part 6: Implementation mapping

This part is for the engineering team and doesn't change the student experience in Parts 2 to 5. Facts about the current code were checked in the repository on 9 December 2026. Anything that couldn't be checked there is listed as a dependency (§6.6).

## 6.1 Mapping proposals to the current code

| Proposal | Existing module | Reuse | Modify | Create | Dependencies and considerations |
|---|---|---|---|---|---|
| Student Home (S-01, S-34) | `pages/Student.tsx` `StudentHome` | Hero card, lesson list, `lessonAccess`, `studentContent` | Stage bar without numbers (today it derives an index from `p.stage`); "Continue: [stage] · [activity]"; the two completion states; Guide line | Help panel | Saved progress (§6.2) |
| Lesson Overview (S-02) | none | `Lesson.plan.outcomes` as reference | none | `LessonOverview` component; student-facing outcome lines in content | Student-language outcomes are new content (needs translation) |
| Lesson engine: stages, scenes, moments | `LessonPlayer`, `stagesFor` | Stage bar styling; the save/resume pattern (`save`, `upUpdate`). Precedents: `Discover` shows story cards one at a time; `PrimmCard` locks the prediction before Run. | Stage list from content, not hard-coded. Keep today's rule that the saved position never moves backwards (`LessonPlayer`), as the "furthest" point. | The lesson sequencer, scene shell and moment shell (§6.3) | Older lessons via automatic conversion (§6.5, Q20) |
| Content model | `types.ts` `StudentLesson` | Existing fields, as the source for automatic conversion | none | `StudentLessonV2`: stages → scenes (layout) → moments (kind, blocks, reveal, completion, requirement, feedback, help, presentation, outputs) → blocks; asset references with alt text (§6.5) | Every text block needs AR/FR |
| Story and mission (S-03 to S-07) | `Discover` | Reveal-one-at-a-time pattern | Images instead of emoji | `StoryScene`, `MissionCard` | Assets A-03 to A-05 |
| Warm-up (S-08) | `ComputerOrNot` (`interactives.tsx`) | Items, reasons and translations (all four plan devices exist and are marked as computers) | One card at a time with piles; Yes/No labels; Hint, Try again, Show me; per-card result; done callback | Device series (D2.2); choice question (D2.3) | A-06; captions and hints need translation |
| Meet the micro:bit (S-09) | none | `Microbit` styling | none | `MicrobitParts` hotspot explorer | A-07/A-08; V1 or V2 (Q7) |
| IPO everyday (S-10) | none | none | none | `SortIntoSlots` (generic: cards → labelled slots), with Show me | Also reusable in later lessons |
| IPO micro:bit (S-11) | `IPO` | All | Done callback; follow-up question with Hint and Show me | Region-tap question | none |
| Teacher moment (S-12) | `LiveCodingCard` | Step structure, reveal | none | `TeacherMoment` (predict → watched → explain) | No class sync (F2) |
| Order matters / Sequencing (S-13, S-14) | `Sequencing`, `CodeBlocks` | Reorder logic; `active` highlight | Sync the highlight with `useRunner`; Show me | `OrderCards` (pictures) | Assets A-12 |
| PRIMM (S-15 to S-18) | `PrimmCard`, `strategies.ts` | Step strip, lock, run, compare | Split into moments in one scene; ordering prediction; investigate questions with flexible progression; editable Modify (reuse `Sequencing`) with Show me; persist; remove the stray label (G14) | none | Content update in `strategies.ts` (EN/AR/FR) |
| Badge planner and preview (S-19, S-20) | `Sequencing`, `Microbit`, `textMs`, `ICONS` | Simulator, frames | Pre-fill from the Modify program; Show me adds a missing part | `BadgePlanner`; plan → `CodeLine[]` generator | Icons (D8); Latin-letters-only input (Q10) |
| Blocks and MakeCode tour (S-21, S-22) | `Block`, `CodeBlocks` | Block visuals | none | `BlockCard`, `ImageHotspots` (shared with S-09) | Screen captures A-13, A-14; keep up to date with MakeCode |
| Pair (S-23) | `PairCard` | All, including the existing swap timer (`switchMinutes`, 5 for this lesson) | "We're ready" button; the swap message never moves the lesson | none | Q9 |
| Build and MakeCode (S-24, S-25) | `Build` | Steps and links content | One step at a time with a finished-steps list; save on every step and when the page is hidden | `BuildStep`; compact companion layout and "Compact view" switch (§2.13); return detection based on page visibility, not focus; reuse of one MakeCode tab | D3 to D6 (§6.6); captures A-15 |
| Test, fix, download (S-26 to S-28) | none | Video link | none | `ExpectedVsActual`, `FixIt`, `SendToMicrobit` | Device setup (Q7, D7) |
| Show your teacher (S-29) | `pages/Teacher.tsx` class table | Progress cell | Add "Badge checked" / "Try again" with an optional note | Badge verification field | The only teacher-workflow addition (§6.4) |
| Check (S-30) | `CheckStage`, `MCQCard` | All | Record answers; never gating | 1 new question | `CHECK_CONCEPTS` in `seed.ts` |
| Reflect (S-31, S-32) | `Reflect` | Text and save | One statement and one prompt at a time; Skip for prompts; sentence starters | `SelfCheck` | Q15, Q17 |
| Completion (S-33) | `LessonPlayer` finish card | Card | Summary, badge status, skipped optional moments, next lesson | none | none |
| Learning guide | none | `BRAND_ASSET("jungle-cat.png")` as a candidate | none | `GuidePanel`, expression asset set A-00 | Q1 |
| Help | none | none | none | `HelpPanel` | none |
| Support levels | none | none | Hints, step grouping and pre-fill per level | `supportLevel` setting | Q5 |
| Saved progress | `StudentProgress` in `types.ts`, `store.ts` | Persist, `upUpdate` | Extend (§6.2); keep a derived `stage` for existing views | none | D1 (durable storage) |
| UI strings | `i18n.tsx` | Mechanism | New keys (stages, buttons, guide, help) ×3 languages | none | Arabic review |
| Assets | `public/brand/` | Logo, Jungle Cat | none | `public/learn/name-badge/…` | Appendix A |

## 6.2 Saved progress [R3]

Saved per student and lesson:

| Field | Meaning |
|---|---|
| `status` | `not_started`, `in_progress` or `complete` (lesson complete, §2.6) |
| `position` | The moment the student is on: stage · scene · moment |
| `furthest` | The furthest moment reached |
| `moments[momentId]` | `state` (§2.11: available, in progress, completed, completed with help, skipped), first answer, latest answer, attempts, first-try result, hint used, Show me used, time completed |
| `outputs` | Values that later moments use: the warm-up choices (D2.3), the prediction (X1.1), the modified program (X1.8) |
| `badgePlan` | The badge designed in X2: pair option, ordered items, chosen icon |
| `build` | Finished steps, help used per step, the current step, when MakeCode was last opened |
| `test` | `as_expected` or `different`, with the fix cards used |
| `device` | `works_on_microbit`, `not_yet`, or not reached |
| `verification` | `not_requested`, `waiting`, `verified` or `try_again`, plus who, when and an optional note |
| `check` | Answers and first-try results (evidence only) |
| `selfCheck` | One rating per outcome statement |
| `reflection` | Answers to the prompts; skipped prompts |
| `supportLevel` | `guided`, `supported` or `independent` (§2.8) |
| `layout` | "Compact view" or "Full view", if the student chose one |

Existing consumers of the saved `stage` field, checked in the repository:

- `pages/Student.tsx`: Home progress and resume (`p.stage`, `"done"`).
- `pages/Teacher.tsx`: the class progress table (the stage name, or a "done" tick with the check score) and the student page.
- `pages/Curriculum.tsx`: the "students still in [stage]" summary.
- `pages/PM.tsx`: the count of lessons done per student.

**Migration.** Keep a derived `stage` value: the current stage id, or `"done"` when the lesson is complete. These views keep working unchanged and will show the six new stage names. No scene-level or moment-level detail is added to them (decision E).

## 6.3 Lesson engine requirements [R3]

The engine must support:

1. Stages → scenes → moments → blocks, read from lesson data.
2. The reveal and completion conditions in §2.10, as a fixed vocabulary.
3. Required, optional and teacher-led moments, and the states in §2.11. "Completed", "completed with help" and "skipped" are distinct values.
4. Flexible progression for questions: attempts, Hint, Try again, Show me, Continue after the first attempt, the answer shown on an early Continue, and an independent or with-help record.
5. Outputs that later moments use, and pinned items.
6. Revisiting without changing recorded results; resuming at `position`.
7. Saving on every moment change and whenever the page is hidden.
8. The presentation patterns and bounded height, focus management and announcements, reduced motion, and right-to-left mirroring.
9. No timers in progression. The pair reminder is a separate, non-blocking message.
10. Teacher preview mode: everything open, nothing saved.
11. Support-level overrides.
12. Layout that adapts to the portal's own window width, with the student's manual choice remembered (§2.13).

## 6.4 Teacher workflow changes in scope [R3]

Only what the student experience needs:

- From the existing class progress table, mark a student's badge as checked, or ask them to try again with a short note (S-29).
- Existing teacher views keep showing stage-level progress through the derived `stage` value (§6.2).
- A way to set the support level, if the answer to Q5 is that teachers set it.

Not in scope: tracking each student's current scene, moment-level "with help" reports, class pacing and "raise hand" (§7.5).

## 6.5 Curriculum authoring requirements [R2, R3]

The Curriculum Manager editor is not designed here. This section states what the lesson model must support, so that each lesson's flow is data and no lesson needs its own progression code.

**One engine; lessons are data.** A generic lesson sequencer reads the lesson's configuration, evaluates the reveal and completion conditions (§2.10), and tracks the visibility states (§2.11). Each moment kind has one renderer. A new interactive activity (`MicrobitParts`, `SortIntoSlots`, and so on) is registered once as a moment kind and can then be reused by any lesson.

What authors must eventually be able to configure:

| Setting | Options | Default |
|---|---|---|
| Blocks and their order | Text, image (with alt text), simulator, code, question, activity, teacher moment, feedback | None |
| Grouping | Which moments form a scene, the scene's purpose and its layout: story, cards, board, diagram, code beside an activity, teacher focus, companion | One scene per stage |
| Reveal condition | The vocabulary in §2.10 | After previous |
| Completion condition | The vocabulary in §2.10, including a practical result with its reason | By kind: text is done when seen, a question when engaged, an activity when it reports done |
| Requirement | Required, optional (skippable), teacher-led | Required |
| Feedback | Immediate, on submit, deferred or none; the number of retries; when the explanation shows, per support level | By kind |
| Help | Feedback per answer, hint text and Show me content for each question | Required for every question |
| Presentation | Reveal below, replace in place, expand, branch, overlay, new scene | By kind |
| Dependencies | "After all of" and "on choice" conditions, and outputs used later. In the Name Badge: the warm-up choices (D2.3) shown in D2.5; the prediction (X1.1) shown in X1.2; the modified program (X1.8) pre-filling the plan (X2.2); the plan used in C1, C3 and T1. | None |
| Pinned items | Outputs that stay available for the rest of the lesson | None (Name Badge: the mission and the badge plan) |
| Support-level overrides | Hints, step grouping, pre-fill and sentence starters, per level | As in §2.8 |
| Translations | Every text block and alt text, in EN, AR and FR | Required before publishing |

Rules for the future editor:

- **Plain-language presets, not scripting.** Authors choose "Show after the previous one is done" or "Show only if the student chose…" from the fixed vocabulary in §2.10. There is no free-form logic.
- **Sensible defaults.** A lesson with no special settings still works: moments appear one after another, are required, and are presented according to their kind.
- **Validation before publishing.** The editor flags:
  - a moment that can never be revealed;
  - a question without feedback, a hint or Show me content;
  - a required moment marked as skippable;
  - dependencies that form a loop;
  - a branch that never joins back;
  - an output used before it is created;
  - missing translations or alt text.
- **Preview as a student, in any state.** Jump to any moment, simulate wrong answers or a missing teacher confirmation, switch to the compact layout, and switch to Arabic to check right-to-left.

**Existing lessons.** Each current 5-stage lesson can be converted automatically:

- each old stage becomes one scene;
- each existing field (hook, story, question, activity, PRIMM, build steps, check, reflect) becomes a moment revealed after the previous one;
- the presentation follows the moment kind.

That gives every lesson progressive reveal before it is redesigned (Q20).

Illustrative configuration for scene D2 (not an implemented API):

```ts
scene("computers-all-around-us", { stage: "discover", layout: "cards" }, [
  moment("hook",    { kind: "concept", reveal: "sceneStart", complete: "seen" }),
  moment("devices", { kind: "exampleSeries",
                      items: ["phone", "calculator", "washing-machine", "car"],
                      present: "replace", complete: "allItemsOpened" }),
  moment("think",   { kind: "question", present: "revealBelow", complete: "engaged",
                      feedback: "none", output: "computerGuess" }),
  moment("sort",    { kind: "activity:computerOrNot", present: "replace", oneAtATime: true,
                      complete: "allItemsEngaged", feedback: "immediate",
                      help: { hint: true, showMe: true } }),
  moment("wrap",    { kind: "concept", present: "revealBelow", complete: "seen",
                      uses: ["computerGuess"] }),
]);
```

Moments without a `reveal` setting use the default: after the previous one.

## 6.6 Technical dependencies and blockers [R3]

| # | Dependency | Status | What it blocks |
|---|---|---|---|
| D1 | **Durable progress storage.** The store is saved to `sessionStorage` (`store.ts`, checked), which lasts for one browser tab only. Progress is lost when the tab closes and isn't shared across devices or sessions. Classroom use needs durable, per-student storage. | Verified gap | Resume, switching to MakeCode, completion and teacher verification in real classrooms. Prototyping can continue without it. |
| D2 | Pair accounts (Q9) | Open | The progress model for pairs |
| D3 | School network access to makecode.microbit.org and YouTube (Q13) | Check with schools | Create and Test & Reflect |
| D4 | Whether MakeCode can be embedded in the portal (framing permissions, embedding options, school browsers) | Needs technical inspection; not assumed | Only the "inside the portal" arrangement |
| D5 | On school devices and browsers (Q7): reusing one MakeCode tab, page-visibility events for Welcome back, background tabs staying alive on tablets, split-screen support | Needs testing on school devices | The switching and side-by-side arrangements |
| D6 | Whether MakeCode keeps the project in the browser on shared or managed devices | Needs testing | Continuing the build another day |
| D7 | The transfer method per device: USB download, file copy, or the Bluetooth app on tablets (Q7) | Open | T2 steps; the Overview materials list |
| D8 | `ICONS` must include the MakeCode icons offered in Modify and the planner | Check against MakeCode | X1.8, X2.2 |

## 6.7 Suggested order (for discussion)

1. Decide on durable storage (D1). Build the saved progress model and the lesson engine, with the existing activities wired in as moment kinds.
2. Discover (story, warm-up, mission) and Explore.
3. Understand and Experiment (PRIMM, planner).
4. Create, with the adaptive MakeCode experience, after D3 to D6 are checked.
5. Test & Reflect, and the teacher's badge check.
6. Guide, Help and support levels.
7. Translations and assets.

---

# Part 7: Decisions and open questions

Question numbers are kept from earlier revisions so references stay valid. Parts 2 to 6 assume no answer to an open question; where a proposal is used, it is marked as one.

## 7.1 Decisions made

| # | Decision | Applied in |
|---|---|---|
| Q27 | The warm-up belongs in Discover, where it activates what students know and leads to the mission. Explore investigates the micro:bit itself (Activity 1). The plan's input/processor/output explanation is practised in Understand (see Q28). | §2.4, §3.0.2 to §3.0.4, S-08 |
| Q23 | No correctness gates. Students attempt, get specific feedback and a hint, try again, can use Show me, and continue after engaging. Independent completion and completion with help are recorded separately; progression is not mastery. Practical activities complete according to their purpose. | §2.10, §3.0.5 |
| Q24 | No numbered progress counters ("Step 3 of 7", "3 of 8", moment dots). Subtle progress across the six stages, the name of the current activity, and specific feedback when an activity is completed. | §2.12, §5.1 |
| Q25 | MakeCode use adapts to the device: side by side where the screen and device allow it, a clear switching experience otherwise, and the exact lesson location and work preserved either way. The technical checks remain open (§6.6, D3 to D6). | §2.13, S-24, S-25 |
| Q26 | Tracking each student's current scene is not in scope. Recorded as future enhancement F1. | §6.4, §7.5 |
| Q6 | Lesson completion and the teacher's confirmation of the physical badge are two separate states. Lesson completion never waits for the teacher. | §2.6, S-29, S-33 |
| (F) | "Skipped" is a separate state for optional moments only. It never blocks progression and never counts as completion or understanding. | §2.10, §2.11, S-31 to S-33 |

## 7.2 Open: blocks implementation

| # | Question | What it blocks | Who can answer |
|---|---|---|---|
| Q7 | Which devices do schools use (laptops, tablets, Chromebooks)? Which micro:bit version (V1 or V2)? Are USB cables available? Which download method (WebUSB, copying the file to the MICROBIT drive, the Bluetooth app on tablets)? Can the devices show two windows side by side? | E1 pictures and guess choices; T2 steps; the Overview materials list; the MakeCode arrangements (D5, D7) | Programme team, schools |
| Q9 | When a pair shares one computer, whose account records progress? Do both students need their own record, and is the partner stored? | The saved progress model (§6.2, D2) | Programme team, with the privacy lead |
| Q13 | Do school networks allow makecode.microbit.org and YouTube? Can MakeCode be embedded in the portal? (This now includes the technical part of Q25.) | Create and Test & Reflect; the "inside the portal" arrangement (D3, D4) | Schools; technical inspection |
| Q17 | May the extension store personal preferences (favourite colour, animal, hobby) in the student record? | Saving the Extra challenge (S-32) | Privacy and safeguarding lead. Proposal: don't store these details. |

Durable progress storage (§6.6, D1) is an engineering decision rather than a question. It blocks classroom use, not further design or prototyping.

## 7.3 Open: needed before content and assets are final

Engine work can start before these are answered.

| # | Question | Affects | Who can answer | Proposal |
|---|---|---|---|---|
| Q2 | Are the story (coding club; May, from the plan, and Jad), the socks-shoes-laces example, the device captions (D2.2), the hint lines and the fix-it cards acceptable for the schools and their cultural context? | D1, D2, U3, T1 copy | Curriculum team, teachers | Review with teachers |
| Q3 | Stage 1 is set for Grades 5–6 in the data. Is it also taught to Grade 4? | Reading level | Curriculum team | Write for Grade 4 regardless |
| Q10 | The micro:bit shows English letters only. How should Arabic-speaking students write their names? Should "My name is" stay in English in AR and FR classes? | X1.7, X2.2, C3 copy | Curriculum team | Say so clearly wherever names are typed |
| Q16 | Is "shows emotions" correctly read as "an icon that shows how you feel"? | Outcome 5 wording; the mission | Curriculum team | Yes, as in the existing PRIMM Make task |
| Q21 | How much should sensors be explained in Lesson 1? | E1 reveal text | Curriculum team | One line, "like movement" |
| Q28 | [R3] Three placements differ from the plan's order. (a) The plan explains input, processor and output in the warm-up; the design keeps the plain idea in Discover and practises the terms in Understand (U1). (b) The plan shows the MakeCode interface before the demo; the student tour comes just before building (C2). (c) The plan asks "If no one presses button A, will anything appear?" after the demo; the design asks it as a prediction before. Teachers can still follow the plan's order in class. | Lesson order | Curriculum team | Keep as designed |
| Q4 | How long is the Name Badge session? | Which moments become optional; pilot planning | Curriculum team, teachers | Decide after a timed walkthrough |
| Q1 | Should the guide be the CodeBrave Jungle Cat? What are its name, personality and poses, and who approves it? | Guide assets (A-00, A-18) | Brand team | Use the Jungle Cat if approved |
| Q19 | Who produces the illustrations and screen captures, and may AI-generated images be used? | All assets (Appendix A) | Programme and brand teams | Brief in Appendix A |

## 7.4 Open: can be decided later

| # | Question | Proposal |
|---|---|---|
| Q5 | Who sets the support level (teacher, student or both), and what is the default? | The teacher sets it; Guided by default; Show me is always available. Implementation can start with Guided only. |
| Q11 | Should student text be read aloud (recordings or text-to-speech) for low readers? | Recommended for the story and instructions |
| Q12 | Should students see a check score, or only per-question feedback? | Per-question feedback only; the design shows no score |
| Q14 | Should students submit their MakeCode project (share link or file) as evidence? | Not for Lesson 1 |
| Q15 | Does the digital reflection replace the Wrap Up Card, or complement it? | Complement at first |
| Q18 | Who authors the new lesson content, and is a Curriculum Studio editor needed before launch? §6.5 lists what it must support. | Seed content as data first; the editor later, on the same model |
| Q20 | Should Emoji Story, Step Counter and Classroom Buddy stay on the current player, or be converted automatically to the new engine (§6.5)? | Convert automatically; hand-tune each lesson when it is redesigned |

## 7.5 Future enhancements (not in scope)

| # | Enhancement | Note |
|---|---|---|
| F1 | A teacher view of each student's current scene, and of moments completed with help (was Q26) | Decided as out of scope. The data is already recorded (§6.2); only the staff view is deferred. |
| F2 | Teacher pacing of the class, for example releasing the post-demo questions (was Q8) | Deferred, consistent with a student-paced lesson; to confirm. The "teacher action" reveal condition can support it later. |
| F3 | "Raise hand": "Ask your teacher" notifies the teacher digitally (was Q22) | Deferred; to confirm |

Where each earlier question went: Q6, Q23, Q24, Q25, Q26 and Q27 are decided (§7.1); Q8 and Q22 became F2 and F3; the technical part of Q25 is merged into Q13. No question was removed without a record.

---

# Appendix A: Visual asset list and illustration briefs

Do not generate these yet; this is the brief.

**Shared style prompt** (prefix for every illustration): "Flat vector illustration for a primary-school coding platform. Soft rounded shapes, gentle shadows, a clean light background. Colour palette: deep forest green, bright mint green, soft mint, warm white, with small accents of coral and sunflower yellow. Diverse children aged 9–12, friendly and natural expressions, modest school clothing suitable for Lebanon. No text, letters or numbers anywhere in the image. No logos. Consistent character design across images."

| ID | Screen | Description | Generation brief (after the shared prefix) |
|---|---|---|---|
| A-00 | Guide | The learning guide in 4 expressions | Pending Q1. If it is the Jungle Cat: "The existing CodeBrave Jungle Cat character, head-and-shoulders portrait, four variants: neutral smile, pointing to the side, thinking with a paw on the chin, celebrating with raised paws." |
| A-01 | S-01 | Project thumbnail | "A micro:bit board worn as a badge on a green lanyard, its LED grid glowing with a simple smiley pattern, on a soft mint background." |
| A-02 | S-02 | Lesson hero | "Two children in a classroom; one presses a button on a small green circuit board worn on a lanyard by the other; the board's LED grid shows a glowing smiley; both are smiling." |
| A-03 | S-03 | New faces | "A bright classroom on the first day of a coding club, eight children standing in small groups, some waving shyly, laptops and small boxes on tables." |
| A-04 | S-04 | Who is who | "A curious girl with a ponytail (May) looks at a boy (Jad) wearing a plain white paper badge with no writing; he has a neutral expression." |
| A-05 | S-05 | A tiny computer | "An adult teacher's hand holds up a micro:bit circuit board, front side, LEDs glowing softly; children lean forward with interest in the background." |
| A-06 | S-08 | Eight objects | "Eight separate object icons in the same style: smartphone, pocket calculator, front-loading washing machine, small family car, micro:bit board, closed book, wooden chair, smart watch." |
| A-07 / A-08 | S-09 | Micro:bit front and back | "An accurate, clean flat illustration of a BBC micro:bit [V1/V2]: front with the 5×5 LED grid and buttons A and B; back with the processor chip, USB port and sensors. No labels." (Use the official layout for accuracy.) |
| A-09 to A-11 | S-10 | Keyboard, chip, printer | "A computer keyboard with a finger pressing a key", "A stylised computer chip with a soft glow", "A desktop printer printing a page with grey lines (no letters)." |
| A-12 a–c, A-12b | S-13 | Socks, shoes, laces; funny result | "Child's feet in socks", "Feet wearing sneakers", "Hands tying sneaker laces", "A funny picture of socks pulled over sneakers." |
| A-13 | S-21 | Block drag captures | Screen recordings of MakeCode (not generated): dragging each block from Input or Basic. |
| A-14 | S-22 | MakeCode screenshot | A current screenshot of makecode.microbit.org with a new project, cropped; no added text. |
| A-15 | S-24 | Build captures | Screen recordings of steps 1–7. |
| A-16 | S-27 | Fix diagrams | Rendered with `CodeBlocks` (no images). |
| A-17 | S-28 | USB and Download | "A laptop connected to a micro:bit with a USB cable", "A cursor clicking a green download button (no text)." |
| A-18 | S-33 | Celebration | The Guide celebrating (A-00 variant). |

---

# Appendix B: Final review checklist

| Check | Where |
|---|---|
| The journey starts from the Student Home | S-01 |
| A Grade 4 beginner can understand the instructions | §5.5; short sentences, pictures, Guided level |
| The six stages, 16 scenes and their moments are consistent with each other | §2.4, §3.0.3, §3.0.5 |
| Each scene has a clear purpose | §3.0.3 |
| The actual curriculum is respected, and every plan item has a place | §3.0.2 |
| No new educational concepts or activities are invented; proposed supports are marked | §3.0.2; Q2, Q28 |
| The warm-up activates prior knowledge and introduces the challenge in Discover; Explore deepens the investigation | §2.4, §3.0.4 |
| The story supports the learning objectives | §4.2 |
| Every concept is explained visually and progressively | §4.3 |
| Learning moments appear when they become relevant, one focus at a time | §2.9, §3.0.4, §3.0.5 |
| A new scene starts only for a meaningful change in focus, activity, layout, environment or stage | §2.9, §3.0.6 |
| PRIMM is integrated appropriately | §4.4; S-15 to S-19 |
| No correctness gates; flexible progression with feedback, hints, Try again and Show me | §2.10 |
| Independent completion and completion with help are recorded separately; progress is not mastery | §2.10, §6.2 |
| Practical completion conditions follow each activity's purpose | §2.10 |
| Required, optional and teacher-led moments are distinguished | §2.10, §3.0.5 |
| "Skipped" is distinct and never counts as completion | §2.10, §2.11 |
| Hints and help don't interrupt | §2.10, §5.4 |
| No timer-based progression | §2.10 |
| No numbered progress counters; progress is visible without listing future tasks | §2.12, §5.1 |
| Students can revisit completed content without losing answers or progress | §2.12 |
| Students can resume where they left off | §2.6, S-25 |
| The MakeCode experience adapts to the device and preserves the student's place and work | §2.13, §4.7, S-24, S-25 |
| Lesson completion is separate from the teacher's confirmation of the physical badge | §2.6, S-29, S-33 |
| Completion includes meaningful reflection | S-31; §4.8 |
| The interface is accessible and supports right-to-left Arabic | §5.7, §5.8 |
| Existing good functionality is preserved | §1.4; §6.1 "Reuse" column |
| Implementation material is kept separate from the student experience | Part 6 |
| Teacher scene tracking is out of scope | §6.4, §7.5 |
| Decisions, open questions and blockers are identified | Part 7; §6.6 |