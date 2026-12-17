# Connected workflows

## Summary

The prototype contains a plausible local data model for a School Upskilling journey, but does not yet operate as one organization-wide system. The newer `/studio`–`/programme`–`/trainer`–`/teach`–`/learn-next` group has its own store and seeded IDs. The broad Workspace has a second store and overlapping curricula, school records, assessments and portals. Shared browser state is not shared organizational state.

## 1. Curriculum creation → review → approval → publishing

**Observed:** Curriculum Manager routes and `UpData` represent lessons, draft editing, frameworks, assessment content, alignment suggestions and release snapshots. A class can be linked to a lesson version; learner runtime resolves class lesson/version. `LessonStudio` and related runtime components support local preview.

**Classification:** Local authoring and release mechanics **Partial/Working**; approval/publishing across real roles and schools **Simulated**; production review/audit/permission gates **Missing**.

**Breaks/ambiguities:** The existence of release snapshots does not establish robust immutable release governance. PM and teacher experiences need clear assignment/adoption transitions. The legacy Workspace has another curriculum versioning path. There is no cross-store event or migration establishing which curriculum is authoritative.

## 2. Lesson assignment → school/class

**Observed:** School, class, stage and lesson relationships exist in the newer model; classes can include pilot stages and lesson versions. PM pages cover schools, delivery and curriculum. Student lesson access uses class/stage/version context.

**Classification:** Demo assignment and visibility **Partial**. Real assignment approval, delivery confirmation, change notification and reconciliation **Missing**.

**Missing transition:** Who assigns a released version to a project/school/class, who confirms readiness, how schedule/device/teacher constraints are recorded, and how an in-flight class handles a new release are not evidenced as one closed loop.

## 3. Teacher preparation ↔ trainer support

**Observed:** Teachers have prep, lesson and feedback pages; trainers have training groups, teacher profiles, check-ins, observations and lessons. Quality management has supervision/support views. These are related concepts in the model.

**Classification:** Local preparation/support records **Partial**; immediate cross-workspace request, acknowledgement, ownership and closure **Simulated/Unverified**.

**Gap:** There is no clearly demonstrated shared case/task record tying a teacher's help request to trainer response, manager oversight, due date, evidence and closure. Trainer support and quality supervision could duplicate or misinterpret the same note.

## 4. Classroom delivery → student activity/responses

**Observed:** Teacher class/lesson routes and Student lesson runtime coexist. The runtime saves progress and responses locally with class, learner, lesson and, for pair work, present learners. It supports resuming and activity completion.

**Classification:** In-browser runtime and local records **Working**; verified end-to-end teacher assignment to the correct live classroom roster **Partial**; real account authentication and server event storage **Missing**.

**Gap:** Pair devices, attendance, present learners and attribution have to agree. A completion state is not automatically evidence of learning; response provenance, correction, timestamp and version need to be interpretable by teachers.

## 5. Teacher assessment and feedback

**Observed:** Assessment entities/results and concept-level insights exist; teacher feedback and student response mechanisms are represented. The broad Workspace has additional assessment administration/tracker tools.

**Classification:** Seeded/local result capture and basic analysis **Partial**. Cross-platform assessment lifecycle, identity verification, missing-response reconciliation and grade/report export **Unverified** in the five-workspace journey. The legacy assessment system is a separate implementation.

**Gap:** No single evidence contract is shown from question → learner/pair response → verified result → teacher interpretation → next instructional action. Existing documentation describes concerns in the older assessment workflow; those historical findings should be retested before they are attributed to the newer routes.

## 6. Classroom feedback → curriculum development

**Observed:** Curriculum insights/feedback pages, trainer feedback and quality feedback routes exist. Responses and assessment records provide potential signals.

**Classification:** Feedback capture and seeded signals **Partial**; a closed curriculum improvement workflow with evidence, triage, decision, revision and release notification **Simulated/Unverified**.

**Gap:** Need a shared feedback item with source lesson version, class/context, consent/privacy controls, owner, decision and link to resulting revision. Without this, classroom feedback can become a collection of comments with no visible effect.

## Connected-flow map

```mermaid
flowchart LR
  CM[Curriculum Manager<br/>draft and review] -->|local release/version| PM[Project Manager<br/>assign and schedule]
  PM -->|class and lesson context| T[Teacher<br/>prepare and deliver]
  TR[Trainer<br/>coach and observe] <--> T
  T -->|lesson session| S[Student<br/>activity and response]
  S -->|local response/progress| T
  T -->|feedback/learning signal| CM
  PM -->|delivery reporting| R[Programme reports]
```

The arrows describe intended/product-model links, not verified network integrations. Current routes/stores establish local representations; the organization-facing handoffs remain local demo behavior or unverified.

## Cross-cutting breaks

- Two data stores and duplicate domain concepts interrupt the “enter once” promise.
- Browser persistence is not multi-user collaboration: a teacher, trainer and PM do not share live updates across devices.
- Role scopes and visible routes are client-side. They are not server authorization.
- There is no production identity, task delivery, mail/calendar integration, records audit trail, file service or sync conflict management.
- “Synced” in the newer student demo is a local status transition; broad offline sync is another simulated queue. They are not one synchronization contract.
- Existing broad Workspace documentation describes journeys that cannot be used as evidence that the newer five roles are connected.

