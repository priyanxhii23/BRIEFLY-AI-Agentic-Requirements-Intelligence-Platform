"use client";

import { motion } from "framer-motion";
import { FileText, Orbit, Share2 } from "lucide-react";
import type { Badge } from "@/lib/session";
import { BadgeMark, BADGES } from "./Badges";

export type View = "constellation" | "brief" | "graph";

const VIEWS: { key: View; label: string; Icon: typeof Orbit }[] = [
  { key: "constellation", label: "Constellation", Icon: Orbit },
  { key: "brief", label: "Brief", Icon: FileText },
  { key: "graph", label: "Graph", Icon: Share2 },
];

/** Floating navigation between the result views; replaces a sidebar. */
export default function JourneyDock({ view, onChange, badges, score }: { view: View; onChange: (v: View) => void; badges: Badge[]; score: number }) {
  return (
    <nav aria-label="Result views" className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
      <div className="glass flex items-center gap-1 rounded-full p-1.5">
        {VIEWS.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            aria-current={view === key ? "page" : undefined}
            className="relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-soft transition-colors hover:text-ink sm:px-4"
          >
            {view === key && (
              <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-full bg-surface-strong shadow-sm" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
            )}
            <Icon size={16} className="relative" aria-hidden />
            <span className={`relative ${view === key ? "text-ink" : ""} hidden sm:inline`}>{label}</span>
          </button>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <div className="hidden items-center gap-0.5 pr-2 sm:flex" aria-label={`Badges earned: ${badges.length} of 4`}>
          {(Object.keys(BADGES) as Badge[]).map((b) => (
            <span key={b} title={badges.includes(b) ? BADGES[b].name : `${BADGES[b].name} (locked)`}>
              <BadgeMark badge={b} size={22} dim={!badges.includes(b)} />
            </span>
          ))}
          <span className="ml-2 text-xs font-bold text-ink" title="Clarity score">{score}</span>
        </div>
      </div>
    </nav>
  );
}
