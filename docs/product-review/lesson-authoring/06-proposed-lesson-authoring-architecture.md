# Proposed lesson-authoring architecture

## Recommendation

Extend the current structured Lesson Studio rather than replace it with a freeform page builder. The current phase/activity model, student renderer and six interaction formats provide a viable core. The smallest coherent change is to make activity formats explicitly schema-driven and renderer-registered, then broaden the library only when a real lesson requires it. Keep bespoke experiences as optional registered components with versioned configuration.

## Conceptual layers

1. **Core editor:** lesson metadata/outcomes, phase/session planning, activity list, structured forms, media references, version/review and accessibility checks.
2. **Reusable student runtime:** shared lesson navigation/progress plus registered renderers (text/story, quiz, order, clickable events, visual cards, open response, checklist/link).
3. **Optional specialized experiences:** custom simulations or coding experiences with their own validated config and preview, never arbitrary AI-created code.
4. **AI services:** draft/revise/review functions that accept and return the same schema as the editor, behind explicit user actions.

## Registry concept

```ts
interface ActivityType<TConfig> {
  type: string;
  version: number;
  label: string;
  schema: JSONSchema;              // editor and validation contract
  defaults: () => TConfig;
  Editor: React.ComponentType<EditorProps<TConfig>>;
  Student: React.ComponentType<StudentProps<TConfig>>;
  Preview?: React.ComponentType<StudentProps<TConfig>>;
  validate?: (config: TConfig) => Finding[];
}
```

The current `InteractionView` conditional implementation can first be represented as registry entries without changing its behavior. `InteractionForm`, `InteractionView` and `FORMAT_INFO` then consume one descriptor per registered type. `ScreenKind` can remain distinct for fixed student-lesson sections; avoid merging two abstractions until evidence shows one activity model should own both.

Specialized components such as a micro:bit simulation can register a known ID and a strict config schema. The runtime renders only trusted registered components. Config and renderer version travel with a release; a migration/fallback is defined if a later renderer changes.

## Conceptual data structure

```ts
interface LessonDraft {
  schemaVersion: 1;
  id: string;
  title: string;
  gradeBand: { grade?: string; ageRange?: string };
  durationMinutes?: number;
  prerequisites: string[];
  outcomes: { id: string; text: string }[];
  phases: {
    id: string;
    kind: "intro" | "warmup" | "concept" | "handson" | "wrapup";
    title: string;
    activities: Activity[];
  }[];
  resources: ResourceRef[];
  language: string;
  status: "draft" | "in_review" | "approved" | "published";
}

interface Activity {
  id: string;
  type: "explain" | "quiz" | "order" | "events" | "visual" | "open" | "external-tool" | string;
  typeVersion: number;
  title: string;
  durationMinutes?: number;
  goalIds: string[];
  teacher: { instructions: string; materials?: string[]; expectedResponses?: string[] };
  student: { instructions: string; completion?: string; hints?: string[] };
  config: unknown; // validated against registered type schema
  accessibility: { altText?: string; captions?: ResourceRef; visualSteps?: boolean; language?: string };
  provenance?: { origin: "human" | "ai" | "import"; sources?: string[] };
}
```

This is conceptual, not a proposed exact TypeScript rewrite. Existing `Lesson`, `FlowActivity`, `StudentLesson`, and `Interaction` already cover much of this. A migration can retain legacy lesson sections and normalize them gradually; do not duplicate a new model wholesale if a typed registry can adapt current records.

## How Emoji Story! would fit

- The existing story, concepts, questions, steps and links become data in lesson draft records.
- `quiz`, `order`, `events`, `visual`, `open` remain core registered types.
- “Computer or not?” and “Loops” can initially be rebuilt using generic supported types, or later registered as configurable specialized experiences if educators require the card-sort/simulator interaction.
- External MakeCode remains an external-tool activity with link, hand-in evidence and offline guidance; CodeBrave does not claim to read its project state.
- Same Student renderer is used for Studio preview and student delivery, with a release snapshot pinned to the class.

## Minimum technical changes implied

1. Add an activity type registry/schema and use it for editor, preview, learner runtime and validation.
2. Ensure blank lesson creation can compose all core lesson sections, including screen mapping/content without seed-specific IDs.
3. Add missing editing primitives that block normal work (activity duplicate, media reference/alt text, reliable add/remove/reorder and explicit completion settings).
4. Generalize stable IDs/screen bindings for arbitrary lessons; add safe orphan checks when content items are removed.
5. Add complete preview of the actual working draft using the same player renderers; clearly mark external tool behavior.
6. Validate structured AI output against registered schemas, with human edit/review before any release status change.
7. Preserve current release/version behavior while adding schema version and renderer compatibility to snapshots.

Do not begin with an open canvas, arbitrary HTML builder or plugin marketplace. They add complexity without evidence that educators need them and create accessibility, safety and version-compatibility burdens.

