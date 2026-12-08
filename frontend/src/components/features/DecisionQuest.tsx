"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Sparkles, Undo2, Wand2 } from "lucide-react";
import { Fragment, useState } from "react";
import { ApiError, decisionOptions } from "@/lib/api";
import { burstFrom } from "@/lib/burst";
import type { Resolution } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";
import Brie from "../world/Brie";

export type OpenDecision = { id: string; kind: "missing" | "unclear" | "conflict"; decision: string; detail: string };

/** First sentence only, so every card says why it matters in one line. */
function short(t: string) {
  const first = t.split(/(?<=[.!?])\s/)[0]?.trim() ?? "";
  return first.length > 150 ? first.slice(0, 147).trimEnd() + "…" : first;
}

const GROUP_TITLE = { missing: "Missing decisions", conflict: "Open conflicts", unclear: "Unclear requirements" };

export function openDecisions(r: AnalysisResult): OpenDecision[] {
  return [
    ...r.missing.map((m) => ({ id: m.id, kind: "missing" as const, decision: m.decision, detail: short(m.why_it_matters || m.what_is_missing) })),
    ...r.conflicts.filter((c) => !c.resolved_by).map((c) => ({ id: c.id, kind: "conflict" as const, decision: c.summary, detail: short(c.explanation) })),
    ...r.unclear.map((u) => ({ id: u.id, kind: "unclear" as const, decision: u.statement, detail: short(u.reason) })),
  ];
}

const KIND_LABEL = { missing: "Missing decision", conflict: "Open conflict", unclear: "Unclear requirement" };
const KIND_COLOR = { missing: "var(--st-missing)", conflict: "var(--st-conflicts)", unclear: "var(--st-unclear)" };
export const MAX_RESOLUTIONS = 20;

/** Is this resolution already part of the current analysis (sent as an answer last time)? */
const loose = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
const isApplied = (r: AnalysisResult, res: Resolution) =>
  r.answers.some((a) => a.question === res.decision && loose(a.text) === loose(res.custom || res.selected));

/**
 * Decision Quest: settle the open items of the analysis.
 * Option suggestions come from the backend's Decision Guide agent; the user's chosen or custom
 * answer is sent with the next analysis as an explicit answer, so it can become real evidence.
 */
export default function DecisionQuest({
  r, request, resolutions, options, onOptions, onResolve, onUnresolve, onApply,
}: {
  r: AnalysisResult; request: string; resolutions: Record<string, Resolution>; options: Record<string, string[]>;
  onOptions: (o: Record<string, string[]>) => void; onResolve: (key: string, res: Resolution) => void; onUnresolve: (key: string) => void; onApply: () => void;
}) {
  const items = openDecisions(r);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const keyOf = (d: OpenDecision) => `DQ-${d.id}`;
  const pending = Object.entries(resolutions).filter(([, v]) => !isApplied(r, v));
  const applied = Object.entries(resolutions).filter(([, v]) => isApplied(r, v));
  const resolvedHere = items.filter((d) => resolutions[keyOf(d)]).length;
  const full = Object.keys(resolutions).length >= MAX_RESOLUTIONS;
  const missingOptions = items.filter((d) => !options[d.decision]).slice(0, 15);

  const fetchOptions = async () => {
    setLoading(true);
    setError(null);
    try {
      const got = await decisionOptions(request, missingOptions.map((d) => ({ id: d.id, decision: d.decision, detail: d.detail })));
      const byDecision: Record<string, string[]> = {};
      missingOptions.forEach((d) => { if (got[d.id]?.length) byDecision[d.decision] = got[d.id]; });
      onOptions(byDecision);
      if (!Object.keys(byDecision).length) setError("The agents did not suggest options this time. You can still write your own answer.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the agents for suggestions.");
    } finally {
      setLoading(false);
    }
  };

  const save = (d: OpenDecision, selected: string, custom?: string, el?: HTMLElement) => {
    if (full && !resolutions[keyOf(d)]) return;
    onResolve(keyOf(d), { decision: d.decision, selected, custom });
    if (el) burstFrom(el, 12);
  };

  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-24 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-label text-xs font-semibold uppercase tracking-[.18em] text-accent">Decision Quest</p>
          <h1 className="font-display mt-2 text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.02] text-ink">Settle what&apos;s still open.</h1>
          <p className="mt-3 text-[15px] text-soft">Pick an answer or write your own. Applying re-runs the analysis with your decisions as evidence.</p>
        </div>
        <div className="flex items-center gap-3">
          <Brie mood={pending.length ? "carry" : resolvedHere === items.length && items.length ? "cheer" : "think"} carry="flag" size={72} />
          <div>
            <p className="font-display text-4xl leading-none text-ink">{resolvedHere}<span className="text-xl text-faint">/{items.length}</span></p>
            <p className="text-xs font-semibold text-soft">decided on this map</p>
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <div className="glass mt-6 overflow-x-auto rounded-[22px] px-5 py-4" aria-hidden>
          <div className="relative flex min-w-max items-center gap-0">
            {items.map((d, i) => {
              const done = !!resolutions[keyOf(d)];
              return (
                <div key={d.id} className="flex items-center">
                  <motion.span animate={done ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: 0.4 }} title={d.decision}
                    className="grid h-8 w-8 place-items-center rounded-full border-2 font-label text-[11px] font-bold"
                    style={{ borderColor: KIND_COLOR[d.kind], background: done ? KIND_COLOR[d.kind] : "var(--surface-strong)", color: done ? "#fff" : "var(--text)" }}>
                    {done ? "✓" : d.id}
                  </motion.span>
                  {i < items.length - 1 && <span className="h-0.5 w-8 sm:w-12" style={{ background: done ? KIND_COLOR[d.kind] : "var(--line)" }} />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {missingOptions.length > 0 && (
          <button onClick={fetchOptions} disabled={loading} className="glass flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-strong disabled:opacity-60">
            {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Sparkles size={15} className="text-accent" aria-hidden />}
            {loading ? "Asking the Decision Guide…" : `Suggest options for ${missingOptions.length} item${missingOptions.length === 1 ? "" : "s"}`}
          </button>
        )}
        <motion.button whileTap={{ scale: 0.96 }} disabled={!pending.length} onClick={onApply} className="btn-primary flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold">
          <Wand2 size={15} aria-hidden /> {pending.length ? `Apply ${pending.length} decision${pending.length === 1 ? "" : "s"} and reanalyse` : "Choose answers to apply"}
        </motion.button>
        {full && <span className="text-sm text-[var(--st-missing)]">You can keep up to {MAX_RESOLUTIONS} decisions at once.</span>}
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-4 py-2.5 text-sm text-ink">{error}</p>}

      {items.length === 0 ? (
        <div className="mt-10 rounded-[28px] bg-accent-soft p-8 text-center">
          <p className="font-display text-3xl text-ink">Nothing left to decide.</p>
          <p className="mt-2 text-soft">Every requirement in this analysis is confirmed or settled.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {items.map((d, i) => {
            const key = keyOf(d);
            const heading = i === 0 || items[i - 1].kind !== d.kind;
            const res = resolutions[key];
            const opts = options[d.decision] ?? [];
            const draft = drafts[key] ?? (res?.custom ?? "");
            return (
              <Fragment key={key}>
              {heading && (
                <li className="col-span-full mt-4 flex items-center gap-2 first:mt-0">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND_COLOR[d.kind] }} />
                  <h2 className="font-display text-2xl text-ink">{GROUP_TITLE[d.kind]}</h2>
                  <span className="font-label text-sm text-faint">{items.filter((x) => x.kind === d.kind).length}</span>
                </li>
              )}
              <motion.li initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}
                className={`glass relative overflow-hidden rounded-[24px] p-5 transition-shadow ${res ? "ring-2 ring-[var(--accent)]" : ""}`}>
                <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: KIND_COLOR[d.kind] }} aria-hidden />
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-bold" style={{ color: KIND_COLOR[d.kind] }}>{KIND_LABEL[d.kind]} · {d.id}</p>
                  {res && (
                    <button onClick={() => onUnresolve(key)} className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-soft hover:text-ink" aria-label={`Undo decision for ${d.decision}`}>
                      <Undo2 size={12} aria-hidden /> Undo
                    </button>
                  )}
                </div>
                <h3 className="mt-1 text-[17px] font-semibold leading-snug text-ink">{d.decision}</h3>
                <p className="mt-1 text-[15px] text-soft">{d.detail}</p>
                {opts.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={`Options for ${d.decision}`}>
                    {opts.map((o) => {
                      const on = res?.selected === o && !res.custom;
                      return (
                        <motion.button key={o} role="radio" aria-checked={on} whileHover={{ y: -2 }} whileTap={{ scale: 0.95 }}
                          onClick={(e) => save(d, o, undefined, e.currentTarget)}
                          className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${on ? "border-transparent bg-[var(--btn-bg)] text-[var(--btn-text)] shadow-[0_8px_20px_-10px_var(--btn-glow)]" : "border-line bg-surface text-ink hover:border-[var(--accent)]"}`}>
                          {on && <Check size={13} className="mr-1 inline" aria-hidden />}{o}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
                {opts.length > 0 && <p className="mt-2 text-[11px] text-faint">Options are AI suggestions; nothing is decided until you pick one.</p>}
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) save(d, "Other", draft.trim(), e.currentTarget.querySelector("button") ?? undefined); }}>
                  <label htmlFor={`dq-${key}`} className="sr-only">Your own answer for {d.decision}</label>
                  <input id={`dq-${key}`} value={draft} maxLength={200} onChange={(e) => setDrafts((p) => ({ ...p, [key]: e.target.value }))}
                    placeholder="Or write your own answer" className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink outline-none focus:border-[var(--accent)]" />
                  <button disabled={!draft.trim() || (full && !res)} className="btn-primary rounded-full px-4 text-sm font-bold">Save</button>
                </form>
                <AnimatePresence>
                  {res && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 text-sm font-semibold text-[var(--st-confirmed)]">
                      Your decision: {res.custom || res.selected} <span className="font-normal text-faint">(applies on next analysis)</span>
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.li>
              </Fragment>
            );
          })}
        </ul>
      )}

      {applied.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-2xl text-ink">Decisions already in this analysis</h2>
          <p className="text-sm text-soft">These were sent as your answers and are now evidence the agents can quote.</p>
          <ul className="mt-3 space-y-2">
            {applied.map(([key, v]) => (
              <li key={key} className="glass flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm">
                <span><span className="text-soft">{v.decision}: </span><span className="font-semibold text-ink">{v.custom || v.selected}</span></span>
                <button onClick={() => onUnresolve(key)} className="shrink-0 text-xs font-semibold text-soft hover:text-ink">Remove next time</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
