"use client";

import { motion } from "framer-motion";
import { Copy, Download, Lock, Printer } from "lucide-react";
import type { BriefDoc } from "@/lib/brief";
import { copyText } from "@/lib/brief";
import { downloadText, slug } from "@/lib/export";
import type { QuestionPack as Pack, ScopeEntry } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";
import { useToast, ViewHeader } from "../ui/Toast";

type Q = { key: string; text: string; why: string; group: "priority" | "decision" | "clarify" | "scope"; priority?: string };
const GROUP: Record<Q["group"], string> = {
  priority: "Priority questions",
  decision: "Decisions we need from you",
  clarify: "Points to clarify",
  scope: "Scope questions",
};

/** Every unanswered question the project has, phrased for a client. Built from the live brief and analysis. */
export function collectQuestions(r: AnalysisResult, doc: BriefDoc, log: ScopeEntry[]): Q[] {
  const qs: Q[] = [];
  doc.sections.questions.filter((q) => q.text.trim()).forEach((q) => qs.push({ key: `q-${q.key}`, text: q.text, why: q.note ?? "", group: "priority", priority: q.priority }));
  const asked = new Set(qs.map((q) => q.text.toLowerCase()));
  doc.sections.missing.filter((m) => m.text.trim()).forEach((m) => {
    const t = `What have you decided about ${m.text.replace(/\.$/, "").toLowerCase()}?`;
    if (!asked.has(t.toLowerCase())) qs.push({ key: `m-${m.key}`, text: t, why: m.note ?? "", group: "decision" });
  });
  r.conflicts.filter((c) => !c.resolved_by).forEach((c) =>
    qs.push({ key: `c-${c.id}`, text: `Which is right: "${c.statement_a.quote}" or "${c.statement_b.quote}"?`, why: c.explanation, group: "clarify" }));
  doc.sections.unclear.filter((u) => u.text.trim()).forEach((u) => qs.push({ key: `u-${u.key}`, text: `Could you say more about "${u.text}"?`, why: u.note ?? "", group: "clarify" }));
  log.filter((e) => e.status === "pending" && (e.verdict === "scope_expanding" || e.verdict === "new")).forEach((e) =>
    qs.push({ key: `s-${e.key}`, text: `Should "${e.text}" be part of this project? It may affect: ${e.impact}`, why: e.reason, group: "scope" }));
  return qs;
}

export const emptyPack = (title: string): Pack => ({ intro: `Hi! To finalise the brief for "${title}", could you help us with the questions below?`, excluded: [], edits: {} });

/**
 * Client Question Pack: select, edit and send the open questions as a clean client-facing document.
 * Copy, download or print it; there is no public link, it never leaves this device on its own.
 */
export default function QuestionPack({ r, doc, log, pack, onPack }: { r: AnalysisResult; doc: BriefDoc; log: ScopeEntry[]; pack: Pack; onPack: (p: Pack) => void }) {
  const qs = collectQuestions(r, doc, log);
  const { toast, node } = useToast();
  const chosen = qs.filter((q) => !pack.excluded.includes(q.key));
  const text = (q: Q) => pack.edits[q.key] ?? q.text;
  const groups = (Object.keys(GROUP) as Q["group"][]).map((g) => ({ g, list: chosen.filter((q) => q.group === g) })).filter((x) => x.list.length);
  let n = 0;
  const md = [`# Questions about: ${doc.title}`, "", pack.intro, ...groups.map(({ g, list }) => `\n## ${GROUP[g]}\n${list.map((q) => `${++n}. ${text(q)}`).join("\n")}`), "\nThank you!"].join("\n");
  const toggle = (k: string) => onPack({ ...pack, excluded: pack.excluded.includes(k) ? pack.excluded.filter((x) => x !== k) : [...pack.excluded, k] });

  let counter = 0;
  return (
    <section className="relative mx-auto max-w-[1300px] px-4 pb-24 md:px-8">
      <div className="no-print">
        <ViewHeader eyebrow="Client Question Pack" title="Everything you still need to ask.">
          <button onClick={async () => toast((await copyText(md)) ? "Questions copied" : "Copy failed")} className="btn-primary flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold"><Copy size={15} aria-hidden /> Copy</button>
          <button onClick={() => downloadText(`${slug(doc.title)}-client-questions.md`, md)} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Download size={15} aria-hidden /> .md</button>
          <button onClick={() => downloadText(`${slug(doc.title)}-client-questions.txt`, md.replace(/^#+ /gm, ""), "text/plain")} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Download size={15} aria-hidden /> .txt</button>
          <button onClick={() => window.print()} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Printer size={15} aria-hidden /> Print / PDF</button>
        </ViewHeader>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-soft"><Lock size={13} aria-hidden /> Private to this device. Copy, download or print it to share; there is no public link.</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        <div className="no-print">
          <p className="font-label text-xs font-semibold uppercase tracking-[.16em] text-soft">Choose and edit · {chosen.length} of {qs.length} selected</p>
          {qs.length === 0 && <p className="mt-3 rounded-2xl bg-accent-soft p-5 text-soft">No open questions: the analysis found nothing left to ask.</p>}
          <ul className="mt-3 space-y-2.5">
            {qs.map((q) => {
              const on = !pack.excluded.includes(q.key);
              return (
                <li key={q.key} className={`glass rounded-2xl p-4 transition-opacity ${on ? "" : "opacity-50"}`}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" checked={on} onChange={() => toggle(q.key)} aria-label={`Include: ${text(q)}`} className="mt-1.5 h-4 w-4 accent-[var(--accent)]" />
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-[11px] font-semibold uppercase tracking-[.12em] text-faint">{GROUP[q.group]}{q.priority ? ` · ${q.priority}` : ""}</p>
                      <label htmlFor={`qp-${q.key}`} className="sr-only">Question text</label>
                      <textarea id={`qp-${q.key}`} rows={2} value={text(q)} onChange={(e) => onPack({ ...pack, edits: { ...pack.edits, [q.key]: e.target.value } })}
                        className="mt-1 w-full resize-none bg-transparent text-[15px] font-semibold leading-snug text-ink outline-none" />
                      {q.why && <p className="text-[13px] text-soft">{q.why}</p>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <motion.article initial={{ opacity: 0, y: 20, rotate: -0.4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} className="print-doc h-fit rounded-[6px] bg-[#fffdf9] px-8 py-10 text-[#29283d] shadow-[0_30px_80px_-30px_rgba(0,0,0,.45)] md:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand artwork, shown unaltered */}
          <img src="/brand/briefly-light.png" alt="BRIEFLY AI" style={{ height: 28, width: "auto" }} />
          <h2 className="font-display mt-8 text-[2.2rem] leading-tight">Questions about {doc.title}</h2>
          <label htmlFor="qp-intro" className="sr-only">Introduction</label>
          <textarea id="qp-intro" rows={2} value={pack.intro} onChange={(e) => onPack({ ...pack, intro: e.target.value })}
            className="no-print-border mt-4 w-full resize-none rounded-md bg-transparent text-[17px] leading-relaxed text-[#29283d]/80 outline-none hover:bg-[#29283d]/5 focus:bg-[#29283d]/5" />
          {groups.map(({ g, list }) => (
            <div key={g} className="mt-7">
              <h3 className="font-display border-b border-[#29283d]/15 pb-1.5 text-xl">{GROUP[g]}</h3>
              <ol className="mt-3 space-y-2.5">
                {list.map((q) => <li key={q.key} className="flex gap-3 text-[16px] leading-snug"><span className="font-label font-bold text-[#6e66a8]">{++counter}.</span>{text(q)}</li>)}
              </ol>
            </div>
          ))}
          <p className="mt-10 text-[15px]">Thank you!</p>
        </motion.article>
      </div>
      {node}
    </section>
  );
}
