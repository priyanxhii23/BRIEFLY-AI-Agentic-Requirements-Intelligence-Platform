"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { BriefDoc, BriefItem, newKey } from "@/lib/brief";
import { burstFrom } from "@/lib/burst";
import Brie from "../world/Brie";

const PRIORITIES = ["High", "Medium", "Low"] as const;
const PRI_COLOR: Record<string, string> = { High: "var(--st-missing)", Medium: "var(--st-unclear)", Low: "var(--st-dependencies)" };
const GROUPS = [
  { key: "agreed", title: "Agreed deliverables", hint: "From your request or added by you" },
  { key: "tbc", title: "To be confirmed", hint: "Depend on a decision that is still missing" },
] as const;

const groupOf = (it: BriefItem) => (it.ref ? "tbc" : "agreed");
const level = (done: number) => Math.floor(done / 3) + 1;

/**
 * Deliverable Quest Board: the brief's deliverables checklist as quests.
 * It edits the same list as the Brief Studio, so ticking a quest here ticks it in the brief.
 */
export default function QuestBoard({ doc, onChange }: { doc: BriefDoc; onChange: (d: BriefDoc) => void }) {
  const items = doc.sections.deliverables;
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [draft, setDraft] = useState("");
  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  const set = (next: BriefItem[]) => onChange({ ...doc, sections: { ...doc.sections, deliverables: next }, edited: { ...doc.edited, deliverables: true } });
  const patch = (key: string, p: Partial<BriefItem>) => set(items.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const shown = items.filter((i) => filter === "all" || (filter === "done" ? i.done : !i.done));

  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-accent">Deliverable Quest Board</p>
          <h1 className="font-display mt-1 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.02] text-ink">Every deliverable is a quest.</h1>
          <p className="mt-3 text-soft">Set priorities, keep notes and tick quests off as they&apos;re agreed or delivered. Changes appear in the Brief Studio too.</p>
        </div>
        <div className="glass flex items-center gap-4 rounded-[24px] px-5 py-3">
          <Brie mood={pct === 100 ? "cheer" : done ? "carry" : "idle"} carry="box" size={64} />
          <div>
            <p className="text-xs font-bold text-soft">Level {level(done)} · {done}/{items.length} complete</p>
            <div className="mt-1.5 h-2.5 w-44 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-[var(--accent)]" animate={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-xs text-faint">{pct === 100 ? "All quests complete!" : `${3 - (done % 3)} more to level up`}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="glass flex rounded-full p-1" role="tablist" aria-label="Filter quests">
          {(["all", "pending", "done"] as const).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${filter === f ? "bg-surface-strong text-ink shadow-sm" : "text-soft hover:text-ink"}`}>{f}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; set([...items, { key: newKey(), text: draft.trim(), provenance: "user", done: false, priority: "Medium" }]); setDraft(""); }} className="flex gap-2">
          <label htmlFor="quest-new" className="sr-only">New deliverable</label>
          <input id="quest-new" value={draft} maxLength={160} onChange={(e) => setDraft(e.target.value)} placeholder="Add a deliverable" className="w-56 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink outline-none focus:border-[var(--accent)]" />
          <button disabled={!draft.trim()} className="btn-primary flex items-center gap-1 rounded-full px-4 text-sm font-bold"><Plus size={15} aria-hidden /> Add</button>
        </form>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {GROUPS.map((g) => {
          const list = shown.filter((i) => groupOf(i) === g.key);
          return (
            <div key={g.key}>
              <h2 className="font-display text-2xl text-ink">{g.title} <span className="text-base text-faint">{list.length}</span></h2>
              <p className="text-sm text-soft">{g.hint}</p>
              <ul className="mt-3 space-y-3">
                <AnimatePresence initial={false}>
                  {list.length === 0 && <li className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-faint">No quests here.</li>}
                  {list.map((it) => (
                    <motion.li key={it.key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                      className={`glass group rounded-[22px] p-4 transition-opacity ${it.done ? "opacity-70" : ""}`}>
                      <div className="flex items-start gap-3">
                        <motion.button whileTap={{ scale: 0.85 }} role="checkbox" aria-checked={!!it.done} aria-label={`Mark "${it.text}" ${it.done ? "not complete" : "complete"}`}
                          onClick={(e) => { if (!it.done) burstFrom(e.currentTarget, 14); patch(it.key, { done: !it.done }); }}
                          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 transition-colors ${it.done ? "border-[var(--st-confirmed)] bg-[var(--st-confirmed)] text-white" : "border-[var(--accent)] hover:bg-accent-soft"}`}>
                          {it.done && <Check size={15} strokeWidth={3} />}
                        </motion.button>
                        <div className="min-w-0 flex-1">
                          <p className={`font-semibold text-ink ${it.done ? "line-through" : ""}`}>{it.text || "Untitled quest"}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {PRIORITIES.map((p) => (
                              <button key={p} onClick={() => patch(it.key, { priority: it.priority === p ? undefined : p })} aria-pressed={it.priority === p}
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${it.priority === p ? "text-[#29283d]" : "border border-line text-soft hover:text-ink"}`}
                                style={it.priority === p ? { background: PRI_COLOR[p] } : undefined}>{p}</button>
                            ))}
                            <span className="ml-1 text-[11px] text-faint">{it.ref ? `waits on decision ${it.ref}` : ""}</span>
                          </div>
                          <label htmlFor={`note-${it.key}`} className="sr-only">Notes for {it.text}</label>
                          <textarea id={`note-${it.key}`} value={it.note ?? ""} rows={1} maxLength={400} onChange={(e) => patch(it.key, { note: e.target.value })} placeholder="Add a note"
                            className="mt-2 w-full resize-none rounded-xl border border-transparent bg-transparent px-2 py-1 text-sm text-soft outline-none transition-colors hover:border-line focus:border-[var(--accent)] focus:bg-surface" />
                        </div>
                        <button onClick={() => set(items.filter((x) => x.key !== it.key))} aria-label={`Remove "${it.text}"`} className="text-faint opacity-0 transition-opacity hover:text-[var(--st-missing)] focus:opacity-100 group-hover:opacity-100"><Trash2 size={15} /></button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
