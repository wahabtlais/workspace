import type { Lang } from "./types";
import { PHRASES } from "./phrases";

/* The phrase lookup on its own, with no store import, so the store, the seed data and the logic files can use it
   without importing each other in a loop. The store tells it where the current language is (useLangFrom).
   Interface text is written in English in the code and translated in ./phrases. A phrase with no translation
   shows in English; a test checks that every phrase used has both. */

export type Vars = Record<string, string | number>;

/** Keeps an inserted title in its own direction, so an English title in an Arabic sentence keeps its quote marks in place. */
export const isolate = (s: string) => `\u2068${s}\u2069`;

const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m)) : s);

/** `ttIn("fr", "{n} pairs", { n })`: the phrase in that language, with the {names} filled in. */
export function ttIn(lang: Lang, en: string, v?: Vars): string {
  const said = (lang !== "en" && PHRASES[en]?.[lang === "ar" ? 0 : 1]) || en;
  // In Arabic, inserted text (often an English title or name) is isolated so its punctuation stays in place.
  return fill(said, lang === "ar" && v ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "string" ? isolate(x) : x])) : v);
}

/** Where the current language is read from. The store sets it once it exists; until then, English. */
let currentLang: () => Lang = () => "en";
export const useLangFrom = (read: () => Lang) => { currentLang = read; };

/** In the current language. Pages are drawn again when the language changes (the layouts key them by language). */
export const tt = (en: string, v?: Vars) => ttIn(currentLang(), en, v);
/** Marks text kept in a list at the top of a file, translated with tt() where it is shown. */
export const ph = (en: string) => en;
/** "A, B and C". In Arabic "و" joins the word that follows it, with no space. */
export const andList = (xs: string[]) => {
  if (xs.length < 2) return xs.join("");
  const ar = currentLang() === "ar";
  return `${xs.slice(0, -1).join(ar ? "، " : ", ")} ${tt("and")}${ar ? "" : " "}${xs[xs.length - 1]}`;
};
