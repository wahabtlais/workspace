import "./setup";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { andList, ttIn } from "../i18n";
import { PHRASES } from "../phrases";

/* Every English phrase the interface passes through tt("…") or ph("…") has an Arabic and a French translation,
   with the same {placeholders}. Run from the repository root, like the rest of the suite. */

const ROOT = "src/upskilling";
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return f === "__tests__" || f === "phrases" ? [] : files(p);
  return /\.tsx?$/.test(f) ? [p] : [];
});
const literals = () => {
  const found = new Map<string, string>();
  for (const f of files(ROOT)) {
    for (const m of readFileSync(f, "utf8").matchAll(/\b(?:tt|ph)\(\s*("(?:[^"\\]|\\.)*")/g)) {
      const en = JSON.parse(m[1]) as string;
      if (!found.has(en)) found.set(en, f);
    }
  }
  return found;
};
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("interface translations", () => {
  test("every tt/ph phrase has Arabic and French", () => {
    const found = literals();
    assert.ok(found.size > 500, `found ${found.size} phrases: the scan should see the whole interface`);
    const missing = [...found].filter(([en]) => !PHRASES[en]?.[0]?.trim() || !PHRASES[en]?.[1]?.trim()).map(([en, f]) => `${f}: ${en}`);
    assert.deepEqual(missing, []);
  });

  test("translations keep the same placeholders", () => {
    const wrong = Object.entries(PHRASES).filter(([en, [ar, fr]]) => holes(en) !== holes(ar) || holes(en) !== holes(fr)).map(([en]) => en);
    assert.deepEqual(wrong, []);
  });

  test("ttIn fills placeholders and falls back to English", () => {
    assert.equal(ttIn("en", "Lesson {n}", { n: 2 }), "Lesson 2");
    assert.equal(ttIn("fr", "Lesson {n}", { n: 2 }), "Leçon 2");
    assert.equal(ttIn("ar", "Lesson {n}", { n: 2 }), "الدرس 2");
    assert.equal(ttIn("fr", "A sentence nobody translated"), "A sentence nobody translated");
    assert.equal(ttIn("ar", "Your class is at “{part}”.", { part: "Read the temperature" }), "صفّكم عند «⁨Read the temperature⁩».", "inserted text keeps its own direction in Arabic");
    assert.equal(ttIn("fr", "Your class is at “{part}”.", { part: "Lire" }), "Ta classe en est à « Lire ».", "only Arabic isolates inserted text");
    assert.equal(ttIn("fr", "{n} of {total} lessons done", { n: 1 }), "1 leçons faites sur {total}", "an unknown placeholder is left visible, not dropped");
  });

  test("andList joins in the interface language", () => {
    assert.equal(andList([]), "");
    assert.equal(andList(["Lea"]), "Lea");
    assert.equal(andList(["Lea", "Lara", "Omar"]), "Lea, Lara and Omar");
  });
});
