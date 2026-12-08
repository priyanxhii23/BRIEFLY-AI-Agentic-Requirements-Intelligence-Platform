"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, ShieldAlert, ShieldCheck, ShieldQuestion, Undo2, Wand2, X } from "lucide-react";
import { useState } from "react";
import { ApiError, scopeCheck } from "@/lib/api";
import { newKey } from "@/lib/brief";
import type { ScopeEntry } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";
import { ViewHeader } from "../ui/Toast";

export const VERDICT: Record<ScopeEntry["verdict"], { label: string; hint: string; color: string; Icon: typeof ShieldCheck }> = {
  already_covered: { label: "Already covered", hint: "The scope already says this.", color: "var(--st-confirmed)", Icon: ShieldCheck },
  related: { label: "Related", hint: "Refines something already in scope.", color: "var(--st-dependencies)", Icon: ShieldCheck },
  new: { label: "New, modest", hint: "New, but does not change the project's shape.", color: "var(--st-unclear)", Icon: ShieldQuestion },
  scope_expanding: { label: "Scope-expanding", hint: "Adds significant work, cost or time.", color: "var(--st-missing)", Icon: ShieldAlert },
};

const makeEntry = (text: string, v: Omit<ScopeEntry, "key" | "text" | "at" | "status">): ScopeEntry =>
  ({ key: newKey(), text, at: Date.now(), status: "pending", ...v });

/** The current scope as the Scope Guard agent sees it: analysis items plus accepted additions. */
export function scopeItems(r: AnalysisResult, log: ScopeEntry[]) {
  return [
    ...r.confirmed.map((c) => ({ id: c.id, text: c.statement, status: "confirmed" })),
    ...r.unclear.map((u) => ({ id: u.id, text: u.statement, status: "unclear" })),
    ...r.missing.map((m) => ({ id: m.id, text: m.decision, status: "missing decision" })),
    ...log.filter((e) => e.status === "accepted").map((e, i) => ({ id: `X${i + 1}`, text: e.text, status: "accepted addition" })),
  ];
}

/**
 * Scope Guard. A proposed addition is compared with the current scope by the Scope Guard agent.
 * Nothing is approved automatically: you accept or reject. Accepted additions are sent with the
 * next analysis as your own explicit answer, so they become evidence.
 */
export default function ScopeGuard({
  r, request, log, prefill, onLog, onAccept, onUnaccept, onApply, pendingApply,
}: {
  r: AnalysisResult; request: string; log: ScopeEntry[]; prefill?: string;
  onLog: (log: ScopeEntry[]) => void; onAccept: (e: ScopeEntry) => void; onUnaccept: (e: ScopeEntry) => void; onApply: () => void; pendingApply: number;
}) {
  const [text, setText] = useState(prefill ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = scopeItems(r, log);
  const label = (id: string) => items.find((i) => i.id === id)?.text ?? id;

  const check = async () => {
    const t = text.trim();
    if (t.length < 3) return;
    setBusy(true);
    setError(null);
    try {
      const v = await scopeCheck(request, items, t);
      onLog([makeEntry(t, v), ...log]);
      setText("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reach the Scope Guard.");
    } finally {
      setBusy(false);
    }
  };
  const setStatus = (e: ScopeEntry, status: ScopeEntry["status"]) => {
    onLog(log.map((x) => (x.key === e.key ? { ...x, status } : x)));
    if (status === "accepted") onAccept(e);
    if (e.status === "accepted" && status !== "accepted") onUnaccept(e);
  };

  const pending = log.filter((e) => e.status === "pending");
  const decided = log.filter((e) => e.status !== "pending");

  return (
    <section className="relative mx-auto max-w-5xl px-4 pb-24 md:px-8">
      <ViewHeader eyebrow="Scope Guard" title="Check additions before they creep in.">
        {pendingApply > 0 && (
          <button onClick={onApply} className="btn-primary flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"><Wand2 size={15} aria-hidden /> Reanalyse with {pendingApply} accepted</button>
        )}
      </ViewHeader>
      <p className="mt-3 max-w-2xl text-[15px] text-soft">Describe something you or your client want to add. The Scope Guard agent compares it with the {items.length} items already in scope. You decide what happens next.</p>

      <form onSubmit={(e) => { e.preventDefault(); check(); }} className="aurora-border mt-6">
        <div className="flex flex-col gap-3 rounded-[27px] bg-surface-strong p-4 sm:flex-row sm:items-center">
          <label htmlFor="sg-text" className="sr-only">Proposed addition</label>
          <input id="sg-text" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="e.g. Customers should also get delivery tracking by SMS"
            className="min-w-0 flex-1 bg-transparent px-2 text-lg text-ink outline-none placeholder:text-faint" />
          <button disabled={busy || text.trim().length < 3} className="btn-primary flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ShieldCheck size={16} aria-hidden />} {busy ? "Checking…" : "Check scope"}
          </button>
        </div>
      </form>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-4 py-2.5 text-sm text-ink">{error}</p>}

      <AnimatePresence initial={false}>
        {pending.map((e) => {
          const V = VERDICT[e.verdict];
          return (
            <motion.div key={e.key} layout initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, height: 0 }}
              className="glass relative mt-5 overflow-hidden rounded-[26px] p-6">
              <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: V.color }} aria-hidden />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="font-display text-2xl text-ink">&ldquo;{e.text}&rdquo;</p>
                <span className="flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-sm font-semibold" style={{ color: V.color, background: `color-mix(in srgb, ${V.color} 14%, transparent)` }}><V.Icon size={15} aria-hidden /> {V.label}</span>
              </div>
              <p className="mt-3 text-[15px] text-ink"><span className="font-semibold">Likely impact: </span>{e.impact}</p>
              <p className="mt-1 text-[15px] text-soft"><span className="font-semibold text-ink">Why: </span>{e.reason}</p>
              {e.related_ids.length > 0 && <p className="mt-2 text-sm text-soft">Touches: {e.related_ids.map(label).join("; ")}</p>}
              <p className="mt-2 text-xs text-faint">This is the agent&apos;s assessment, not a decision.</p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => setStatus(e, "accepted")} className="btn-primary flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold"><Check size={15} aria-hidden /> Accept into scope</button>
                <button onClick={() => setStatus(e, "rejected")} className="glass flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-ink"><X size={15} aria-hidden /> Keep out of scope</button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {(["accepted", "rejected"] as const).map((st) => {
          const list = decided.filter((e) => e.status === st);
          return (
            <div key={st}>
              <h2 className="font-display text-2xl text-ink">{st === "accepted" ? "Accepted additions" : "Kept out of scope"} <span className="font-label text-base text-faint">{list.length}</span></h2>
              <ul className="mt-3 space-y-2">
                {list.length === 0 && <li className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-faint">None yet.</li>}
                {list.map((e) => (
                  <li key={e.key} className="glass flex items-start justify-between gap-3 rounded-2xl px-4 py-3">
                    <span><span className="block text-[15px] font-semibold text-ink">{e.text}</span><span className="font-label text-xs" style={{ color: VERDICT[e.verdict].color }}>{VERDICT[e.verdict].label}</span></span>
                    <button onClick={() => setStatus(e, "pending")} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-soft hover:text-ink"><Undo2 size={12} aria-hidden /> Undo</button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
