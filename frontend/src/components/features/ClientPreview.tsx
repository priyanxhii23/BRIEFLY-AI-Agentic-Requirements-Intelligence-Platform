"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Copy, Lock, Printer } from "lucide-react";
import { useState } from "react";
import { BriefDoc, BriefItem, copyText } from "@/lib/brief";
import type { ScopeItem } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";
import Logo from "../brand/Logo";
import { ZONES } from "./ScopeRadar";

const clean = (items: BriefItem[]) => items.filter((i) => i.text.trim());

/** Builds the client-facing document: plain language, no internal ids or AI labels. */
function toText(doc: BriefDoc, r: AnalysisResult, scope: ScopeItem[] | null, quotes: boolean): string {
  const S = doc.sections;
  const list = (items: BriefItem[], withNote = false) => clean(items).map((i) => {
    const q = quotes ? (i.evidence ?? []).filter((e) => e.verified).map((e) => `  "${e.quote}"`).join("\n") : "";
    return `- ${i.text}${withNote && i.note ? ` (${i.note})` : ""}${q ? `\n${q}` : ""}`;
  }).join("\n");
  const block = (title: string, body: string) => (body ? `## ${title}\n${body}` : "");
  const inScope = scope?.filter((s) => s.zone === "in").map((s) => `- ${s.text}`).join("\n");
  const outScope = scope?.filter((s) => s.zone === "out" || s.zone === "later").map((s) => `- ${s.text}${s.zone === "later" ? " (future phase)" : ""}`).join("\n");
  return [
    `# ${doc.title}`,
    doc.overview,
    block("What we have agreed", list(S.confirmed)),
    scope ? block("In scope", inScope ?? "") : "",
    scope ? block("Not in this phase", outScope ?? "") : "",
    block("Deliverables", clean(S.deliverables).map((d) => `- [${d.done ? "x" : " "}] ${d.text}`).join("\n")),
    block("Decisions we need from you", [...clean(S.questions).map((q) => `- ${q.text}`), ...clean(S.missing).map((m) => `- ${m.text}`)].join("\n")),
    block("Points to clarify", [...clean(S.unclear), ...clean(S.conflicts)].map((i) => `- ${i.text}`).join("\n")),
    block("Next steps", list(S.nextSteps)),
  ].filter(Boolean).join("\n\n");
}

function H({ children }: { children: string }) {
  return <h2 className="font-display mt-10 border-b border-[#29283d]/15 pb-2 text-2xl text-[#29283d]">{children}</h2>;
}

/**
 * Client Preview Mode: what you would send to a client. Built entirely from your current brief
 * (including your edits) and scope. It stays on this device: there is no public link.
 */
export default function ClientPreview({ doc, r, scope }: { doc: BriefDoc; r: AnalysisResult; scope: ScopeItem[] | null }) {
  const [quotes, setQuotes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const S = doc.sections;
  const flash = (t: string) => { setToast(t); window.setTimeout(() => setToast(null), 2200); };
  const asks = [...clean(S.questions).map((q) => q.text), ...clean(S.missing).map((m) => m.text)];
  const open = [...clean(S.unclear), ...clean(S.conflicts)].map((i) => i.text);

  return (
    <section className="relative mx-auto max-w-4xl px-4 pb-32">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-accent">Client Preview Mode</p>
          <h1 className="font-display mt-1 text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.02] text-ink">How your client will read it.</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-soft"><Lock size={13} aria-hidden /> Private to this device. Copy or print it to share; there is no public link.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="glass flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink">
            <input type="checkbox" checked={quotes} onChange={(e) => setQuotes(e.target.checked)} className="accent-[var(--accent)]" /> Show source quotes
          </label>
          <button onClick={() => window.print()} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><Printer size={15} aria-hidden /> Print / PDF</button>
          <button onClick={async () => flash((await copyText(toText(doc, r, scope, quotes))) ? "Client copy copied" : "Copy failed")} className="btn-primary flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold"><Copy size={15} aria-hidden /> Copy</button>
        </div>
      </div>

      {/* The document itself always renders on paper-white, like a real handout, in both worlds. */}
      <motion.article id="client-doc" initial={{ opacity: 0, y: 24, rotate: -0.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
        className="print-doc mt-8 rounded-[6px] bg-[#fffdf9] px-7 py-10 text-[#29283d] shadow-[0_30px_80px_-30px_rgba(0,0,0,.45)] md:px-16 md:py-16">
        <div className="flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand artwork, shown unaltered */}
          <img src="/brand/briefly-light.png" alt="BRIEFLY AI" height={26} style={{ height: 26, width: "auto" }} />
          <p className="text-xs text-[#29283d]/60">Project brief</p>
        </div>
        <h1 className="font-display mt-10 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.02]">{doc.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-[#29283d]/80">{doc.overview}</p>

        <H>What we have agreed</H>
        {clean(S.confirmed).length ? (
          <ul className="mt-3 space-y-2">{clean(S.confirmed).map((i) => (
            <li key={i.key} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4f9a7f]" /><span>{i.text}
              {quotes && (i.evidence ?? []).filter((e) => e.verified).map((e, k) => <span key={k} className="mt-0.5 block text-sm italic text-[#29283d]/60">&ldquo;{e.quote}&rdquo;</span>)}</span></li>
          ))}</ul>
        ) : <p className="mt-3 text-[#29283d]/60">Nothing is confirmed yet.</p>}

        {scope && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {(["in", "out"] as const).map((z) => {
              const zs = z === "in" ? scope.filter((s) => s.zone === "in") : scope.filter((s) => s.zone === "out" || s.zone === "later");
              return (
                <div key={z} className="rounded-xl border border-[#29283d]/12 p-4">
                  <p className="text-xs font-extrabold tracking-[.14em] text-[#29283d]/60">{z === "in" ? "IN SCOPE" : "NOT IN THIS PHASE"}</p>
                  <ul className="mt-2 space-y-1 text-sm">{zs.length ? zs.map((s) => <li key={s.key}>{s.text}{s.zone === "later" && <span className="text-[#29283d]/50"> · {ZONES[2].label.toLowerCase()}</span>}</li>) : <li className="text-[#29283d]/50">None listed.</li>}</ul>
                </div>
              );
            })}
          </div>
        )}

        <H>Deliverables</H>
        <ul className="mt-3 space-y-1.5">{clean(S.deliverables).map((d) => (
          <li key={d.key} className="flex items-start gap-2.5"><span className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded border ${d.done ? "border-[#4f9a7f] bg-[#4f9a7f] text-white" : "border-[#29283d]/40"}`}>{d.done ? "✓" : ""}</span>{d.text}</li>
        ))}</ul>

        {asks.length > 0 && (<><H>Decisions we need from you</H><ol className="mt-3 list-decimal space-y-1.5 pl-5">{asks.map((t, i) => <li key={i}>{t}</li>)}</ol></>)}
        {open.length > 0 && (<><H>Points to clarify together</H><ul className="mt-3 list-disc space-y-1.5 pl-5">{open.map((t, i) => <li key={i}>{t}</li>)}</ul></>)}
        {clean(S.nextSteps).length > 0 && (<><H>Next steps</H><ul className="mt-3 list-disc space-y-1.5 pl-5">{clean(S.nextSteps).map((i) => <li key={i.key}>{i.text}</li>)}</ul></>)}

        <p className="mt-14 border-t border-[#29283d]/12 pt-4 text-xs text-[#29283d]/55">Prepared with BRIEFLY AI. Agreed points are based on what was written in the original request and the answers given.</p>
      </motion.article>
      <div className="no-print mt-4 flex justify-center"><Logo height={22} className="opacity-60" /></div>
      <AnimatePresence>{toast && <motion.p role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="btn-primary fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold">{toast}</motion.p>}</AnimatePresence>
    </section>
  );
}
