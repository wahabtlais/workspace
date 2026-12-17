# Prioritized lesson-authoring roadmap

## Phase 0 — Validate the authoring job and current baseline

**Destination:** prototype research.  
**Dependency:** browser access and 2–4 representative Curriculum Managers/teachers, if available.

Work through blank creation, one configured quiz/event activity, full preview, save/reopen and draft review. Capture the current `/studio` workflow and test student runtime against preview. Ask authors to recreate a simplified Emoji Story task without looking at seed content.

**Acceptance criteria:** observed task timings and failure points documented; editor-preview/runtime discrepancies listed; no feature is declared successful solely from route presence.

**Risk:** source inspection and sample user preference may not represent all grades/devices. Use findings to scope the first reusable activity set.

## Phase 1 — Core authoring completeness

**Destination:** prototype improvement.

Focus on a reliable blank-to-preview flow using current schema: lesson planning, add/edit/remove/duplicate/reorder activities, map activities to outcomes, student/teacher wording, interactions, resources, completion rules, validation and complete preview. Add explicit localization/accessibility fields only where the runtime can render them.

**Acceptance criteria:** an author can create a new 30–45 minute lesson with multiple phases and at least quiz, order, visual, open and external coding activities; save and reopen it; preview the same content with learner renderer; edit, duplicate, delete and reorder activities; validator reports missing fields and orphaned links; all actions work without AI.

**Dependencies:** registry/schema decision from phase 0.  
**Risk:** widening formats too early can make editor forms unwieldy; test with actual author tasks.

## Phase 2 — Reusable runtime and Emoji Story reconstruction

**Destination:** prototype improvement.

Move current generic interaction types behind a registry without changing their outputs. Reconstruct the lesson's learning arc using generic formats and current data-driven story/steps; identify which bespoke interactive component genuinely adds value. If one is necessary, add it as a single registered experience with editable config, not a lesson-ID conditional.

**Acceptance criteria:** Curriculum Manager recreates an equivalent Emoji Story learning journey from blank; all text, questions, choices, steps, feedback and supported interaction data are editable; no new lesson-specific hard-coded IDs/components are needed for the generic path; student preview/runtime share renderer; answer/progress records reference the right lesson/activity/version. Verify release snapshots include every field consumed by teacher/student runtime and older releases do not read mutable draft fields.

**Dependencies:** phase 1; confirm what “comparable quality” means pedagogically.  
**Risk:** a generic format may not capture authentic hardware coding; preserve external MakeCode with explicit evidence limits.

## Phase 3 — Review, version and AI co-author

**Destination:** prototype first; connected services later.

Keep deterministic validation and version/release human decisions. Add an AI interface only after the authoring schema is stable. In the prototype, scripted AI can demonstrate constrained draft insertion with clear labels; production model/service work is separate.

**Acceptance criteria:** AI draft arrives as schema-valid editable data; rejected suggestions leave source unchanged; accepted edits show provenance and can be undone; validation is deterministic; reviewer and publisher decisions remain human-controlled; preview is available before submission and publish.

**Dependencies:** registry schemas, quality checks, clear review rules.  
**Risk:** AI may generate inaccurate explanations/answer keys or age-inappropriate content; all generated content must be checked by a human and validated against approved references.

## Phase 4 — Production readiness

**Destination:** future production platform.

Add server-side identity, collaboration, authorization, version/audit service, asset storage/licensing, secure publishing, translations workflow and dependable offline behavior. Evaluate AI services with privacy and educational quality governance.

**Acceptance criteria:** multiple authorized users collaborate without lost updates; released content is auditable and immutable; learner delivery uses correct release; assets have rights/accessibility metadata; offline states reconcile safely; backups/retention/access policies are tested.

**Dependencies:** confirmed organizational policy, target systems, data governance and deployment architecture.  
**Risk:** prototype-local assumptions may not match operational or regulatory requirements; conduct discovery before selecting production infrastructure.

## What proves the problem is solved?

A non-technical Curriculum Manager, given a topic, outcomes, target age and classroom constraints, independently creates and publishes a reviewed *prototype* lesson from blank that includes clear student and teacher content, at least one meaningful interactive format, accessible media alternatives, outcome links and an accurate preview. She can reopen and revise it without developer intervention. The same released version renders in the student runtime, captures expected responses/progress and presents clear status. An independent observer can trace each student-visible element to editor-authored data or a named registered renderer and identify any external tool boundary.

Success should be measured by task completion, time, number of developer interventions, author confidence, preview/runtime fidelity, content quality review and learner usability—not by AI output volume or number of editor controls.

## Final assessment

1. **Can the Curriculum Manager currently create a complete interactive lesson from scratch? Partially.** `StudioNew` creates blank records and `LessonStudio` supports planning, phases, generic activity formats, content, preview and local review/publish status. The lesson model/runtime is bounded and publishing is not a real service workflow.
2. **Could she recreate Emoji Story! without a developer? Partially.** She can recreate the main story and learning intent with generic authored content and formats, but the exact bespoke `computer-or-not`, `events` and `loops` experiences are fixed components selected through source-defined keys. The MakeCode sample project is external and cannot be authored in CodeBrave.
3. **Biggest architectural limitation:** authoring is not fully data-driven at the student-experience boundary. The core is structured, but screen kinds and bespoke interaction renderers are closed code registries, while some lesson flow/content mapping is keyed to the seeded lesson.
4. **Minimum changes:** schema/registry for reusable activity types; complete blank authoring primitives and same-renderer full preview; generic editable media/accessibility/completion data; stable item bindings; and schema validation. Add specialized experiences only when supported by a demonstrated authoring need.
5. **Build visual editor first, integrate AI second.** The editor schema and preview/runtime contract must be reliable first. Develop AI against that schema after it stabilizes; otherwise AI would conceal a weak authoring model and generate outputs the learner runtime cannot render.
6. **First implementation milestone:** an author independently creates a new lesson from blank with a linked goal, three phases, teacher/student wording, one quiz and one interactive format, previews it in the same renderer as the student runtime, saves/reopens, and revises it without seed-specific code.
7. **Proof of success:** a non-technical author recreates an agreed Emoji Story-equivalent lesson from blank, with no developer intervention, and a reviewer verifies content editability, preview/runtime fidelity, correct response/progress capture, version behavior and honest external-tool boundaries.

