# Interactive activities, offline use and accessibility: recommendations

Status: recommendation. See also [interactive-experience-system.md](interactive-experience-system.md) for the inspection of Dancing Ballerina, Name Badge and MakeCode, what the MakeCode documentation says about offline use and embedding, and the proposed Interactive Experience model. Items marked **to verify** have not been tested in our schools or classrooms. They need a short technical check before we build on them.

## 1. Where things stand in the prototype

| Area | In the prototype now | Production work still needed |
|---|---|---|
| Activity formats | Native formats live in `src/upskilling/activityFormats.tsx`: quiz, put in order, click-the-object events, look and notice (visual), code task (opens an external editor) and open answer. The Curriculum Manager builds them in the Lesson Studio. Students see them in the lesson player. | Server storage for activity definitions, and the media upload and hosting that formats will need. |
| Pair answers | Each answer is saved per pair (`PairResponse`) and copies the question text, so it stays readable after the lesson changes. | A server API and database tables. |
| Saving on the device | The app state is stored in IndexedDB (`deviceStorage` in `src/upskilling/offline.ts`), so it survives a reload or restart. The seat (which pair is on this laptop) is kept per device. | Encryption at rest on shared laptops, if the school's data policy requires it. |
| Sync queue | Each answer is marked pending, synced or failed. Sending upserts by a stable id, so a retry never makes a duplicate. "Retry" is available. The prototype menu can simulate going offline and a failed sync. | A real endpoint. The current "server" is a mock in the same browser. |
| App shell offline | Not done. The first load needs a network connection. | A service worker that pre-caches the app shell and lesson media (section 3). |
| Versions | Lessons have releases, and each class is pinned to the release it started with. Publishing never moves a class silently; the PM moves classes on the Curriculum versions page. | Server-side release storage and an audit log. |

## 2. Interactive activity technology: a hybrid approach

We recommend building **native formats for anything that must record pair answers and show up in the teacher's class insights**. Use **external tools only where they are clearly better**, which mainly means building and running real code. External tools should open from the lesson, with the lesson keeping the instructions and the reflection.

| Option | Strengths | Concerns | Recommended use |
|---|---|---|---|
| **Native formats** (current) | Answers are stored as pair responses with question text, so teacher insights, versioning, captions, visual steps and the right-to-left layout all work. They run fully inside our app, so they can work offline once a service worker caches the app. AI drafts land in a form we control. | We have to build and maintain each format. Rich media formats such as drag-and-drop on images or video with questions take time to build. | Checks for understanding, prediction, ordering, cause and effect ("events"), reflection, and visual walkthroughs. |
| **H5P** | Many ready-made content types and an open-source licence. Lessons could be authored outside the app. | It needs a host: an LMS plugin, a self-hosted server or a standalone player (**to verify** which fits our stack). Scores come back through xAPI events, so mapping them to pairs and to our item keys needs custom work. Offline playback with the standalone player is **to verify**. Accessibility varies between content types. | Possibly later, for media-heavy formats such as interactive video. Evaluate it with one content type first. |
| **Scratch** | Well known to children and good for events, loops and stories. Scratch Desktop runs without internet (**to verify** on school laptops and their install policy). | Embedding the editor and reading a project back into our records is not a supported product feature. Accounts are an issue for under-13s. | Open it as the "code task" for hands-on activities. Students describe or photograph the result in the open-answer step. Don't try to read project state. |
| **MakeCode** | Supports micro:bit and Arcade, and simulators help when hardware is missing. Offline apps exist for some editors (**to verify** for the editors we use). | The same embed and read-back limits as Scratch. | Hardware lessons. Same pattern as Scratch. |
| **Code.org** | Ready-made courses. | It needs internet and accounts, and its curriculum and pacing are its own. Embedding it means it doesn't follow our lesson flow. | Link to it as an optional extension only. Don't build lessons around it. |
| **AI-generated activities** | Fast first drafts. | The output must be reviewed. It must never change approved or published content by itself. | The prototype's assistant suggests drafts in native formats only. Each draft is marked "AI draft", stays editable, and must be applied by the Curriculum Manager. A live model needs a server, a cost limit and a content-safety review. |

**Decision we still need:** whether H5P is worth adding, or whether the native formats are enough for the first year. We suggest piloting the native formats in two schools for one term first, then deciding from teacher feedback.

## 3. Offline-first architecture (production)

1. **Service worker.** Pre-cache the app shell (JS, CSS, fonts and icons) and, per class, the lesson releases the class is pinned to, plus their images. Vite's PWA plugin can generate it (**to verify** against our router basename and our static hosts, Caddy and Nginx). Video is the hard part: consider letting teachers download it per lesson rather than pre-caching it.
2. **Local store.** Keep IndexedDB as the source of truth on the device. Split it into stores for content (read-only, from the release), answers and progress (an outbox), and seats.
3. **Sync API (backend needed).**
   - `POST /sync` with a batch of answers and progress records. Each record has a client-generated stable id, `learnerId`, `pairId`, `classId`, `lessonId`, lesson version, `itemKey`, timestamps and the device id.
   - The server upserts by id, which makes a retry idempotent. It returns accepted ids and per-record errors.
   - Records that fail stay "failed" with the reason, and the device shows "Retry".
4. **Conflicts.**
   - Answers are append-only per pair and item. The first answer decides "first-try correct"; later answers are stored as "fixed later". This rule needs no merging.
   - Teacher reviews are a separate record, so they never conflict with student writes.
   - Pair changes are server-side events. A device that syncs work for a pair that has since ended still saves under that pair, because the history is kept.
5. **Identity on shared laptops.** The seat (which pair is on this laptop) must be cleared at the end of a session. The teacher should be able to do this from their portal (**backend**). Today it is cleared from the student's "Change" button.
6. **External tools.** Don't promise offline use for Scratch, MakeCode or H5P until each one is tested on a school laptop with the network switched off.

## 4. Accessibility for deaf and hard-of-hearing students

The prototype has the following per activity:
- Visual step-by-step instructions.
- A captions flag.
- A sign-language video link and the name of that sign language.
- A teacher note.

Students see these in an access bar on the activity. Teachers see them in a box on the teaching guide.

Production needs:
- **Captions on all lesson videos.** Store WebVTT files with the release, with Arabic, English and French tracks where they exist.
- **Sign-language videos per language community.** Do not assume one sign language. A video is tagged with its language, for example Lebanese Sign Language or another regional sign language. The student sees it only where one exists for their school. Who records these videos and who checks them is an organisational decision.
- **No audio-only instructions.** The Lesson Studio review flags an activity whose instructions are long but have no visual steps. Extend that check to media with no captions.
- **No separate platform.** Access features are fields on the same activity, so every student follows the same lesson.

## 5. Out of scope

This work does not include and should not grow into:
- Talent identification.
- Potential scores or ranking of students.
- A talent module.
- A mobile app.
- Collecting data for talent analysis.

Pair answers are kept for teaching: what the class understood and what to focus on next.
