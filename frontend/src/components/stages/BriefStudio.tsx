"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Plus, RotateCcw, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BriefDoc, BriefItem, briefToMarkdown, buildBrief, copyText, newKey, Provenance, SECTION_META, SectionKey, sectionToMarkdown } from "@/lib/brief";
import type { AnalysisResult } from "@/lib/types";

const ORDER: SectionKey[] = ["confirmed", "unclear", "missing", "conflicts", "risks", "dependencies", "deliverables", "questions", "nextSteps"];
const PROV: Record<Provenance, { label: string; cls: string }> = {
  user: { label: "Your words", cls: "bg-[color-mix(in_srgb,var(--st-confirmed)_22%,transparent)] text-ink" },
  ai: { label: "AI suggestion", cls: "bg-accent-soft text-ink" },
  kb: { label: "Knowledge base", cls: "bg-[color-mix(in_srgb,var(--powder)_70%,transparent)] text-[#29283d]" },
};
const ACCENT: Partial<Record<SectionKey, string>> = {
  confirmed: "var(--st-confirmed)", unclear: "var(--st-unclear)", missing: "var(--st-missing)", conflicts: "var(--st-conflicts)",
  risks: "var(--st-risks)", dependencies: "var(--st-dependencies)",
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
  result, doc, onChange, onReanalyse, onEarn,
}: { result: AnalysisResult; doc: BriefDoc; onChange: (d: BriefDoc) => void; onReanalyse: () => void; onEarn: () => void }) {
  const [toast, setToast] = useState<string | null>(null);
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
  const copySection = async (k: SectionKey) => {
    const ok = await copyText(sectionToMarkdown(doc, k));
    setToast(ok ? `${SECTION_META[k].title} copied` : "Copy failed.");
  };
  const deliverables = doc.sections.deliverables;
  const doneCount = deliverables.filter((d) => d.done).length;

  return (
    <section className="relative mx-auto max-w-4xl px-4 pb-32 pt-2 md:px-6">
      <div className="sticky top-3 z-30 mb-6 flex flex-wrap items-center justify-between gap-2 rounded-full glass px-3 py-2">
        <p className="pl-2 text-sm font-semibold text-soft">Smart Brief Studio <span className="font-normal text-faint">Edits save automatically</span></p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => { onChange(buildBrief(result)); setToast("Restored the generated brief"); }} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-soft hover:bg-accent-soft hover:text-ink">
            <RotateCcw size={15} aria-hidden /> Restore generated
          </button>
          <button onClick={() => setConfirmRerun(true)} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-soft hover:bg-accent-soft hover:text-ink">
            <Wand2 size={15} aria-hidden /> Reanalyse
          </button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={copyAll} className="flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">
            <Copy size={15} aria-hidden /> Copy brief
          </motion.button>
        </div>
      </div>

      <motion.article initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="rounded-[32px] border border-line bg-surface-strong px-6 py-10 shadow-[var(--shadow)] backdrop-blur-xl md:px-14 md:py-14">
        <header>
          <p className="text-sm text-faint">Project brief, clarity score {result.clarity.score}</p>
          <AutoText label="Brief title" value={doc.title} onChange={(v) => edit({ ...doc, title: v }, "title")} className="font-display mt-2 text-[clamp(2rem,4.5vw,3.2rem)] font-light leading-tight text-ink" />
          <div className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="font-display text-xl text-ink">Project overview</h2>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${PROV.ai.cls}`}>AI summary</span>
            </div>
            <AutoText label="Project overview" value={doc.overview} onChange={(v) => edit({ ...doc, overview: v }, "overview")} className="text-[1.05rem] leading-relaxed text-soft" />
          </div>
        </header>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="font-display text-xl text-ink">Original request</h2>
            <p className="mt-1 text-xs text-faint">Preserved exactly as you wrote it.</p>
            <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-soft">
              {result.sentences.map((s) => (
                <p key={s.id}><span className="mr-2 text-xs font-bold text-accent">{s.id}</span>{s.text}</p>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-display text-xl text-ink">Your answers</h2>
            <p className="mt-1 text-xs text-faint">Your explicit choices count as evidence.</p>
            <dl className="mt-3 space-y-2.5 text-sm">
              {result.answers.map((a) => (
                <div key={a.id}><dt className="text-soft"><span className="mr-2 text-xs font-bold text-accent">{a.id}</span>{a.question}</dt><dd className="font-semibold text-ink">{a.text}</dd></div>
              ))}
            </dl>
          </div>
        </div>

        {ORDER.map((k) => {
          const items = doc.sections[k];
          return (
            <section key={k} className="mt-12" aria-labelledby={`sec-${k}`}>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                <div>
                  <h2 id={`sec-${k}`} className="font-display flex items-center gap-2.5 text-2xl font-light text-ink">
                    {ACCENT[k] && <span className="h-2.5 w-2.5 rounded-full" style={{ background: ACCENT[k] }} aria-hidden />}
                    {SECTION_META[k].title}
                    <span className="text-base text-faint">{k === "deliverables" ? `${doneCount}/${items.length}` : items.length}</span>
                  </h2>
                  <p className="mt-1 text-sm text-soft">{SECTION_META[k].blurb}</p>
                </div>
                <div className="flex gap-1">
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
              <ul className="mt-2">
                <AnimatePresence initial={false}>
                  {items.length === 0 && <li className="py-3 text-sm italic text-faint">None identified. Use Add to write your own.</li>}
                  {items.map((it) => (
                    <motion.li key={it.key} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="group border-b border-line/60 py-3.5 last:border-0">
                      <div className="flex items-start gap-3">
                        {k === "deliverables" && (
                          <button
                            role="checkbox"
                            aria-checked={!!it.done}
                            aria-label={`Mark "${it.text}" ${it.done ? "not done" : "done"}`}
                            onClick={() => patch(k, it.key, { done: !it.done })}
                            className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${it.done ? "border-[var(--st-confirmed)] bg-[var(--st-confirmed)] text-white" : "border-[var(--periwinkle)]"}`}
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
                          <AutoText label={`${SECTION_META[k].title} item`} value={it.text} onChange={(v) => patch(k, it.key, { text: v })} placeholder="Write an item" className={`font-semibold text-ink ${it.done ? "line-through opacity-60" : ""}`} />
                          {it.note !== undefined && k !== "deliverables" && (
                            <AutoText label="Details" value={it.note} onChange={(v) => patch(k, it.key, { note: v })} className="mt-0.5 text-sm leading-relaxed text-soft" />
                          )}
                          {it.evidence?.filter((e) => e.verified).map((e, i) => (
                            <p key={i} className="mt-1.5 text-sm text-soft">
                              <span className="mr-1.5 rounded bg-[var(--peach)]/60 px-1 text-xs font-bold text-[#29283d]">{e.unit_id}</span>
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
          <motion.div role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--cloud)] shadow-lg [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">
            {toast}
          </motion.div>
        )}
        {confirmRerun && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(22,21,43,.35)] p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="alertdialog" aria-modal="true" aria-labelledby="rerun-title" initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="glass w-full max-w-md rounded-[24px] bg-surface-strong p-7">
              <h2 id="rerun-title" className="font-display text-2xl font-light text-ink">Run the analysis again?</h2>
              <p className="mt-2 text-soft">The six agents will re-read your request and answers. Your edits to this brief will be replaced by the new result.</p>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => setConfirmRerun(false)} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">Keep my edits</button>
                <button onClick={() => { setConfirmRerun(false); onReanalyse(); }} className="rounded-full bg-[var(--ink)] px-5 py-2.5 font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">Reanalyse</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
