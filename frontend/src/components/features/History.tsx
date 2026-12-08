"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, FolderOpen, Minus, Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { compare, CAT_LABEL } from "@/lib/diff";
import { listProjects, Project, removeProject } from "@/lib/history";
import type { Version } from "@/lib/session";
import { ViewHeader } from "../ui/Toast";
import Brie from "../world/Brie";
import { SCENE_LABEL } from "../world/IdeaIsland";
import type { Scene } from "@/lib/types";

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Changes({ before, after }: { before: Version; after: Version }) {
  const c = compare(before.result, after.result);
  return (
    <div className="mt-3 rounded-2xl bg-accent-soft/60 p-4 text-[15px]">
      <p className="text-ink">
        Clarity {before.result.clarity.score} → {after.result.clarity.score}
        <span className={`ml-2 font-label font-bold ${c.delta > 0 ? "text-[var(--st-confirmed)]" : c.delta < 0 ? "text-[var(--st-missing)]" : "text-faint"}`}>{c.delta > 0 ? `+${c.delta}` : c.delta}</span>
        {c.requestChanged && <span className="text-soft"> · request edited</span>}
        {c.answersAdded.length > 0 && <span className="text-soft"> · {c.answersAdded.length} new answer{c.answersAdded.length === 1 ? "" : "s"}</span>}
      </p>
      {c.touched.length === 0 ? <p className="mt-1 text-soft">No differences in the findings.</p> : (
        <ul className="mt-2 space-y-1.5">
          {c.touched.map((k) => {
            const d = c.diffs[k];
            return (
              <li key={k}>
                <span className="font-semibold text-ink">{CAT_LABEL[k]}: </span>
                {d.added.map((e) => <span key={`a${e.id}`} className="mr-2 inline-flex items-center gap-1 text-[var(--st-confirmed)]"><Plus size={13} aria-label="added" />{e.text}</span>)}
                {d.removed.map((e) => <span key={`r${e.id}`} className="mr-2 inline-flex items-center gap-1 text-[var(--st-missing)] line-through"><Minus size={13} aria-label="removed" />{e.text}</span>)}
                {d.changed.map((e) => <span key={`c${e.after.id}`} className="mr-2 inline-flex items-center gap-1 text-soft"><RefreshCw size={12} aria-label="changed" />{e.after.text}</span>)}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * History: every analysed project in this browser. Reopen a brief, see when it was updated,
 * compare an analysis with the one before it, or restore an earlier version.
 */
export default function History({ currentId, onOpen, onRestore, onClose }: {
  currentId: string | null; onOpen: (p: Project) => void; onRestore: (p: Project, v: Version) => void; onClose: () => void;
}) {
  const [projects, setProjects] = useState<Project[]>(() => (typeof window === "undefined" ? [] : listProjects()));
  const [openId, setOpenId] = useState<string | null>(currentId);
  const [diffFor, setDiffFor] = useState<string | null>(null);

  return (
    <section className="relative mx-auto max-w-5xl px-4 pb-24 md:px-8">
      <ViewHeader eyebrow="History" title="Every brief you've shaped.">
        <button onClick={onClose} className="glass flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink"><ArrowRight size={15} aria-hidden className="rotate-180" /> Back</button>
      </ViewHeader>
      <p className="mt-3 text-[15px] text-soft">Saved in this browser only. Up to 12 projects, each with its last five analyses.</p>

      {projects.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[28px] bg-accent-soft/60 p-10 text-center">
          <Brie mood="sleepy" size={90} />
          <p className="font-display mt-3 text-3xl text-ink">No briefs yet.</p>
          <p className="mt-1 text-soft">Your analysed projects will appear here automatically.</p>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {projects.map((p, i) => {
            const versions = p.session.versions;
            const expanded = openId === p.id;
            return (
              <motion.li key={p.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }} className="glass overflow-hidden rounded-[26px]">
                <div className="flex flex-wrap items-center gap-4 p-5">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-soft font-label text-xl font-bold text-ink" title="Clarity score">{p.score}</div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate text-2xl text-ink">{p.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 font-label text-[13px] text-soft">
                      <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> Updated {fmt(p.updatedAt)}</span>
                      <span>{versions.length} version{versions.length === 1 ? "" : "s"}</span>
                      <span>{SCENE_LABEL[p.scene as Scene] ?? p.scene}</span>
                      {p.id === currentId && <span className="rounded-full bg-[var(--accent)] px-2 text-[11px] font-bold text-[var(--btn-text)]">Open now</span>}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setOpenId(expanded ? null : p.id)} aria-expanded={expanded} className="glass rounded-full px-4 py-2 text-sm font-semibold text-ink">{expanded ? "Hide versions" : "Versions"}</button>
                    <button onClick={() => onOpen(p)} className="btn-primary flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold"><FolderOpen size={15} aria-hidden /> Reopen</button>
                    <button onClick={() => { removeProject(p.id); setProjects(listProjects()); }} aria-label={`Delete ${p.title}`} className="rounded-full p-2 text-faint hover:text-[var(--st-missing)]"><Trash2 size={16} /></button>
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="relative border-t border-line px-5 pb-5 pt-2">
                      {[...versions].reverse().map((v, idx, arr) => {
                        const prev = arr[idx + 1];
                        const latest = idx === 0;
                        return (
                          <li key={v.id} className="relative border-l-2 border-dashed border-line py-3 pl-6">
                            <span className={`absolute -left-[7px] top-5 h-3 w-3 rounded-full ${latest ? "bg-[var(--accent)]" : "bg-[var(--line)]"}`} />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[15px] text-ink"><span className="font-semibold">{v.label}</span> <span className="font-label text-soft">· {fmt(v.at)} · clarity {v.result.clarity.score}</span></p>
                              <div className="flex gap-2">
                                {prev && <button onClick={() => setDiffFor(diffFor === v.id ? null : v.id)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-accent hover:bg-accent-soft">{diffFor === v.id ? "Hide changes" : "What changed"}</button>}
                                {!latest && <button onClick={() => onRestore(p, v)} className="glass flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-ink"><RotateCcw size={13} aria-hidden /> Restore</button>}
                              </div>
                            </div>
                            {prev && diffFor === v.id && <Changes before={prev} after={v} />}
                          </li>
                        );
                      })}
                    </motion.ol>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
