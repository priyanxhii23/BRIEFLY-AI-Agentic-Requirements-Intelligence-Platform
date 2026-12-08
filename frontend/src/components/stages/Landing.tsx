"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { burstFrom } from "@/lib/burst";
import World from "../three/World";
import Magnetic from "../ui/Magnetic";

const rise = (d: number) => ({ initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.9, ease: [0.22, 1, 0.36, 1] as const } });

/** The first page a visitor sees. One message, one action, and a living 3D world on the right. */
export default function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="relative mx-auto grid min-h-[calc(100dvh-104px)] max-w-[1560px] items-center gap-4 px-5 pb-10 md:px-10 lg:grid-cols-[1fr_1.08fr]">
      <div className="relative z-10">
        <motion.p {...rise(0.05)} className="font-label text-xs font-semibold uppercase tracking-[.28em] text-accent">
          Agentic requirements intelligence
        </motion.p>
        <motion.h1 {...rise(0.15)} className="font-display mt-5 text-[clamp(3rem,7.2vw,7.4rem)] uppercase leading-[0.9] tracking-[-0.02em] text-ink">
          Welcome to <span className="block">Briefly <em className="normal-case text-accent">AI</em></span>
        </motion.h1>
        <motion.p {...rise(0.35)} className="mt-6 font-label text-[clamp(1rem,1.6vw,1.35rem)] font-semibold uppercase tracking-[.34em] text-soft">
          Clarity before code.
        </motion.p>
        <motion.p {...rise(0.5)} className="mt-6 max-w-[34ch] text-[clamp(1.1rem,1.5vw,1.3rem)] leading-relaxed text-soft">
          Every great project begins with an idea. Let&apos;s turn yours into something brilliantly clear.
        </motion.p>
        <motion.div {...rise(0.65)} className="mt-10">
          <Magnetic>
            <motion.button
              onClick={(e) => { burstFrom(e.currentTarget, 18); onEnter(); }}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="btn-primary group flex items-center gap-3 rounded-full py-4 pl-8 pr-5 text-lg font-bold"
            >
              Enter BRIEFLY AI
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[color-mix(in_srgb,var(--btn-text)_16%,transparent)] transition-transform group-hover:translate-x-1">
                <ArrowRight size={18} aria-hidden />
              </span>
            </motion.button>
          </Magnetic>
        </motion.div>
      </div>
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto w-full max-w-[820px]">
        <World scene="general" mood="idle" label={false} className="aspect-square w-full max-lg:max-h-[46vh]" />
      </motion.div>
    </section>
  );
}
