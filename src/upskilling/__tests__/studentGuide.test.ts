import "./setup";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { blocksIn, pictureOf, usesEditor } from "../codeblocks";
import { leftToDo, pagesOf } from "../learn/project/ProjectLesson";
import { doNow } from "../learn/project/guide";
import { BEATS, beatOf } from "../phases";
import { useUp } from "../store";
import { WORKS } from "../StepCoach";
import type { FlowActivity, FlowKind, TeachingMode } from "../types";

/* What guides a student through a lesson: the blocks shown for a step, the three beats, and what is left to do. */

const names = (step: string, tool?: "makecode" | "scratch") => blocksIn(step, tool).map((b) => `${b.drawer.name}: ${b.text}`);
const lesson = (id: string) => useUp.getState().data.lessons.find((l) => l.id === id)!;

describe("blocks found in a build step", () => {
  test("MakeCode blocks come out in order, with the drawer they are in", () => {
    assert.deepEqual(names("Inside the event, add a “repeat” loop with a “show icon” block (or draw your own LED emoji)."), ["Loops: repeat", "Basic: show icon"]);
    assert.deepEqual(names("Inside it: “change steps by 1”, then “show number steps”."), ["Variables: change steps by 1", "Basic: show number steps"]);
    assert.deepEqual(names("Add “if temp > 20 then … else …”: sad icon + red light."), ["Logic: if temp > 20 then", "Logic: else"]);
  });
  test("names without quotation marks are found when they are clear", () => {
    assert.deepEqual(names("Add on button A pressed → show icon."), ["Input: on button A pressed", "Basic: show icon"]);
  });
  test("other quoted words, and ordinary words, are not turned into blocks", () => {
    assert.deepEqual(names("Open MakeCode and start a new project. Call it “Name Badge”."), []);
    assert.deepEqual(names("Make a variable called “steps” and set it to 0."), []);
    assert.deepEqual(names("Pause and look at your partner's screen. Repeat if you need to."), []);
  });
  test("the same blocks are found in Arabic and French", () => {
    for (const lang of ["en", "ar", "fr"] as const) assert.deepEqual(blocksIn(lesson("l-emoji-story").student[lang]!.build.steps[3]).map((b) => b.text), ["pause", "clear screen"], lang);
  });
  test("Scratch has its own drawers", () => {
    assert.deepEqual(names("Put “next costume” and “wait 0.5 seconds” inside “forever”.", "scratch"), ["Looks: next costume", "Control: wait 0.5 seconds", "Control: forever"]);
  });
  test("wiring is told apart from coding", () => {
    const [wire, ...code] = lesson("l-classroom-buddy").student.en!.build.steps;
    assert.equal(pictureOf(wire), "connect");
    assert.equal(usesEditor([wire]), false);
    assert.equal(usesEditor(code), true);
  });
});

describe("the lesson signature", () => {
  test("every seeded lesson in this player learns, makes and looks back", () => {
    for (const id of ["l-emoji-story", "l-step-counter", "l-classroom-buddy", "l-events"]) {
      const l = lesson(id);
      assert.ok(l?.flow?.length, id);
      assert.deepEqual([...new Set(l.flow!.map((a, i) => beatOf(a, i)))].sort(), BEATS.map((b) => b.key).sort(), id);
    }
  });
  test("every kind of activity, in every mode, has one clear instruction", () => {
    const kinds: FlowKind[] = ["explain", "demo", "question", "discuss", "setup", "codealong", "steps", "fix", "challenge", "explore", "check", "reflect"];
    for (const mode of ["teacher", "guided", "independent"] as TeachingMode[]) for (const kind of kinds) assert.ok(doNow({ kind, mode }).label, `${mode} ${kind}`);
  });
});

describe("one screen at a time", () => {
  test("every part of every seeded lesson keeps all its screens, and extras never stand alone", () => {
    for (const id of ["l-emoji-story", "l-step-counter", "l-classroom-buddy", "l-events"]) {
      const l = lesson(id);
      for (const a of l.flow!) {
        const pages = pagesOf(l, a, l.student.en!);
        const order = pages.flat();
        assert.deepEqual(order, (a.screens ?? []).filter((s) => order.includes(s)), `${id} ${a.id}`);
        pages.slice(1).forEach((p) => assert.ok(!["links", "tip", "challenge"].includes(p[0].kind), `${id} ${a.id}`));
      }
    }
  });
  test("the questions and the reflection are separate screens, and a switched-off reflection leaves none behind", () => {
    const l = lesson("l-emoji-story");
    const wrap = l.flow!.find((a) => a.id === "es-wrap")!;
    const kinds = (x: typeof l) => pagesOf(x, wrap, l.student.en!).map((p) => p[0].kind);
    assert.deepEqual(kinds(l).filter((k) => k === "check" || k === "reflect"), ["check", "reflect"]);
    assert.ok(!kinds({ ...l, reflectEnabled: false }).includes("reflect"));
  });
});

describe("what is left on a student's screen", () => {
  const l = lesson("l-emoji-story");
  const part = (id: string) => l.flow!.find((a) => a.id === id)!;
  test("build steps count down as they are ticked; “it works” is not a step", () => {
    const none = () => undefined;
    assert.deepEqual(leftToDo(l, part("es-build"), [], none), { steps: 6, questions: 0 });
    assert.equal(leftToDo(l, part("es-build"), ["es.s1", "es.s2", WORKS], none).steps, 4);
  });
  test("questions and the reflection count down as they are answered", () => {
    assert.equal(leftToDo(l, part("es-wrap"), [], () => undefined).questions, l.student.en!.check!.length + 1);
    assert.equal(leftToDo(l, part("es-wrap"), [], () => "x").questions, 0);
  });
  test("a coding activity made in the Lesson Studio counts its own steps", () => {
    const a: FlowActivity = { id: "n1", stage: "Hands-on", title: "Build", kind: "codealong", mode: "guided", teacher: "", students: "", interaction: { type: "code", prompt: "", code: { tool: "makecode", url: "https://makecode.microbit.org/", steps: ["One", " ", "Two"] } } };
    assert.deepEqual(leftToDo(l, a, ["code-0"], () => undefined), { steps: 1, questions: 0 });
  });
});
