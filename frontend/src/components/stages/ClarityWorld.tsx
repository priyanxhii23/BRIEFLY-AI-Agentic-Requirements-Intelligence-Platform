"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import type { Scene } from "@/lib/types";
import Brie from "../world/Brie";
import { SCENE_LABEL } from "../world/IdeaIsland";
import type { AnalysisResult, Evidence, EvidenceUnit } from "@/lib/types";

export type Category = "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies";

export const CATS: { key: Category; label: string; hint: string; color: string; pos: { x: number; y: number } }[] = [
  { key: "confirmed", label: "Confirmed", hint: "Backed by your own words", color: "var(--st-confirmed)", pos: { x: 25, y: 16 } },
  { key: "unclear", label: "Unclear", hint: "Mentioned, but vague", color: "var(--st-unclear)", pos: { x: 75, y: 16 } },
  { key: "missing", label: "Missing", hint: "Decisions not made yet", color: "var(--st-missing)", pos: { x: 89, y: 50 } },
  { key: "conflicts", label: "Conflicts", hint: "Statements that clash", color: "var(--st-conflicts)", pos: { x: 72, y: 84 } },
  { key: "risks", label: "Risks", hint: "What could go wrong", color: "var(--st-risks)", pos: { x: 28, y: 84 } },
  { key: "dependencies", label: "Dependencies", hint: "What waits on what", color: "var(--st-dependencies)", pos: { x: 11, y: 50 } },
];

/** Abstract symbol per category, drawn rather than taken from an icon set. */
export function Glyph({ k, color }: { k: Category; color: string }) {
  const s = { stroke: color, strokeWidth: 2, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
      {k === "confirmed" && <><circle cx="17" cy="17" r="11" {...s} /><path d="M11.5 17.5l3.6 3.6 7.4-8" {...s} /></>}
      {k === "unclear" && <><circle cx="17" cy="17" r="11" {...s} strokeDasharray="3 4" /><circle cx="17" cy="17" r="3" fill={color} /></>}
      {k === "missing" && <><rect x="7" y="7" width="20" height="20" rx="6" {...s} strokeDasharray="4 3.5" /><path d="M17 12v6M17 22v.5" {...s} /></>}
      {k === "conflicts" && <><circle cx="12" cy="17" r="7" {...s} /><circle cx="22" cy="17" r="7" {...s} /></>}
      {k === "risks" && <><path d="M17 6l11 20H6z" {...s} strokeLinejoin="round" /><path d="M17 14v5M17 22.5v.3" {...s} /></>}
      {k === "dependencies" && <><circle cx="9" cy="24" r="3.5" {...s} /><circle cx="25" cy="10" r="3.5" {...s} /><path d="M12 22c6-2 6-8 10.5-10" {...s} /></>}
    </svg>
  );
}

export function Quote({ ev, units }: { ev: Evidence; units: Record<string, EvidenceUnit> }) {
  const unit = units[ev.unit_id];
  if (!unit) return null;
  const idx = unit.text.toLowerCase().indexOf(ev.quote.toLowerCase());
  const where = unit.kind === "answer" ? `Your answer ${unit.id}` : `Your request, sentence ${unit.id.slice(1)}`;
  return (
    <figure className="mt-2 rounded-xl bg-accent-soft/40 px-3 py-2 text-sm">
      <blockquote className="text-soft">
        {idx >= 0 ? (
          <>
            {unit.text.slice(0, idx)}
            <mark className="rounded bg-[color-mix(in_srgb,var(--prop-1)_70%,transparent)] px-0.5 text-[#29283d]">{unit.text.slice(idx, idx + ev.quote.length)}</mark>
            {unit.text.slice(idx + ev.quote.length)}
          </>
        ) : (
          <mark className="rounded bg-[color-mix(in_srgb,var(--prop-1)_70%,transparent)] px-0.5 text-[#29283d]">{ev.quote}</mark>
        )}
      </blockquote>
      <figcaption className="mt-1 text-xs font-semibold text-faint">
        {where}
        {unit.kind === "answer" && unit.question ? `: ${unit.question}` : ""}
      </figcaption>
    </figure>
  );
}

export function Panel({ cat, r, onClose }: { cat: (typeof CATS)[number]; r: AnalysisResult; onClose: () => void }) {
  const units = Object.fromEntries([...r.sentences, ...r.answers].map((u) => [u.id, u]));
  const nameOf = (id: string) =>
    r.confirmed.find((c) => c.id === id)?.statement ?? r.unclear.find((u) => u.id === id)?.statement ?? r.missing.find((m) => m.id === id)?.decision ?? id;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const Item = ({ children }: { children: ReactNode }) => (
    <li className="rounded-2xl border border-line bg-surface-strong p-4">{children}</li>
  );
  const empty = <p className="rounded-2xl bg-accent-soft/40 p-4 text-soft">Nothing in this category for your request.</p>;

  let body: ReactNode;
  switch (cat.key) {
    case "confirmed":
      body = r.confirmed.length ? r.confirmed.map((c) => (
        <Item key={c.id}><p className="font-semibold text-ink">{c.statement}</p><p className="text-xs text-faint">{c.category} · {c.id}</p>{c.evidence.map((e, i) => <Quote key={i} ev={e} units={units} />)}</Item>
      )) : empty;
      break;
    case "unclear":
      body = r.unclear.length ? r.unclear.map((u) => (
        <Item key={u.id}><p className="font-semibold text-ink">{u.statement}</p><p className="mt-1 text-sm text-soft"><span className="font-semibold text-ink">Why it&apos;s unclear: </span>{u.reason}</p>{u.evidence.map((e, i) => <Quote key={i} ev={e} units={units} />)}</Item>
      )) : empty;
      break;
    case "missing":
      body = r.missing.length ? r.missing.map((m) => (
        <Item key={m.id}>
          <div className="flex items-start justify-between gap-3"><p className="font-semibold text-ink">{m.decision}</p>
            <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
              {m.source === "knowledge_base" ? "Knowledge base suggestion" : m.source === "answer_undecided" ? "You marked undecided" : "AI suggestion"}
            </span></div>
          <p className="mt-1 text-sm text-soft"><span className="font-semibold text-ink">Missing: </span>{m.what_is_missing}</p>
          <p className="mt-1 text-sm text-soft"><span className="font-semibold text-ink">Why it matters: </span>{m.why_it_matters}</p>
        </Item>
      )) : empty;
      break;
    case "conflicts":
      body = r.conflicts.length ? r.conflicts.map((c) => (
        <Item key={c.id}>
          <p className="font-semibold text-ink">{c.summary}</p>
          <Quote ev={c.statement_a} units={units} /><p className="my-1 text-center text-xs font-semibold text-faint">conflicts with</p><Quote ev={c.statement_b} units={units} />
          <p className="mt-2 text-sm text-soft">{c.explanation}</p>
          <p className={`mt-2 text-sm font-semibold ${c.resolved_by ? "text-[var(--st-confirmed)]" : "text-[var(--st-conflicts)]"}`}>
            {c.resolved_by ? `Settled by your answer ${c.resolved_by}: “${units[c.resolved_by]?.text}”` : "Still open: worth asking your client."}
          </p>
        </Item>
      )) : empty;
      break;
    case "risks":
      body = r.risks.length ? r.risks.map((k) => (
        <Item key={k.id}>
          <div className="flex items-start justify-between gap-3"><p className="font-semibold text-ink">{k.title}</p><span className="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize text-[#29283d]" style={{ background: k.severity === "high" ? "#f6b1a1" : k.severity === "medium" ? "#f3d59c" : "#cfe7dc" }}>{k.severity}</span></div>
          <p className="mt-1 text-sm text-soft">{k.description}</p>
          <p className="mt-1 text-sm text-soft"><span className="font-semibold text-ink">Impact: </span>{k.impact}</p>
          {k.related_ids.length > 0 && <p className="mt-2 text-xs text-faint">Related: {k.related_ids.map(nameOf).join("; ")}</p>}
        </Item>
      )) : empty;
      break;
    case "dependencies":
      body = r.dependencies.length ? r.dependencies.map((d) => (
        <Item key={d.id}>
          <p className="text-ink"><span className="font-semibold">{nameOf(d.from_id)}</span> <span className="text-accent">{d.relation}</span> <span className="font-semibold">{nameOf(d.to_id)}</span></p>
          <p className="mt-1 text-sm text-soft">{d.explanation}</p>
        </Item>
      )) : empty;
  }

  return (
    <motion.aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="panel-title"
      initial={{ opacity: 0, y: 40, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 240, damping: 26 }}
      className="glass fixed inset-x-3 bottom-24 top-20 z-40 flex flex-col overflow-hidden rounded-[28px] bg-surface-strong md:inset-x-auto md:right-6 md:w-[460px]"
    >
      <header className="flex items-start gap-3 border-b border-line p-5" style={{ background: `color-mix(in srgb, ${cat.color} 14%, transparent)` }}>
        <Glyph k={cat.key} color={cat.color} />
        <div className="flex-1">
          <h2 id="panel-title" className="font-display text-2xl font-light text-ink">{cat.label}</h2>
          <p className="text-sm text-soft">{cat.hint}</p>
        </div>
        <button ref={closeRef} onClick={onClose} aria-label="Close panel" className="grid h-9 w-9 place-items-center rounded-full text-soft hover:bg-accent-soft hover:text-ink"><X size={18} /></button>
      </header>
      <ul className="flex-1 space-y-3 overflow-y-auto p-5">{body}</ul>
    </motion.aside>
  );
}

const ink = "var(--prop-ink)";
const ln = { stroke: ink, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Where each district floats in the 1000 x 580 world. */
const PLACE: Record<Category, { x: number; y: number; w: number }> = {
  confirmed: { x: 190, y: 150, w: 250 },
  unclear: { x: 500, y: 92, w: 210 },
  missing: { x: 810, y: 150, w: 250 },
  risks: { x: 180, y: 420, w: 220 },
  dependencies: { x: 500, y: 500, w: 190 },
  conflicts: { x: 820, y: 420, w: 230 },
};
const CORE = { x: 500, y: 300 };

function Islet({ x, y, w, color, children, dim }: { x: number; y: number; w: number; color: string; children?: ReactNode; dim?: boolean }) {
  const h = w * 0.2;
  return (
    <g opacity={dim ? 0.45 : 1} style={{ transition: "opacity .3s" }}>
      <path d={`M${x - w / 2} ${y} C${x - w / 2.4} ${y + h * 1.1} ${x - w / 6} ${y + h * 1.3} ${x - w / 12} ${y + h * 1.75} Q${x} ${y + h * 2.1} ${x + w / 12} ${y + h * 1.75} C${x + w / 6} ${y + h * 1.3} ${x + w / 2.4} ${y + h * 1.1} ${x + w / 2} ${y} Z`} fill="var(--island-rock-2)" {...ln} />
      <path d={`M${x - w / 4} ${y + h * 0.9} l${w / 14} ${h * 0.25} M${x + w / 6} ${y + h * 1.05} l${w / 16} ${-h * 0.2}`} stroke="var(--island-rock-3)" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
      <ellipse cx={x} cy={y} rx={w / 2} ry={h * 0.75} fill="var(--island-top)" {...ln} />
      <ellipse cx={x} cy={y - 2} rx={w / 2 - 10} ry={h * 0.5} fill={`color-mix(in srgb, ${color} 18%, transparent)`} />
      {children}
    </g>
  );
}

/** Lays out up to `max` slots in rows on an islet's surface. */
function slots(n: number, x: number, y: number, w: number, max = 8) {
  const k = Math.min(n, max);
  const perRow = k <= 4 ? Math.max(1, k) : Math.min(4, Math.ceil(k / 2));
  return Array.from({ length: k }, (_, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const inRow = Math.min(perRow, k - row * perRow);
    const span = (w * 0.62) / Math.max(1, perRow);
    return { x: x + (col - (inRow - 1) / 2) * span, y: y - 6 - row * 22 + (row ? 0 : 6) };
  });
}

function District({ k, n }: { k: Category; n: number }) {
  const { x, y, w } = PLACE[k];
  const color = CATS.find((c) => c.key === k)!.color;
  const pts = slots(n, x, y, w);
  if (n === 0) return <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-faint)">all clear</text>;
  return (
    <g>
      {pts.map((p, i) => {
        switch (k) {
          case "confirmed": // finished little buildings
            return (
              <g key={i} className="pop-in" style={{ animationDelay: `${0.35 + i * 0.07}s`, transformOrigin: `${p.x}px ${p.y}px` }}>
                <rect x={p.x - 11} y={p.y - 20} width="22" height="20" rx="2" fill="var(--prop-4)" {...ln} />
                <path d={`M${p.x - 14} ${p.y - 19} L${p.x} ${p.y - 32} L${p.x + 14} ${p.y - 19} Z`} fill={color} {...ln} />
                <rect x={p.x - 4} y={p.y - 10} width="8" height="10" fill="var(--prop-3)" {...ln} strokeWidth={1.4} />
              </g>
            );
          case "unclear": // half-built scaffolds in fog
            return (
              <g key={i}>
                <rect x={p.x - 11} y={p.y - 24} width="22" height="24" fill="none" stroke={color} strokeWidth="2" strokeDasharray="4 3" />
                <rect x={p.x - 11} y={p.y - 10} width="22" height="10" fill="var(--prop-4)" {...ln} strokeWidth={1.6} />
                <path d={`M${p.x - 11} ${p.y - 24} L${p.x + 11} ${p.y - 10} M${p.x + 11} ${p.y - 24} L${p.x - 11} ${p.y - 10}`} stroke={color} strokeWidth="1.2" />
              </g>
            );
          case "missing": // empty plots with question signs
            return (
              <g key={i}>
                <ellipse cx={p.x} cy={p.y - 2} rx="13" ry="5" fill="none" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
                <path d={`M${p.x} ${p.y - 2} V${p.y - 22}`} {...ln} strokeWidth={1.6} />
                <rect x={p.x - 8} y={p.y - 32} width="16" height="12" rx="2" fill="var(--prop-4)" {...ln} strokeWidth={1.4} />
                <text x={p.x} y={p.y - 22.5} textAnchor="middle" fontSize="10" fontWeight="900" fill={color}>?</text>
              </g>
            );
          case "risks": // warning beacons
            return (
              <g key={i}>
                <path d={`M${p.x} ${p.y - 26} L${p.x + 12} ${p.y} H${p.x - 12} Z`} fill="#ffd166" {...ln} />
                <path d={`M${p.x} ${p.y - 17} V${p.y - 8} M${p.x} ${p.y - 4} v.5`} {...ln} strokeWidth={2.4} />
                <motion.circle cx={p.x} cy={p.y - 30} r="4" fill={color} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.2 }} />
              </g>
            );
          case "dependencies": // signposts
            return (
              <g key={i}>
                <path d={`M${p.x} ${p.y} V${p.y - 26}`} {...ln} />
                <path d={`M${p.x} ${p.y - 26} h14 l4 4 l-4 4 h-14 z`} fill={color} {...ln} strokeWidth={1.4} />
              </g>
            );
          case "conflicts": // two overlapping clashing stones
            return (
              <g key={i}>
                <circle cx={p.x - 5} cy={p.y - 12} r="9" fill={`color-mix(in srgb, ${color} 55%, var(--prop-4))`} {...ln} strokeWidth={1.6} />
                <circle cx={p.x + 5} cy={p.y - 12} r="9" fill="none" stroke={color} strokeWidth="2" />
                <motion.path d={`M${p.x - 1} ${p.y - 30} l4 6 h-4 l4 6`} stroke="#ffd166" strokeWidth="2" fill="none" animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.3 }} />
              </g>
            );
        }
      })}
      {n > 8 && <text x={x + w / 2 - 18} y={y - 30} fontSize="12" fontWeight="800" fill="var(--text)">+{n - 8}</text>}
    </g>
  );
}

/**
 * Clarity World: the analysis as a living archipelago.
 * Confirmed requirements are finished buildings, unclear ones are scaffolds, missing decisions
 * are empty plots, conflicts are clashing stones, risks are warning beacons, and dependencies
 * are the bridges and signposts that join everything. Every count comes from the analysis.
 */
export default function ClarityWorld({
  r, scene, onOpenBrief, onOpenUniverse, onOpenDecisions,
}: { r: AnalysisResult; scene: Scene; onOpenBrief: () => void; onOpenUniverse: () => void; onOpenDecisions: () => void }) {
  const [open, setOpen] = useState<Category | null>(null);
  const [hover, setHover] = useState<Category | null>(null);
  const counts: Record<Category, number> = {
    confirmed: r.confirmed.length, unclear: r.unclear.length, missing: r.missing.length,
    conflicts: r.conflicts.length, risks: r.risks.length, dependencies: r.dependencies.length,
  };
  const active = CATS.find((c) => c.key === open);
  const focus = hover ?? open;
  const openDecisions = r.missing.length + r.unclear.length + r.conflicts.filter((c) => !c.resolved_by).length;
  const c = 2 * Math.PI * 46;
  const key = (cat: Category) => (e: ReactKeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(open === cat ? null : cat); }
  };

  return (
    <section className="relative mx-auto max-w-7xl px-4 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-4 px-2">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-accent">Clarity World · {SCENE_LABEL[scene]}</p>
          <h1 className="font-display mt-1 text-balance text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.02] text-ink">{r.project_title}</h1>
          <p className="mt-2 text-soft">{r.objective}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={onOpenBrief} className="btn-primary rounded-full px-5 py-2.5 text-sm font-bold">Open the brief</motion.button>
          {openDecisions > 0 && <button onClick={onOpenDecisions} className="glass rounded-full px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-strong">Settle {openDecisions} open items</button>}
          <button onClick={onOpenUniverse} className="glass rounded-full px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-strong">Project Universe</button>
        </div>
      </div>

      <div className="relative mt-4">
        <svg viewBox="0 0 1000 600" className="mx-auto max-h-[calc(100dvh-240px)] min-h-[380px] w-full overflow-visible" role="group" aria-label="Clarity World map. Select a district to see its items.">
          {/* bridges = dependency pathways from the core to every district */}
          {CATS.map((cat) => {
            const p = PLACE[cat.key];
            const mx = (CORE.x + p.x) / 2, my = (CORE.y + p.y) / 2 + 30;
            const strong = cat.key === "dependencies" || focus === cat.key;
            return (
              <g key={cat.key}>
                <path d={`M${CORE.x} ${CORE.y} Q${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke="var(--island-rock-2)" strokeWidth="9" strokeLinecap="round" opacity=".55" />
                <path d={`M${CORE.x} ${CORE.y} Q${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke={strong ? cat.color : "var(--prop-4)"} strokeWidth="2.5" strokeDasharray="2 9"
                  strokeLinecap="round" className="energy-flow" opacity={counts[cat.key] ? 1 : 0.35} />
              </g>
            );
          })}

          {CATS.map((cat, i) => {
            const p = PLACE[cat.key];
            return (
              <motion.g
                key={cat.key}
                role="button"
                tabIndex={0}
                aria-label={`${cat.label} district: ${counts[cat.key]} items. ${cat.hint}`}
                aria-expanded={open === cat.key}
                onClick={() => setOpen(open === cat.key ? null : cat.key)}
                onKeyDown={key(cat.key)}
                onPointerEnter={() => setHover(cat.key)}
                onPointerLeave={() => setHover(null)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                style={{ cursor: "pointer", outline: "none" }}
                onFocus={() => setHover(cat.key)}
                onBlur={() => setHover(null)}
              >
                {/* fixed hit area: the district bobs inside it, so the target never runs from the pointer */}
                <rect x={p.x - p.w / 2 - 24} y={p.y - 80} width={p.w + 48} height={p.w * 0.62 + 110} rx="24" fill="transparent" />
                <motion.g animate={{ y: [0, -6, 0] }} transition={{ duration: 5 + i * 0.7, repeat: Infinity, ease: "easeInOut" }}>
                <ellipse className="ring" cx={p.x} cy={p.y} rx={p.w / 2 + 14} ry={p.w * 0.2} fill="none" stroke={cat.color} strokeWidth="3" opacity={open === cat.key || hover === cat.key ? 1 : 0} style={{ transition: "opacity .2s" }} />
                <Islet x={p.x} y={p.y} w={p.w} color={cat.color} dim={!!focus && focus !== cat.key}>
                  <District k={cat.key} n={counts[cat.key]} />
                </Islet>
                <g transform={`translate(${p.x} ${p.y + p.w * 0.2 + 40})`}>
                  <rect x="-70" y="-15" width="140" height="30" rx="15" fill="var(--surface-strong)" stroke={cat.color} strokeWidth="1.5" />
                  <circle cx="-54" cy="0" r="5" fill={cat.color} />
                  <text x="6" y="5" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text)">{cat.label} · {counts[cat.key]}</text>
                </g>
                </motion.g>
              </motion.g>
            );
          })}

          {/* the core island: the project and its clarity score */}
          <motion.g initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} style={{ transformOrigin: `${CORE.x}px ${CORE.y}px` }}>
            <Islet x={CORE.x} y={CORE.y + 40} w={230} color="var(--accent)" />
            <circle cx={CORE.x} cy={CORE.y - 20} r="58" fill="var(--surface-strong)" stroke="var(--line)" strokeWidth="1.5" />
            <circle cx={CORE.x} cy={CORE.y - 20} r="46" fill="none" stroke="var(--line)" strokeWidth="8" />
            <motion.circle cx={CORE.x} cy={CORE.y - 20} r="46" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" transform={`rotate(-90 ${CORE.x} ${CORE.y - 20})`}
              strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - r.clarity.score / 100) }} transition={{ duration: 1.4, ease: "easeOut", delay: 0.3 }} />
            <text x={CORE.x} y={CORE.y - 14} textAnchor="middle" fontSize="34" fill="var(--text)" style={{ fontFamily: "var(--font-serif), Georgia, serif" }}>{r.clarity.score}</text>
            <text x={CORE.x} y={CORE.y + 4} textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--text-soft)">CLARITY</text>
            <Brie x={CORE.x + 58} y={CORE.y - 26} size={58} mood={r.clarity.score >= 70 ? "cheer" : "idle"} title="Brie on the core island" />
          </motion.g>
        </svg>
      </div>

      {/* accessible district list (also the main control on small screens) */}
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {CATS.map((cat) => (
          <button key={cat.key} onClick={() => setOpen(open === cat.key ? null : cat.key)} aria-expanded={open === cat.key}
            className={`glass flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left transition-transform hover:-translate-y-0.5 ${open === cat.key ? "ring-2 ring-[var(--accent)]" : ""}`}
>
            <Glyph k={cat.key} color={cat.color} />
            <span><span className="block text-sm font-bold text-ink">{counts[cat.key]} {cat.label}</span><span className="block text-[11px] leading-tight text-soft">{cat.hint}</span></span>
          </button>
        ))}
      </div>
      <p className="mx-auto mt-5 max-w-2xl text-center text-sm text-soft">{r.clarity.explanation}</p>

      <AnimatePresence>{active && <Panel key={active.key} cat={active} r={r} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
