"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef } from "react";

export type BrieMood = "idle" | "walk" | "think" | "write" | "cheer" | "carry" | "sleepy";
export type BrieCarry = "card" | "box" | "menu" | "flag" | "none";

/**
 * Brie: BRIEFLY AI's companion. A small living page (a "brief") with a folded corner,
 * text-line markings and the logo's four-point star as an antenna.
 * Brie follows the pointer with its eyes and changes behaviour with `mood`.
 */
export default function Brie({
  mood = "idle", carry = "none", size = 120, facing = 1, className = "", title = "Brie, your BRIEFLY AI companion", x, y,
}: { mood?: BrieMood; carry?: BrieCarry; size?: number; facing?: 1 | -1; className?: string; title?: string; x?: number; y?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const ex = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 });
  const ey = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.42);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      ex.set((dx / d) * 2.6 * k * facing);
      ey.set((dy / d) * 2.2 * k);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [ex, ey, facing, reduce]);

  const lookUp = mood === "think";
  const lookDown = mood === "write";
  const bodyAnim = reduce
    ? {}
    : mood === "cheer"
      ? { y: [0, -16, 0, -9, 0], rotate: [0, -4, 0, 4, 0] }
      : mood === "walk" || mood === "carry"
        ? { y: [0, -3, 0, -3, 0], rotate: [-2, 2, -2, 2, -2] }
        : mood === "sleepy"
          ? { y: [0, 1.5, 0], rotate: [0, 1.5, 0] }
          : { y: [0, -4, 0] };
  const bodyDur = mood === "cheer" ? 1.1 : mood === "walk" || mood === "carry" ? 0.9 : 3.2;
  const armsUp = mood === "cheer" || mood === "carry";

  return (
    <svg
      ref={ref}
      x={x}
      y={y}
      viewBox="0 0 120 140"
      width={size}
      height={(size * 140) / 120}
      className={className}
      role="img"
      aria-label={title}
      style={{ overflow: "visible", transform: facing === -1 ? "scaleX(-1)" : undefined }}
    >
      {/* ground shadow */}
      <motion.ellipse cx="60" cy="134" rx="26" ry="4.5" fill="rgba(41,40,61,.16)"
        animate={reduce ? {} : { rx: mood === "cheer" ? [26, 18, 26, 21, 26] : [26, 23, 26] }}
        transition={{ duration: bodyDur, repeat: Infinity, ease: "easeInOut" }} />

      <motion.g animate={bodyAnim} transition={{ duration: bodyDur, repeat: Infinity, ease: "easeInOut" }} style={{ originX: "60px", originY: "130px" }}>
        {/* legs */}
        <motion.g animate={reduce || !(mood === "walk" || mood === "carry") ? {} : { rotate: [-14, 14, -14] }} transition={{ duration: 0.45, repeat: Infinity, ease: "easeInOut" }} style={{ originX: "50px", originY: "112px" }}>
          <path d="M50 112 L48 126" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="46" cy="127.5" rx="6.5" ry="3.6" fill="var(--prop-ink)" />
        </motion.g>
        <motion.g animate={reduce || !(mood === "walk" || mood === "carry") ? {} : { rotate: [14, -14, 14] }} transition={{ duration: 0.45, repeat: Infinity, ease: "easeInOut" }} style={{ originX: "70px", originY: "112px" }}>
          <path d="M70 112 L72 126" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="74" cy="127.5" rx="6.5" ry="3.6" fill="var(--prop-ink)" />
        </motion.g>

        {/* arms */}
        <motion.path d="M30 78 Q 18 82 16 94" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" fill="none"
          animate={{ d: armsUp ? "M30 72 Q 20 60 22 46" : mood === "write" ? "M30 80 Q 22 92 34 98" : "M30 78 Q 18 82 16 94" }} transition={{ duration: 0.35 }} />
        <motion.path d="M90 78 Q 102 82 104 94" stroke="var(--prop-ink)" strokeWidth="4" strokeLinecap="round" fill="none"
          animate={{ d: armsUp ? "M90 72 Q 100 60 98 46" : mood === "write" ? "M90 80 Q 100 90 92 100" : "M90 78 Q 102 82 104 94" }}
          transition={{ duration: 0.35 }} />

        {/* carried object */}
        {carry !== "none" && (
          <motion.g initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}>
            {carry === "card" && <><rect x="34" y="18" width="52" height="30" rx="5" fill="var(--prop-4)" stroke="var(--prop-ink)" strokeWidth="2" /><path d="M42 28 h30 M42 35 h22" stroke="var(--prop-2)" strokeWidth="3" strokeLinecap="round" /></>}
            {carry === "box" && <><rect x="36" y="16" width="48" height="32" rx="4" fill="#e3b88a" stroke="var(--prop-ink)" strokeWidth="2" /><path d="M36 26 h48 M60 16 v10" stroke="var(--prop-ink)" strokeWidth="2" /></>}
            {carry === "menu" && <><rect x="40" y="12" width="40" height="36" rx="4" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="2" /><path d="M48 22 h24 M48 29 h18 M48 36 h21" stroke="var(--prop-ink)" strokeWidth="2.4" strokeLinecap="round" /></>}
            {carry === "flag" && <><path d="M60 46 V8" stroke="var(--prop-ink)" strokeWidth="3" strokeLinecap="round" /><path d="M60 9 L86 16 L60 24 Z" fill="var(--prop-3)" stroke="var(--prop-ink)" strokeWidth="2" /></>}
          </motion.g>
        )}

        {/* body: a living page with a folded corner */}
        <path d="M30 50 Q30 42 38 42 L76 42 L92 58 L92 104 Q92 114 82 114 L40 114 Q30 114 30 104 Z" fill="var(--prop-4)" stroke="var(--prop-ink)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M76 42 L76 54 Q76 58 80 58 L92 58" fill="var(--prop-1)" stroke="var(--prop-ink)" strokeWidth="3" strokeLinejoin="round" />
        {/* text lines on the page */}
        <path d="M42 94 h28 M42 102 h18" stroke="var(--prop-2)" strokeWidth="3.4" strokeLinecap="round" />

        {/* face */}
        <motion.g style={{ x: ex, y: ey }}>
          <motion.g animate={reduce ? {} : { scaleY: [1, 1, 0.08, 1, 1] }} transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.46, 0.5, 0.54, 1] }} style={{ originY: "70px" }}>
            <ellipse cx="50" cy={lookUp ? 66 : lookDown ? 73 : 70} rx="4.6" ry={mood === "sleepy" ? 1.4 : 5.6} fill="var(--prop-ink)" />
            <ellipse cx="72" cy={lookUp ? 66 : lookDown ? 73 : 70} rx="4.6" ry={mood === "sleepy" ? 1.4 : 5.6} fill="var(--prop-ink)" />
            <circle cx="51.6" cy={lookUp ? 64 : 68} r="1.5" fill="#fff" />
            <circle cx="73.6" cy={lookUp ? 64 : 68} r="1.5" fill="#fff" />
          </motion.g>
          <ellipse cx="42" cy="80" rx="5" ry="3" fill="var(--prop-1)" opacity=".75" />
          <ellipse cx="80" cy="80" rx="5" ry="3" fill="var(--prop-1)" opacity=".75" />
          <motion.path stroke="var(--prop-ink)" strokeWidth="2.6" strokeLinecap="round" fill="none"
            animate={{ d: mood === "cheer" ? "M54 80 Q61 90 68 80" : mood === "think" ? "M56 83 Q61 81 66 83" : "M55 81 Q61 86 67 81" }}
            transition={{ duration: 0.3 }} />
        </motion.g>

        {/* antenna with the brand star */}
        <path d="M60 42 Q58 30 64 22" stroke="var(--prop-ink)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <motion.path
          d="M64 10 L66.6 18.4 L75 21 L66.6 23.6 L64 32 L61.4 23.6 L53 21 L61.4 18.4 Z"
          fill="#ffb347"
          stroke="var(--prop-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
          animate={reduce ? {} : mood === "think" ? { scale: [1, 1.35, 1], rotate: [0, 45, 90] } : { scale: [1, 1.12, 1] }}
          transition={{ duration: mood === "think" ? 1.1 : 2.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ originX: "64px", originY: "21px", filter: "drop-shadow(0 0 4px rgba(255,179,71,.8))" }}
        />
        {/* pencil while writing */}
        {mood === "write" && (
          <motion.g animate={reduce ? {} : { x: [0, 6, 0, 4, 0], y: [0, 1, 0, -1, 0] }} transition={{ duration: 0.6, repeat: Infinity }}>
            <path d="M92 100 L106 86" stroke="#ffb347" strokeWidth="5" strokeLinecap="round" />
            <path d="M92 100 L94 98" stroke="var(--prop-ink)" strokeWidth="5" strokeLinecap="round" />
          </motion.g>
        )}
      </motion.g>
    </svg>
  );
}
