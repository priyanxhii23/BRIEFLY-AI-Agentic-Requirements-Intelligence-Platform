"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { copyText, newKey } from "@/lib/brief";
import type { ScopeItem, ScopeZone } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";

export const ZONES: { key: ScopeZone; label: string; hint: string; color: string; r: [number, number] }[] = [
  { key: "in", label: "Included", hint: "Part of this project", color: "var(--st-confirmed)", r: [0, 95] },
  { key: "unclear", label: "Unclear", hint: "Needs a decision before it's in or out", color: "var(--st-unclear)", r: [105, 165] },
  { key: "later", label: "Future expansion", hint: "Good idea, not for now", color: "var(--st-dependencies)", r: [175, 225] },
  { key: "out", label: "Excluded", hint: "Explicitly not part of this project", color: "var(--st-missing)", r: [235, 270] },
];

const LATER = /\b(maybe|later|future|phase 2|phase two|eventually|someday|nice to have|could also|possibly)\b/i;

/** Initial scope from the analysis: confirmed = included, unclear and missing = unclear, tentative wording = future. */
export function deriveScope(r: AnalysisResult): ScopeItem[] {
  return [
    ...r.confirmed.map((c) => ({ key: c.id, ref: c.id, text: c.statement, zone: "in" as ScopeZone, origin: "analysis" as const })),
    ...r.unclear.map((u) => ({ key: u.id, ref: u.id, text: u.statement, zone: (LATER.test(u.statement + " " + u.reason) ? "later" : "unclear") as ScopeZone, origin: "analysis" as const })),
    ...r.missing.map((m) => ({ key: m.id, ref: m.id, text: m.decision, zone: "unclear" as ScopeZone, origin: "analysis" as const })),
  ];
}

export function scopeToMarkdown(items: ScopeItem[]): string {
  return ZONES.map((z) => {
    const list = items.filter((i) => i.zone === z.key);
    return `## ${z.label}\n${list.length ? list.map((i) => `- ${i.text}`).join("\n") : "_None._"}`;
  }).join("\n\n");
}

export default function ScopeRadar({ r, items, onChange }: { r: AnalysisResult; items: ScopeItem[]; onChange: (items: ScopeItem[]) => void }) {
  const reduce = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [draftZone, setDraftZone] = useState<ScopeZone>("in");
  const [toast, setToast] = useState<string | null>(null);

  const place = (zone: ScopeZone) => {
    const list = items.filter((i) => i.zone === zone);
    const z = ZONES.find((x) => x.key === zone)!;
    return Object.fromEntries(list.map((it, i) => {
      const a = (i / Math.max(list.length, 1)) * Math.PI * 2 + (zone === "in" ? 0.3 : zone === "unclear" ? 0.9 : zone === "later" ? 1.5 : 2.1);
      const rr = zone === "in" && list.length === 1 ? 0 : (z.r[0] + z.r[1]) / 2 + ((i % 2) - 0.5) * (z.r[1] - z.r[0]) * 0.45;
      return [it.key, { x: 300 + Math.cos(a) * rr, y: 300 + Math.sin(a) * rr }];
    }));
  };
  const pos: Record<string, { x: number; y: number }> = Object.assign({}, ...ZONES.map((z) => place(z.key)));
  const refKey = Object.fromEntries(items.filter((i) => i.ref).map((i) => [i.ref!, i.key]));
  const deps = r.dependencies.map((d) => [refKey[d.from_id], refKey[d.to_id], d.relation] as const).filter(([a, b]) => a && b && pos[a] && pos[b]);
  const selected = items.find((i) => i.key === sel);

  const move = (key: string, zone: ScopeZone) => onChange(items.map((i) => (i.key === key ? { ...i, zone } : i)));
  const flash = (t: string) => { setToast(t); window.setTimeout(() => setToast(null), 2000); };

  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-accent">Scope Radar</p>
          <h1 className="font-display mt-1 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.02] text-ink">Draw the boundary.</h1>
          <p className="mt-3 text-soft">Your first scope comes from the analysis. Move anything between rings: the closer to the centre, the more firmly it&apos;s in. Lines show dependencies the agents found.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { onChange(deriveScope(r)); flash("Scope reset from the analysis"); }} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><RotateCcw size={15} aria-hidden /> Reset</button>
          <button onClick={async () => flash((await copyText(scopeToMarkdown(items))) ? "Scope copied" : "Copy failed")} className="btn-primary flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold"><Copy size={15} aria-hidden /> Copy scope</button>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="glass relative rounded-[32px] p-3">
          <svg viewBox="0 0 600 600" className="w-full" role="img" aria-label={`Scope radar with ${items.length} items. Use the lists to move items.`}>
            {[...ZONES].reverse().map((z) => (
              <circle key={z.key} cx="300" cy="300" r={z.r[1]} fill={`color-mix(in srgb, ${z.color} ${z.key === "in" ? 16 : 7}%, transparent)`} stroke={z.color} strokeOpacity=".5" strokeWidth="1.5" strokeDasharray={z.key === "out" ? "5 6" : undefined} />
            ))}
            <g>
              <path d="M300 300 L300 30 A270 270 0 0 1 491 109 Z" fill="url(#sweep)" />
              {!reduce && <animateTransform attributeName="transform" type="rotate" from="0 300 300" to="360 300 300" dur="14s" repeatCount="indefinite" />}
            </g>
            <defs>
              <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--accent)" stopOpacity="0" /><stop offset="1" stopColor="var(--accent)" stopOpacity=".22" /></linearGradient>
            </defs>
            {ZONES.map((z) => <text key={z.key} x="300" y={300 - z.r[1] + 14} textAnchor="middle" fontSize="11" fontWeight="800" fill={z.color}>{z.label.toUpperCase()}</text>)}
            {deps.map(([a, b, rel], i) => (
              <path key={i} d={`M${pos[a].x} ${pos[a].y} Q300 300 ${pos[b].x} ${pos[b].y}`} fill="none" stroke="var(--st-dependencies)" strokeWidth="1.6" className="energy-flow" opacity={sel && sel !== a && sel !== b ? 0.15 : 0.9}>
                <title>{rel}</title>
              </path>
            ))}
            {items.map((it) => {
              const p = pos[it.key];
              if (!p) return null;
              const z = ZONES.find((x) => x.key === it.zone)!;
              return (
                <motion.g key={it.key} initial={false} animate={{ x: p.x, y: p.y }} transition={{ type: "spring", stiffness: 120, damping: 16 }}
                  onClick={() => setSel(sel === it.key ? null : it.key)} style={{ cursor: "pointer" }}>
                  <circle r={sel === it.key ? 13 : 9} fill={z.color} stroke="var(--surface-strong)" strokeWidth="3" />
                  {it.origin === "user" && <circle r="3" fill="var(--surface-strong)" />}
                  <title>{it.text}</title>
                </motion.g>
              );
            })}
          </svg>
          <AnimatePresence>
            {selected && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-4 bottom-4 rounded-2xl bg-surface-strong p-4 shadow-[var(--shadow)]">
                <p className="font-semibold text-ink">{selected.text}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ZONES.map((z) => (
                    <button key={z.key} onClick={() => move(selected.key, z.key)} aria-pressed={selected.zone === z.key}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${selected.zone === z.key ? "text-[#29283d]" : "border border-line text-soft hover:text-ink"}`}
                      style={selected.zone === z.key ? { background: z.color } : undefined}>{z.label}</button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-4">
          <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; onChange([...items, { key: newKey(), text: draft.trim(), zone: draftZone, origin: "user" }]); setDraft(""); }}
            className="glass rounded-2xl p-3">
            <label htmlFor="scope-new" className="text-xs font-bold text-soft">Add a boundary</label>
            <div className="mt-1.5 flex gap-2">
              <input id="scope-new" value={draft} maxLength={160} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Native mobile app" className="min-w-0 flex-1 rounded-full border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-[var(--accent)]" />
              <select aria-label="Zone" value={draftZone} onChange={(e) => setDraftZone(e.target.value as ScopeZone)} className="rounded-full border border-line bg-surface px-2 text-xs font-semibold text-ink">
                {ZONES.map((z) => <option key={z.key} value={z.key}>{z.label}</option>)}
              </select>
              <button disabled={!draft.trim()} aria-label="Add" className="btn-primary grid h-9 w-9 place-items-center rounded-full"><Plus size={16} /></button>
            </div>
          </form>
          {ZONES.map((z) => {
            const list = items.filter((i) => i.zone === z.key);
            return (
              <div key={z.key} className="glass rounded-2xl p-3">
                <p className="flex items-center gap-2 px-1 text-sm font-bold text-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ background: z.color }} />{z.label} <span className="text-faint">{list.length}</span></p>
                <p className="px-1 text-[11px] text-soft">{z.hint}</p>
                <ul className="mt-2 space-y-1">
                  {list.length === 0 && <li className="px-1 text-xs italic text-faint">Nothing here.</li>}
                  {list.map((it) => (
                    <li key={it.key} className={`group flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm ${sel === it.key ? "bg-accent-soft" : "hover:bg-accent-soft/50"}`}>
                      <button onClick={() => setSel(it.key)} className="min-w-0 flex-1 text-left text-ink">{it.text}{it.origin === "user" && <span className="ml-1.5 text-[10px] font-bold text-accent">added by you</span>}</button>
                      <select aria-label={`Move "${it.text}"`} value={it.zone} onChange={(e) => move(it.key, e.target.value as ScopeZone)} className="rounded-lg border border-line bg-surface px-1 py-0.5 text-[11px] text-soft">
                        {ZONES.map((zz) => <option key={zz.key} value={zz.key}>{zz.label}</option>)}
                      </select>
                      {it.origin === "user" && <button onClick={() => onChange(items.filter((x) => x.key !== it.key))} aria-label={`Remove "${it.text}"`} className="text-faint hover:text-[var(--st-missing)]"><Trash2 size={13} /></button>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>{toast && <motion.p role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="btn-primary fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold">{toast}</motion.p>}</AnimatePresence>
    </section>
  );
}
