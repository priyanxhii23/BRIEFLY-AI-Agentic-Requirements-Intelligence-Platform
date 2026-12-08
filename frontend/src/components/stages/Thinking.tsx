"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import type { Scene } from "@/lib/types";
import World from "../three/World";
import { SCENE_LABEL } from "../world/IdeaIsland";

/**
 * Shown while the request is read and the five questions are written. The backend streams each
 * real stage as it starts (/api/clarify/stream); a step is only ticked once the next one has begun.
 */
const STEPS: { key: string; title: string; detail: string }[] = [
  { key: "reading", title: "Getting to know your idea…", detail: "Reading your objective, what you decided, what you left open and what might conflict." },
  { key: "retrieving", title: "Finding the details that matter…", detail: "Checking a curated knowledge base for decisions projects like yours usually need." },
  { key: "questions", title: "Preparing questions that make your brief stronger…", detail: "Writing five questions about what your request doesn't answer yet." },
];

export default function Thinking({ scene, stage, onCancel }: { scene: Scene; stage: string; onCancel: () => void }) {
  const at = Math.max(0, STEPS.findIndex((s) => s.key === stage));
  const cur = STEPS[at];
  return (
    <section className="relative mx-auto grid min-h-[calc(100dvh-104px)] max-w-[1560px] items-center gap-8 px-4 pb-12 md:px-10 lg:grid-cols-[1fr_1.1fr]">
      <div className="relative z-10">
        <p className="font-label text-xs font-semibold uppercase tracking-[.2em] text-accent">Reading your request · {SCENE_LABEL[scene]}</p>
        <div className="mt-4 min-h-[9rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.h1 key={cur.key} initial={{ opacity: 0, y: 18, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -14, filter: "blur(6px)" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="font-display text-balance text-[clamp(2.5rem,4.8vw,4.3rem)] leading-[1.02] text-ink">
              {cur.title}
            </motion.h1>
          </AnimatePresence>
        </div>
        <ol className="mt-6 space-y-3">
          {STEPS.map((s, k) => {
            const done = k < at, active = k === at;
            return (
              <li key={s.key} className={`glass flex items-start gap-4 rounded-2xl px-5 py-4 transition-opacity ${k > at ? "opacity-50" : ""}`}>
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? "bg-[var(--st-confirmed)] text-white" : active ? "bg-accent-soft text-accent" : "bg-[var(--line)] text-faint"}`}>
                  {done ? <Check size={16} aria-hidden /> : active ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <span className="font-label text-sm">{k + 1}</span>}
                </span>
                <span>
                  <span className="block text-[17px] font-semibold text-ink">{s.title.replace("…", "")}</span>
                  <span className="mt-0.5 block text-[15px] leading-snug text-soft">{s.detail}</span>
                </span>
                <span className="sr-only">{done ? "done" : active ? "in progress" : "waiting"}</span>
              </li>
            );
          })}
        </ol>
        <button onClick={onCancel} className="glass mt-8 rounded-full px-5 py-2.5 font-semibold text-soft transition-colors hover:text-ink">Cancel</button>
      </div>
      <World scene={scene} mood="think" built={at === 0 ? 2 : at === 1 ? 4 : undefined} className="aspect-square w-full max-w-[760px] justify-self-center max-lg:max-h-[46vh]" interactive={false} />
    </section>
  );
}
