import * as React from "react";
import { Hand, Lightbulb, MessageCircle, RotateCcw, Users, X } from "lucide-react";
import { GuidePortrait } from "./art";
import { PARTNER } from "./model";

/** Help panel: a side sheet, not a modal wall of text. Same content everywhere in the lesson. */
export function HelpPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [asked, setAsked] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  const tips = [
    { icon: Lightbulb, title: "Stuck on a question?", body: "Press Hint. If you're still stuck, press Show me. It's fine to use them." },
    { icon: Users, title: `Ask ${PARTNER}`, body: "Your partner might see it a different way. Talk it through together." },
    { icon: RotateCcw, title: "Want to look again?", body: "Press Previous or tap a stage at the top. Your answers are saved." },
  ];
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Help">
      <div className="absolute inset-0 bg-cb-deep/30 animate-fade-in" onClick={onClose} />
      <aside className="absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-white shadow-pop animate-slide-in-right">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <GuidePortrait size={44} />
          <p className="flex-1 text-[18px] font-bold">Need help?</p>
          <button onClick={onClose} className="rounded-xl p-2 hover:bg-canvas" aria-label="Close help"><X className="size-5" /></button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {tips.map((t) => (
            <div key={t.title} className="flex gap-3 rounded-2xl bg-[#f4fbf7] p-3.5">
              <t.icon className="mt-0.5 size-5 shrink-0 text-cb-impact" />
              <div><p className="text-[15.5px] font-semibold">{t.title}</p><p className="mt-0.5 text-[14.5px] leading-snug text-muted">{t.body}</p></div>
            </div>
          ))}
          <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 p-3.5">
            <p className="flex items-center gap-2 text-[15.5px] font-semibold"><Hand className="size-5 text-amber-600" />Ask your teacher</p>
            {asked
              ? <p className="mt-1 text-[14.5px] text-amber-900 animate-fade-in">Hand up! Your teacher will come over when they can. Keep going while you wait.</p>
              : <>
                  <p className="mt-1 text-[14.5px] leading-snug text-amber-900/80">Put your hand up, or press the button so your teacher sees it.</p>
                  <button onClick={() => setAsked(true)} className="mt-2.5 rounded-xl bg-amber-400 px-3.5 py-2 text-[14.5px] font-semibold text-amber-950 hover:bg-amber-300">I need my teacher</button>
                </>}
          </div>
          <p className="flex items-center gap-1.5 px-1 text-[12.5px] text-subtle"><MessageCircle className="size-3.5" />Prototype: the teacher request is not sent anywhere.</p>
        </div>
      </aside>
    </div>
  );
}
