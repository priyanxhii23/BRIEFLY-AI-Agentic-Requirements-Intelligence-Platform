"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import type { Scene } from "@/lib/types";
import Brie, { BrieCarry, BrieMood } from "./Brie";

/** Original, hand-built SVG scenery. Every colour comes from the current world's CSS variables. */
const S = { ink: "var(--prop-ink)", p1: "var(--prop-1)", p2: "var(--prop-2)", p3: "var(--prop-3)", p4: "var(--prop-4)" };
const line = { stroke: S.ink, strokeWidth: 2.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export const SCENE_LABEL: Record<Scene, string> = {
  restaurant: "Café corner", campus: "Campus green", event: "Festival field", supply: "Supply harbour",
  marketing: "Signal hill", software: "Code garden", general: "Idea lighthouse",
  product: "Launch studio", travel: "Voyage peaks", healthcare: "Care garden", retail: "Market street",
};

const SCENE_CARRY: Record<Scene, BrieCarry> = {
  restaurant: "menu", campus: "flag", event: "flag", supply: "box", marketing: "card", software: "card", general: "none",
  product: "box", travel: "flag", healthcare: "card", retail: "box",
};

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* the CSS sway animation lives on an inner group so it never overrides the placement transform */}
      <g className="sway" style={{ transformBox: "fill-box", transformOrigin: "bottom center" }}>
        <path d="M0 0 V-22" {...line} />
        <circle cx="0" cy="-34" r="16" fill="var(--island-top-2)" {...line} />
        <circle cx="-8" cy="-40" r="5" fill="var(--island-top)" />
      </g>
    </g>
  );
}

function Restaurant() {
  return (
    <g>
      <rect x="250" y="168" width="110" height="80" rx="6" fill={S.p4} {...line} />
      <path d="M240 172 L370 172 L362 148 L248 148 Z" fill={S.p1} {...line} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${252 + i * 24} 172 q12 14 24 0`} fill={i % 2 ? S.p4 : S.p1} {...line} />)}
      <rect x="266" y="196" width="34" height="52" rx="4" fill={S.p3} {...line} />
      <rect x="312" y="194" width="36" height="26" rx="4" fill={S.p3} {...line} />
      <text x="305" y="166" textAnchor="middle" fontSize="11" fontWeight="800" fill={S.ink}>CAFÉ</text>
      {/* cake stand */}
      <path d="M392 248 V232 M380 248 h24" {...line} />
      <rect x="378" y="214" width="28" height="18" rx="3" fill={S.p1} {...line} />
      <rect x="383" y="202" width="18" height="12" rx="3" fill={S.p4} {...line} />
      <circle cx="392" cy="198" r="3.5" fill="#ff6b6b" {...line} strokeWidth={1.4} />
      {/* steaming cup */}
      <g transform="translate(206 230)">
        <rect x="0" y="0" width="22" height="18" rx="4" fill={S.p4} {...line} />
        <path d="M22 5 q8 0 6 8 q-2 4 -6 3" fill="none" {...line} />
        {[4, 12].map((dx, i) => (
          <motion.path key={i} d={`M${dx} -4 q-4 -6 0 -12 q4 -6 0 -12`} fill="none" stroke={S.ink} strokeWidth="1.8" strokeLinecap="round"
            animate={{ opacity: [0, 0.8, 0], y: [4, -6, -12] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8 }} />
        ))}
      </g>
    </g>
  );
}

function Campus() {
  return (
    <g>
      <path d="M232 248 V170 L305 132 L378 170 V248 Z" fill={S.p4} {...line} />
      <path d="M232 170 H378" {...line} />
      {[250, 280, 330, 360].map((x) => <rect key={x} x={x - 6} y="180" width="12" height="68" rx="3" fill={S.p3} {...line} />)}
      <rect x="292" y="206" width="26" height="42" rx="12" fill={S.p2} {...line} />
      <circle cx="305" cy="156" r="10" fill={S.p1} {...line} />
      <path d="M305 150 V156 L310 159" {...line} />
      {/* fest bunting */}
      <path d="M180 196 Q232 218 232 176" fill="none" {...line} strokeWidth={1.6} />
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M${190 + i * 11} ${201 + i * 2} l5 12 l5 -11 z`} fill={[S.p1, S.p3, S.p2, S.p1][i]} {...line} strokeWidth={1.3}
          animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2 + i * 0.3, repeat: Infinity }} style={{ transformBox: "fill-box", transformOrigin: "top" }} />
      ))}
      {/* stage */}
      <rect x="396" y="222" width="62" height="26" rx="4" fill={S.p2} {...line} />
      <path d="M402 222 V196 H452 V222" fill="none" {...line} />
      <motion.circle cx="427" cy="206" r="5" fill="#ffb347" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }} />
    </g>
  );
}

function EventScene() {
  return (
    <g>
      <path d="M236 248 L262 170 L305 150 L348 170 L374 248 Z" fill={S.p4} {...line} />
      <path d="M262 170 L280 248 M348 170 L330 248 M305 150 V248" {...line} strokeWidth={1.6} />
      <path d="M305 150 V128" {...line} />
      <motion.path d="M305 128 L326 135 L305 142 Z" fill={S.p1} {...line} animate={{ skewY: [0, -8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />
      <path d="M286 248 Q305 210 324 248" fill={S.p2} {...line} />
      {/* string lights */}
      <path d="M170 186 Q205 214 236 196" fill="none" {...line} strokeWidth={1.4} />
      <path d="M374 196 Q410 214 446 184" fill="none" {...line} strokeWidth={1.4} />
      {[184, 204, 222, 392, 414, 434].map((x, i) => (
        <motion.circle key={x} cx={x} cy={i < 3 ? 198 + (i === 1 ? 6 : 0) : 204 - (i === 5 ? 10 : 0)} r="4" fill="#ffd166"
          animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
      ))}
      {/* balloons */}
      {[[420, 150, S.p1], [440, 136, S.p3], [404, 132, S.p2]].map(([x, y, c], i) => (
        <motion.g key={i} animate={{ y: [0, -6, 0] }} transition={{ duration: 3 + i, repeat: Infinity }}>
          <path d={`M${x} ${Number(y) + 14} Q${Number(x) - 4} ${Number(y) + 40} 418 ${248 - 26}`} fill="none" stroke={S.ink} strokeWidth="1.2" />
          <ellipse cx={x as number} cy={y as number} rx="11" ry="14" fill={c as string} {...line} strokeWidth={1.8} />
        </motion.g>
      ))}
    </g>
  );
}

function Supply() {
  return (
    <g>
      <path d="M230 248 V176 L300 150 L370 176 V248 Z" fill={S.p4} {...line} />
      <rect x="270" y="196" width="60" height="52" fill={S.p3} {...line} />
      {[208, 220, 232].map((y) => <path key={y} d={`M270 ${y} H330`} {...line} strokeWidth={1.4} />)}
      {/* crates */}
      {[[382, 222], [408, 222], [395, 196]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="26" height="26" rx="3" fill="#e3b88a" {...line} />
          <path d={`M${x} ${y} l26 26 M${x + 26} ${y} l-26 26`} stroke={S.ink} strokeWidth="1.2" />
        </g>
      ))}
      {/* truck */}
      <motion.g animate={{ x: [0, 8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
        <rect x="160" y="214" width="46" height="28" rx="4" fill={S.p1} {...line} />
        <path d="M206 222 H220 L228 232 V242 H206 Z" fill={S.p2} {...line} />
        <circle cx="174" cy="244" r="6" fill={S.ink} />
        <circle cx="216" cy="244" r="6" fill={S.ink} />
      </motion.g>
    </g>
  );
}

function Marketing() {
  return (
    <g>
      <path d="M262 248 V196 M346 248 V196" {...line} />
      <rect x="236" y="142" width="136" height="64" rx="6" fill={S.p4} {...line} />
      <motion.path d="M252 190 L276 176 L298 182 L322 160 L350 154" fill="none" stroke={S.p2} strokeWidth="4" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1] }} transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.6, 1] }} />
      <circle cx="350" cy="154" r="5" fill={S.p1} {...line} />
      {/* megaphone */}
      <g transform="translate(392 206) rotate(-14)">
        <path d="M0 8 L28 -6 V30 L0 18 Z" fill={S.p1} {...line} />
        <rect x="-8" y="6" width="8" height="14" rx="2" fill={S.p3} {...line} />
        {[0, 1, 2].map((i) => (
          <motion.path key={i} d={`M${36 + i * 8} -2 q6 14 0 28`} fill="none" stroke={S.ink} strokeWidth="1.8" strokeLinecap="round"
            animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.25 }} />
        ))}
      </g>
      {/* hearts / likes */}
      {[0, 1].map((i) => (
        <motion.path key={i} d="M0 4 C0 -2 8 -2 8 4 C8 -2 16 -2 16 4 C16 10 8 14 8 16 C8 14 0 10 0 4 Z" fill={S.p1} {...line} strokeWidth={1.4}
          transform={`translate(${200 + i * 20} 196)`} animate={{ y: [0, -24], opacity: [0, 1, 0] }} transition={{ duration: 2.6, repeat: Infinity, delay: i * 1.2 }} />
      ))}
    </g>
  );
}

function Software() {
  return (
    <g>
      <rect x="244" y="150" width="124" height="82" rx="8" fill={S.p4} {...line} />
      <rect x="254" y="160" width="104" height="62" rx="4" fill={S.p3} {...line} strokeWidth={1.6} />
      {[0, 1, 2, 3].map((i) => (
        <motion.rect key={i} x={262 + (i % 2) * 10} y={168 + i * 12} height="5" rx="2.5" fill={[S.p2, S.p1, S.ink, S.p2][i]}
          initial={{ width: 0 }} animate={{ width: [0, 50 + (i * 13) % 30, 50 + (i * 13) % 30] }} transition={{ duration: 3, repeat: Infinity, delay: i * 0.4, times: [0, 0.4, 1] }} />
      ))}
      <path d="M296 232 V248 M276 248 H336" {...line} />
      {/* floating windows */}
      {[[188, 168, S.p1], [404, 150, S.p2]].map(([x, y, c], i) => (
        <motion.g key={i} animate={{ y: [0, -8, 0] }} transition={{ duration: 4 + i, repeat: Infinity }}>
          <rect x={x as number} y={y as number} width="46" height="34" rx="5" fill={S.p4} {...line} />
          <rect x={x as number} y={y as number} width="46" height="9" rx="4" fill={c as string} {...line} strokeWidth={1.6} />
          <path d={`M${Number(x) + 8} ${Number(y) + 20} h22 M${Number(x) + 8} ${Number(y) + 27} h14`} stroke={S.ink} strokeWidth="1.8" strokeLinecap="round" />
        </motion.g>
      ))}
      {/* server */}
      <rect x="398" y="206" width="32" height="42" rx="4" fill={S.p2} {...line} />
      {[216, 228].map((y, i) => <motion.circle key={y} cx="408" cy={y} r="2.5" fill="#c9f27a" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.4 }} />)}
    </g>
  );
}

function General() {
  return (
    <g>
      <path d="M352 248 L360 144 H384 L392 248 Z" fill={S.p4} {...line} />
      {[170, 198, 226].map((y) => <path key={y} d={`M${356 + (y - 144) * 0.04} ${y} H${388 - (y - 144) * 0.04}`} stroke={S.p1} strokeWidth="7" />)}
      <path d="M352 248 L360 144 H384 L392 248 Z" fill="none" {...line} />
      <rect x="356" y="124" width="32" height="20" rx="3" fill={S.p3} {...line} />
      <path d="M352 124 L372 106 L392 124 Z" fill={S.p2} {...line} />
      <motion.path d="M372 134 L470 104 L470 164 Z" fill="#ffd166" opacity="0.35"
        animate={{ rotate: [0, 18, 0, -18, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "372px 134px" }} />
      {/* idea bulb */}
      <motion.g animate={{ y: [0, -8, 0] }} transition={{ duration: 3.4, repeat: Infinity }}>
        <circle cx="236" cy="164" r="18" fill="#ffd166" {...line} />
        <rect x="228" y="182" width="16" height="10" rx="2" fill={S.p2} {...line} />
        <path d="M230 160 q6 8 12 0" fill="none" {...line} strokeWidth={1.8} />
      </motion.g>
      <Tree x={292} y={248} s={0.9} />
    </g>
  );
}

const SCENES: Record<Scene, () => ReactNode> = {
  restaurant: Restaurant, campus: Campus, event: EventScene, supply: Supply, marketing: Marketing, software: Software, general: General,
  // 2D fallback only (used when WebGL is unavailable): closest illustrated scene
  product: Marketing, travel: General, healthcare: General, retail: Restaurant,
};

/**
 * The Idea World: a floating island whose scenery is chosen by the backend's project category.
 * Brie lives on it. `progress` (0..1) adds clarity details: lit windows, a path, a flag.
 */
export default function IdeaIsland({
  scene = "general", mood = "idle", progress = 0, className = "", showLabel = true, brieSize = 92, carry,
}: { scene?: Scene; mood?: BrieMood; progress?: number; className?: string; showLabel?: boolean; brieSize?: number; carry?: BrieCarry }) {
  const reduce = useReducedMotion();
  const Props = SCENES[scene] ?? General;
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 600 420" className="h-auto w-full overflow-visible" role="img" aria-label={`${SCENE_LABEL[scene]}: an island scene matched to your project`}>
        <defs>
          <linearGradient id="isl-rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--island-rock)" />
            <stop offset="0.6" stopColor="var(--island-rock-2)" />
            <stop offset="1" stopColor="var(--island-rock-3)" />
          </linearGradient>
          <linearGradient id="isl-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--island-top)" />
            <stop offset="1" stopColor="var(--island-top-2)" />
          </linearGradient>
        </defs>

        {/* drifting clouds */}
        {[[70, 90, 1], [470, 60, 0.8], [520, 300, 0.6]].map(([x, y, s], i) => (
          <motion.g key={i} animate={reduce ? {} : { x: [0, 26, 0] }} transition={{ duration: 14 + i * 4, repeat: Infinity, ease: "easeInOut" }} opacity="0.85">
            <g transform={`translate(${x} ${y}) scale(${s})`}>
              <ellipse cx="0" cy="0" rx="38" ry="14" fill="var(--prop-4)" opacity=".8" />
              <ellipse cx="-16" cy="-8" rx="18" ry="13" fill="var(--prop-4)" opacity=".8" />
              <ellipse cx="14" cy="-10" rx="20" ry="15" fill="var(--prop-4)" opacity=".8" />
            </g>
          </motion.g>
        ))}

        <motion.g animate={reduce ? {} : { y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
          {/* underside rock */}
          <path d="M108 252 C120 300 180 330 230 352 C262 368 286 404 304 410 C318 404 330 372 360 356 C420 332 474 300 492 252 Z" fill="url(#isl-rock)" stroke={S.ink} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M170 290 L196 300 M250 330 L276 326 M372 320 L402 304 M300 370 L312 380" stroke="var(--island-rock-3)" strokeWidth="3" strokeLinecap="round" opacity=".7" />
          {/* little waterfall */}
          <motion.path d="M448 262 V340" stroke="var(--prop-3)" strokeWidth="5" strokeLinecap="round" strokeDasharray="8 7"
            animate={reduce ? {} : { strokeDashoffset: [0, -30] }} transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }} opacity=".9" />
          {/* grass top */}
          <path d="M100 252 C100 236 160 226 300 226 C440 226 500 236 500 252 C500 266 440 272 300 272 C160 272 100 266 100 252 Z" fill="url(#isl-top)" stroke={S.ink} strokeWidth="2.4" />
          <Tree x={120} y={250} s={0.8} />
          <Tree x={470} y={250} s={0.7} />

          <AnimatePresence mode="wait">
            <motion.g key={scene} initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
              transition={{ type: "spring", stiffness: 160, damping: 18 }} style={{ transformOrigin: "300px 250px" }}>
              <Props />
            </motion.g>
          </AnimatePresence>

          {/* clarity path: stones light up with progress */}
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={300 + i * 34} cy={262 - (i % 2) * 3} rx="11" ry="4" fill={progress > i / 5 ? "#ffd166" : "var(--island-rock)"} stroke={S.ink} strokeWidth="1.4"
              style={{ transition: "fill .5s ease" }} />
          ))}
          {/* Brie stands on the island's front edge and floats with it */}
          <Brie x={150} y={270 - brieSize * 1.12} mood={mood} size={brieSize} carry={carry ?? (mood === "carry" ? SCENE_CARRY[scene] : "none")} />
          {progress >= 1 && (
            <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} style={{ transformOrigin: "306px 230px" }}>
              <path d="M306 230 L306 196" {...line} />
              <path d="M306 197 L330 204 L306 212 Z" fill="#ffd166" {...line} />
            </motion.g>
          )}
        </motion.g>
      </svg>

      {showLabel && (
        <p className="absolute bottom-[6%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface-strong/80 px-3 py-1 text-[11px] font-bold tracking-wide text-soft shadow-sm backdrop-blur">
          {SCENE_LABEL[scene]}
        </p>
      )}
    </div>
  );
}
