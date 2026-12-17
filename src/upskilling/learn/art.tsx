import * as React from "react";
import { Armchair, BookOpen, Calculator, Car, Smartphone, WashingMachine, Watch } from "lucide-react";
import { BRAND_ASSET } from "@/components/shell/Brand";
import { cn } from "@/lib/utils";
import { ICONS } from "../interactives";

/* Prototype illustrations: drawn in code (SVG and icons), so no image generation is needed.
   They stand in for the briefed assets (spec Appendix A) until real illustrations are made. */

/* ---------------- people ---------------- */

export function GuidePortrait({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-b from-cb-mint to-[#7ef0c0] ring-4 ring-white", className)} style={{ width: size, height: size }}>
      <img src={BRAND_ASSET("jungle-cat.png")} alt="" className="h-[118%] w-auto max-w-none translate-y-[6%] object-contain" />
    </span>
  );
}

const AVATAR_BG = ["#ffb4a2", "#ffd166", "#9ad1ff", "#c3a6ff", "#7ef0c0"];
export function StudentAvatar({ name, size = 44, className }: { name: string; size?: number; className?: string }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const bg = AVATAR_BG[name.length % AVATAR_BG.length];
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-[38%] font-bold text-cb-deep ring-2 ring-white", className)} style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }} aria-hidden>
      {initials}
    </span>
  );
}

/* ---------------- devices (warm-up) ---------------- */

export type DeviceId = "phone" | "calculator" | "washer" | "car" | "microbit" | "book" | "chair" | "watch";
const DEVICE_STYLE: Record<DeviceId, { bg: string; fg: string; Icon?: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = {
  phone: { bg: "#e0ecff", fg: "#2c5cc5", Icon: Smartphone },
  calculator: { bg: "#fff1d6", fg: "#b26b00", Icon: Calculator },
  washer: { bg: "#dff7f7", fg: "#0f7c80", Icon: WashingMachine },
  car: { bg: "#ffe3e0", fg: "#c0392b", Icon: Car },
  microbit: { bg: "#d9fbe9", fg: "#0c3b28" },
  book: { bg: "#f3e8ff", fg: "#7e3fbf", Icon: BookOpen },
  chair: { bg: "#f6eadc", fg: "#8a5a2b", Icon: Armchair },
  watch: { bg: "#e6f0f5", fg: "#2f5d73", Icon: Watch },
};

export function DeviceArt({ id, size = 96, className }: { id: DeviceId; size?: number; className?: string }) {
  const st = DEVICE_STYLE[id];
  return (
    <span className={cn("inline-flex items-center justify-center rounded-[28%]", className)} style={{ width: size, height: size, background: st.bg, color: st.fg }} aria-hidden>
      {st.Icon ? <st.Icon className="size-[56%]" strokeWidth={1.6} /> : <MicrobitMini className="w-[70%]" />}
    </span>
  );
}

export function MicrobitMini({ className, leds = ICONS.happy }: { className?: string; leds?: string }) {
  return (
    <svg viewBox="0 0 60 44" className={className} aria-hidden>
      <rect x="1" y="1" width="58" height="42" rx="6" fill="#151917" />
      <circle cx="9" cy="20" r="4" fill="#3a403c" stroke="#5a625d" />
      <circle cx="51" cy="20" r="4" fill="#3a403c" stroke="#5a625d" />
      {leds.split("").map((c, i) => (
        <rect key={i} x={20 + (i % 5) * 4.4} y={9 + Math.floor(i / 5) * 4.4} width="3" height="3" rx=".6" fill={c === "#" ? "#ff3b30" : "#2c312e"} />
      ))}
      <rect x="4" y="36" width="52" height="6" rx="1.5" fill="#d8b45a" />
    </svg>
  );
}

/* ---------------- LED thumbnails (frames of a program) ---------------- */

export function LedThumb({ leds, text, size = 54, label }: { leds?: string; text?: string; size?: number; label?: string }) {
  return (
    <span className="inline-flex flex-col items-center gap-1">
      <span className="inline-flex items-center justify-center rounded-xl bg-ink-900 p-1.5 shadow-sm" style={{ width: size, height: size }}>
        {text ? (
          <span className="truncate px-0.5 font-mono text-[11px] font-bold leading-tight text-[#ff5a4f]" style={{ textShadow: "0 0 4px rgb(255 59 48 / .7)", maxWidth: size - 6 }}>{text}</span>
        ) : (
          <span className="grid grid-cols-5 gap-[2px]">
            {(leds ?? ICONS.blank).split("").map((c, i) => <span key={i} className={cn("rounded-[2px]", c === "#" ? "led-on" : "bg-white/10")} style={{ width: (size - 20) / 5, height: (size - 20) / 5 }} />)}
          </span>
        )}
      </span>
      {label && <span className="text-[12px] font-medium text-muted">{label}</span>}
    </span>
  );
}

/* ---------------- story frames (D1) ---------------- */

function Kid({ x, y, s = 1, skin, hair, shirt, wave, flip, look }: { x: number; y: number; s?: number; skin: string; hair: string; shirt: string; wave?: boolean; flip?: boolean; look?: "up" | "side" }) {
  const ey = look === "up" ? -3 : 0;
  const ex = look === "side" ? 2 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <rect x="-22" y="20" width="44" height="46" rx="18" fill={shirt} />
      {wave && <path d="M18 30 Q34 14 30 -6" stroke={skin} strokeWidth="9" strokeLinecap="round" fill="none" />}
      <circle cx="0" cy="0" r="20" fill={skin} />
      <path d="M-21 -2 Q-20 -24 0 -24 Q20 -24 21 -2 Q12 -14 0 -12 Q-12 -14 -21 -2Z" fill={hair} />
      <circle cx={-7 + ex} cy={2 + ey} r="2.4" fill="#1d1d1b" />
      <circle cx={7 + ex} cy={2 + ey} r="2.4" fill="#1d1d1b" />
      <path d="M-6 10 Q0 15 6 10" stroke="#1d1d1b" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function StoryArt({ frame, className }: { frame: 1 | 2 | 3; className?: string }) {
  return (
    <svg viewBox="0 0 400 230" className={cn("w-full", className)} role="img" aria-label={["A bright classroom full of children on the first day of coding club", "May looks at Jad, who wears a plain paper badge", "A teacher holds up a small micro:bit with glowing lights"][frame - 1]}>
      <rect width="400" height="230" rx="18" fill={frame === 3 ? "#0f3d2b" : "#e9fbf2"} />
      {frame === 1 && (
        <>
          <rect x="24" y="22" width="120" height="70" rx="8" fill="#ffffff" stroke="#b8e8cf" strokeWidth="3" />
          <path d="M40 70 L60 50 L74 62 L96 38 L128 70" stroke="#36e29d" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="268" y="24" width="104" height="64" rx="8" fill="#cdeffd" stroke="#ffffff" strokeWidth="5" />
          <path d="M320 24 V88 M268 56 H372" stroke="#ffffff" strokeWidth="4" />
          <text x="200" y="60" textAnchor="middle" fontSize="16" fontWeight="700" fill="#1e6b4a" fontFamily="Space Grotesk, sans-serif">Coding club</text>
          <Kid x={52} y={148} skin="#f2c9a0" hair="#3b2416" shirt="#ffd166" wave />
          <Kid x={118} y={156} skin="#c68b5e" hair="#1d1d1b" shirt="#9ad1ff" />
          <Kid x={184} y={146} skin="#8d5a3b" hair="#2b1b12" shirt="#ff9f8a" look="side" />
          <Kid x={252} y={156} skin="#f6d5b8" hair="#c47a2c" shirt="#c3a6ff" flip />
          <Kid x={322} y={148} skin="#e0ac7e" hair="#4a2c1a" shirt="#7ef0c0" wave flip />
          <rect x="0" y="198" width="400" height="32" fill="#cfeedd" />
        </>
      )}
      {frame === 2 && (
        <>
          <circle cx="330" cy="50" r="26" fill="#ffffff" />
          <text x="330" y="60" textAnchor="middle" fontSize="30" fontWeight="700" fill="#1e6b4a">?</text>
          <Kid x={120} y={120} s={1.5} skin="#c68b5e" hair="#1d1d1b" shirt="#ffd166" look="side" />
          <Kid x={278} y={120} s={1.5} skin="#f2c9a0" hair="#3b2416" shirt="#9ad1ff" flip />
          <rect x="262" y="160" width="32" height="22" rx="3" fill="#ffffff" stroke="#d1d1cc" strokeWidth="2" transform="rotate(-6 278 171)" />
          <rect x="0" y="206" width="400" height="24" fill="#cfeedd" />
        </>
      )}
      {frame === 3 && (
        <>
          <circle cx="200" cy="96" r="78" fill="#36e29d" opacity=".12" />
          <circle cx="200" cy="96" r="50" fill="#36e29d" opacity=".14" />
          <path d="M120 230 Q132 150 168 132 L232 132 Q268 150 280 230Z" fill="#f2c9a0" />
          <g transform="translate(150 62)">
            <rect width="100" height="74" rx="10" fill="#151917" />
            <circle cx="15" cy="34" r="7" fill="#3a403c" stroke="#5a625d" strokeWidth="2" />
            <circle cx="85" cy="34" r="7" fill="#3a403c" stroke="#5a625d" strokeWidth="2" />
            {ICONS.heart.split("").map((c, i) => <rect key={i} x={33 + (i % 5) * 7.2} y={16 + Math.floor(i / 5) * 7.2} width="5" height="5" rx="1" fill={c === "#" ? "#ff3b30" : "#2c312e"} />)}
            <rect x="6" y="62" width="88" height="10" rx="2" fill="#d8b45a" />
          </g>
          <Kid x={46} y={196} skin="#8d5a3b" hair="#2b1b12" shirt="#ff9f8a" look="up" />
          <Kid x={354} y={196} skin="#f6d5b8" hair="#c47a2c" shirt="#c3a6ff" look="up" flip />
        </>
      )}
    </svg>
  );
}

/* ---------------- badge hero (Home, Overview, Complete) ---------------- */

export function BadgeHero({ className, leds = ICONS.happy, name = "LEA" }: { className?: string; leds?: string; name?: string }) {
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-label={`A micro:bit name badge on a lanyard showing a smiley. It says ${name}.`}>
      <circle cx="130" cy="140" r="112" fill="#b8ffde" opacity=".5" />
      <path d="M78 0 L118 112 M182 0 L142 112" stroke="#36e29d" strokeWidth="14" strokeLinecap="round" />
      <path d="M78 0 L118 112 M182 0 L142 112" stroke="#1fbf80" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" />
      <rect x="120" y="102" width="20" height="22" rx="4" fill="#8b918e" />
      <g transform="translate(58 118) rotate(-4 72 54)">
        <rect width="144" height="108" rx="14" fill="#151917" />
        <circle cx="22" cy="48" r="10" fill="#3a403c" stroke="#5a625d" strokeWidth="2" />
        <text x="22" y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill="#cfd5d2" fontFamily="Space Mono, monospace">A</text>
        <circle cx="122" cy="48" r="10" fill="#3a403c" stroke="#5a625d" strokeWidth="2" />
        <text x="122" y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill="#cfd5d2" fontFamily="Space Mono, monospace">B</text>
        {leds.split("").map((c, i) => <rect key={i} x={47 + (i % 5) * 10.5} y={20 + Math.floor(i / 5) * 10.5} width="7" height="7" rx="1.5" fill={c === "#" ? "#ff3b30" : "#2c312e"} />)}
        <rect x="8" y="92" width="128" height="12" rx="3" fill="#d8b45a" />
      </g>
      <g transform="translate(196 96)">
        <rect x="-26" y="-14" width="52" height="26" rx="13" fill="#ffffff" stroke="#0c3b28" strokeWidth="2" />
        <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0c3b28" fontFamily="Space Grotesk, sans-serif">{name}</text>
      </g>
    </svg>
  );
}

/* ---------------- the micro:bit board (Explore) ---------------- */

export type PartId = "leds" | "buttons" | "chip" | "usb" | "sensors";
export const PART_SIDE: Record<PartId, "front" | "back"> = { leds: "front", buttons: "front", chip: "back", usb: "back", sensors: "back" };
/** Hotspot positions, as % of the board picture. */
export const PART_POS: Record<PartId, { x: number; y: number }> = { leds: { x: 50, y: 40 }, buttons: { x: 15, y: 46 }, chip: { x: 40, y: 50 }, usb: { x: 50, y: 10 }, sensors: { x: 73, y: 62 } };

export function BoardArt({ side, className }: { side: "front" | "back"; className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={cn("w-full", className)} role="img" aria-label={`The ${side} of a micro:bit`}>
      <rect x="10" y="10" width="380" height="280" rx="26" fill="#151917" />
      <rect x="10" y="244" width="380" height="46" rx="0" fill="#151917" />
      <rect x="22" y="252" width="356" height="30" rx="4" fill="#d8b45a" />
      {[48, 128, 200, 272, 352].map((x, i) => <circle key={x} cx={x} cy="267" r={i === 2 || i === 0 || i === 4 ? 13 : 9} fill="#151917" stroke="#b89432" strokeWidth="3" />)}
      {side === "front" ? (
        <>
          {ICONS.happy.split("").map((c, i) => <rect key={i} x={145 + (i % 5) * 24} y={62 + Math.floor(i / 5) * 24} width="14" height="14" rx="2.5" fill={c === "#" ? "#ff3b30" : "#2f3532"} />)}
          {(["A", "B"] as const).map((b, i) => (
            <g key={b} transform={`translate(${i ? 340 : 60} 138)`}>
              <rect x="-24" y="-24" width="48" height="48" rx="6" fill="#2c312e" />
              <circle r="15" fill="#4a514d" stroke="#6b736e" strokeWidth="3" />
              <text y="44" textAnchor="middle" fontSize="18" fontWeight="700" fill="#e6e6e3" fontFamily="Space Mono, monospace">{b}</text>
            </g>
          ))}
          <path d="M184 32 h32" stroke="#6b736e" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="172" y="10" width="56" height="26" rx="4" fill="#c9ced0" stroke="#8b918e" strokeWidth="2" />
          <rect x="300" y="22" width="52" height="30" rx="4" fill="#f4f4f2" />
          <rect x="124" y="112" width="74" height="74" rx="6" fill="#2c312e" stroke="#4a514d" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={130 + i * 11} y="104" width="4" height="8" fill="#8b918e" />)}
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={130 + i * 11} y="186" width="4" height="8" fill="#8b918e" />)}
          <rect x="268" y="168" width="34" height="34" rx="4" fill="#2c312e" stroke="#4a514d" strokeWidth="3" />
          <rect x="312" y="172" width="26" height="26" rx="4" fill="#2c312e" stroke="#4a514d" strokeWidth="3" />
          <circle cx="90" cy="60" r="12" fill="#2c312e" stroke="#4a514d" strokeWidth="3" />
          <rect x="60" y="200" width="40" height="20" rx="3" fill="#2c312e" />
        </>
      )}
    </svg>
  );
}

/* ---------------- everyday sequence (U3): socks, shoes, laces ---------------- */

export type StepId = "socks" | "shoes" | "laces";
export function StepArt({ id, className }: { id: StepId; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden>
      <rect width="120" height="90" rx="16" fill={id === "socks" ? "#e0ecff" : id === "shoes" ? "#fff1d6" : "#ffe3e0"} />
      {id === "socks" && <path d="M48 14 h22 v36 q0 10 10 14 l8 4 q8 6 0 12 h-30 q-14 0 -14 -14 v-52z" fill="#9ad1ff" stroke="#2c5cc5" strokeWidth="3" strokeLinejoin="round" />}
      {id !== "socks" && (
        <>
          <path d="M22 60 q4 -26 26 -26 q8 0 12 10 q10 10 28 12 q12 2 12 12 v6 h-78z" fill={id === "shoes" ? "#ffd166" : "#ff9f8a"} stroke="#5a3b12" strokeWidth="3" strokeLinejoin="round" />
          <rect x="20" y="72" width="82" height="6" rx="3" fill="#5a3b12" />
          {id === "laces" && <path d="M52 42 l10 8 m-14 0 l14 -4 M70 50 q6 -12 14 -6 q-4 8 -14 6 q4 -12 -6 -12" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" />}
        </>
      )}
    </svg>
  );
}
