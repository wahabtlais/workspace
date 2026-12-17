import { ICONS, textMs, type Frame } from "../interactives";
import type { BadgeItem, Outputs } from "./model";

/* Turns the student's program or badge plan into simulator frames (blocks run top to bottom). */

export const ICON_CHOICES: { key: string; label: string }[] = [
  { key: "happy", label: "happy" },
  { key: "sad", label: "sad" },
  { key: "surprised", label: "surprised" },
  { key: "heart", label: "heart" },
  { key: "yes", label: "yes / tick" },
];

export const itemFrame = (it: BadgeItem): Frame =>
  it.kind === "icon" ? { leds: ICONS[it.value] ?? ICONS.happy, ms: 1300 } : { text: it.value || " ", ms: textMs(it.value || " ") };

export const framesOf = (items: BadgeItem[]): Frame[] => [...items.map(itemFrame), { leds: ICONS.blank, ms: 10 }];

export function programItems(p: Outputs["program"]): BadgeItem[] {
  return p.order.map((b) => (b === "intro" ? { kind: "text", value: "My name is" } : b === "name" ? { kind: "text", value: p.name } : { kind: "icon", value: p.icon }));
}

export const isIntro = (it: BadgeItem) => it.kind === "text" && it.value.trim().toLowerCase() === "my name is";

/** The three mission parts: "My name is", a name, and an icon. */
export function planCheck(items: BadgeItem[]) {
  return {
    intro: items.some(isIntro),
    name: items.some((i) => i.kind === "text" && !isIntro(i) && i.value.trim().length > 0),
    icon: items.some((i) => i.kind === "icon"),
  };
}

/** Plan in the order the blocks are built (used by Create and Test). */
export const planOrDefault = (o: Outputs): BadgeItem[] => (o.plan.length ? o.plan : programItems(o.program));
