"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Download, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError, buildDeliverables } from "@/lib/api";
import { BriefDoc, BriefItem, copyText, newKey } from "@/lib/brief";
import { burstFrom } from "@/lib/burst";
import { csvCell, downloadText, slug } from "@/lib/export";
import type { AnalysisResult } from "@/lib/types";
import { useToast, ViewHeader } from "../ui/Toast";

const PHASES = ["Plan", "Design", "Build", "Test", "Launch"] as const;
const PRI = ["High", "Medium", "Low"] as const;
const PRI_COLOR: Record<string, string> = { High: "var(--st-missing)", Medium: "var(--st-unclear)", Low: "var(--st-dependencies)" };

/**
 * Smart Deliverable Builder. The Deliverable Builder agent turns confirmed requirements into
 * deliverables (each must cite at least one confirmed requirement). Everything stays editable and
 * lives in the brief's deliverables checklist, so the Brief Studio shows the same list.
 */
export default function DeliverableBuilder({ r, doc, request, onChange }: { r: AnalysisResult; doc: BriefDoc; request: string; onChange: (d: BriefDoc) => void }) {
  const items = doc.sections.deliverables;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const { toast, node } = useToast();
  const done = items.filter((i) => i.done).length;

  const set = (next: BriefItem[]) => onChange({ ...doc, sections: { ...doc.sections, deliverables: next }, edited: { ...doc.edited, deliverables: true } });
  const patch = (key: string, p: Partial<BriefItem>) => set(items.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const built = await buildDeliverables(request, r.confirmed.map((c) => ({ id: c.id, statement: c.statement })));
      const have = new Set(items.map((i) => i.text.trim().toLowerCase()));
      const fresh: BriefItem[] = built.filter((b) => !have.has(b.title.toLowerCase())).map((b) => ({
        key: newKey(), text: b.title, provenance: "ai", done: false, priority: b.priority, phase: b.phase, reqs: b.requirement_ids,
      }));
      set([...items, ...fresh]);
      toast(fresh.length ? `${fresh.length} deliverable${fresh.length === 1 ? "" : "s"} added` : "No new deliverables: everything is already listed");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the Deliverable Builder.");
    } finally {
      setBusy(false);
    }
  };

  const md = () => [`# Deliverables: ${doc.title}`, ...PHASES.map((ph) => {
    const list = items.filter((i) => (i.phase ?? "Unphased") === ph);
    return list.length ? `\n## ${ph}\n${list.map((i) => `- [${i.done ? "x" : " "}] ${i.text}${i.priority ? ` (${i.priority})` : ""}${i.note ? ` - ${i.note}` : ""}`).join("\n")}` : "";
  }), (() => { const u = items.filter((i) => !i.phase || !PHASES.includes(i.phase as typeof PHASES[number])); return u.length ? `\n## Unphased\n${u.map((i) => `- [${i.done ? "x" : " "}] ${i.text}`).join("\n")}` : ""; })()].join("");
  const csv = () => ["Deliverable,Phase,Priority,Done,Requirements,Notes", ...items.map((i) => [i.text, i.phase ?? "", i.priority ?? "", i.done ? "yes" : "no", (i.reqs ?? (i.ref ? [i.ref] : [])).join(" "), i.note ?? ""].map(csvCell).join(","))].join("\n");
  const reqName = (id: string) => r.confirmed.find((c) => c.id === id)?.statement ?? id;
  const columns = [...PHASES, "Unphased"] as const;

  return (
    <section className="relative mx-auto max-w-[1400px] px-4 pb-24 md:px-8">
      <ViewHeader eyebrow="Smart Deliverable Builder" title="From requirements to things you can hand over.">
        <button onClick={generate} disabled={busy || r.confirmed.length === 0} className="btn-primary flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold">
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Sparkles size={15} aria-hidden />} {busy ? "Building…" : "Generate from confirmed requirements"}
        </button>
        <button onClick={async () => toast((await copyText(md())) ? "Checklist copied" : "Copy failed")} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Copy size={15} aria-hidden /> Copy</button>
        <button onClick={() => downloadText(`${slug(doc.title)}-deliverables.md`, md())} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Download size={15} aria-hidden /> .md</button>
        <button onClick={() => downloadText(`${slug(doc.title)}-deliverables.csv`, csv(), "text/csv")} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Download size={15} aria-hidden /> .csv</button>
      </ViewHeader>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="h-2.5 w-56 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-[var(--accent)]" animate={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></div>
        <span className="font-label text-sm text-soft">{done} of {items.length} complete</span>
        {r.confirmed.length === 0 && <span className="text-sm text-[var(--st-missing)]">No confirmed requirements yet, so there is nothing to generate from.</span>}
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-4 py-2.5 text-sm text-ink">{error}</p>}

      <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; set([...items, { key: newKey(), text: draft.trim(), provenance: "user", done: false, priority: "Medium", phase: "Build" }]); setDraft(""); }}
        className="mt-5 flex max-w-lg gap-2">
        <label htmlFor="del-new" className="sr-only">New deliverable</label>
        <input id="del-new" value={draft} maxLength={160} onChange={(e) => setDraft(e.target.value)} placeholder="Add your own deliverable" className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none focus:border-[var(--accent)]" />
        <button disabled={!draft.trim()} className="btn-primary flex items-center gap-1 rounded-full px-4 text-sm font-bold"><Plus size={15} aria-hidden /> Add</button>
      </form>

      <div className="mt-6 flex gap-4 overflow-x-auto pb-4 xl:grid xl:grid-flow-col xl:auto-cols-fr xl:overflow-visible">
        {columns.map((ph) => {
          const list = items.filter((i) => (ph === "Unphased" ? !i.phase || !PHASES.includes(i.phase as typeof PHASES[number]) : i.phase === ph));
          if (ph === "Unphased" && list.length === 0) return null;
          return (
            <div key={ph} className="w-[270px] shrink-0 xl:w-auto">
              <p className="mb-2 flex items-center justify-between px-1"><span className="font-display text-2xl text-ink">{ph}</span><span className="font-label text-sm text-faint">{list.filter((i) => i.done).length}/{list.length}</span></p>
              <ul className="space-y-3">
                <AnimatePresence initial={false}>
                  {list.length === 0 && <li className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-faint">Nothing in {ph.toLowerCase()} yet.</li>}
                  {list.map((it) => (
                    <motion.li key={it.key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className={`glass group rounded-[20px] p-4 ${it.done ? "opacity-70" : ""}`}>
                      <div className="flex items-start gap-3">
                        <motion.button whileTap={{ scale: 0.85 }} role="checkbox" aria-checked={!!it.done} aria-label={`Mark "${it.text}" ${it.done ? "not complete" : "complete"}`}
                          onClick={(e) => { if (!it.done) burstFrom(e.currentTarget, 12); patch(it.key, { done: !it.done }); }}
                          className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 ${it.done ? "border-[var(--st-confirmed)] bg-[var(--st-confirmed)] text-white" : "border-[var(--accent)]"}`}>
                          {it.done && <Check size={14} strokeWidth={3} />}
                        </motion.button>
                        <div className="min-w-0 flex-1">
                          <label htmlFor={`d-${it.key}`} className="sr-only">Deliverable</label>
                          <textarea id={`d-${it.key}`} rows={2} value={it.text} onChange={(e) => patch(it.key, { text: e.target.value })} className={`w-full resize-none bg-transparent text-[15px] font-semibold leading-snug text-ink outline-none ${it.done ? "line-through" : ""}`} />
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <select aria-label="Phase" value={it.phase ?? ""} onChange={(e) => patch(it.key, { phase: e.target.value || undefined })} className="rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-semibold text-ink">
                              <option value="">Unphased</option>{PHASES.map((p) => <option key={p}>{p}</option>)}
                            </select>
                            {PRI.map((p) => (
                              <button key={p} onClick={() => patch(it.key, { priority: it.priority === p ? undefined : p })} aria-pressed={it.priority === p}
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${it.priority === p ? "text-[#29283d]" : "border border-line text-soft"}`} style={it.priority === p ? { background: PRI_COLOR[p] } : undefined}>{p}</button>
                            ))}
                          </div>
                          {(it.reqs?.length || it.ref) ? (
                            <p className="mt-2 text-[12px] leading-snug text-faint">{it.reqs?.length ? `Delivers: ${it.reqs.map(reqName).join("; ")}` : `Waits on decision ${it.ref}`}</p>
                          ) : null}
                          <label htmlFor={`n-${it.key}`} className="sr-only">Notes</label>
                          <textarea id={`n-${it.key}`} rows={1} value={it.note ?? ""} maxLength={400} onChange={(e) => patch(it.key, { note: e.target.value })} placeholder="Add a note"
                            className="mt-2 w-full resize-none rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-sm text-soft outline-none hover:border-line focus:border-[var(--accent)] focus:bg-surface" />
                        </div>
                        <button onClick={() => set(items.filter((x) => x.key !== it.key))} aria-label={`Remove "${it.text}"`} className="text-faint opacity-0 transition-opacity hover:text-[var(--st-missing)] focus:opacity-100 group-hover:opacity-100"><Trash2 size={15} /></button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          );
        })}
      </div>
      {node}
    </section>
  );
}
