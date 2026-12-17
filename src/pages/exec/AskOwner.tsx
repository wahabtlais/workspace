import { useState } from "react";
import { Send } from "lucide-react";
import type { InfoRequest, RecordLink } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/overlay";
import { Badge } from "@/components/ui/badge";
import { createInfoRequest } from "@/store/execActions";
import { useData, useLookup } from "@/store/hooks";
import { addDays, DEMO_TODAY } from "@/lib/utils";
import { Field, StaffSelect } from "./ui";

/** Ask a responsible person for information, clarification or an investigation. Creates a trackable request and an Inbox task. */
export function AskOwnerDialog({ open, onOpenChange, topic, ownerId, link, question, kind = "Investigation", related }: {
  open: boolean; onOpenChange: (v: boolean) => void; topic: string; ownerId: string; link: string; question: string; kind?: InfoRequest["kind"]; related?: RecordLink;
}) {
  const [to, setTo] = useState(ownerId);
  const [q, setQ] = useState(question);
  const [due, setDue] = useState(addDays(DEMO_TODAY, 5));
  const [k, setK] = useState<InfoRequest["kind"]>(kind);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent title="Ask for information" description={topic}
          footer={<><DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose><Button disabled={!q.trim()} onClick={() => { createInfoRequest({ kind: k, topic, question: q.trim(), toId: to, link, due, related }); onOpenChange(false); }}><Send /> Send request</Button></>}>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Send to"><StaffSelect value={to} onChange={setTo} /></Field>
              <Field label="Type of request"><select className="h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-[14px]" value={k} onChange={(e) => setK(e.target.value as InfoRequest["kind"])}>{(["Investigation", "Clarification", "Missing evidence", "Indicator update", "Information"] as const).map((x) => <option key={x}>{x}</option>)}</select></Field>
            </div>
            <Field label="Your question"><Textarea rows={3} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
            <Field label="Answer needed by"><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
            <p className="text-[12px] text-muted">The person gets an Inbox task with a link to the evidence. You can follow up in <span className="font-medium text-fg">My requests</span>.</p>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

export function AskOwnerButton({ topic, ownerId, link, question, kind, related, label, size = "sm", variant = "secondary" }: {
  topic: string; ownerId: string; link: string; question: string; kind?: InfoRequest["kind"]; related?: RecordLink; label?: string; size?: "sm" | "md"; variant?: "secondary" | "ghost";
}) {
  const L = useLookup();
  const d = useData();
  const [open, setOpen] = useState(false);
  const pending = d.infoRequests.find((r) => r.topic === topic && r.status === "Open");
  if (pending) return <Badge tone="info" dot>Asked {L.person(pending.toId).split(" ")[0]} · waiting</Badge>;
  return (
    <>
      <Button size={size} variant={variant} onClick={() => setOpen(true)}><Send /> {label ?? `Ask ${L.person(ownerId).split(" ")[0]}`}</Button>
      <AskOwnerDialog open={open} onOpenChange={setOpen} topic={topic} ownerId={ownerId} link={link} question={question} kind={kind} related={related} />
    </>
  );
}
