"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Feather } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { burstFrom } from "@/lib/burst";
import Magnetic from "../ui/Magnetic";
import Brie, { BrieMood } from "../world/Brie";

const EXAMPLES = [
  "We run three bakeries and need a modern website. Customers should order custom cakes online and pay through UPI. Orders are pickup-only for now, but customers should also track their delivery. Maybe a loyalty programme. Staff should update prices.",
  "I want to organise a college tech fest in March for about 1,500 students, with a hackathon, workshops and a cultural night. We have some sponsors interested but no venue booked yet.",
  "We need to onboard a new packaging vendor for our three warehouses before the festive season. They should deliver weekly and payments should follow our usual terms.",
  "Launch campaign for our new cold-brew coffee. Make it feel premium but fun, target young professionals, mostly Instagram. Budget is flexible-ish.",
];
const SHORT = ["Bakery website", "College tech fest", "Vendor onboarding", "Product campaign"];
export const MAX_CHARS = 6000;
export const MIN_CHARS = 15;

function speech(len: number, typing: boolean): string {
  if (len === 0) return "Hi, I'm Brie. Tell me anything, even if it's messy.";
  if (len < MIN_CHARS) return "Keep going, I'm listening…";
  if (typing) return len > 400 ? "Ooh, lots of detail. I love it." : "Writing that down…";
  return len > 160 ? "That's a lovely start. Ready when you are." : "Nice. Add whatever else comes to mind, or send it over.";
}

export default function IdeaInput({
  value, onChange, onSubmit, busy, error,
}: { value: string; onChange: (v: string) => void; onSubmit: () => void; busy: boolean; error: string | null }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const idle = useRef<number | undefined>(undefined);
  const [typing, setTyping] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 180), 460)}px`;
  }, [value]);
  useEffect(() => {
    ref.current?.focus();
    return () => window.clearTimeout(idle.current);
  }, []);

  const len = value.trim().length;
  const ok = len >= MIN_CHARS && value.length <= MAX_CHARS && !busy;
  const mood: BrieMood = busy ? "think" : typing ? "write" : len >= MIN_CHARS ? "cheer" : focused ? "idle" : "sleepy";

  const handle = (v: string) => {
    onChange(v);
    setTyping(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setTyping(false), 900);
  };

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-88px)] max-w-4xl flex-col justify-center px-5 pb-16 md:px-6">
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-sm font-semibold text-accent">
        <Feather size={15} aria-hidden /> Your idea, in your words
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="font-display mt-2 text-balance text-[clamp(2.4rem,5.4vw,4.2rem)] leading-[1.02] tracking-tight text-ink">
        What are we dreaming up today?
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-3 max-w-[56ch] text-lg text-soft">
        Don&apos;t worry about making it perfect. Paste the message, the email, or the half-formed thought. We keep your exact words.
      </motion.p>

      <motion.form
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 140, damping: 20 }}
        onSubmit={(e) => { e.preventDefault(); if (ok) onSubmit(); }}
        className="relative mt-10"
      >
        {/* Brie peeks over the page */}
        <div className="pointer-events-none absolute -top-[86px] right-6 z-10 flex items-end gap-2 md:right-10">
          <AnimatePresence mode="wait">
            <motion.p
              key={speech(len, typing)}
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              className="mb-14 hidden max-w-[220px] rounded-2xl rounded-br-sm bg-surface-strong px-3.5 py-2 text-sm font-medium text-ink shadow-[var(--shadow)] sm:block"
              aria-live="polite"
            >
              {speech(len, typing)}
            </motion.p>
          </AnimatePresence>
          <Brie mood={mood} size={84} />
        </div>

        <div className={`aurora-border transition-shadow duration-500 ${focused ? "shadow-[0_0_60px_-10px_var(--glow)]" : ""}`}>
          <div className="relative overflow-hidden rounded-[27px] bg-surface-strong backdrop-blur-xl">
            {/* writing-paper rules */}
            <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.35]"
              style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 35px, var(--line) 35px 36px)", backgroundPosition: "0 22px" }} />
            <div aria-hidden className="pointer-events-none absolute bottom-0 left-12 top-0 w-px bg-[var(--prop-1)] opacity-60" />
            <div className="relative p-5 pl-16 md:p-7 md:pl-20">
              <label htmlFor="idea" className="sr-only">Describe your project idea</label>
              <textarea
                id="idea"
                ref={ref}
                value={value}
                onChange={(e) => handle(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ok) onSubmit(); }}
                rows={5}
                maxLength={MAX_CHARS}
                placeholder="We want to build something that…"
                className="block min-h-[180px] w-full resize-none bg-transparent text-[1.15rem] leading-[36px] text-ink outline-none placeholder:text-faint"
              />
            </div>
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 md:px-7">
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-line" aria-hidden>
                  <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${Math.min(100, (len / 240) * 100)}%` }} />
                </div>
                <span className={`text-sm tabular-nums ${value.length > MAX_CHARS * 0.9 ? "text-[var(--st-missing)]" : "text-faint"}`} aria-live="polite">
                  {value.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                </span>
              </div>
              <Magnetic strength={ok ? 8 : 0}>
                <motion.button
                  type="submit"
                  disabled={!ok}
                  onClick={(e) => ok && burstFrom(e.currentTarget, 12)}
                  whileHover={ok ? { scale: 1.03 } : undefined}
                  whileTap={ok ? { scale: 0.96 } : undefined}
                  className="btn-primary rounded-full px-7 py-3.5 font-bold"
                >
                  {busy ? "Reading your idea…" : "Bring it to life"}
                </motion.button>
              </Magnetic>
            </div>
          </div>
        </div>
        <p className="mt-2 hidden text-right text-xs text-faint md:block">Ctrl / ⌘ + Enter to send</p>
      </motion.form>
      {error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-4 rounded-2xl border border-[var(--st-missing)]/40 bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-4 py-3 text-sm text-ink">{error}</motion.p>
      )}
      <div className="mt-6">
        <p className="mb-3 text-sm text-faint">Need a spark? Try one of these:</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex, i) => (
            <motion.button
              key={SHORT[i]}
              type="button"
              whileHover={{ y: -3, rotate: i % 2 ? 1.5 : -1.5 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handle(ex)}
              className="glass rounded-full px-4 py-2 text-sm font-semibold text-soft transition-colors hover:text-ink"
            >
              {SHORT[i]}
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
