"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

type Health = { llm_configured: boolean; rag_ready: boolean; knowledge_items: number } | null | undefined;

const STEPS = [
  { title: "Tell us the idea", body: "Paste the request as it arrived: a message, an email, a few loose lines." },
  { title: "Answer five questions", body: "Written for your request, so you only settle the decisions that matter most." },
  { title: "Six agents analyse it", body: "Intent, requirements, ambiguity, contradictions, risks and follow-ups, checked against a curated knowledge base." },
  { title: "Get an evidence-backed brief", body: "Every confirmed line quotes your own words. Everything else is marked unclear or missing, never assumed." },
];

export default function Welcome({ onStart, health, hasSession, onResume }: { onStart: () => void; health: Health; hasSession: boolean; onResume: () => void }) {
  const [how, setHow] = useState(false);
  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-88px)] max-w-6xl flex-col justify-center px-6 pb-16 md:px-10">
      <motion.h1
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="font-display max-w-[15ch] text-[clamp(2.6rem,6.4vw,5.6rem)] font-light leading-[0.98] tracking-[-0.02em] text-ink"
      >
        Every great project begins with an idea.
        <span className="mt-3 block text-[0.62em] font-normal leading-[1.05] text-accent">Let&apos;s make yours clear.</span>
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="mt-7 max-w-[46ch] text-lg leading-relaxed text-soft"
      >
        Turn scattered thoughts, vague requests and incomplete ideas into briefs that are ready to build.
      </motion.p>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6 }} className="mt-10 flex flex-wrap items-center gap-3">
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onStart}
          className="rounded-full bg-[var(--ink)] px-7 py-4 text-base font-semibold text-[var(--cloud)] shadow-[0_14px_40px_-12px_rgba(41,40,61,.55)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]"
        >
          Let&apos;s get started
        </motion.button>
        <button onClick={() => setHow(true)} className="glass rounded-full px-6 py-4 text-base font-semibold text-ink">
          Explore how it works
        </button>
        {hasSession && (
          <button onClick={onResume} className="px-3 py-4 text-sm font-semibold text-accent underline-offset-4 hover:underline">
            Continue your last brief
          </button>
        )}
      </motion.div>
      {health !== undefined && (
        <p className="mt-10 flex items-center gap-2 text-sm text-faint">
          <span className={`h-2 w-2 rounded-full ${health?.llm_configured ? "bg-[var(--st-confirmed)]" : "bg-[var(--st-missing)]"}`} />
          {health === null
            ? "The analysis engine is offline right now."
            : health.llm_configured
              ? `Analysis engine ready${health.rag_ready ? `, ${health.knowledge_items} checklist items in the knowledge base` : ""}.`
              : "The analysis engine has no AI key configured yet."}
        </p>
      )}

      <AnimatePresence>
        {how && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-[rgba(22,21,43,.35)] p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHow(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="how-title"
              initial={{ y: 30, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass w-full max-w-2xl rounded-[28px] bg-surface-strong p-8 md:p-10"
            >
              <h2 id="how-title" className="font-display text-3xl font-light text-ink">How BRIEFLY AI works</h2>
              <ol className="mt-7 space-y-5">
                {STEPS.map((s, i) => (
                  <motion.li key={s.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }} className="flex gap-4">
                    <span className="font-display grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-lg text-ink">{i + 1}</span>
                    <span>
                      <span className="block font-semibold text-ink">{s.title}</span>
                      <span className="text-soft">{s.body}</span>
                    </span>
                  </motion.li>
                ))}
              </ol>
              <p className="mt-7 rounded-2xl bg-accent-soft/60 px-5 py-4 text-sm text-ink">
                The rule behind it: no evidence, no confirmation. AI suggestions are always labelled as suggestions.
              </p>
              <div className="mt-7 flex justify-end gap-3">
                <button onClick={() => setHow(false)} className="rounded-full px-5 py-3 font-semibold text-soft hover:text-ink">Close</button>
                <button onClick={() => { setHow(false); onStart(); }} className="rounded-full bg-[var(--ink)] px-6 py-3 font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">
                  Let&apos;s get started
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
