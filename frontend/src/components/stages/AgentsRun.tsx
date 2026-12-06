"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { AgentKey, AgentStatus } from "@/lib/types";

export type AgentState = Record<AgentKey, { status: AgentStatus; summary: string }>;

export const AGENT_INFO: { key: AgentKey; name: string; task: string; color: string }[] = [
  { key: "intent", name: "Intent Agent", task: "Identifies objectives and intended outcomes.", color: "var(--powder)" },
  { key: "extraction", name: "Requirement Extraction", task: "Extracts explicit requirements and deliverables.", color: "var(--lavender)" },
  { key: "ambiguity", name: "Ambiguity Agent", task: "Detects vague, incomplete and undefined information.", color: "var(--peach)" },
  { key: "contradiction", name: "Contradiction Agent", task: "Identifies conflicting statements.", color: "#f2b8c6" },
  { key: "risk", name: "Technical Risk Agent", task: "Identifies implementation risks and constraints.", color: "#cdb8f0" },
  { key: "clarification", name: "Clarification Agent", task: "Prioritises questions for unresolved decisions.", color: "#b9e0d2" },
];

export const initialAgents = (): AgentState =>
  ({
    rag: { status: "waiting", summary: "" }, intent: { status: "waiting", summary: "" }, extraction: { status: "waiting", summary: "" },
    ambiguity: { status: "waiting", summary: "" }, contradiction: { status: "waiting", summary: "" }, risk: { status: "waiting", summary: "" },
    clarification: { status: "waiting", summary: "" }, validator: { status: "waiting", summary: "" },
  }) as AgentState;

const R = 150;
const pos = (i: number) => {
  const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return { x: 220 + Math.cos(a) * R, y: 220 + Math.sin(a) * R };
};

function StatusIcon({ s }: { s: AgentStatus }) {
  if (s === "running") return <Loader2 size={15} className="animate-spin text-accent" aria-hidden />;
  if (s === "done") return <Check size={15} className="text-[var(--st-confirmed)]" aria-hidden />;
  if (s === "failed") return <AlertTriangle size={15} className="text-[var(--st-missing)]" aria-hidden />;
  return <span className="block h-2 w-2 rounded-full bg-[var(--line)]" aria-hidden />;
}

const label: Record<AgentStatus, string> = { waiting: "Waiting", running: "Working", done: "Done", failed: "Failed", skipped: "Not needed" };

export default function AgentsRun({ agents, error, onRetry, onBack }: { agents: AgentState; error: string | null; onRetry: () => void; onBack: () => void }) {
  const finished = AGENT_INFO.filter((a) => ["done", "skipped", "failed"].includes(agents[a.key].status)).length;
  const coreActive = agents.validator.status === "running" || agents.rag.status === "running";
  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-88px)] max-w-6xl flex-col items-center justify-center gap-10 px-6 pb-16 lg:flex-row lg:items-center">
      <div className="relative w-full max-w-[440px] shrink-0">
        <svg viewBox="0 0 440 440" className="w-full" aria-hidden>
          {AGENT_INFO.map((a, i) => {
            const p = pos(i);
            const s = agents[a.key].status;
            return (
              <line key={a.key} x1="220" y1="220" x2={p.x} y2={p.y} stroke={s === "running" ? "var(--accent)" : "var(--line)"} strokeWidth={s === "running" ? 2 : 1.2}
                className={s === "running" ? "dash-flow" : ""} opacity={s === "waiting" ? 0.5 : 1} />
            );
          })}
          <motion.circle cx="220" cy="220" r="62" fill="var(--surface-strong)" stroke="var(--periwinkle)" strokeWidth="1.5"
            animate={{ r: coreActive ? [62, 68, 62] : 62 }} transition={{ repeat: coreActive ? Infinity : 0, duration: 1.6 }} />
          <circle cx="220" cy="220" r="42" fill="var(--peach)" opacity={0.25 + 0.75 * (finished / 6)} />
          <text x="220" y="215" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">Orchestrator</text>
          <text x="220" y="234" textAnchor="middle" fontSize="12" fill="var(--text-soft)">{finished} of 6 agents</text>
          {AGENT_INFO.map((a, i) => {
            const p = pos(i);
            const s = agents[a.key].status;
            return (
              <g key={a.key}>
                {s === "running" && <circle cx={p.x} cy={p.y} r="40" fill={a.color} opacity="0.45" className="pulse-soft" style={{ transformOrigin: `${p.x}px ${p.y}px` }} />}
                <motion.circle cx={p.x} cy={p.y} r="28" fill={a.color} stroke={s === "done" ? "var(--st-confirmed)" : s === "failed" ? "var(--st-missing)" : "var(--surface-strong)"} strokeWidth="3"
                  animate={{ opacity: s === "waiting" ? 0.45 : 1, scale: s === "done" ? [1, 1.12, 1] : 1 }} style={{ transformOrigin: `${p.x}px ${p.y}px` }} transition={{ duration: 0.5 }} />
                <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#29283d">{i + 1}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="w-full max-w-xl">
        <h1 className="font-display text-balance text-[clamp(1.9rem,4vw,3rem)] font-light leading-tight text-ink">
          {error ? "The analysis stopped." : finished === 6 && agents.validator.status === "done" ? "Your brief is ready." : "Six specialists are reading your idea."}
        </h1>
        <p className="mt-3 text-soft">
          {agents.rag.summary || "Each agent has one job. The orchestrator combines their findings, and code checks every quote against your own words."}
        </p>
        {error ? (
          <div role="alert" className="mt-6 rounded-2xl border border-[var(--st-missing)]/40 bg-[var(--st-missing)]/10 p-5">
            <p className="text-ink">{error}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={onRetry} className="rounded-full bg-[var(--ink)] px-5 py-2.5 font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">Try again</button>
              <button onClick={onBack} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">Back to the questions</button>
            </div>
          </div>
        ) : (
          <ol className="mt-7 space-y-2.5" aria-live="polite">
            {AGENT_INFO.map((a, i) => {
              const st = agents[a.key];
              return (
                <motion.li key={a.key} layout className={`glass flex items-start gap-4 rounded-2xl px-4 py-3 transition-opacity ${st.status === "waiting" ? "opacity-60" : ""}`}>
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold text-[#29283d]" style={{ background: a.color }}>{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-ink">{a.name}</span>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-soft"><StatusIcon s={st.status} />{label[st.status]}</span>
                    </span>
                    <span className="block text-sm text-soft">{st.status === "waiting" || !st.summary ? a.task : st.summary}</span>
                  </span>
                </motion.li>
              );
            })}
          </ol>
        )}
        {!error && (
          <p className="mt-4 flex items-center gap-2 text-sm text-faint">
            <StatusIcon s={agents.validator.status} />
            Evidence validator: {agents.validator.summary || "verifies every quote once the agents finish"}
          </p>
        )}
      </div>
    </section>
  );
}
