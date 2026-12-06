"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AnalysisResult, Evidence, EvidenceUnit } from "@/lib/types";

export type Category = "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies";

const CATS: { key: Category; label: string; hint: string; color: string; pos: { x: number; y: number } }[] = [
  { key: "confirmed", label: "Confirmed", hint: "Backed by your own words", color: "var(--st-confirmed)", pos: { x: 25, y: 16 } },
  { key: "unclear", label: "Unclear", hint: "Mentioned, but vague", color: "var(--st-unclear)", pos: { x: 75, y: 16 } },
  { key: "missing", label: "Missing", hint: "Decisions not made yet", color: "var(--st-missing)", pos: { x: 89, y: 50 } },
  { key: "conflicts", label: "Conflicts", hint: "Statements that clash", color: "var(--st-conflicts)", pos: { x: 72, y: 84 } },
  { key: "risks", label: "Risks", hint: "What could go wrong", color: "var(--st-risks)", pos: { x: 28, y: 84 } },
  { key: "dependencies", label: "Dependencies", hint: "What waits on what", color: "var(--st-dependencies)", pos: { x: 11, y: 50 } },
];

/** Abstract symbol per category, drawn rather than taken from an icon set. */
function Glyph({ k, color }: { k: Category; color: string }) {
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

function Quote({ ev, units }: { ev: Evidence; units: Record<string, EvidenceUnit> }) {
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
            <mark className="rounded bg-[var(--peach)]/70 px-0.5 text-[#29283d]">{unit.text.slice(idx, idx + ev.quote.length)}</mark>
            {unit.text.slice(idx + ev.quote.length)}
          </>
        ) : (
          <mark className="rounded bg-[var(--peach)]/70 px-0.5 text-[#29283d]">{ev.quote}</mark>
        )}
      </blockquote>
      <figcaption className="mt-1 text-xs font-semibold text-faint">
        {where}
        {unit.kind === "answer" && unit.question ? `: ${unit.question}` : ""}
      </figcaption>
    </figure>
  );
}

function Panel({ cat, r, onClose }: { cat: (typeof CATS)[number]; r: AnalysisResult; onClose: () => void }) {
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

  const Item = ({ children }: { children: React.ReactNode }) => (
    <li className="rounded-2xl border border-line bg-surface-strong p-4">{children}</li>
  );
  const empty = <p className="rounded-2xl bg-accent-soft/40 p-4 text-soft">Nothing in this category for your request.</p>;

  let body: React.ReactNode;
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

function ScoreRing({ score }: { score: number }) {
  const c = 2 * Math.PI * 52;
  return (
    <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden>
      <circle cx="66" cy="66" r="52" fill="none" stroke="var(--line)" strokeWidth="8" />
      <motion.circle cx="66" cy="66" r="52" fill="none" stroke="var(--peach)" strokeWidth="8" strokeLinecap="round" transform="rotate(-90 66 66)"
        strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1.4, ease: "easeOut", delay: 0.3 }} />
    </svg>
  );
}

export default function Constellation({ r, onOpenBrief, onOpenGraph }: { r: AnalysisResult; onOpenBrief: () => void; onOpenGraph: () => void }) {
  const [open, setOpen] = useState<Category | null>(null);
  const counts: Record<Category, number> = {
    confirmed: r.confirmed.length, unclear: r.unclear.length, missing: r.missing.length,
    conflicts: r.conflicts.length, risks: r.risks.length, dependencies: r.dependencies.length,
  };
  const active = CATS.find((c) => c.key === open);

  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-28 pt-0">
      <div className="relative mx-auto flex w-full flex-col items-center gap-8 pt-4 md:block md:h-[max(560px,calc(100dvh-200px))] md:pt-0">
        <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {CATS.map((c) => (
            <line key={c.key} x1="50" y1="50" x2={c.pos.x} y2={c.pos.y} stroke="var(--periwinkle)" strokeWidth="0.25" strokeDasharray="0.8 1.2" vectorEffect="non-scaling-stroke" opacity={open && open !== c.key ? 0.25 : 0.8} />
          ))}
        </svg>

        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 16 }}
          className="flex w-[260px] flex-col items-center text-center md:absolute md:left-1/2 md:top-1/2 md:w-[280px] md:-translate-x-1/2 md:-translate-y-1/2">
          <div className="relative">
            <ScoreRing score={r.clarity.score} />
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <p className="font-display text-4xl font-light leading-none text-ink">{r.clarity.score}</p>
                <p className="mt-1 text-[11px] font-semibold text-soft">clarity score</p>
              </div>
            </div>
          </div>
          <h1 className="font-display mt-2 text-xl font-normal leading-tight text-ink md:text-2xl">{r.project_title}</h1>
          <p className="mt-1 line-clamp-2 text-xs text-soft">{r.objective}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={onOpenBrief} className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">Open the brief</motion.button>
            <button onClick={onOpenGraph} className="glass rounded-full px-4 py-2 text-sm font-semibold text-ink">Graph</button>
          </div>
        </motion.div>

        <div className="grid grid-cols-3 gap-x-4 gap-y-5 md:contents">
        {CATS.map((c, i) => (
          <motion.button
            key={c.key}
            onClick={() => setOpen(open === c.key ? null : c.key)}
            aria-expanded={open === c.key}
            aria-label={`${c.label}: ${counts[c.key]} items. ${c.hint}`}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ opacity: { delay: 0.15 + i * 0.08 }, scale: { delay: 0.15 + i * 0.08, type: "spring" } }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.96 }}
            className="md:absolute md:left-[var(--x)] md:top-[var(--y)] md:-translate-x-1/2 md:-translate-y-1/2"
            style={{ "--x": `${c.pos.x}%`, "--y": `${c.pos.y}%` } as React.CSSProperties}
          >
            <motion.span animate={{ y: [0, -6, 0] }} transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut" }} className="relative grid h-[88px] w-[88px] place-items-center rounded-full md:h-[120px] md:w-[120px]"
              style={{ background: `radial-gradient(circle at 35% 30%, var(--surface-strong), color-mix(in srgb, ${c.color} 22%, var(--surface)))`, boxShadow: `0 0 0 1.5px color-mix(in srgb, ${c.color} 55%, transparent), 0 0 ${open === c.key ? 46 : 26}px -4px ${c.color}` }}>
              <span className="flex flex-col items-center">
                <Glyph k={c.key} color={c.color} />
                <span className="font-display text-2xl leading-none text-ink md:text-3xl">{counts[c.key]}</span>
                <span className="mt-0.5 text-[11px] font-bold text-soft md:text-xs">{c.label}</span>
              </span>
            </motion.span>
          </motion.button>
        ))}
        </div>
      </div>

      <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-soft md:-mt-2">{r.clarity.explanation}</p>

      <AnimatePresence>{active && <Panel key={active.key} cat={active} r={r} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
