import { useLocation, useNavigate } from "react-router";
import { BookOpenCheck, Eye, GraduationCap, LayoutDashboard, Presentation } from "lucide-react";
import { useDemo } from "@/store/demoStore";
import { cn } from "@/lib/utils";
import { personaFor, upRoleOf } from "./roles";
import { useUp } from "./store";
import { useLearn } from "./learn/state";
import { currentLivePos } from "./learn/live/state";
import type { Lesson } from "./types";

/* Prototype convenience: one switch between the five role workspaces, in the prototype bar, in the order the
   work flows (curriculum → programme → trainer → teacher → student).
   Each portal keeps its own layout and navigation. Switching changes the demo persona to that portal's
   persona and, when you are on a lesson, opens the same lesson (and the same activity) in the other portal.
   Not authentication: there are no permissions here. */

export type Portal = "student" | "teacher" | "curriculum" | "pm" | "trainer";

const PORTALS: { id: Portal; label: string; short: string; icon: typeof Presentation }[] = [
  { id: "curriculum", label: "Curriculum Manager", short: "Curriculum", icon: BookOpenCheck },
  { id: "pm", label: "Project Manager", short: "Programme", icon: LayoutDashboard },
  { id: "trainer", label: "Teacher Trainer", short: "Trainer", icon: Eye },
  { id: "teacher", label: "Teacher Portal", short: "Teacher", icon: Presentation },
  { id: "student", label: "Student Portal", short: "Student", icon: GraduationCap },
];

/** Paths that belong to the School Upskilling platform (where the switch is shown). */
export const isPlatformPath = (p: string) => /^\/(start|learn|learn-next|teach|trainer|quality|studio|programme)(\/|$)/.test(p);

export function portalOf(path: string): Portal | null {
  if (/^\/learn(-next)?(\/|$)/.test(path)) return "student";
  if (/^\/teach(\/|$)/.test(path)) return "teacher";
  if (/^\/studio(\/|$)/.test(path)) return "curriculum";
  if (/^\/programme(\/|$)/.test(path)) return "pm";
  if (/^\/trainer(\/|$)/.test(path)) return "trainer";
  return null;
}

/** The lesson the current page is about, if any. */
function lessonOnPath(path: string): string | null {
  const m = path.match(/^\/(?:studio|teach|trainer)\/lessons\/([^/?#]+)/) ?? path.match(/^\/learn\/([^/?#]+)/);
  if (m) return m[1];
  if (path.startsWith("/learn-next/name-badge")) return "l-name-badge";
  if (path.startsWith("/learn-next/ballerina")) return "l-ballerina";
  const p = path.match(/^\/learn-next\/lesson\/([^/?#]+)/);
  return p ? p[1] : null;
}

/** The activity the student is on, so the teacher run sheet / editor opens at the same place. */
function studentActivity(l: Lesson, search: string): string | undefined {
  const at = new URLSearchParams(search).get("at");
  if (at && l.flow?.some((a) => a.id === at)) return at; // project lessons name the activity in the URL
  const pos = l.id === "l-name-badge" ? useLearn.getState().pos : l.id === "l-ballerina" ? currentLivePos() : undefined;
  return pos ? l.flow?.find((a) => a.moments?.includes(pos))?.id : undefined;
}

/** Where a lesson lives in each portal. `activity` deep-links to one activity. */
export function lessonPath(l: Lesson, portal: Portal, activity?: string) {
  const hash = activity ? `#${activity}` : "";
  if (portal === "curriculum") return `/studio/lessons/${l.id}${hash}`;
  if (portal === "teacher") return `/teach/lessons/${l.id}${hash}`;
  if (portal === "trainer") return `/trainer/lessons/${l.id}${hash}`;
  if (portal === "pm") return "/programme/assign"; // the Project Manager sees curricula, not single lessons
  const a = activity ? l.flow?.find((x) => x.id === activity) : undefined;
  if (l.portal?.path.startsWith("/learn-next/lesson/")) return a ? `${l.portal.path}/play?at=${a.id}` : l.portal.path;
  if (l.portal) return a?.moments?.length ? `${l.portal.path}/${l.portal.path.includes("ballerina") ? "live" : "play"}?at=${a.moments[0]}` : l.portal.path;
  return `/learn-next/lesson/${l.id}`; // the lesson player (it says so if the lesson is not open to the class)
}

const HOME: Record<Portal, string> = { student: "/learn-next", teacher: "/teach", curriculum: "/studio", pm: "/programme", trainer: "/trainer" };

export function PortalSwitcher() {
  const loc = useLocation();
  const navigate = useNavigate();
  const setPersona = useDemo((s) => s.setPersona);
  const personaId = useDemo((s) => s.personaId);
  const lessons = useUp((s) => s.data.lessons);
  if (!isPlatformPath(loc.pathname)) return null;
  const active = portalOf(loc.pathname);

  const go = (to: Portal) => {
    const lid = lessonOnPath(loc.pathname);
    const l = lid ? lessons.find((x) => x.id === lid) : undefined;
    // Same activity across portals: from the student lesson use the student's place; from staff pages, the open activity.
    const act = l ? (active === "student" ? studentActivity(l, loc.search) : loc.hash.slice(1) || undefined) : undefined;
    if (upRoleOf(personaId) !== to) setPersona(personaFor(to).id);
    navigate(l ? lessonPath(l, to, act) : HOME[to]);
  };

  return (
    <nav aria-label="Portals" className="flex h-7 items-center rounded-md bg-white/10 p-0.5">
      {PORTALS.map((p) => {
        const on = active === p.id;
        return (
          <button key={p.id} onClick={() => go(p.id)} aria-current={on ? "page" : undefined} title={p.label}
            className={cn("inline-flex h-6 items-center gap-1.5 rounded px-2 font-medium transition", on ? "bg-accent-400 text-ink-950" : "text-white/75 hover:bg-white/10 hover:text-white")}>
            <p.icon className="size-3.5" /><span className="hidden md:inline">{p.short}</span>
          </button>
        );
      })}
    </nav>
  );
}
