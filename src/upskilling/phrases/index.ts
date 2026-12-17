import { SHARED } from "./shared";
import { STUDENT } from "./student";
import { TEACHER } from "./teacher";
import { TRAINER } from "./trainer";
import { PROGRAMME } from "./programme";
import { STUDIO } from "./studio";

/* Interface text in Arabic and French, keyed by the English text in the code: [Arabic, French].
   Students are addressed with “tu” in French; staff with “vous”. Names, lesson content and what staff write stay as written. */
export type Phrases = Record<string, readonly [ar: string, fr: string]>;
export const PHRASES: Phrases = { ...SHARED, ...STUDENT, ...TEACHER, ...TRAINER, ...PROGRAMME, ...STUDIO };
