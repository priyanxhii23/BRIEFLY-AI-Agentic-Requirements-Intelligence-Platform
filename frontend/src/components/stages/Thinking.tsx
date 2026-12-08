"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Scene } from "@/lib/types";
import World from "../three/World";
import { SCENE_LABEL } from "../world/IdeaIsland";

/**
 * Shown while the request is read and the five questions are written (one backend call).
 * The lines describe what that call does; nothing claims a step has finished and no percentage is shown.
 */
const LINES = [
  "We're getting to know your idea.",
  "Finding the details that matter.",
  "Separating what you've decided from what is still open.",
  "Preparing the questions that will make your brief stronger.",
];

export default function Thinking({ scene, onCancel }: { scene: Scene; onCancel: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => n + 1), 2600);
    return () => window.clearInterval(t);
  }, []);
  // The island assembles piece by piece, then keeps refining while we wait.
  const built = (i % 6) + 1;
  return (
    <section className="relative mx-auto grid min-h-[calc(100dvh-96px)] max-w-[1500px] items-center gap-8 px-4 pb-12 md:px-8 lg:grid-cols-[1fr_1.1fr]">
      <div className="relative z-10">
        <p className="font-label text-xs font-semibold uppercase tracking-[.18em] text-accent">Reading your request · {SCENE_LABEL[scene]}</p>
        <div className="mt-4 min-h-[10rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.h1 key={i % LINES.length} initial={{ opacity: 0, y: 18, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -14, filter: "blur(6px)" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="font-display text-balance text-[clamp(2.4rem,4.6vw,4rem)] leading-[1.02] text-ink">
              {LINES[i % LINES.length]}
            </motion.h1>
          </AnimatePresence>
        </div>
        <ul className="mt-6 space-y-2" aria-hidden>
          {LINES.map((l, k) => (
            <li key={l} className={`flex items-center gap-3 text-[15px] transition-colors ${k === i % LINES.length ? "text-ink" : "text-faint"}`}>
              <span className={`h-2 w-2 rounded-full transition-all ${k === i % LINES.length ? "scale-150 bg-[var(--accent)]" : "bg-[var(--line)]"}`} />{l}
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-md text-[15px] text-soft">This usually takes a few seconds. Your original words stay exactly as you wrote them.</p>
        <button onClick={onCancel} className="glass mt-6 rounded-full px-5 py-2.5 font-semibold text-soft transition-colors hover:text-ink">Cancel</button>
      </div>
      <World scene={scene} mood="think" built={built} className="aspect-square w-full max-w-[720px] justify-self-center max-lg:max-h-[46vh]" interactive={false} />
    </section>
  );
}
