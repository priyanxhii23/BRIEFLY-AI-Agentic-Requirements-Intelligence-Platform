"use client";

import { motion } from "framer-motion";
import { Copy, Download, Printer } from "lucide-react";
import { BriefDoc, copyText } from "@/lib/brief";
import { downloadText, slug } from "@/lib/export";
import type { AnalysisResult } from "@/lib/types";
import { useToast, ViewHeader } from "../ui/Toast";

const SEV = ["high", "medium", "low"];

/** Project Snapshot: a one-glance summary for a stakeholder, built from the current brief and analysis. */
export function snapshotData(r: AnalysisResult, doc: BriefDoc) {
  const S = doc.sections;
  const reqs = S.confirmed.filter((i) => i.text.trim()).map((i) => i.text);
  const open = [...S.missing.map((i) => i.text), ...r.conflicts.filter((c) => !c.resolved_by).map((c) => c.summary)].filter(Boolean);
  const risks = [...r.risks].sort((a, b) => SEV.indexOf(a.severity) - SEV.indexOf(b.severity)).map((k) => ({ t: k.title, s: k.severity }));
  const next = [
    ...S.questions.filter((q) => q.priority === "P1" && q.text.trim()).map((q) => `Ask: ${q.text}`),
    ...S.nextSteps.filter((n) => n.text.trim()).map((n) => n.text),
  ];
  return { objective: r.objective, reqs, open, risks, next };
}

function Block({ title, items, empty, accent, max }: { title: string; items: string[]; empty: string; accent: string; max: number }) {
  return (
    <div className="rounded-[22px] bg-[#29283d]/[.04] p-5">
      <p className="flex items-center gap-2 font-label text-[12px] font-bold uppercase tracking-[.14em] text-[#29283d]/60"><span className="h-2 w-2 rounded-full" style={{ background: accent }} />{title}</p>
      <ul className="mt-3 space-y-1.5">
        {items.slice(0, max).map((t, i) => <li key={i} className="text-[15px] leading-snug">{t}</li>)}
        {items.length === 0 && <li className="text-[15px] text-[#29283d]/50">{empty}</li>}
        {items.length > max && <li className="font-label text-[13px] text-[#29283d]/50">+{items.length - max} more in the brief</li>}
      </ul>
    </div>
  );
}

export default function Snapshot({ r, doc }: { r: AnalysisResult; doc: BriefDoc }) {
  const d = snapshotData(r, doc);
  const { toast, node } = useToast();
  const more = (n: number, max: number) => (n > max ? ` (+${n - max} more)` : "");
  const md = [
    `# ${doc.title}: project snapshot`,
    `**Objective:** ${d.objective}`,
    `**Clarity score:** ${r.clarity.score} (indicative requirement coverage)`,
    `\n## Main requirements\n${d.reqs.slice(0, 6).map((x) => `- ${x}`).join("\n") || "- None confirmed yet"}${more(d.reqs.length, 6)}`,
    `\n## Open decisions\n${d.open.slice(0, 5).map((x) => `- ${x}`).join("\n") || "- None"}${more(d.open.length, 5)}`,
    `\n## Key risks\n${d.risks.slice(0, 4).map((x) => `- ${x.t} (${x.s})`).join("\n") || "- None identified"}`,
    `\n## Next actions\n${d.next.slice(0, 5).map((x) => `- ${x}`).join("\n") || "- Share the brief for sign-off"}`,
  ].join("\n");

  return (
    <section className="relative mx-auto max-w-5xl px-4 pb-24 md:px-8">
      <div className="no-print">
        <ViewHeader eyebrow="Project Snapshot" title="The whole project at a glance.">
          <button onClick={async () => toast((await copyText(md)) ? "Snapshot copied" : "Copy failed")} className="btn-primary flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold"><Copy size={15} aria-hidden /> Copy</button>
          <button onClick={() => downloadText(`${slug(doc.title)}-snapshot.md`, md)} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Download size={15} aria-hidden /> .md</button>
          <button onClick={() => window.print()} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Printer size={15} aria-hidden /> Print / PDF</button>
        </ViewHeader>
      </div>
      {/* Paper-white card in both worlds, so it reads the same when printed or shared. */}
      <motion.article initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="print-doc mt-8 overflow-hidden rounded-[32px] bg-[#fffdf9] text-[#29283d] shadow-[0_30px_80px_-30px_rgba(0,0,0,.45)]">
        <div className="relative overflow-hidden px-8 pb-8 pt-9 md:px-12" style={{ background: "linear-gradient(120deg, #bfddf2, #d9cff2 55%, #ffc6ac)" }}>
          <div className="flex items-start justify-between gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- static brand artwork, shown unaltered */}
            <img src="/brand/briefly-light.png" alt="BRIEFLY AI" style={{ height: 30, width: "auto" }} />
            <div className="text-right">
              <p className="font-label text-5xl font-bold leading-none">{r.clarity.score}</p>
              <p className="font-label text-[11px] font-semibold uppercase tracking-[.14em] text-[#29283d]/70">clarity score</p>
            </div>
          </div>
          <h2 className="font-display mt-8 text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.02]">{doc.title}</h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[#29283d]/80"><span className="font-semibold text-[#29283d]">Objective: </span>{d.objective}</p>
        </div>
        <div className="grid gap-4 p-6 md:grid-cols-2 md:p-8">
          <Block title="Main requirements" items={d.reqs} empty="None confirmed yet" accent="#4f9a7f" max={6} />
          <Block title="Open decisions" items={d.open} empty="None" accent="#df7259" max={5} />
          <Block title="Key risks" items={d.risks.map((x) => `${x.t} · ${x.s}`)} empty="None identified" accent="#9468c9" max={4} />
          <Block title="Next actions" items={d.next} empty="Share the brief for sign-off" accent="#6e66a8" max={5} />
        </div>
        <p className="px-8 pb-6 font-label text-[12px] text-[#29283d]/50 md:px-12">Prepared with BRIEFLY AI. The clarity score is an indicative measure of requirement coverage, not a guarantee of completeness.</p>
      </motion.article>
      {node}
    </section>
  );
}
