"use client";

import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDashed, Link2, ListChecks, Target } from "lucide-react";
import type { BriefDoc } from "@/lib/brief";
import type { AnalysisResult } from "@/lib/types";
import type { View } from "../TopBar";
import { ViewHeader } from "../ui/Toast";
import Brie from "../world/Brie";

type Level = "ready" | "attention" | "blocked";
const LEVEL: Record<Level, { label: string; color: string; Icon: typeof CheckCircle2 }> = {
  ready: { label: "In good shape", color: "var(--st-confirmed)", Icon: CheckCircle2 },
  attention: { label: "Needs attention", color: "var(--st-unclear)", Icon: CircleDashed },
  blocked: { label: "Holding things back", color: "var(--st-missing)", Icon: AlertTriangle },
};

type Area = { key: string; title: string; Icon: typeof Target; level: Level; value: string; detail: string; go?: View; goLabel?: string };

/**
 * Brief Health Check. Each area is judged by plain rules on the real analysis and your brief,
 * shown with the numbers behind it. There is deliberately no overall readiness score.
 */
export function assess(r: AnalysisResult, doc: BriefDoc): { areas: Area[]; blockers: string[] } {
  const total = r.confirmed.length + r.unclear.length + r.missing.length;
  const openConflicts = r.conflicts.filter((c) => !c.resolved_by);
  const unresolved = r.missing.length + r.unclear.length + openConflicts.length;
  const high = r.risks.filter((k) => k.severity === "high");
  const dels = doc.sections.deliverables.filter((d) => d.text.trim());
  const tbc = dels.filter((d) => d.ref);
  const openIds = new Set([...r.missing.map((m) => m.id), ...r.unclear.map((u) => u.id)]);
  const blockedDeps = r.dependencies.filter((d) => openIds.has(d.to_id));
  const name = (id: string) => r.confirmed.find((c) => c.id === id)?.statement ?? r.unclear.find((u) => u.id === id)?.statement ?? r.missing.find((m) => m.id === id)?.decision ?? id;

  const coverage = total ? r.confirmed.length / total : 0;
  const areas: Area[] = [
    {
      key: "coverage", title: "Requirement coverage", Icon: Target,
      level: coverage >= 0.7 ? "ready" : coverage >= 0.4 ? "attention" : "blocked",
      value: `${r.confirmed.length} of ${total} confirmed`,
      detail: total ? `${Math.round(coverage * 100)}% of identified items are backed by your own words.` : "No requirements were identified yet.",
      go: "brief", goLabel: "Review the brief",
    },
    {
      key: "decisions", title: "Unresolved decisions", Icon: CircleDashed,
      level: unresolved === 0 ? "ready" : r.missing.length + openConflicts.length > 0 ? "blocked" : "attention",
      value: `${unresolved} open`,
      detail: `${r.missing.length} missing, ${r.unclear.length} unclear, ${openConflicts.length} unresolved conflict${openConflicts.length === 1 ? "" : "s"}.`,
      go: "decisions", goLabel: "Open Decision Quest",
    },
    {
      key: "risks", title: "High-priority risks", Icon: AlertTriangle,
      level: high.length === 0 ? "ready" : high.length === 1 ? "attention" : "blocked",
      value: `${high.length} high of ${r.risks.length}`,
      detail: high.length ? high.map((k) => k.title).join("; ") : "No high-severity risks were identified.",
      go: "graph", goLabel: "See them in the graph",
    },
    {
      key: "deliverables", title: "Deliverables", Icon: ListChecks,
      level: dels.length === 0 ? "blocked" : tbc.length > 0 ? "attention" : "ready",
      value: `${dels.length - tbc.length} agreed, ${tbc.length} to confirm`,
      detail: dels.length === 0 ? "No deliverables are listed yet." : tbc.length ? "Some deliverables wait on a decision that is still missing." : "Every listed deliverable is agreed.",
      go: "deliverables", goLabel: "Open Deliverable Builder",
    },
    {
      key: "deps", title: "Important dependencies", Icon: Link2,
      level: blockedDeps.length === 0 ? "ready" : "blocked",
      value: `${blockedDeps.length} waiting on open items`,
      detail: blockedDeps.length ? blockedDeps.slice(0, 2).map((d) => `${name(d.from_id)} ${d.relation} ${name(d.to_id)}`).join("; ") : `${r.dependencies.length} dependencies, none waiting on an open decision.`,
      go: "graph", goLabel: "Trace in the graph",
    },
  ];

  const blockers: string[] = [];
  r.missing.slice(0, 3).forEach((m) => blockers.push(`Decide: ${m.decision}.`));
  openConflicts.slice(0, 2).forEach((c) => blockers.push(`Resolve the conflict: ${c.summary}.`));
  high.slice(0, 2).forEach((k) => blockers.push(`Plan for the risk: ${k.title}.`));
  if (dels.length === 0) blockers.push("List what will actually be delivered.");
  return { areas, blockers };
}

export default function HealthCheck({ r, doc, onGo }: { r: AnalysisResult; doc: BriefDoc; onGo: (v: View) => void }) {
  const { areas, blockers } = assess(r, doc);
  const counts = { ready: 0, attention: 0, blocked: 0 } as Record<Level, number>;
  areas.forEach((a) => counts[a.level]++);
  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-24 md:px-8">
      <ViewHeader eyebrow="Brief Health Check" title="What's holding the project back?">
        <div className="glass flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4">
          <Brie mood={counts.blocked ? "think" : counts.attention ? "idle" : "cheer"} size={44} />
          <span className="font-label text-sm text-ink">{counts.ready} good · {counts.attention} attention · {counts.blocked} holding back</span>
        </div>
      </ViewHeader>
      <p className="mt-3 max-w-2xl text-[15px] text-soft">Every area below is judged by simple, visible rules on your analysis and brief. There is no overall readiness score, because a single number would hide what actually needs doing.</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <ul className="grid gap-3 sm:grid-cols-2">
          {areas.map((a, i) => {
            const L = LEVEL[a.level];
            return (
              <motion.li key={a.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}
                className={`glass relative overflow-hidden rounded-[24px] p-5 ${i === 0 ? "sm:col-span-2" : ""}`}>
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: L.color }} aria-hidden />
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-2 font-semibold text-ink"><a.Icon size={18} aria-hidden className="text-accent" /> {a.title}</p>
                  <span className="flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-[12px] font-semibold" style={{ color: L.color, background: `color-mix(in srgb, ${L.color} 14%, transparent)` }}>
                    <L.Icon size={13} aria-hidden /> {L.label}
                  </span>
                </div>
                <p className="mt-3 font-label text-2xl font-bold text-ink">{a.value}</p>
                <p className="mt-1 text-[15px] leading-snug text-soft">{a.detail}</p>
                {a.go && <button onClick={() => onGo(a.go!)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">{a.goLabel} <ArrowRight size={14} aria-hidden /></button>}
              </motion.li>
            );
          })}
        </ul>
        <div className="glass h-fit rounded-[24px] p-6">
          <p className="font-display text-2xl text-ink">Next things to unblock</p>
          {blockers.length ? (
            <ol className="mt-4 space-y-3">
              {blockers.map((b, i) => (
                <li key={i} className="flex gap-3 text-[15px] text-ink"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft font-label text-sm font-bold">{i + 1}</span><span className="pt-0.5">{b}</span></li>
              ))}
            </ol>
          ) : <p className="mt-3 text-soft">Nothing is blocking the brief right now. Share it for sign-off.</p>}
        </div>
      </div>
    </section>
  );
}
