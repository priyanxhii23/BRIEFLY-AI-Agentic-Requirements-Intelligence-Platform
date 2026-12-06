"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";

const EXAMPLES = [
  "We run three bakeries and need a modern website. Customers should order custom cakes online and pay through UPI. Orders are pickup-only for now, but customers should also track their delivery. Maybe a loyalty programme. Staff should update prices.",
  "I want to organise a college tech fest in March for about 1,500 students, with a hackathon, workshops and a cultural night. We have some sponsors interested but no venue booked yet.",
  "We need to onboard a new packaging vendor for our three warehouses before the festive season. They should deliver weekly and payments should follow our usual terms.",
  "Launch campaign for our new cold-brew coffee. Make it feel premium but fun, target young professionals, mostly Instagram. Budget is flexible-ish.",
];
const SHORT = ["Bakery website", "College tech fest", "Vendor onboarding", "Product campaign"];
export const MAX_CHARS = 6000;
export const MIN_CHARS = 15;

export default function IdeaInput({
  value, onChange, onSubmit, busy, error,
}: { value: string; onChange: (v: string) => void; onSubmit: () => void; busy: boolean; error: string | null }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 420)}px`;
  }, [value]);
  useEffect(() => ref.current?.focus(), []);

  const len = value.trim().length;
  const ok = len >= MIN_CHARS && value.length <= MAX_CHARS && !busy;

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-88px)] max-w-3xl flex-col justify-center px-6 pb-20">
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="font-display text-balance text-[clamp(2.2rem,5vw,3.6rem)] font-light leading-tight tracking-tight text-ink">
        Alright, what&apos;s on your mind?
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-3 text-lg text-soft">
        Don&apos;t worry about making it perfect. Just tell us what you&apos;re trying to build.
      </motion.p>

      <motion.form
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.25, type: "spring", stiffness: 140, damping: 20 }}
        onSubmit={(e) => { e.preventDefault(); if (ok) onSubmit(); }}
        className="aurora-border mt-9"
      >
        <div className="rounded-[27px] bg-surface-strong p-5 backdrop-blur-xl md:p-6">
          <label htmlFor="idea" className="sr-only">Describe your project idea</label>
          <textarea
            id="idea"
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ok) onSubmit(); }}
            rows={4}
            maxLength={MAX_CHARS}
            placeholder="For example: we need a website where customers can order cakes online…"
            className="block min-h-[120px] w-full resize-none bg-transparent text-lg leading-relaxed text-ink outline-none placeholder:text-faint"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className={`text-sm tabular-nums ${value.length > MAX_CHARS * 0.9 ? "text-[var(--st-missing)]" : "text-faint"}`} aria-live="polite">
              {value.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            </span>
            <motion.button
              type="submit"
              disabled={!ok}
              whileHover={ok ? { scale: 1.03 } : undefined}
              whileTap={ok ? { scale: 0.96 } : undefined}
              className="group relative overflow-hidden rounded-full bg-[var(--ink)] px-6 py-3 font-semibold text-[var(--cloud)] transition-opacity disabled:cursor-not-allowed disabled:opacity-40 [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]"
            >
              <span className="relative z-10">{busy ? "Reading your idea…" : "Analyse my idea"}</span>
              {ok && <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />}
            </motion.button>
          </div>
        </div>
      </motion.form>
      {error && (
        <p role="alert" className="mt-4 rounded-2xl border border-[var(--st-missing)]/40 bg-[var(--st-missing)]/10 px-4 py-3 text-sm text-ink">{error}</p>
      )}
      <div className="mt-7">
        <p className="mb-3 text-sm text-faint">Or start from an example:</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex, i) => (
            <motion.button
              key={SHORT[i]}
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => onChange(ex)}
              className="glass rounded-full px-4 py-2 text-sm font-medium text-soft hover:text-ink"
            >
              {SHORT[i]}
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
