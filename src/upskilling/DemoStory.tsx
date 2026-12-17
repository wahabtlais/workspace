import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { ArrowRight, Check, ChevronRight, ListOrdered, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlay";
import { useDemo } from "@/store/demoStore";
import { cn } from "@/lib/utils";
import { notify, useUp } from "./store";
import { personaFor } from "./roles";
import { isPlatformPath } from "./PortalSwitcher";
import { answerForTheClass, pairsToAnswer, STORY_STEPS, storyPath, storyState, type StoryStep } from "./story";

/* The demonstration story in the prototype bar (see story.ts): the list of steps, and a button that always goes to the
   next one, as the right person, on the right page. */

/** Goes to a step: switches to its persona and opens its page. */
export function useStoryStep() {
  const navigate = useNavigate();
  const setPersona = useDemo((s) => s.setPersona);
  const d = useUp((s) => s.data);
  const state = storyState(d);
  return { d, ...state, go: (s: StoryStep) => { setPersona(personaFor(s.role).id); navigate(storyPath(s, state.lesson)); } };
}

export function DemoStory() {
  const loc = useLocation();
  const { d, lesson, done, next, go } = useStoryStep();
  const [open, setOpen] = useState(false);
  if (!isPlatformPath(loc.pathname)) return null;
  const step = STORY_STEPS[next] as StoryStep | undefined;
  // Once the pair on stage has answered, the rest of the class can answer too, so the class view has a class in it.
  const others = lesson && done[5] ? pairsToAnswer(d, lesson.id).length : 0;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span className="inline-flex shrink-0 items-center rounded-md bg-white/10 font-medium">
      <PopoverTrigger asChild>
        <button className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 hover:bg-white/15" aria-label="Demo story: all steps">
          <ListOrdered className="size-3.5" /><span className="hidden whitespace-nowrap xl:inline">Demo story</span>
          <span className="rounded bg-white/15 px-1 tabular">{done.filter(Boolean).length}/{STORY_STEPS.length}</span>
        </button>
      </PopoverTrigger>
      {step && <button onClick={() => { setOpen(false); go(step); }} title={step.detail} className="hidden h-7 max-w-[215px] items-center gap-1 rounded-md bg-white/15 px-2.5 text-white hover:bg-white/25 lg:inline-flex"><span className="text-white/60">Next:</span><span className="truncate">{step.title}</span><ArrowRight className="size-3.5 shrink-0" /></button>}
      </span>
      <PopoverContent className="w-[420px] p-0">
        <div className="border-b border-line px-4 py-3">
          <p className="text-[15px] font-semibold">One lesson, from idea to classroom and back</p>
          <p className="text-[12px] text-muted">{lesson ? `Following “${lesson.title}” in Grade 6A.` : "Starts when you create a lesson."}</p>
        </div>
        <ol className="max-h-[72vh] divide-y divide-line overflow-y-auto">
          {STORY_STEPS.map((s, i) => (
            <li key={s.title} className={cn("px-4 py-2", i === next && "bg-cb-mint/30")}>
              <div className="flex items-center gap-3">
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", done[i] ? "bg-cb-green text-cb-deep" : i === next ? "bg-cb-deep text-white" : "bg-canvas text-muted")}>{done[i] ? <Check className="size-3.5" aria-label="Done" /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] text-muted">{s.who}</span>
                  <span className="block text-[13.5px] font-semibold leading-snug">{s.title}</span>
                  {i === next && <span className="block text-[12.5px] text-muted">{s.detail}</span>}
                </span>
                <button onClick={() => { setOpen(false); go(s); }} aria-label={`Go to step ${i + 1}: ${s.title}`} className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-[12px] font-semibold text-cb-impact hover:bg-cb-mint/40">Go<ChevronRight className="size-3.5 rtl:rotate-180" /></button>
              </div>
              {i === 5 && others > 0 && lesson && (
                <button onClick={() => { const n = answerForTheClass(lesson.id); notify(`${n} more pairs answered`, "Made-up answers, for the demonstration."); }}
                  className="ms-9 mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-cb-mint px-2.5 py-1 text-[12.5px] font-semibold text-cb-deep hover:bg-cb-green"><Users className="size-3.5" />Let the other {others} pairs answer too</button>
              )}
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  );
}
