"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Compass, Eye, FileText, GitCompareArrows, Map, Orbit, Radar, Swords, Trophy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Badge } from "@/lib/session";
import { BadgeMark, BADGES } from "./Badges";

export type View = "world" | "brief" | "universe" | "decisions" | "scope" | "changes" | "quests" | "client";

export const VIEWS: { key: View; label: string; hint: string; Icon: typeof Orbit }[] = [
  { key: "world", label: "Clarity World", hint: "Your project as an island", Icon: Map },
  { key: "brief", label: "Brief Studio", hint: "Edit and copy the brief", Icon: FileText },
  { key: "universe", label: "Project Universe", hint: "How everything connects", Icon: Orbit },
  { key: "decisions", label: "Decision Quest", hint: "Settle open decisions", Icon: Swords },
  { key: "scope", label: "Scope Radar", hint: "What is in and out", Icon: Radar },
  { key: "changes", label: "Change Detective", hint: "Compare analyses", Icon: GitCompareArrows },
  { key: "quests", label: "Quest Board", hint: "Track deliverables", Icon: Trophy },
  { key: "client", label: "Client Preview", hint: "A clean client copy", Icon: Eye },
];

/**
 * Floating navigation. Hidden by default: a single orb that opens a menu with an
 * animation and closes as soon as a destination is chosen (or on Escape / outside click).
 */
export default function OrbNav({
  view, onChange, badges, score, openDecisions,
}: { view: View; onChange: (v: View) => void; badges: Badge[]; score: number; openDecisions: number }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = VIEWS.find((v) => v.key === view)!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    panel.current?.querySelector<HTMLButtonElement>("[aria-current=page]")?.focus();
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3 md:bottom-7 md:right-7">
      <AnimatePresence>
        {open && (
          <motion.nav
            ref={panel}
            aria-label="Project views"
            initial={{ opacity: 0, scale: 0.6, y: 30, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.7, y: 20, filter: "blur(6px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            style={{ transformOrigin: "bottom right" }}
            className="glass w-[min(340px,calc(100vw-2.5rem))] rounded-[28px] bg-surface-strong p-2.5"
          >
            <div className="flex items-center justify-between px-3 pb-2 pt-1.5">
              <span className="font-display text-xl text-ink">Where to next?</span>
              <span className="flex items-center gap-1" aria-label={`Badges earned: ${badges.length} of 4`}>
                {(Object.keys(BADGES) as Badge[]).map((b) => (
                  <span key={b} title={badges.includes(b) ? BADGES[b].name : `${BADGES[b].name} (locked)`}><BadgeMark badge={b} size={20} dim={!badges.includes(b)} /></span>
                ))}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-1.5">
              {VIEWS.map(({ key, label, hint, Icon }, i) => (
                <motion.li key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.025 * i }}>
                  <button
                    onClick={() => { onChange(key); setOpen(false); button.current?.focus(); }}
                    aria-current={view === key ? "page" : undefined}
                    className={`group relative flex h-full w-full flex-col items-start gap-1 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                      view === key ? "bg-accent-soft" : "hover:bg-accent-soft/60"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between">
                      <Icon size={18} className="text-accent transition-transform group-hover:scale-110" aria-hidden />
                      {key === "decisions" && openDecisions > 0 && (
                        <span className="rounded-full bg-[var(--st-missing)] px-1.5 text-[10px] font-bold text-white">{openDecisions}</span>
                      )}
                    </span>
                    <span className="text-sm font-bold text-ink">{label}</span>
                    <span className="text-[11px] leading-tight text-soft">{hint}</span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>

      <motion.button
        ref={button}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={open ? "Close navigation" : `Open navigation. Current view: ${current.label}`}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        className="btn-primary flex h-14 items-center gap-2.5 rounded-full pl-2 pr-5 text-sm font-bold"
      >
        <span className="relative grid h-10 w-10 place-items-center rounded-full bg-[color-mix(in_srgb,var(--btn-text)_14%,transparent)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={open ? "x" : "c"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
              {open ? <X size={18} aria-hidden /> : <Compass size={18} aria-hidden />}
            </motion.span>
          </AnimatePresence>
          {!open && <span className="pulse-soft absolute inset-0 rounded-full ring-2 ring-[var(--btn-text)]/30" aria-hidden />}
        </span>
        <span className="hidden sm:inline">{open ? "Close" : current.label}</span>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--btn-text)_14%,transparent)] px-2 py-0.5 text-xs tabular-nums" title="Clarity score">{score}</span>
      </motion.button>
    </div>
  );
}
