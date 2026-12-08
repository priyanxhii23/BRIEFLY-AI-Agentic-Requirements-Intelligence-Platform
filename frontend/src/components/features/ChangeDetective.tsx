"use client";

import { motion } from "framer-motion";
import { ArrowRight, Minus, Plus, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import type { Version } from "@/lib/session";
import type { AnalysisResult } from "@/lib/types";
import Brie from "../world/Brie";

type Cat = "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies" | "deliverables";
const CAT_LABEL: Record<Cat, string> = {
  confirmed: "Confirmed requirements", unclear: "Unclear requirements", missing: "Missing decisions", conflicts: "Contradictions",
  risks: "Technical risks", dependencies: "Dependencies", deliverables: "Deliverables",
};

type Entry = { id: string; text: string; detail: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function similar(a: string, b: string) {
  const A = new Set(norm(a).split(" ").filter((w) => w.length > 2)), B = new Set(norm(b).split(" ").filter((w) => w.length > 2));
  if (!A.size || !B.size) return norm(a) === norm(b) ? 1 : 0;
  let n = 0;
  A.forEach((w) => { if (B.has(w)) n++; });
  return n / Math.max(A.size, B.size);
}

function entries(r: AnalysisResult, c: Cat): Entry[] {
  const label = (id: string) => r.confirmed.find((x) => x.id === id)?.statement ?? r.unclear.find((x) => x.id === id)?.statement ?? r.missing.find((x) => x.id === id)?.decision ?? id;
  switch (c) {
    case "confirmed": return r.confirmed.map((x) => ({ id: x.id, text: x.statement, detail: x.category }));
    case "unclear": return r.unclear.map((x) => ({ id: x.id, text: x.statement, detail: x.reason }));
    case "missing": return r.missing.map((x) => ({ id: x.id, text: x.decision, detail: x.what_is_missing }));
    case "conflicts": return r.conflicts.map((x) => ({ id: x.id, text: x.summary, detail: x.resolved_by ? `settled by ${x.resolved_by}` : "open" }));
    case "risks": return r.risks.map((x) => ({ id: x.id, text: x.title, detail: `${x.severity} severity` }));
    case "dependencies": return r.dependencies.map((x) => ({ id: x.id, text: `${label(x.from_id)} ${x.relation} ${label(x.to_id)}`, detail: x.explanation }));
    case "deliverables": return r.deliverables.map((d, i) => ({ id: `D${i + 1}`, text: d, detail: "" }));
  }
}

type Diff = { added: Entry[]; removed: Entry[]; changed: { before: Entry; after: Entry }[]; same: number };

/** Match items across versions by wording (ids are reassigned on every run). */
function diff(a: Entry[], b: Entry[]): Diff {
  const used = new Set<number>();
  const out: Diff = { added: [], removed: [], changed: [], same: 0 };
  a.forEach((x) => {
    let best = -1, score = 0;
    b.forEach((y, j) => { if (!used.has(j)) { const s = similar(x.text, y.text); if (s > score) { score = s; best = j; } } });
    if (best >= 0 && score >= 0.5) {
      used.add(best);
      const y = b[best];
      if (norm(x.text) === norm(y.text) && norm(x.detail) === norm(y.detail)) out.same++;
      else out.changed.push({ before: x, after: y });
    } else out.removed.push(x);
  });
  b.forEach((y, j) => { if (!used.has(j)) out.added.push(y); });
  return out;
}

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Picker({ versions, value, onPick, label, exclude }: { versions: Version[]; value: Version; onPick: (id: string) => void; label: string; exclude: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-bold text-soft">
      {label}
      <select value={value.id} onChange={(e) => onPick(e.target.value)} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink">
        {versions.map((v, i) => <option key={v.id} value={v.id} disabled={v.id === exclude}>#{i + 1} · {v.label} · {fmt(v.at)}</option>)}
      </select>
    </label>
  );
}

export default function ChangeDetective({ versions, onReanalyse }: { versions: Version[]; onReanalyse: () => void }) {
  const [aId, setA] = useState<string | null>(null);
  const [bId, setB] = useState<string | null>(null);

  if (versions.length < 2) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center px-6 pb-32 pt-10 text-center">
        <Brie mood="think" size={110} />
        <p className="mt-4 text-sm font-semibold text-accent">Change Detective</p>
        <h1 className="font-display mt-1 text-[clamp(2rem,4.5vw,3.2rem)] leading-tight text-ink">Nothing to compare yet.</h1>
        <p className="mt-3 text-soft">
          Every analysis you run is saved here. Edit your idea, settle decisions in Decision Quest, or simply reanalyse, and the detective will show exactly what changed.
        </p>
        <button onClick={onReanalyse} className="btn-primary mt-7 flex items-center gap-2 rounded-full px-6 py-3 font-bold"><RefreshCw size={16} aria-hidden /> Reanalyse now</button>
      </section>
    );
  }

  const B = versions.find((v) => v.id === bId) ?? versions[versions.length - 1];
  const A = versions.find((v) => v.id === aId && v.id !== B.id) ?? versions[Math.max(0, versions.indexOf(B) - 1)];
  const cats = Object.keys(CAT_LABEL) as Cat[];
  const diffs = Object.fromEntries(cats.map((c) => [c, diff(entries(A.result, c), entries(B.result, c))])) as Record<Cat, Diff>;
  const touched = cats.filter((c) => diffs[c].added.length + diffs[c].removed.length + diffs[c].changed.length > 0);
  const delta = B.result.clarity.score - A.result.clarity.score;

  // dependencies in the new version that touch an added or reworded item
  const changedTexts = new Set(cats.flatMap((c) => [...diffs[c].added.map((e) => norm(e.text)), ...diffs[c].changed.map((e) => norm(e.after.text))]));
  const idText = (r: AnalysisResult, id: string) => norm(r.confirmed.find((x) => x.id === id)?.statement ?? r.unclear.find((x) => x.id === id)?.statement ?? r.missing.find((x) => x.id === id)?.decision ?? "");
  const affected = B.result.dependencies.filter((d) => changedTexts.has(idText(B.result, d.from_id)) || changedTexts.has(idText(B.result, d.to_id)));
  const requestChanged = norm(A.result.request) !== norm(B.result.request);
  const answersAdded = B.result.answers.filter((x) => !A.result.answers.some((y) => y.question === x.question && y.text === x.text));

  return (
    <section className="relative mx-auto max-w-5xl px-4 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Search size={15} aria-hidden /> Change Detective</p>
          <h1 className="font-display mt-1 text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.02] text-ink">What changed, and what it touches.</h1>
        </div>
        <Brie mood={touched.length ? "think" : "idle"} size={70} />
      </div>

      <div className="glass mt-6 grid items-end gap-3 rounded-[24px] p-4 sm:grid-cols-[1fr_auto_1fr]">
        <Picker versions={versions} label="Before" value={A} onPick={setA} exclude={B.id} />
        <ArrowRight className="mx-auto mb-2 hidden text-faint sm:block" aria-hidden />
        <Picker versions={versions} label="After" value={B} onPick={setB} exclude={A.id} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-bold text-soft">Clarity score</p>
          <p className="font-display mt-1 text-4xl text-ink">{A.result.clarity.score} → {B.result.clarity.score}
            <span className={`ml-2 text-lg ${delta > 0 ? "text-[var(--st-confirmed)]" : delta < 0 ? "text-[var(--st-missing)]" : "text-faint"}`}>{delta > 0 ? `+${delta}` : delta}</span></p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-bold text-soft">Sections to update</p>
          <p className="mt-1 text-sm text-ink">{touched.length ? touched.map((c) => CAT_LABEL[c]).join(", ") : "None: the analyses match."}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-bold text-soft">Inputs</p>
          <p className="mt-1 text-sm text-ink">{requestChanged ? "The original request was edited." : "Same original request."} {answersAdded.length ? `${answersAdded.length} new or changed answer${answersAdded.length === 1 ? "" : "s"}.` : ""}</p>
        </div>
      </div>

      {answersAdded.length > 0 && (
        <div className="mt-6 rounded-2xl bg-accent-soft p-4 text-sm">
          <p className="font-bold text-ink">New answers in the after version</p>
          <ul className="mt-1 space-y-0.5 text-soft">{answersAdded.map((a) => <li key={a.id}>{a.question}: <span className="font-semibold text-ink">{a.text}</span></li>)}</ul>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {cats.map((c) => {
          const d = diffs[c];
          if (!d.added.length && !d.removed.length && !d.changed.length) return null;
          return (
            <motion.div key={c} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="font-display text-2xl text-ink">{CAT_LABEL[c]} <span className="text-base text-faint">{d.same} unchanged</span></h2>
              <ul className="mt-2 space-y-1.5">
                {d.added.map((e) => (
                  <li key={`a${e.id}`} className="flex items-start gap-2 rounded-xl bg-[color-mix(in_srgb,var(--st-confirmed)_12%,transparent)] px-3 py-2 text-sm">
                    <Plus size={15} className="mt-0.5 shrink-0 text-[var(--st-confirmed)]" aria-label="Added" /><span className="text-ink">{e.text}</span>
                  </li>
                ))}
                {d.removed.map((e) => (
                  <li key={`r${e.id}`} className="flex items-start gap-2 rounded-xl bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-3 py-2 text-sm">
                    <Minus size={15} className="mt-0.5 shrink-0 text-[var(--st-missing)]" aria-label="Removed" /><span className="text-soft line-through">{e.text}</span>
                  </li>
                ))}
                {d.changed.map(({ before, after }) => (
                  <li key={`c${before.id}${after.id}`} className="rounded-xl bg-[color-mix(in_srgb,var(--st-unclear)_12%,transparent)] px-3 py-2 text-sm">
                    <p className="flex items-start gap-2"><RefreshCw size={14} className="mt-0.5 shrink-0 text-[var(--st-unclear)]" aria-label="Changed" />
                      <span><span className="text-soft line-through">{before.text}</span>{before.detail && <span className="text-faint"> ({before.detail})</span>}<br />
                        <span className="text-ink">{after.text}</span>{after.detail && <span className="text-faint"> ({after.detail})</span>}</span></p>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-10">
        <h2 className="font-display text-2xl text-ink">Affected dependencies</h2>
        {affected.length ? (
          <ul className="mt-2 space-y-1.5">{affected.map((d) => <li key={d.id} className="glass rounded-xl px-3 py-2 text-sm text-ink">{d.from_id} <span className="text-accent">{d.relation}</span> {d.to_id}<span className="text-soft"> · {d.explanation}</span></li>)}</ul>
        ) : <p className="mt-1 text-sm text-soft">No dependency touches a new or reworded item.</p>}
      </div>
    </section>
  );
}
