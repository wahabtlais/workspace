import * as React from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { ArrowRight, ChevronRight, Menu, Play, RotateCcw, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { BRAND_ASSET, Logo } from "@/components/shell/Brand";
import { useDemo } from "@/store/demoStore";
import { usePersona } from "@/store/hooks";
import { useUI, toast } from "@/store/uiStore";
import { cn } from "@/lib/utils";
import { LangSwitch, useT } from "./i18n";
import { personaFor, ROLE_HOME, ROLE_ICON, ROLE_LABEL, ROLE_NAV, UP_PERSONAS, upRoleOf, type UpRole } from "./roles";
import { trainerScope, useUpData } from "./store";
import { STAFF_IDS } from "./seed";
import { useScrollTop } from "./ui";
import { STORY_STEPS } from "./story";
import { useStoryStep } from "./DemoStory";

/** Switch to a role’s persona and go to its home. */
export function useEnterRole() {
  const setPersona = useDemo((s) => s.setPersona);
  const navigate = useNavigate();
  return (role: UpRole, to?: string) => {
    const p = personaFor(role);
    setPersona(p.id);
    navigate(to ?? ROLE_HOME[role]);
    toast({ tone: "info", title: `Viewing as ${p.name}`, body: p.title });
  };
}

/** Each workspace belongs to one role. Opening another role’s workspace switches to its persona (learning portals)
    or offers to switch (other workspaces). Prototype convenience, not permissions. */
/** The five workspaces in the demo switch persona silently, so a reviewer can move between them without a stop. */
const OPEN_PORTALS: UpRole[] = ["student", "teacher", "curriculum", "pm", "trainer"];

export function RoleGate({ role, children }: { role: UpRole; children: React.ReactNode }) {
  const persona = usePersona();
  const enter = useEnterRole();
  const setPersona = useDemo((s) => s.setPersona);
  const loc = useLocation();
  const { t } = useT();
  const match = upRoleOf(persona.id) === role;
  const auto = OPEN_PORTALS.includes(role);
  React.useEffect(() => { if (!match && auto) setPersona(personaFor(role).id); }, [match, auto, role, setPersona]);
  if (match) return <>{children}</>;
  if (auto) return null;
  const p = personaFor(role);
  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
      <p className="kicker text-cb-impact">{t(ROLE_LABEL[role])}</p>
      <h2 className="mt-2 text-lg font-semibold">This workspace belongs to the {t(ROLE_LABEL[role])}</h2>
      <p className="mt-2 text-[14px] text-muted">You are viewing as {persona.name}. Each role has its own workspace and data boundaries.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={() => enter(role, loc.pathname)}>View as {p.name}</Button>
        <Button variant="secondary" asChild><Link to="/start">All roles</Link></Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Staff workspace shell: Teacher, Trainer, Curriculum Manager, Project Manager */

export function PlatformLayout({ role }: { role: Exclude<UpRole, "student"> }) {
  const { t, lang, dir } = useT();
  const persona = usePersona();
  const resetCount = useDemo((s) => s.resetCount);
  const setPicker = useUI((s) => s.setPersonaPicker);
  const [open, setOpen] = React.useState(false);
  const loc = useLocation();
  React.useEffect(() => setOpen(false), [loc.pathname]);
  useScrollTop();
  const nav = ROLE_NAV[role];
  const RoleIcon = ROLE_ICON[role];

  const sidebar = (
    <div className="flex h-full flex-col bg-cb-deep text-white">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Link to={ROLE_HOME[role]} className="block"><Logo className="h-[22px]" /></Link>
        <button className="rounded-md p-1 text-white/70 hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close"><X className="size-5" /></button>
      </div>
      <div className="mx-4 mb-4 rounded-lg bg-white/[0.06] px-3 py-2.5">
        <p className="kicker text-cb-green">{t("appName")}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-white/90"><RoleIcon className="size-3.5" />{t(ROLE_LABEL[role])}</p>
      </div>
      <WorkspaceSearch role={role} />
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 scrollbar-dark" aria-label={t("menu")}>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition", isActive ? "bg-cb-green text-cb-deep" : "text-white/75 hover:bg-white/[0.07] hover:text-white")}>
            <n.icon className="size-[18px]" />{t(n.label)}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-3 border-t border-white/10 p-4">
        <LangSwitch tone="dark" />
        <button onClick={() => setPicker(true)} className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-start hover:bg-white/[0.07]" aria-label={t("switchRole")}>
          <Avatar name={persona.name} size={32} />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[13px] font-medium">{persona.name}</span>
            <span className="block truncate text-[11px] text-white/55">{t("switchRole")}</span>
          </span>
          <ChevronRight className="size-4 text-white/40 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );

  return (
    <RoleGate role={role}>
      <div dir={dir} lang={lang} className="flex min-h-[calc(100vh-40px)] bg-canvas">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink-950/40" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 start-0 w-72 animate-fade-in">{sidebar}</aside>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
            <button onClick={() => setOpen(true)} className="rounded-md p-1.5 hover:bg-canvas" aria-label={t("menu")}><Menu className="size-5" /></button>
            <Logo tone="dark" className="h-5" />
            <span className="ms-auto"><LangSwitch /></span>
          </header>
          <main key={`${persona.id}-${resetCount}-${lang}`} className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 animate-fade-in sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </RoleGate>
  );
}

/* ------------------------------------------------------------------ */
/* Workspace search: jump to the records this role can open */

interface Hit { label: string; sub: string; to: string; kind: string }
function WorkspaceSearch({ role }: { role: Exclude<UpRole, "student"> }) {
  const d = useUpData();
  const { t } = useT();
  const navigate = useNavigate();
  const [q, setQ] = React.useState("");
  const [focus, setFocus] = React.useState(false);
  const hits = React.useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: Hit[] = [];
    const has = (...f: string[]) => f.some((x) => x.toLowerCase().includes(s));
    const schoolName = (id: string) => d.schools.find((x) => x.id === id)?.name ?? "";
    const lessonBase: Partial<Record<typeof role, string>> = { teacher: "/teach/lessons/", trainer: "/trainer/lessons/", curriculum: "/studio/lessons/", sum: "/quality/lessons/" };
    if (lessonBase[role]) for (const l of d.lessons) if ((role === "curriculum" || l.stageId === d.stage.id) && has(l.title, l.focus, ...l.concepts)) out.push({ kind: "Lesson", label: `L${l.number} · ${l.title}`, sub: l.focus, to: lessonBase[role] + l.id });
    if (role === "teacher") {
      const mine = d.classes.filter((c) => c.teacherId === "t-rima");
      for (const c of mine) for (const sid of c.studentIds) { const st = d.students.find((x) => x.id === sid)!; if (has(st.name, st.code)) out.push({ kind: "Student", label: st.name, sub: `${st.code} · Grade ${c.grade}${c.section}`, to: `/teach/students/${st.id}` }); }
    }
    if (role === "trainer") for (const tch of trainerScope(d, STAFF_IDS.trainer).teachers) if (has(tch.name, schoolName(tch.schoolId))) out.push({ kind: "Teacher", label: tch.name, sub: schoolName(tch.schoolId), to: `/trainer/teachers/${tch.id}` });
    if (role === "sum") {
      for (const tr of d.trainers) if (has(tr.name)) out.push({ kind: "Trainer", label: tr.name, sub: tr.schoolIds.map(schoolName).join(", "), to: `/quality/trainers/${tr.id}` });
      for (const tch of d.teachers) if (has(tch.name)) out.push({ kind: "Teacher", label: tch.name, sub: schoolName(tch.schoolId), to: `/quality/teachers/${tch.id}` });
    }
    if (role === "pm") {
      for (const x of d.donors) if (has(x.name)) out.push({ kind: "Donor", label: x.name, sub: x.type, to: `/programme/donors/${x.id}` });
      for (const x of d.projects) if (has(x.name)) out.push({ kind: "Project", label: x.name, sub: d.donors.find((y) => y.id === x.donorId)?.name ?? "", to: `/programme/projects/${x.id}` });
      for (const x of d.schools) if (has(x.name, x.area)) out.push({ kind: "School", label: x.name, sub: x.area, to: `/programme/schools/${x.id}` });
      for (const x of d.teachers) if (has(x.name)) out.push({ kind: "Teacher", label: x.name, sub: schoolName(x.schoolId), to: `/programme/people/teachers/${x.id}` });
      for (const x of d.students) if (has(x.name, x.code)) { const c = d.classes.find((y) => y.id === x.classId)!; out.push({ kind: "Student", label: x.name, sub: `${x.code} · ${schoolName(c.schoolId)} · Grade ${c.grade}${c.section}`, to: `/programme/people/students/${x.id}` }); }
    }
    return out.slice(0, 8);
  }, [q, d, role]);
  const go = (h: Hit) => { navigate(h.to); setQ(""); setFocus(false); };
  return (
    <div className="relative mx-4 mb-3">
      <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-white/40" />
      <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => window.setTimeout(() => setFocus(false), 150)}
        onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) go(hits[0]); if (e.key === "Escape") setQ(""); }}
        placeholder={t("searchWorkspace")} aria-label={t("searchWorkspace")}
        className="h-8 w-full rounded-lg border border-white/10 bg-white/[0.06] ps-8 pe-2 text-[13px] text-white placeholder:text-white/40 focus:border-cb-green/60 focus:outline-none" />
      {focus && q.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-9 z-50 overflow-hidden rounded-lg border border-line bg-surface text-fg shadow-lg">
          {hits.length ? hits.map((h) => (
            <button key={h.kind + h.to} onMouseDown={(e) => e.preventDefault()} onClick={() => go(h)} className="flex w-full items-start gap-2 px-3 py-2 text-start hover:bg-canvas">
              <span className="mt-0.5 w-14 shrink-0 text-[10px] font-semibold uppercase text-subtle">{h.kind}</span>
              <span className="min-w-0"><span className="block truncate text-[13px] font-medium">{h.label}</span><span className="block truncate text-[11px] text-muted">{h.sub}</span></span>
            </button>
          )) : <p className="px-3 py-2 text-[12px] text-muted">No matches in this workspace.</p>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Start: the six roles, in the order a lesson passes through them */

const LESSON_PATH: { role: UpRole; does: string }[] = [
  { role: "curriculum", does: "Creates the lesson" },
  { role: "pm", does: "Assigns it to classes" },
  { role: "sum", does: "Supports the trainers" },
  { role: "trainer", does: "Prepares the teacher" },
  { role: "teacher", does: "Teaches it" },
  { role: "student", does: "Learns it with a partner" },
];

export function Welcome() {
  const enter = useEnterRole();
  const { t, dir, lang } = useT();
  const { next, done, go } = useStoryStep();
  const step = STORY_STEPS[next] ?? STORY_STEPS[0];
  const started = done.some(Boolean) && next > 0;
  return (
    <div dir={dir} lang={lang} className="min-h-[calc(100vh-40px)] bg-surface">
      <section className="bg-cb-deep text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-6 py-8 md:grid-cols-[1.35fr_1fr]">
          <div>
            <Logo className="h-7" />
            <h1 className="mt-7 text-[34px] font-semibold leading-[1.1] tracking-tight md:text-[46px]">One lesson, from idea to classroom and back.</h1>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button onClick={() => go(step)} className="inline-flex h-12 items-center gap-2 rounded-xl bg-cb-green px-6 text-[16px] font-bold text-cb-deep transition hover:brightness-110"><Play className="size-5" />{started ? `Continue: ${step.title}` : "Start the story"}</button>
              <LangSwitch tone="dark" size="lg" />
            </div>
          </div>
          <img src={BRAND_ASSET("jungle-cat.png")} alt="CodeBrave’s Jungle Cat working on a laptop" className="mx-auto w-full max-w-[280px] drop-shadow-xl" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-8">
        <h2 className="text-[20px] font-semibold">Who does what</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {LESSON_PATH.map(({ role, does }, i) => {
            const p = personaFor(role);
            const Icon = ROLE_ICON[role];
            return (
              <li key={role} className="relative">
                <button onClick={() => enter(role)} className="group flex h-full w-full flex-col rounded-2xl border-2 border-line bg-surface p-4 text-start transition hover:-translate-y-0.5 hover:border-cb-green hover:shadow-md">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-cb-mint text-cb-deep"><Icon className="size-6" /></span>
                  <span className="mt-3 flex-1 text-[17px] font-semibold leading-snug">{does}</span>
                  <span className="mt-1 text-[13px] text-muted">{t(ROLE_LABEL[role])}</span>
                  <span className="mt-3 flex items-center gap-2 border-t border-line pt-3"><Avatar name={p.name} size={24} /><span className="min-w-0 flex-1 truncate text-[12px] text-muted">{p.name}</span></span>
                </button>
                {i < LESSON_PATH.length - 1 && <ArrowRight className="absolute -end-3 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-surface text-cb-impact xl:block rtl:rotate-180" aria-hidden />}
              </li>
            );
          })}
        </ol>
        <p className="mt-5 flex items-center gap-2 rounded-xl bg-cb-mint/40 px-4 py-3 text-[15px] font-medium text-cb-deep"><RotateCcw className="size-5 shrink-0" />What happens in class goes back to the Curriculum Manager, and the next version gets better.</p>
        <p className="mt-6 text-[12px] text-subtle">Prototype. All people, schools and students are fictional.</p>
      </section>
    </div>
  );
}

export { UP_PERSONAS };
