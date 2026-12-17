# UI/UX assessment

## Evidence boundary

No browser-control tool was available in this session. I inspected source and the repository's existing screenshots for the legacy Staff Curriculum and Future Builders Student surfaces. Those captures are representative references, not fresh screenshots and not screenshots of all five newer workspaces. Current rendering, interaction, mobile responsiveness and screen-reader behavior remain **Unverified** unless a prior assessment is explicitly mentioned.

The November 2026 workspace assessment records prior browser-based observations for the broad Workspace. It is useful evidence but predates current working-tree changes and must be retested before defects are declared current.

## Information architecture and navigation

- The broad Workspace has a single staff shell with section navigation and dedicated portals; this creates a coherent top-level frame. In its captured Curriculum page, however, section links are presented both in the sidebar and as a horizontally scrolling tab strip. The strip visibly clips later destinations at desktop screenshot width, increasing discovery cost.
- The newer platform has role-specific navigation and distinct route roots (`/studio`, `/programme`, `/quality`, `/trainer`, `/teach`, `/learn-next`). This is clearer by role, but it is a second navigation system inside one prototype. Users switching personas can interpret it as one integrated system even though data is separately stored.
- The Teacher work is spread across Today, Classes, Lessons, Attendance, Schedule, Feedback and Safeguarding. It has useful task categories but no demonstrated end-to-end “prepare → teach → record → follow up” path.
- PM and quality/trainer surfaces have many operational subpages. Without task-based prioritization, staff must understand the organization's domain model before they can find routine work.

## Visual hierarchy and consistency

The legacy screenshot uses a clear page title, muted description, visible search, consistent cards and status tags. Dense section navigation competes with the actual task content. Labels and icons are familiar enough for staff; prototype/demo controls take substantial top-of-page space and may be mistaken for product features.

The separate newer platform uses a different layout and its own primitives. That can be appropriate for a focused teaching product, but the prototype should explain its relationship to the broad Workspace and use consistent names for the same entities. A comprehensive side-by-side visual consistency check is not possible without fresh browser captures.

## Interaction clarity, feedback and empty/error states

Code shows local toasts and state changes for some actions. This supports a demo, but success messages should distinguish “saved on this device,” “queued,” and “shared with another role.” The broad workspace has prior findings about success messages claiming notifications or follow-up effects beyond what local behavior establishes; validate current copy.

In the new platform, store transitions and seeded data imply useful empty and populated states, but actual empty-state design and error recovery could not be observed. There is no production network/error state model, so a UI “success” cannot represent server acknowledgement.

## Accessibility and localization

- The broad workspace uses Radix-based primitives in places, has RTL support for a class-teacher surface, and uses icon/button UI components. Prior assessment identified contrast, focus return, mobile drawer semantics, keyboard access, reduced-motion and Arabic coverage issues. Retest against current code.
- The newer platform contains multilingual content and EN/AR/FR learner intent in persona copy, but intent does not prove full translation or language-switch behavior. Current language coverage and mixed-direction rendering are **Unverified**.
- Focus order, screen-reader announcements, touch targets, captions/transcripts, zoom/reflow and keyboard-only completion of each student activity were not tested.

## Responsiveness and non-technical staff

The legacy student screenshot is a desktop-width capture. Existing product docs and the prior assessment report mobile overflow in an interactive lesson; this is a useful known risk, not fresh proof for current pages. New classroom workflows need to work on lower-cost Android devices and shared laptops, with large touch targets and recoverable connection loss. No responsive browser pass was available.

## Representative screenshots

Repository screenshots visually reviewed:

- `docs/assets/user-guide/curriculum-library.png`: legacy Curriculum Manager lesson list with extensive horizontal section navigation.
- `docs/assets/user-guide/student-interactive-activity.png`: legacy Student Portal interactive activity with reorder controls and progress feedback.

These do not represent `/studio`, `/programme`, `/quality`, `/trainer`, `/teach` or `/learn-next`. Fresh captures for all five should accompany the next usability review.

## Most actionable UX improvements

1. Explain the two product surfaces and their data boundary in the demo/navigation.
2. Reduce duplicate navigation and expose the next action on role home screens.
3. Make state and recipient clear after saves, submits, sharing and sync.
4. Test the student/player and teacher register at phone widths and on slow connections.
5. Conduct keyboard, screen-reader, contrast, RTL and translation checks across both surfaces, not only the older teacher page.

