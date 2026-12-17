# AI Curriculum Co-author design

## Current state

No connected AI service was found in the newer Lesson Studio path. `src/upskilling/studioAI.ts` contains deterministic concept matching, canned `draftLesson()`/`draftInteraction()` behavior, wording rewrites, review heuristics and teacher-guidance templates. Buttons apply editable local drafts. This is **Simulated**, not generative AI.

The first dependency is a clear structured editor schema. AI should produce the same validated draft objects the human editor can create; it should not write around the editor or introduce private renderer logic.

## Task-by-task opportunity

| Task | AI value and required input | Structured draft output | Curriculum Manager control / validation |
|---|---|---|---|
| 1. Topic/outcomes → plan | High for first-draft synthesis. Needs age/grade, time, learner context, available devices, outcomes, prerequisites and constraints. | Lesson metadata, goals, outcomes, phases, draft activity sequence and rationale per goal | Show proposed plan; accept/edit/reject by section. Validate durations, required fields, outcome coverage and age-language heuristics. Never auto-publish. |
| 2. Activity sequence | Moderate/high. Needs goals, prior knowledge, duration, class modality and activity library. | Ordered activities with phase, time, modality, goal IDs, prerequisites and transition notes | User can reorder/edit. Validate total time and objective coverage; flag pedagogical assumptions. Never silently remove an activity. |
| 3. Age-appropriate explanations | High when grounded in approved concepts. Needs age band, language, key concept, reading level and source material. | Student-facing explanation plus vocabulary/source references | Side-by-side before/after edit. Validate reading-level heuristics and factual source alignment; educator decides. |
| 4. Questions/choices/hints/feedback | High, but correctness-sensitive. Needs specific objective, misconception targets, source facts, age/language and allowed response type. | Typed question config: prompt, choices, correct choice/rubric, explanation, hint(s), misconception tags | Keep editable; educator verifies answer key and distractors. Validate count, uniqueness, answer references and unambiguous wording. Never auto-score high-stakes decisions. |
| 5. Interactive activity suggestions | Moderate/high for matching an objective to supported renderer types. Needs goals, tools, age, access and interaction inventory. | Activity using registered type + schema-valid config, teacher setup and student prompt | Only select supported types; user previews and edits. Validate renderer compatibility and fallback. AI must not invent a renderer key. |
| 6. Visual examples/diagrams | Potentially high for visual scaffolding. Needs concepts, learner language, style, rights/safety constraints and access needs. | Asset brief or generated asset candidate with alt text/caption/source metadata | Human previews, edits and approves asset. Validate alt text/caption, language, source/rights and content safety. Never insert unlabeled media automatically. |
| 7. Improve selected content | High when scope is explicit. Needs selected text, requested change, age/language and learning objective. | Replacement text plus explanation of changes | Show diff; apply only by explicit action; undo available. Validate that meaning and answer keys are not altered unintentionally. |
| 8. Review lesson quality | High as critique, not authority. Needs complete draft, rubric, grade, outcomes and approved references. | Findings with severity, activity IDs, evidence and suggested edits | Each finding can be accepted/rejected. Validate traceability and confidence; no “no issues” as guarantee. Human approval remains. |
| 9. Accessibility/adaptations | Moderate/high for ideas. Needs user-selected accommodations, content/runtime, device and language constraints. | Specific adaptation suggestions tied to activity and learner need | Educator reviews; avoid diagnosis/inference. Validate equivalence of learning goal and usability. Never label a child or infer disability. |
| 10. Existing plan → structured lesson | High for reducing transcription. Needs uploaded/pasted source, provenance, grade/time and parsing permission. | Candidate lesson/plan/flow with source excerpts per field and unresolved questions | Review each extracted field against source; preserve original. Validate source references and missing/ambiguous sections. Never treat extraction as approved content. |

## Tasks that do not need AI

Save, duplicate, reorder, delete, validate required fields, check that an answer index exists, calculate totals, find unlinked goals, detect empty captions, compare versions and preserve stable IDs are deterministic editor/runtime responsibilities. AI can explain a finding but should not be a dependency for these controls.

## Safe authoring loop

1. Curriculum Manager chooses a scoped task (draft an activity, revise wording, suggest a visual, review a lesson).
2. Assistant receives only the selected lesson context and approved references needed for that task.
3. It returns a versioned, schema-constrained draft with source references, assumptions and unresolved questions.
4. The editor validates the output; invalid fields are rejected or shown for correction, not executed.
5. Curriculum Manager previews the learner and teacher experiences, edits or discards the draft.
6. Changes remain a draft and show provenance (“AI suggested,” source, date, model/config as appropriate).
7. A separate human review/approval step controls publication; publishing never occurs automatically.

## Safeguards and acceptance conditions

- No model-supplied code/JS or arbitrary component names; output is data conforming to a known activity schema.
- Permission/context filter occurs before retrieval; student personal data is not needed for lesson authoring.
- Preserve citations to uploaded/reference material for factual claims; flag unsupported claims.
- Version inputs and outputs for audit/review. Keep accepted/rejected suggestions distinguishable from authored copy.
- Run age appropriateness, bias, accessibility and factual review appropriate to target learners.
- Never have AI approve curriculum, publish a release, send content externally, alter student records, invent assessment evidence or infer a learner's ability/diagnosis.
- Provide ordinary manual authoring for every AI-assisted task; AI outage must not block lesson creation.

