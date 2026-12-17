import * as React from "react";
import { ArrowLeft, ArrowRight, Cable, Check, Code2, Download, ExternalLink, ListChecks, Play, ThumbsUp, Users, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { blocksIn, pictureOf, usesEditor, type CodeTool, type Drawer, type StepPicture } from "./codeblocks";
import { Btn } from "./learn/kit";

/* Making something in MakeCode or Scratch: one step on screen at a time, with its blocks as pictures in the
   editor's colours, then "Does it work?". Used for every lesson's build steps (the plan's steps and the Lesson
   Studio's coding activity), in the Student Portal and in the Studio preview. Ticks are the activity's checklist. */

/** Ticked when the pair says their project works. Kept with the activity's ticked steps. */
export const WORKS = "it-works";
const TOOL_NAME: Record<CodeTool, string> = { makecode: "MakeCode", scratch: "Scratch" };
const PICTURE: Record<StepPicture, { icon: typeof Play; label: string }> = {
  test: { icon: Play, label: "Run it on the screen first" },
  download: { icon: Download, label: "Send it to the micro:bit" },
  connect: { icon: Cable, label: "Use your hands for this one" },
};

export function CodeBlock({ text, drawer, className }: { text: string; drawer: Drawer; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-flex items-center rounded-lg px-4 py-2.5 font-mono text-[17px] font-bold shadow-[inset_0_-3px_0_rgb(0_0_0/.18)]", className)}
      style={{ background: drawer.color, color: drawer.dark ? "#2b1d00" : "#fff" }}>{text}</span>
  );
}

function StepPictures({ step, tool }: { step: string; tool: CodeTool }) {
  const blocks = blocksIn(step, tool);
  const drawers = [...new Map(blocks.map((b) => [b.drawer.name, b.drawer])).values()];
  const pic = !blocks.length ? pictureOf(step) : undefined;
  if (pic) {
    const { icon: Icon, label } = PICTURE[pic];
    return <p className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-sky-50 py-2.5 pe-5 ps-2.5 text-[15.5px] font-semibold text-sky-950"><span className="flex size-11 items-center justify-center rounded-xl bg-sky-200"><Icon className="size-6" /></span>{label}</p>;
  }
  if (!blocks.length) return null;
  return (
    <div className="mt-4 rounded-2xl bg-[#f3f5f7] p-4">
      <ul className="flex flex-wrap items-center gap-2.5">{blocks.map((b) => <li key={b.text}><CodeBlock {...b} /></li>)}</ul>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14.5px] text-fg/80">
        <b className="text-fg">Find {blocks.length > 1 ? "them" : "it"} in:</b>
        {drawers.map((d) => <span key={d.name} dir="ltr" className="inline-flex items-center gap-1.5 font-semibold"><span className="size-4 rounded" style={{ background: d.color }} />{d.name}</span>)}
      </p>
    </div>
  );
}

export function StepCoach({ steps, tool = "makecode", url, title, checked, onTick, preview, always }: {
  steps: { id: string; text: string }[]; tool?: CodeTool; url?: string; title?: string;
  checked: string[]; onTick: (id: string) => void; preview?: boolean;
  /** These steps are known to be coding (the Studio's coding activity), whatever their wording. */
  always?: boolean;
}) {
  const n = steps.length;
  const [cur, setCur] = React.useState(() => { const i = steps.findIndex((s) => !checked.includes(s.id)); return i < 0 ? n : i; });
  const [all, setAll] = React.useState(false);
  const [fixing, setFixing] = React.useState(false);
  const at = Math.min(cur, n);
  const step = steps[at];
  const coding = !!url && (always || usesEditor(steps.map((s) => s.text), tool));
  const works = checked.includes(WORKS);
  // Each new step moves into view, so its words, blocks and button are on screen together.
  const card = React.useRef<HTMLElement>(null);
  const shown = React.useRef(at);
  React.useEffect(() => { if (shown.current === at) return; shown.current = at; card.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [at]);
  const did = () => { if (!checked.includes(step.id)) onTick(step.id); setCur(at + 1); };
  const say = (ok: boolean) => { if (works !== ok) onTick(WORKS); setFixing(!ok); };
  if (!n) return url ? <OpenTool tool={tool} url={url} preview={preview} /> : null;

  return (
    <section ref={card} aria-label={title ?? "Steps"} className="scroll-mt-40 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-line">
        {coding && <OpenTool tool={tool} url={url!} preview={preview} joined />}
        <div className="flex items-center gap-3 px-5 pt-4">
          <p className="shrink-0 text-[14px] font-bold text-cb-impact">{step ? `Step ${at + 1} of ${n}` : `${n === 1 ? "Step" : `All ${n} steps`} done`}</p>
          <ol className="flex flex-1 gap-1.5" aria-label="Steps">
            {steps.map((s, k) => (
              <li key={s.id} className="flex-1">
                <button onClick={() => setCur(k)} aria-label={`Step ${k + 1}${checked.includes(s.id) ? ", done" : ""}`} aria-current={k === at ? "step" : undefined} className="block w-full py-2">
                  <span className={cn("block h-2.5 rounded-full", checked.includes(s.id) ? "bg-cb-green" : k === at ? "bg-cb-deep" : "bg-black/10")} />
                </button>
              </li>
            ))}
          </ol>
        </div>

        {step ? (
          <div key={step.id} className="animate-fade-in px-5 pb-5 pt-2">
            <p className="text-[21px] font-semibold leading-snug sm:text-[23px]">{step.text}</p>
            <StepPictures step={step.text} tool={tool} />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Btn tone="go" size="lg" onClick={did}>{checked.includes(step.id) ? <>Next step<ArrowRight className="size-5 rtl:rotate-180" /></> : <><Check className="size-5" />I did it</>}</Btn>
              {at > 0 && <Btn tone="ghost" onClick={() => setCur(at - 1)}><ArrowLeft className="size-4 rtl:rotate-180" />Step before</Btn>}
              {n > 1 && <Btn tone="ghost" className="ms-auto" onClick={() => setAll(!all)} aria-expanded={all}><ListChecks className="size-4" />{all ? "Hide all steps" : "See all steps"}</Btn>}
            </div>
          </div>
        ) : (
          <div className="animate-pop-in px-5 pb-5 pt-2">
            {coding ? (
              <>
                <p className="text-[23px] font-bold">Does your project work?</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button onClick={() => say(true)} aria-pressed={works} className={cn("flex items-center gap-3 rounded-2xl p-4 text-start text-[18px] font-bold ring-2 transition", works ? "bg-cb-mint/60 ring-cb-green" : "ring-line hover:ring-cb-green")}><span className="flex size-12 items-center justify-center rounded-2xl bg-cb-green text-cb-deep"><ThumbsUp className="size-6" /></span>Yes, it works</button>
                  <button onClick={() => say(false)} aria-pressed={fixing} className={cn("flex items-center gap-3 rounded-2xl p-4 text-start text-[18px] font-bold ring-2 transition", fixing ? "bg-amber-50 ring-amber-400" : "ring-line hover:ring-amber-400")}><span className="flex size-12 items-center justify-center rounded-2xl bg-amber-200 text-amber-950"><Wrench className="size-6" /></span>Not yet</button>
                </div>
                {works && !fixing && <p role="status" className="mt-4 text-[17px] font-semibold text-cb-impact">Well done! Use the green button below to go on.</p>}
                {fixing && (
                  <ol role="status" className="mt-4 space-y-2 text-[16.5px]">
                    <FixRow icon={ListChecks} text="Go back through the steps. Is every block there, in the right order?"><Btn tone="soft" size="sm" onClick={() => { setFixing(false); setCur(0); }}>Check from step 1</Btn></FixRow>
                    <FixRow icon={Users} text="Let your partner read each step while you point at the block." />
                    <FixRow icon={Play} text="Change one thing, then run it again." />
                  </ol>
                )}
              </>
            ) : <p className="flex items-center gap-3 text-[20px] font-bold"><span className="flex size-10 items-center justify-center rounded-full bg-cb-green text-cb-deep"><Check className="size-5" /></span>{n === 1 ? "You did it." : "You did every step."}</p>}
            <Btn tone="ghost" className="mt-3" onClick={() => setAll(!all)} aria-expanded={all}><ListChecks className="size-4" />{all ? "Hide the steps" : "Look at the steps again"}</Btn>
          </div>
        )}

        {all && (
          <ol className="space-y-1 border-t border-line p-3">
            {steps.map((s, k) => {
              const ok = checked.includes(s.id);
              return (
                <li key={s.id}>
                  <button onClick={() => { setCur(k); setAll(false); }} className={cn("flex w-full items-start gap-3 rounded-xl p-2.5 text-start text-[15.5px] leading-snug hover:bg-canvas", k === at && "bg-cb-mint/30")}>
                    <span className={cn("mt-px flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold", ok ? "bg-cb-green text-cb-deep" : "bg-black/[0.06]")}>{ok ? <Check className="size-4" /> : k + 1}</span>{s.text}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
    </section>
  );
}

function FixRow({ icon: Icon, text, children }: { icon: typeof Play; text: string; children?: React.ReactNode }) {
  return <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 p-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-950"><Icon className="size-5" /></span><span className="min-w-0 flex-1">{text}</span>{children}</li>;
}

/** The way out to the real editor, and back. The platform can't see inside it, so it says so plainly. */
export function OpenTool({ tool, url, preview, joined }: { tool: CodeTool; url: string; preview?: boolean; joined?: boolean }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 bg-cb-deep px-4 py-3 text-white", !joined && "rounded-3xl")}>
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-5 py-2.5 text-[17px] font-bold text-cb-deep transition hover:bg-cb-mint">
        <Code2 className="size-5" />Open {TOOL_NAME[tool]}{preview ? " (opens the real editor)" : ""}<ExternalLink className="size-4 opacity-60" />
      </a>
      <p className="min-w-[200px] flex-1 text-[15px] leading-snug text-white/85">Do one step there, then come back to this tab.</p>
    </div>
  );
}
