import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { BookOpen, Globe, History, Lock, Pencil, Plus, Sparkles } from "lucide-react";
import type { KBArticle } from "@/data/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/misc";
import { Workspace } from "@/components/common/Workspace";
import { DataTable } from "@/components/data/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { access, canReadDoc } from "@/config/access";
import { newId, publishArticle, saveArticle } from "@/store/execActions";
import { useData, useLookup, usePersona } from "@/store/hooks";
import { DEMO_TODAY, formatDate } from "@/lib/utils";
import { AgentRunner, Field, selectCls, StatusPill } from "@/pages/exec/ui";

const CATS: KBArticle["category"][] = ["Policy", "SOP", "Guide", "FAQ", "Strategy", "Template", "Meeting record", "Report", "Partnership"];
const AUDIENCES: NonNullable<KBArticle["audience"]>[] = ["All staff", "Leadership", "Fundraising + Leadership"];

const canRead = canReadDoc;

function KnowledgeSearch({ docs }: { docs: KBArticle[] }) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  return (
    <Card className="border-ai-200 p-4">
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); setAsked(q.trim()); }}>
        <div className="relative flex-1"><Sparkles className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-ai-600" /><Input className="ps-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask the Knowledge Agent, e.g. “Who approves purchases over USD 1,000?”" /></div>
        <Button type="submit" className="bg-ai-600 hover:bg-ai-700" disabled={!q.trim()}>Ask</Button>
      </form>
      {asked && <div className="mt-3" key={asked}>
        <AgentRunner agent="Knowledge Agent" purpose={`Searching ${docs.length} published documents you can read for “${asked}”.`} steps={["Searching documents you can read", "Ranking the best matches", "Writing a cited answer"]} autoStart
          run={() => { const words = asked.toLowerCase().split(/\W+/).filter((w) => w.length > 3); return docs.filter((a) => a.status === "Published").map((a) => ({ a, score: words.filter((w) => `${a.title} ${a.summary} ${a.body ?? ""}`.toLowerCase().includes(w)).length })).filter((x) => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 3); }}
          render={(hits) => hits.length ? (
            <div className="space-y-2 text-[13.5px]"><p>{hits[0].a.summary}</p><p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">Sources</p><ul className="space-y-1">{hits.map((h, i) => <li key={h.a.id}>[{i + 1}] <Link to={`/knowledge/${h.a.id}`} className="text-brand-700 hover:underline">{h.a.title}</Link> <span className="text-muted">· {h.a.category} · updated {formatDate(h.a.updatedAt ?? DEMO_TODAY)}</span></li>)}</ul></div>
          ) : <p className="text-[13.5px]">I couldn’t find this in the published documents you can read. Drafts and restricted documents are not searched.</p>} />
      </div>}
      <p className="mt-2 text-[11.5px] text-muted">Searches only published documents your role can read. Safeguarding case records are never included.</p>
    </Card>
  );
}

export function KnowledgeBase() {
  const d = useData();
  const L = useLookup();
  const p = usePersona();
  const nav = useNavigate();
  const editor = access(p, "knowledge") === "full";
  const docs = d.kb.filter((a) => canRead(a, p));
  const create = () => { const id = newId("kb"); saveArticle({ id, title: "Untitled document", category: "Guide", ownerId: p.staffId ?? "s-rana", reviewDue: "2027-11-30", summary: "", body: "", status: "Draft", audience: "All staff" }, "Draft created"); nav(`/knowledge/${id}?edit=1`); };
  return (
    <Workspace area="knowledge" title="Knowledge base" description="Policies, procedures, strategy, templates, meeting records and guides. Drafts are visible to editors only; published documents are what staff and AI search read."
      actions={editor && <Button onClick={create}><Plus /> New document</Button>}>
      <KnowledgeSearch docs={docs} />
      <DataTable rows={docs} rowLink={(k) => `/knowledge/${k.id}`} search={(k) => `${k.title} ${k.summary}`}
        filters={[{ key: "c", label: "Category", options: CATS, get: (k) => k.category }, { key: "s", label: "Status", options: ["Published", "Draft"], get: (k) => k.status ?? "Published" }]}
        columns={[
          { key: "t", header: "Document", cell: (k) => <span><span className="block font-medium">{k.title}</span><span className="line-clamp-1 text-[12px] text-muted">{k.summary}</span></span> },
          { key: "c", header: "Category", cell: (k) => <Badge tone="outline">{k.category}</Badge> },
          { key: "s", header: "Status", cell: (k) => <StatusPill status={k.status ?? "Published"} /> },
          { key: "a", header: "Audience", cell: (k) => <span className="text-[12px] text-muted">{k.audience ?? "All staff"}</span>, hideOnMobile: true },
          { key: "o", header: "Owner", cell: (k) => <span className="text-muted">{L.person(k.ownerId)}</span>, hideOnMobile: true },
          { key: "u", header: "Updated", sort: (k) => k.updatedAt ?? "", cell: (k) => formatDate(k.updatedAt ?? DEMO_TODAY) },
        ]} />
      {!editor && <p className="text-[12px] text-subtle">You can read documents. Editing and publishing are done by document owners and leadership.</p>}
    </Workspace>
  );
}

export function Article() {
  const { id } = useParams();
  const d = useData();
  const L = useLookup();
  const p = usePersona();
  const k = d.kb.find((x) => x.id === id);
  const [edit, setEdit] = useState<KBArticle | null>(() => (k && new URLSearchParams(location.search).get("edit") ? k : null));
  const [note, setNote] = useState("");
  if (!k) return <Workspace area="knowledge" title="Document not found" crumbs={[{ label: "Knowledge", to: "/knowledge" }]}><EmptyState title="Unknown document" /></Workspace>;
  if (!canRead(k, p)) return <Workspace area="knowledge" title="Restricted document" crumbs={[{ label: "Knowledge", to: "/knowledge" }]}><EmptyState icon={<Lock />} title="You can’t open this document" body={`It is shared with ${k.audience}${k.status === "Draft" ? " and is still a draft" : ""}.`} /></Workspace>;
  const editor = access(p, "knowledge") === "full";
  const latest = Math.max(0, ...(k.versions ?? []).map((v) => v.version));
  return (
    <Workspace area="knowledge" hideSubnav title={edit ? "Editing document" : k.title} crumbs={[{ label: "Knowledge", to: "/knowledge" }, { label: k.title }]}
      meta={<><StatusPill status={k.status ?? "Published"} /><Badge tone="outline">{k.category}</Badge><Badge tone="outline">{k.audience ?? "All staff"}</Badge>{latest > 0 && <Badge tone="neutral">Version {latest}</Badge>}</>}
      description={`Owner ${L.person(k.ownerId)} · updated ${formatDate(k.updatedAt ?? DEMO_TODAY, { day: "numeric", month: "short", year: "numeric" })} · next review ${formatDate(k.reviewDue, { month: "short", year: "numeric" })}`}
      actions={editor && !edit && <><Button variant="secondary" onClick={() => setEdit(k)}><Pencil /> Edit</Button>{k.status === "Draft" && <Button onClick={() => publishArticle(k.id, note || "Published")}><Globe /> Publish</Button>}</>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {edit ? (
          <Card><CardBody className="space-y-3 pt-5">
            <Field label="Title"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Category"><select className={selectCls} value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value as KBArticle["category"] })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Audience" hint="Who can read it, including through AI search"><select className={selectCls} value={edit.audience ?? "All staff"} onChange={(e) => setEdit({ ...edit, audience: e.target.value as KBArticle["audience"] })}>{AUDIENCES.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Next review"><Input type="date" value={edit.reviewDue} onChange={(e) => setEdit({ ...edit, reviewDue: e.target.value })} /></Field>
            </div>
            <Field label="Summary"><Textarea rows={2} value={edit.summary} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} /></Field>
            <Field label="Content"><Textarea rows={14} value={edit.body ?? ""} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
            <Field label="Change note"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed (shown in the version history)" /></Field>
            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button>
              <Button disabled={!edit.title.trim()} onClick={() => { saveArticle(edit, note || "Edited"); setEdit(null); setNote(""); }}>{k.status === "Published" ? "Publish changes" : "Save draft"}</Button>
              {k.status === "Draft" && <Button variant="success" disabled={!edit.title.trim() || !edit.summary.trim()} onClick={() => { saveArticle(edit, note || "Edited"); publishArticle(k.id, note || "Published"); setEdit(null); }}><Globe /> Save and publish</Button>}
            </div>
          </CardBody></Card>
        ) : (
          <Card><CardBody className="max-w-3xl space-y-3 pt-5 text-[14px] leading-relaxed">
            <p className="text-[15px] font-medium">{k.summary || <span className="text-muted">No summary yet.</span>}</p>
            <div className="whitespace-pre-wrap">{k.body}</div>
          </CardBody></Card>
        )}
        <aside className="space-y-5">
          <Card><CardHeader icon={<History />} title="Version history" /><CardBody><ol className="space-y-2 text-[13px]">{[...(k.versions ?? [])].reverse().map((v, i) => <li key={i}><span className="font-medium">{v.version ? `Version ${v.version}` : "Draft"}</span> <span className="text-muted">· {formatDate(v.at)} · {L.person(v.by)}</span><p className="text-muted">{v.note}</p></li>)}</ol></CardBody></Card>
          <Card className="p-4 text-[12.5px] text-muted"><BookOpen className="mb-1 size-4" />{k.status === "Draft" ? "Drafts are visible to editors only and are not used by AI search." : `Published to: ${k.audience ?? "All staff"}. The Knowledge Agent can cite this document for readers in that audience.`}</Card>
        </aside>
      </div>
    </Workspace>
  );
}

export function Documents() {
  const d = useData();
  const L = useLookup();
  return (
    <Workspace area="knowledge" title="Documents" description="Platform-generated and linked documents. Access is inherited from the record each document belongs to.">
      <DataTable rows={d.documents} search={(x) => `${x.title} ${x.context}`} columns={[{ key: "t", header: "Document", cell: (x) => <span className="flex items-center gap-2"><BookOpen className="size-4 text-muted" /><span className="font-medium">{x.title}</span></span> }, { key: "ty", header: "Type", cell: (x) => <Badge tone="outline">{x.type}</Badge> }, { key: "c", header: "Context", cell: (x) => <span className="text-muted">{x.context}</span> }, { key: "a", header: "Access", cell: (x) => <span className="text-[12px] text-muted">{x.access}</span>, hideOnMobile: true }, { key: "o", header: "Owner", cell: (x) => L.person(x.ownerId), hideOnMobile: true }, { key: "u", header: "Updated", cell: (x) => formatDate(x.updatedAt) }]} />
    </Workspace>
  );
}

