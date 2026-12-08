"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";

/**
 * Shows a friendly notice only when something is wrong: the analysis engine can't be reached, or the
 * server has no AI key configured. When everything is fine, nothing is shown.
 */
export default function EngineNotice() {
  const [msg, setMsg] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    let alive = true;
    getHealth().then((h) => {
      if (!alive) return;
      if (h === null) setMsg("The BRIEFLY AI engine can't be reached right now. If it was idle, it may take up to a minute to wake up; please try again shortly.");
      else if (!h.llm_configured) setMsg("The analysis engine is running but no AI key is configured on the server yet, so analysis is unavailable.");
    });
    return () => { alive = false; };
  }, []);
  return (
    <AnimatePresence>
      {msg && !closed && (
        <motion.div role="status" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          className="relative z-30 mx-auto -mt-1 mb-2 flex w-[min(760px,calc(100%-2rem))] items-start gap-3 rounded-2xl border border-[var(--st-unclear)]/40 bg-[color-mix(in_srgb,var(--st-unclear)_14%,var(--surface-strong))] px-4 py-3 text-[15px] text-ink">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--st-unclear)]" aria-hidden />
          <span className="flex-1">{msg}</span>
          <button onClick={() => setClosed(true)} aria-label="Dismiss notice" className="rounded-full p-1 text-soft hover:text-ink"><X size={15} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
