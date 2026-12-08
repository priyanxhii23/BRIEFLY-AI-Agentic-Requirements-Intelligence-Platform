"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { burstFrom } from "@/lib/burst";
import type { Scene } from "@/lib/types";
import Logo from "../brand/Logo";
import Magnetic from "../ui/Magnetic";
import World from "../three/World";

const STEPS = [
  { title: "Tell us the idea", body: "Paste the request as it arrived: a message, an email, a few loose lines." },
  { title: "Answer five questions", body: "Written for your request, so you only settle the decisions that matter most." },
  { title: "Six agents analyse it", body: "Intent, requirements, ambiguity, contradictions, risks and follow-ups, checked against a curated knowledge base." },
  { title: "Explore and refine", body: "Walk your Clarity World, settle open decisions, set scope, track deliverables and compare versions." },
  { title: "Get an evidence-backed brief", body: "Every confirmed line quotes your own words. Everything else is marked unclear or missing, never assumed." },
];

/** The welcome island cycles through the kinds of worlds BRIEFLY AI can build. */
const TOUR: Scene[] = ["general", "restaurant", "campus", "software", "travel", "event", "healthcare", "supply", "retail", "marketing", "product"];

export default function Welcome({ onStart, hasSession, onResume, scene }: { onStart: () => void; hasSession: boolean; onResume: () => void; scene?: Scene }) {
  const [how, setHow] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (scene) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 5200);
    return () => window.clearInterval(t);
  }, [scene]);
  const shown = scene ?? TOUR[tick % TOUR.length];

  return (
    <section className="relative mx-auto grid min-h-[calc(100dvh-96px)] max-w-[1500px] items-center gap-6 px-5 pb-12 md:px-10 lg:grid-cols-[1fr_1.1fr]">
      <div className="relative z-10">
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="mb-6 font-label text-xs font-semibold uppercase tracking-[.2em] text-accent">
          Agentic requirements intelligence
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="font-display max-w-[14ch] text-balance text-[clamp(2.9rem,6.4vw,6rem)] leading-[0.94] text-ink"
        >
          Every great project begins with an <em className="text-accent">idea.</em>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.8 }}
          className="font-display mt-5 max-w-[24ch] text-[clamp(1.5rem,2.6vw,2.15rem)] leading-tight text-soft"
        >
          Let&apos;s turn yours into something brilliantly clear.
        </motion.p>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="mt-6 max-w-[46ch] text-lg leading-relaxed text-soft"
        >
          Bring us your scattered thoughts, vague requests and ambitious ideas. We&apos;ll help you turn them into something ready to build.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.6 }} className="mt-10 flex flex-wrap items-center gap-3">
          <Magnetic>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={(e) => { burstFrom(e.currentTarget); onStart(); }}
              className="btn-primary rounded-full px-8 py-4 text-base font-bold"
            >
              Start your journey
            </motion.button>
          </Magnetic>
          <Magnetic strength={6}>
            <button onClick={() => setHow(true)} className="glass rounded-full px-6 py-4 text-base font-semibold text-ink transition-colors hover:bg-surface-strong">
              Discover BRIEFLY AI
            </button>
          </Magnetic>
          {hasSession && (
            <button onClick={onResume} className="px-3 py-4 text-sm font-semibold text-accent underline-offset-4 hover:underline">
              Continue your last brief
            </button>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto w-full max-w-[760px]"
      >
        <World scene={shown} mood={tick % 3 === 1 ? "cheer" : tick % 3 === 2 ? "think" : "idle"} className="aspect-square w-full max-lg:max-h-[52vh]" />
        <p className="mt-1 text-center font-label text-xs text-faint">Drag the world to turn it · it changes with every kind of project</p>
        <p className="sr-only" aria-live="polite">Brie is visiting the {shown} world.</p>
      </motion.div>

      <AnimatePresence>
        {how && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-[rgba(22,10,20,.4)] p-4 backdrop-blur-sm"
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
              onKeyDown={(e) => e.key === "Escape" && setHow(false)}
              className="glass max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-surface-strong p-8 md:p-10"
            >
              <Logo height={40} />
              <h2 id="how-title" className="font-display mt-5 text-4xl text-ink">Clarity before code.</h2>
              <p className="mt-2 text-soft">BRIEFLY AI is an agentic requirements platform. Here is the journey.</p>
              <ol className="mt-7 space-y-5">
                {STEPS.map((s, i) => (
                  <motion.li key={s.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.07 * i }} className="flex gap-4">
                    <span className="font-display grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-lg text-ink">{i + 1}</span>
                    <span>
                      <span className="block font-semibold text-ink">{s.title}</span>
                      <span className="text-soft">{s.body}</span>
                    </span>
                  </motion.li>
                ))}
              </ol>
              <p className="mt-7 rounded-2xl bg-accent-soft px-5 py-4 text-sm text-ink">
                The rule behind it: no evidence, no confirmation. AI suggestions are always labelled as suggestions.
              </p>
              <div className="mt-7 flex justify-end gap-3">
                <button autoFocus onClick={() => setHow(false)} className="rounded-full px-5 py-3 font-semibold text-soft hover:text-ink">Close</button>
                <button onClick={() => { setHow(false); onStart(); }} className="btn-primary rounded-full px-6 py-3 font-bold">Start your journey</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
