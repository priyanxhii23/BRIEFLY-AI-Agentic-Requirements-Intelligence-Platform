"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, FileDown, Loader2, Plus, RotateCcw, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BriefDoc, BriefItem, briefToMarkdown, buildBrief, copyText, newKey, Provenance, SECTION_META, SectionKey, sectionToMarkdown } from "@/lib/brief";
import { burstFrom } from "@/lib/burst";
import type { AnalysisResult } from "@/lib/types";
import Logo from "../brand/Logo";
import Brie from "../world/Brie";

const ORDER: SectionKey[] = ["confirmed", "unclear", "missing", "conflicts", "risks", "dependencies", "deliverables", "questions", "nextSteps"];
const PROV: Record<Provenance, { label: string; cls: string }> = {
  user: { label: "Your words", cls: "bg-[color-mix(in_srgb,var(--st-confirmed)_22%,transparent)] text-ink" },
  ai: { label: "AI suggestion", cls: "bg-accent-soft text-ink" },
  kb: { label: "Knowledge base", cls: "bg-[color-mix(in_srgb,var(--st-dependencies)_22%,transparent)] text-ink" },
};
const ACCENT: Partial<Record<SectionKey, string>> = {
  confirmed: "var(--st-confirmed)", unclear: "var(--st-unclear)", missing: "var(--st-missing)", conflicts: "var(--st-conflicts)",
  risks: "var(--st-risks)", dependencies: "var(--st-dependencies)",
};

/** Each chapter of the brief has its own layout, so the document reads like an editorial, not a form. */
const LAYOUT: Record<SectionKey, { list: string; item: string; chapter: string }> = {
  confirmed: { list: "grid gap-3 md:grid-cols-2", item: "rounded-2xl border border-line bg-[color-mix(in_srgb,var(--st-confirmed)_7%,var(--surface-strong))] p-4", chapter: "01" },
  unclear: { list: "grid gap-4 sm:grid-cols-2", item: "rounded-md bg-[color-mix(in_srgb,var(--st-unclear)_16%,var(--surface-strong))] p-4 shadow-[0_10px_24px_-14px_rgba(0,0,0,.35)] odd:-rotate-[0.6deg] even:rotate-[0.6deg]", chapter: "02" },
  missing: { list: "grid gap-3 md:grid-cols-2", item: "rounded-2xl border-2 border-dashed border-[color-mix(in_srgb,var(--st-missing)_55%,transparent)] p-4", chapter: "03" },
  conflicts: { list: "space-y-3", item: "rounded-2xl border-l-4 border-[var(--st-conflicts)] bg-surface p-4", chapter: "04" },
  risks: { list: "space-y-2", item: "rounded-2xl bg-[color-mix(in_srgb,var(--st-risks)_9%,transparent)] p-4", chapter: "05" },
  dependencies: { list: "space-y-2", item: "rounded-full border border-line bg-surface px-5 py-3", chapter: "06" },
  deliverables: { list: "divide-y divide-line/70", item: "py-3", chapter: "07" },
  questions: { list: "space-y-2 [counter-reset:q]", item: "rounded-2xl bg-surface p-4 [counter-increment:q]", chapter: "08" },
  nextSteps: { list: "relative ml-3 space-y-4 border-l-2 border-dashed border-line pl-6", item: "relative before:absolute before:-left-[33px] before:top-2 before:h-3 before:w-3 before:rounded-full before:bg-[var(--accent)]", chapter: "09" },
};

function AutoText({ value, onChange, className, label, placeholder }: { value: string; onChange: (v: string) => void; className?: string; label: string; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
  }, [value]);
  return (
    <textarea
      ref={ref}
      aria-label={label}
      value={value}
      rows={1}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`block w-full resize-none rounded-lg bg-transparent px-1 -mx-1 outline-none transition-colors hover:bg-accent-soft/30 focus:bg-accent-soft/40 ${className ?? ""}`}
    />
  );
}

export default function BriefStudio({
  result, doc, onChange, onReanalyse, onEarn, onCheckScope,
}: { result: AnalysisResult; doc: BriefDoc; onChange: (d: BriefDoc) => void; onReanalyse: () => void; onEarn: () => void; onCheckScope: (text: string) => void }) {
  const [toast, setToast] = useState<string | null>(null);
  // Progressive disclosure: explanations are tucked away until a section is expanded.
  const [openSec, setOpenSec] = useState<Set<SectionKey>>(() => new Set());
  const toggleSec = (k: SectionKey) => setOpenSec((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const [confirmRerun, setConfirmRerun] = useState(false);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const edit = (next: BriefDoc, section: SectionKey | "overview" | "title") => {
    onChange({ ...next, edited: { ...next.edited, [section]: true } });
    onEarn();
  };
  const setItems = (k: SectionKey, items: BriefItem[]) => edit({ ...doc, sections: { ...doc.sections, [k]: items } }, k);
  const patch = (k: SectionKey, key: string, p: Partial<BriefItem>) => setItems(k, doc.sections[k].map((it) => (it.key === key ? { ...it, ...p } : it)));

  const copyAll = async () => {
    const ok = await copyText(briefToMarkdown(doc, result));
    setToast(ok ? "Brief copied as Markdown" : "Copy failed. Select the text and copy it manually.");
    if (ok) onEarn();
  };
  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadBriefPdf } = await import("@/lib/pdf");
      const name = await downloadBriefPdf(doc, result);
      setToast(`Downloaded ${name}`);
      onEarn();
    } catch {
      setToast("The PDF could not be created. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  };
  const copySection = async (k: SectionKey) => {
    const ok = await copyText(sectionToMarkdown(doc, k));
    setToast(ok ? `${SECTION_META[k].title} copied` : "Copy failed.");
  };
  const deliverables = doc.sections.deliverables;
  const doneCount = deliverables.filter((d) => d.done).length;

  return (
    <section className="relative mx-auto max-w-5xl px-4 pb-24 pt-2 md:px-6">
      <div className="sticky top-3 z-30 mb-6 flex flex-wrap items-center justify-between gap-2 rounded-full glass px-3 py-2">
        <p className="flex items-center gap-2 pl-2 text-sm font-semibold text-ink">Brief Studio <span className="hidden font-normal text-faint sm:inline">Edits save automatically</span></p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => { onChange(buildBrief(result)); setToast("Restored the generated brief"); }} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-soft transition-colors hover:bg-accent-soft hover:text-ink">
            <RotateCcw size={15} aria-hidden /> Restore generated
          </button>
          <button onClick={() => setConfirmRerun(true)} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-soft transition-colors hover:bg-accent-soft hover:text-ink">
            <Wand2 size={15} aria-hidden /> Reanalyse
          </button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={(e) => { burstFrom(e.currentTarget, 14); copyAll(); }} className="glass flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-ink">
            <Copy size={15} aria-hidden /> Copy brief
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} disabled={pdfBusy} onClick={downloadPdf} className="btn-primary flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold">
            {pdfBusy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <FileDown size={15} aria-hidden />} {pdfBusy ? "Preparing PDF…" : "Download PDF"}
          </motion.button>
        </div>
      </div>

      <nav aria-label="Brief chapters" className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {ORDER.map((k) => (
          <a key={k} href={`#sec-${k}`} className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-soft transition-colors hover:bg-accent-soft hover:text-ink">
            <span className="mr-1 text-faint">{LAYOUT[k].chapter}</span>{SECTION_META[k].title}
          </a>
        ))}
      </nav>

      <motion.article initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[32px] border border-line bg-surface-strong px-6 py-10 shadow-[var(--shadow)] backdrop-blur-xl md:px-14 md:py-14">
        <header className="relative">
          <div className="flex items-start justify-between gap-4">
            <Logo height={30} />
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-ink">Clarity {result.clarity.score}</span>
              <Brie mood={doneCount === deliverables.length && deliverables.length > 0 ? "cheer" : "write"} size={54} className="hidden sm:block" />
            </div>
          </div>
          <p className="mt-8 text-xs font-extrabold tracking-[.18em] text-accent">PROJECT BRIEF</p>
          <AutoText label="Brief title" value={doc.title} onChange={(v) => edit({ ...doc, title: v }, "title")} className="font-display mt-2 text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.98] tracking-tight text-ink" />
          <div className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="font-display text-2xl text-ink">Project overview</h2>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${PROV.ai.cls}`}>AI summary</span>
            </div>
            <AutoText label="Project overview" value={doc.overview} onChange={(v) => edit({ ...doc, overview: v }, "overview")} className="text-[1.25rem] leading-relaxed text-soft first-letter:font-display first-letter:float-left first-letter:mr-2 first-letter:text-6xl first-letter:leading-[.8] first-letter:text-accent" />
          </div>
        </header>

        <div className="mt-10 grid gap-6 rounded-[24px] bg-[color-mix(in_srgb,var(--accent)_6%,transparent)] p-5 md:grid-cols-2 md:p-7">
          <div>
            <h2 className="font-display text-2xl text-ink">Original request</h2>
            <p className="mt-1 text-xs text-faint">Preserved exactly as you wrote it.</p>
            <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-soft">
              {result.sentences.map((s) => (
                <p key={s.id}><span className="mr-2 text-xs font-bold text-accent">{s.id}</span>{s.text}</p>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-display text-2xl text-ink">Clarification questions and answers</h2>
            <p className="mt-1 text-xs text-faint">Your explicit choices count as evidence.</p>
            <dl className="mt-3 space-y-3 text-[15px]">
              {result.answers.map((a) => (
                <div key={a.id}><dt className="text-soft"><span className="mr-2 text-xs font-bold text-accent">{a.id}</span>{a.question}</dt><dd className="font-semibold text-ink">{a.text}</dd></div>
              ))}
            </dl>
          </div>
        </div>

        {ORDER.map((k) => {
          const items = doc.sections[k];
          return (
            <section key={k} className="mt-16" aria-labelledby={`sec-${k}`}>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                <div>
                  <p className="text-xs font-extrabold tracking-[.18em] text-faint">CHAPTER {LAYOUT[k].chapter}</p>
                  <h2 id={`sec-${k}`} className="font-display flex scroll-mt-28 items-center gap-2.5 text-[2rem] leading-tight text-ink">
                    {ACCENT[k] && <span className="h-2.5 w-2.5 rounded-full" style={{ background: ACCENT[k] }} aria-hidden />}
                    {SECTION_META[k].title}
                    <span className="text-base text-faint">{k === "deliverables" ? `${doneCount}/${items.length}` : items.length}</span>
                  </h2>
                  <p className="mt-1 text-[15px] text-soft">{SECTION_META[k].blurb}</p>
                </div>
                <div className="flex gap-1">
                  {items.some((it) => it.note || (it.evidence?.length && k !== "confirmed")) && k !== "deliverables" && (
                    <button onClick={() => toggleSec(k)} aria-expanded={openSec.has(k)} className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-soft hover:bg-accent-soft hover:text-ink">
                      {openSec.has(k) ? "Hide details" : "Show details"}
                    </button>
                  )}
                  <button onClick={() => copySection(k)} className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-soft hover:bg-accent-soft hover:text-ink" aria-label={`Copy ${SECTION_META[k].title}`}><Copy size={13} aria-hidden /> Copy</button>
                  <button
                    onClick={() => setItems(k, [...items, { key: newKey(), text: "", provenance: "user", done: false, priority: k === "questions" ? "P2" : undefined }])}
                    className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-soft hover:bg-accent-soft hover:text-ink"
                    aria-label={`Add to ${SECTION_META[k].title}`}
                  ><Plus size={13} aria-hidden /> Add</button>
                </div>
              </div>
              {k === "deliverables" && items.length > 0 && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                  <motion.div className="h-full rounded-full bg-[var(--st-confirmed)]" animate={{ width: `${(doneCount / items.length) * 100}%` }} />
                </div>
              )}
              <ul className={`mt-4 ${LAYOUT[k].list}`}>
                <AnimatePresence initial={false}>
                  {items.length === 0 && <li className="col-span-full rounded-2xl bg-accent-soft/50 px-4 py-3 text-sm italic text-soft">None identified. Use Add to write your own.</li>}
                  {items.map((it) => (
                    <motion.li key={it.key} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={`group ${LAYOUT[k].item}`}>
                      <div className="flex items-start gap-3">
                        {k === "deliverables" && (
                          <button
                            role="checkbox"
                            aria-checked={!!it.done}
                            aria-label={`Mark "${it.text}" ${it.done ? "not done" : "done"}`}
                            onClick={() => patch(k, it.key, { done: !it.done })}
                            className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${it.done ? "border-[var(--st-confirmed)] bg-[var(--st-confirmed)] text-white" : "border-[var(--accent)]"}`}
                          >
                            {it.done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={13} strokeWidth={3} /></motion.span>}
                          </button>
                        )}
                        {k === "questions" && (
                          <select aria-label="Priority" value={it.priority ?? "P2"} onChange={(e) => patch(k, it.key, { priority: e.target.value })}
                            className="mt-0.5 shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-bold text-ink">
                            <option>P1</option><option>P2</option><option>P3</option>
                          </select>
                        )}
                        <div className="min-w-0 flex-1">
                          <AutoText label={`${SECTION_META[k].title} item`} value={it.text} onChange={(v) => patch(k, it.key, { text: v })} placeholder="Write an item" className={`text-[17px] font-semibold leading-snug text-ink ${it.done ? "line-through opacity-60" : ""}`} />
                          {it.note !== undefined && k !== "deliverables" && openSec.has(k) && (
                            <AutoText label="Details" value={it.note} onChange={(v) => patch(k, it.key, { note: v })} className="mt-1 text-[15px] leading-relaxed text-soft" />
                          )}
                          {k === "confirmed" && !it.ref && it.text.trim().length > 2 && (
                            <button onClick={() => onCheckScope(it.text)} className="mt-1 text-xs font-semibold text-accent hover:underline">Check this addition with Scope Guard</button>
                          )}
                          {(k === "confirmed" || openSec.has(k)) && it.evidence?.filter((e) => e.verified).map((e, i) => (
                            <p key={i} className="mt-1.5 text-[15px] text-soft">
                              <span className="mr-1.5 rounded bg-[color-mix(in_srgb,var(--prop-1)_70%,transparent)] px-1 text-xs font-bold text-[#29283d]">{e.unit_id}</span>
                              &ldquo;{e.quote}&rdquo;
                            </p>
                          ))}
                        </div>
                        <span className={`mt-0.5 hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline ${PROV[it.provenance].cls}`}>
                          {it.provenance === "user" && !it.ref && !it.evidence ? "Added by you" : PROV[it.provenance].label}
                        </span>
                        <button onClick={() => setItems(k, items.filter((x) => x.key !== it.key))} aria-label="Remove item" className="mt-0.5 rounded-full p-1 text-faint opacity-0 transition-opacity hover:text-[var(--st-missing)] focus:opacity-100 group-hover:opacity-100">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          );
        })}

        <footer className="mt-14 flex items-start gap-3 rounded-2xl bg-accent-soft/40 p-5 text-sm text-soft">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <p>
            Only lines marked <strong className="text-ink">Your words</strong> are confirmed by your request or answers. AI and knowledge-base suggestions are there to help you ask better questions, not to decide for you.
            {result.knowledge_used.length > 0 && ` ${result.knowledge_used.length} knowledge-base checklist items were consulted.`}
          </p>
        </footer>
      </motion.article>

      <AnimatePresence>
        {toast && (
          <motion.div role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="btn-primary fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold">
            {toast}
          </motion.div>
        )}
        {confirmRerun && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(22,10,20,.4)] p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="alertdialog" aria-modal="true" aria-labelledby="rerun-title" initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="glass w-full max-w-md rounded-[24px] bg-surface-strong p-7">
              <h2 id="rerun-title" className="font-display text-2xl font-light text-ink">Run the analysis again?</h2>
              <p className="mt-2 text-soft">The six agents will re-read your request and answers. Your edits to this brief will be replaced by the new result.</p>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => setConfirmRerun(false)} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">Keep my edits</button>
                <button onClick={() => { setConfirmRerun(false); onReanalyse(); }} className="btn-primary rounded-full px-5 py-2.5 font-bold">Reanalyse</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
