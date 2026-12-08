"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Badge } from "@/lib/session";

export const BADGES: Record<Badge, { name: string; earned: string; color: string }> = {
  explorer: { name: "Idea Explorer", earned: "You shared your idea.", color: "var(--powder)" },
  seeker: { name: "Clarity Seeker", earned: "All five questions answered.", color: "var(--lavender)" },
  detective: { name: "Requirement Detective", earned: "Full analysis complete.", color: "var(--peach)" },
  architect: { name: "Brief Architect", earned: "You shaped and shared your brief.", color: "var(--periwinkle)" },
};

export function BadgeMark({ badge, size = 34, dim = false }: { badge: Badge; size?: number; dim?: boolean }) {
  const order: Badge[] = ["explorer", "seeker", "detective", "architect"];
  const n = order.indexOf(badge) + 3;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return `${17 + Math.cos(a) * 13},${17 + Math.sin(a) * 13}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden style={{ opacity: dim ? 0.35 : 1 }}>
      <polygon points={pts} fill={BADGES[badge].color} stroke="var(--accent)" strokeWidth="1.2" />
      <circle cx="17" cy="17" r="4" fill="var(--cloud)" stroke="var(--accent)" strokeWidth="1" />
    </svg>
  );
}

export function BadgeToast({ badge, onDone }: { badge: Badge | null; onDone: () => void }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-20 z-50 w-max max-w-[92vw] -translate-x-1/2 md:bottom-6 md:left-6 md:top-auto md:translate-x-0" aria-live="polite">
      <AnimatePresence onExitComplete={onDone}>
        {badge && (
          <motion.div
            key={badge}
            initial={{ y: -40, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="glass flex items-center gap-3 rounded-full bg-surface-strong py-2 pl-2 pr-5"
          >
            <motion.span initial={{ rotate: -120, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }}>
              <BadgeMark badge={badge} />
            </motion.span>
            <span className="text-sm">
              <span className="font-semibold text-ink">{BADGES[badge].name} unlocked.</span>{" "}
              <span className="text-soft">{BADGES[badge].earned}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
