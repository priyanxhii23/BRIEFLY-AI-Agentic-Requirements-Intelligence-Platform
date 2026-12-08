"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { AgentKey, AgentStatus } from "@/lib/types";
import type { ReactNode } from "react";
import Brie from "../world/Brie";

export type AgentState = Record<AgentKey, { status: AgentStatus; summary: string }>;

export const AGENT_INFO: { key: AgentKey; name: string; persona: string; task: string; color: string }[] = [
  { key: "intent", name: "Intent Agent", persona: "The Navigator", task: "Identifies objectives and intended outcomes.", color: "#bfddf2" },
  { key: "extraction", name: "Requirement Extraction", persona: "The Collector", task: "Extracts explicit requirements and deliverables.", color: "#d9cff2" },
  { key: "ambiguity", name: "Ambiguity Agent", persona: "The Fog Spotter", task: "Detects vague, incomplete and undefined information.", color: "#ffc6ac" },
  { key: "contradiction", name: "Contradiction Agent", persona: "The Balancer", task: "Identifies conflicting statements.", color: "#f2b8c6" },
  { key: "risk", name: "Technical Risk Agent", persona: "The Guardian", task: "Identifies implementation risks and constraints.", color: "#d6c4f5" },
  { key: "clarification", name: "Clarification Agent", persona: "The Questioner", task: "Prioritises questions for unresolved decisions.", color: "#c9de70" },
];

/** Each agent is a distinct little being with its own silhouette and tool. Drawn around (0,0). */
function AgentBeing({ k, color, status }: { k: AgentKey; color: string; status: AgentStatus }) {
  const ink = "#29283d";
  const st = { stroke: ink, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const body: Record<string, ReactNode> = {
    intent: <><circle r="24" fill={color} {...st} /><path d="M0 -14 L5 0 L0 14 L-5 0 Z" fill="#fff" {...st} strokeWidth={1.6} /><circle r="2.5" fill={ink} /></>,
    extraction: <><rect x="-22" y="-22" width="44" height="44" rx="12" fill={color} {...st} /><path d="M-10 -8 h20 M-10 0 h14 M-10 8 h18" {...st} /></>,
    ambiguity: <><path d="M-24 6 q-2 -18 14 -18 q6 -12 20 -4 q14 0 12 14 q8 10 -4 16 h-36 q-10 -2 -6 -8 z" fill={color} {...st} /><circle cx="6" cy="2" r="7" fill="#fff" {...st} strokeWidth={1.8} /><path d="M11 7 l6 6" {...st} /></>,
    contradiction: <><path d="M0 -24 L24 0 L0 24 L-24 0 Z" fill={color} {...st} /><path d="M-12 -2 h24 M0 -10 v12 M-12 -2 l-4 8 h8 z M12 -2 l-4 8 h8 z" {...st} strokeWidth={1.6} fill="#fff" /></>,
    risk: <><path d="M0 -25 L21 -15 V4 Q21 18 0 26 Q-21 18 -21 4 V-15 Z" fill={color} {...st} /><path d="M0 -10 V4 M0 10 v1" {...st} strokeWidth={3} /></>,
    clarification: <><path d="M-22 -18 h44 v28 h-24 l-10 10 v-10 h-10 z" fill={color} {...st} /><text y="2" textAnchor="middle" fontSize="18" fontWeight="800" fill={ink}>?</text></>,
  };
  const working = status === "running";
  return (
    <motion.g
      animate={working ? { y: [0, -6, 0], rotate: [0, -4, 4, 0] } : { y: 0, rotate: 0 }}
      transition={working ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
      opacity={status === "waiting" ? 0.5 : 1}
    >
      {body[k]}
      {/* eyes: closed while waiting, open while working or done */}
      {status === "waiting" ? (
        <path d="M-8 -26 q3 2 6 0 M2 -26 q3 2 6 0" stroke={ink} strokeWidth="1.6" fill="none" transform="translate(0 -6)" />
      ) : (
        <g transform="translate(0 -34)">
          <circle cx="-6" cy="0" r="5" fill="#fff" stroke={ink} strokeWidth="1.4" /><circle cx="6" cy="0" r="5" fill="#fff" stroke={ink} strokeWidth="1.4" />
          <circle cx={working ? -5 : -6} cy={working ? 1 : 0} r="2.2" fill={ink} /><circle cx={working ? 7 : 6} cy={working ? 1 : 0} r="2.2" fill={ink} />
        </g>
      )}
    </motion.g>
  );
}

export const initialAgents = (): AgentState =>
  ({
    rag: { status: "waiting", summary: "" }, intent: { status: "waiting", summary: "" }, extraction: { status: "waiting", summary: "" },
    ambiguity: { status: "waiting", summary: "" }, contradiction: { status: "waiting", summary: "" }, risk: { status: "waiting", summary: "" },
    clarification: { status: "waiting", summary: "" }, validator: { status: "waiting", summary: "" },
  }) as AgentState;

const R = 160;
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
        <svg viewBox="0 0 440 440" className="w-full overflow-visible" aria-hidden>
          <circle cx="220" cy="220" r={R} fill="none" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="3 8" />
          {AGENT_INFO.map((a, i) => {
            const p = pos(i);
            const s = agents[a.key].status;
            return (
              <path key={a.key} d={`M220 220 Q ${(220 + p.x) / 2 + (p.y - 220) * 0.25} ${(220 + p.y) / 2 - (p.x - 220) * 0.25} ${p.x} ${p.y}`} fill="none"
                stroke={s === "running" ? "var(--accent)" : s === "done" ? "var(--st-confirmed)" : "var(--line)"} strokeWidth={s === "running" ? 3 : 1.5}
                className={s === "running" ? "energy-flow" : ""} strokeLinecap="round" opacity={s === "waiting" ? 0.5 : 1} />
            );
          })}
          <motion.circle cx="220" cy="220" r="66" fill="var(--surface-strong)" stroke="var(--accent)" strokeWidth="1.5"
            animate={{ r: coreActive ? [66, 72, 66] : 66 }} transition={{ repeat: coreActive ? Infinity : 0, duration: 1.6 }} />
          <circle cx="220" cy="220" r="56" fill="var(--prop-1)" opacity={0.2 + 0.6 * (finished / 6)} />
          <Brie x={192} y={168} size={56} mood={agents.validator.status === "done" ? "cheer" : coreActive || finished < 6 ? "think" : "idle"} title="Brie, the orchestrator" />
          <text x="220" y="256" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--text)">{finished} of 6 agents</text>
          {AGENT_INFO.map((a, i) => {
            const p = pos(i);
            const s = agents[a.key].status;
            return (
              <g key={a.key} transform={`translate(${p.x} ${p.y})`}>
                {s === "running" && <circle r="40" fill={a.color} opacity="0.4" className="pulse-soft" />}
                <AgentBeing k={a.key} color={a.color} status={s} />
                {s === "done" && (
                  <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transform="translate(22 18)">
                    <circle r="9" fill="var(--st-confirmed)" stroke="var(--surface-strong)" strokeWidth="2" />
                    <path d="M-4 0 l3 3 l5 -6" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  </motion.g>
                )}
                {s === "failed" && <g transform="translate(22 18)"><circle r="9" fill="var(--st-missing)" /><text y="4" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">!</text></g>}
                <text y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-soft)">{a.persona}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="w-full max-w-xl">
        <h1 className="font-display text-balance text-[clamp(1.9rem,4vw,3rem)] font-light leading-tight text-ink">
          {error ? "The analysis stopped." : finished === 6 && agents.validator.status === "done" ? "Your brief is ready." : "Your agent council is at work."}
        </h1>
        <p className="mt-3 text-soft">
          {agents.rag.summary || "Each agent has one job. The orchestrator combines their findings, and code checks every quote against your own words."}
        </p>
        {error ? (
          <div role="alert" className="mt-6 rounded-2xl border border-[var(--st-missing)]/40 bg-[var(--st-missing)]/10 p-5">
            <p className="text-ink">{error}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={onRetry} className="btn-primary rounded-full px-5 py-2.5 font-bold">Try again</button>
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
                      <span className="font-semibold text-ink">{a.name} <span className="font-normal text-faint">· {a.persona}</span></span>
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
