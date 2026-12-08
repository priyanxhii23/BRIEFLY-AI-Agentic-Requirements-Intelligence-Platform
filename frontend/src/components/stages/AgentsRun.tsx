"use client";

import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useReducedMotionPref, useTheme, useWebGL } from "@/lib/theme";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { AgentKey, AgentStatus } from "@/lib/types";
import type { ReactNode } from "react";
import Brie from "../world/Brie";

const Council3D = dynamic(() => import("../three/Council3D"), { ssr: false });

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

/** 2D council, used when WebGL is unavailable. */
function CouncilSvg({ agents }: { agents: AgentState }) {
  const finished = AGENT_INFO.filter((a) => ["done", "skipped", "failed"].includes(agents[a.key].status)).length;
  const coreActive = agents.validator.status === "running" || agents.rag.status === "running";
  return (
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
  );
}

const PIPE: { label: string; keys: AgentKey[] }[] = [
  { label: "Knowledge base", keys: ["rag"] },
  { label: "Intent", keys: ["intent"] },
  { label: "Requirements + ambiguity", keys: ["extraction", "ambiguity"] },
  { label: "Conflicts + risks", keys: ["contradiction", "risk"] },
  { label: "Follow-ups", keys: ["clarification"] },
  { label: "Evidence check", keys: ["validator"] },
];

/** One honest sentence for what is happening right now, derived from the real agent events. */
export function stageLine(agents: AgentState, error: string | null): string {
  if (error) return "The analysis stopped.";
  const run = (k: AgentKey) => agents[k].status === "running";
  if (agents.validator.status === "done") return "Your brief is ready.";
  if (run("validator")) return "Checking every quote against your own words.";
  if (run("clarification")) return "Preparing the questions that will make your brief stronger.";
  if (run("contradiction") || run("risk")) return "Connecting the moving pieces.";
  if (run("extraction") || run("ambiguity")) return "Separating what you've decided from what is still open.";
  if (run("intent")) return "We're getting to know your idea.";
  if (run("rag")) return "Finding the details that matter.";
  return "Gathering your agent council.";
}

export default function AgentsRun({ agents, error, onRetry, onBack, backLabel = "Back to the questions" }: { agents: AgentState; error: string | null; onRetry: () => void; onBack: () => void; backLabel?: string }) {
  const webgl = useWebGL();
  const theme = useTheme();
  const reduce = useReducedMotionPref();
  const [sel, setSel] = useState<AgentKey | null>(null);
  const finished = AGENT_INFO.filter((a) => ["done", "skipped", "failed"].includes(agents[a.key].status)).length;
  return (
    <section className="relative mx-auto grid min-h-[calc(100dvh-96px)] max-w-[1500px] items-center gap-6 px-4 pb-12 md:px-8 lg:grid-cols-[minmax(340px,520px)_1fr]">
      <div className="relative z-10 order-2 lg:order-1">
        <p className="font-label text-xs font-semibold uppercase tracking-[.18em] text-accent">Agent council · {finished} of 6 finished</p>
        <AnimatePresence mode="wait">
          <motion.h1 key={stageLine(agents, error)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="font-display mt-3 text-balance text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02] text-ink" aria-live="polite">
            {stageLine(agents, error)}
          </motion.h1>
        </AnimatePresence>
        {error ? (
          <div role="alert" className="mt-6 rounded-2xl border border-[var(--st-missing)]/40 bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] p-5">
            <p className="text-[15px] text-ink">{error}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={onRetry} className="btn-primary rounded-full px-5 py-2.5 font-bold">Try again</button>
              <button onClick={onBack} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">{backLabel}</button>
            </div>
          </div>
        ) : (
          <>
            {/* How their work flows into the brief; the current stage is highlighted from real events. */}
            <ol className="mt-5 flex flex-wrap items-center gap-1.5 font-label text-[12px] font-semibold" aria-label="Pipeline">
              {PIPE.map((p, i) => {
                const st = p.keys.map((k) => agents[k].status);
                const state = st.some((x) => x === "running") ? "run" : st.every((x) => ["done", "skipped", "failed"].includes(x)) ? "done" : "wait";
                return (
                  <li key={p.label} className="flex items-center gap-1.5">
                    <span className={`rounded-full px-2.5 py-1 transition-colors ${state === "run" ? "bg-[var(--accent)] text-[var(--btn-text)]" : state === "done" ? "bg-[color-mix(in_srgb,var(--st-confirmed)_22%,transparent)] text-ink" : "bg-[var(--line)] text-faint"}`}>{p.label}</span>
                    {i < PIPE.length - 1 && <span className="text-faint">→</span>}
                  </li>
                );
              })}
            </ol>
            <ol className="mt-5 space-y-2" aria-label="Agent status" aria-live="polite">
              {AGENT_INFO.map((a) => {
                const st = agents[a.key];
                return (
                  <li key={a.key}>
                    <button onClick={() => setSel(sel === a.key ? null : a.key)} aria-pressed={sel === a.key}
                      className={`glass flex w-full items-start gap-3.5 rounded-2xl px-4 py-3 text-left transition-all ${st.status === "waiting" ? "opacity-55" : ""} ${st.status === "running" ? "ring-2 ring-[var(--accent)]" : ""} ${sel === a.key ? "bg-surface-strong" : ""}`}>
                      <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: a.color, boxShadow: st.status === "running" ? `0 0 12px ${a.color}` : undefined }} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[16px] font-semibold text-ink">{a.persona} <span className="font-normal text-faint">· {a.name}</span></span>
                          <span className="flex shrink-0 items-center gap-1 font-label text-xs font-semibold text-soft"><StatusIcon s={st.status} />{label[st.status]}</span>
                        </span>
                        <span className="mt-0.5 block text-[14px] leading-snug text-soft">
                          {st.status === "waiting" || !st.summary ? a.task : st.status === "running" ? `Now: ${st.summary}` : st.summary}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 flex items-center gap-2 text-[14px] text-soft">
              <StatusIcon s={agents.validator.status} /> Evidence validator: {agents.validator.summary || "checks every quote against your words once the agents finish"}
            </p>
            {agents.rag.summary && <p className="mt-1 text-[13px] text-faint">Knowledge base: {agents.rag.summary}</p>}
          </>
        )}
      </div>
      <div className="relative order-1 h-[46vh] min-h-[340px] lg:order-2 lg:h-[calc(100dvh-140px)]">
        {webgl && theme ? (
          <Council3D agents={AGENT_INFO.map((a) => ({ key: a.key, persona: a.persona, status: agents[a.key].status }))}
            orchestrating={agents.validator.status === "running" || agents.rag.status === "running"} finishedAll={agents.validator.status === "done"}
            selected={sel} onSelect={(k) => setSel(sel === k ? null : k)} theme={theme} reduce={reduce} compact={typeof window !== "undefined" && window.innerWidth < 768} />
        ) : webgl === false ? (
          <div className="mx-auto w-full max-w-[460px]"><CouncilSvg agents={agents} /></div>
        ) : null}
      </div>
    </section>
  );
}
