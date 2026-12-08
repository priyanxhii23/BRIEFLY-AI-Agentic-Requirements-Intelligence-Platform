"use client";

import {
  BaseEdge, Controls, Edge, EdgeProps, Handle, Node, NodeProps, Position, ReactFlow,
} from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { mulberry32 } from "@/lib/prng";
import type { AnalysisResult, GraphEdge, GraphNode } from "@/lib/types";

type Kind = GraphNode["kind"];
const KIND: Record<Kind, { label: string; color: string; ring: number; size: number }> = {
  objective: { label: "Project core", color: "var(--accent)", ring: 0, size: 150 },
  confirmed: { label: "Confirmed", color: "var(--st-confirmed)", ring: 230, size: 48 },
  unclear: { label: "Unclear", color: "var(--st-unclear)", ring: 360, size: 42 },
  conflict: { label: "Conflict", color: "var(--st-conflicts)", ring: 360, size: 44 },
  missing: { label: "Missing decision", color: "var(--st-missing)", ring: 480, size: 42 },
  risk: { label: "Risk", color: "var(--st-risks)", ring: 590, size: 46 },
};
const FILTERABLE: Kind[] = ["confirmed", "unclear", "missing", "conflict", "risk"];

type Data = { g: GraphNode; dim: boolean };

const centre = "!left-1/2 !top-1/2 !-translate-x-1/2 !-translate-y-1/2 !h-1 !w-1 !min-w-0 !border-0 !bg-transparent";

/** A planet in the universe. Missing decisions are hollow, unclear ones hazy. */
function Planet({ data, selected }: NodeProps<Node<Data>>) {
  const k = KIND[data.g.kind];
  const core = data.g.kind === "objective";
  const style = data.g.kind === "missing"
    ? { background: "var(--surface-strong)", border: `2.5px dashed ${k.color}` }
    : data.g.kind === "unclear"
      ? { background: `radial-gradient(circle at 35% 30%, var(--surface-strong), color-mix(in srgb, ${k.color} 45%, transparent))`, border: `2px solid color-mix(in srgb, ${k.color} 60%, transparent)` }
      : { background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${k.color} 35%, white), ${k.color})`, border: "2px solid var(--surface-strong)" };
  return (
    <div className="relative flex flex-col items-center transition-opacity duration-300" style={{ width: core ? 260 : 200, opacity: data.dim ? 0.18 : 1 }}>
      <Handle type="target" position={Position.Top} className={centre} isConnectable={false} />
      <div
        className="relative grid place-items-center rounded-full"
        style={{ width: k.size, height: k.size, ...style, boxShadow: selected ? `0 0 0 4px var(--bg), 0 0 0 6px ${k.color}, 0 0 40px ${k.color}` : `0 0 26px -6px ${k.color}` }}
      >
        {core ? (
          <span className="px-5 text-center">
            <span className="block text-[10px] font-extrabold tracking-[.14em] text-[var(--btn-text)] opacity-80">PROJECT CORE</span>
            <span className="font-display mt-1 line-clamp-3 block text-lg leading-tight text-[var(--btn-text)]">{data.g.label}</span>
          </span>
        ) : (
          <span className="font-label text-[11px] font-bold text-[#29283d]">{data.g.id}</span>
        )}
        {data.g.kind === "risk" && <span className="pulse-soft absolute -inset-2 rounded-full border-2" style={{ borderColor: k.color }} />}
      </div>
      {!core && (
        <p className="mt-2 line-clamp-2 rounded-lg bg-surface-strong/90 px-2.5 py-1 text-center text-[14px] font-semibold leading-snug text-ink shadow-sm backdrop-blur">
          {data.g.label}
        </p>
      )}
      <Handle type="source" position={Position.Bottom} className={centre} isConnectable={false} />
    </div>
  );
}

type EData = { kind: GraphEdge["kind"]; relation: string; dim: boolean };
const EDGE_COLOR: Record<GraphEdge["kind"], string> = {
  structure: "var(--text-faint)", dependency: "var(--st-dependencies)", conflict: "var(--st-conflicts)", risk: "var(--st-risks)",
};

/** Organic curved "energy" edges: a soft glow line with flowing particles on top. */
function Energy({ id, sourceX, sourceY, targetX, targetY, data }: EdgeProps<Edge<EData>>) {
  const dx = targetX - sourceX, dy = targetY - sourceY;
  const len = Math.hypot(dx, dy) || 1;
  const bend = data?.kind === "structure" ? 0.12 : 0.25;
  const mx = (sourceX + targetX) / 2 - (dy / len) * len * bend;
  const my = (sourceY + targetY) / 2 + (dx / len) * len * bend;
  const d = `M${sourceX},${sourceY} Q${mx},${my} ${targetX},${targetY}`;
  const color = EDGE_COLOR[data?.kind ?? "structure"];
  const structure = data?.kind === "structure";
  return (
    <g style={{ opacity: data?.dim ? 0.08 : 1, transition: "opacity .3s" }}>
      <BaseEdge id={id} path={d} style={{ stroke: color, strokeWidth: structure ? 1.2 : 5, opacity: structure ? 0.35 : 0.22 }} />
      {!structure && (
        <path d={d} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round"
          className={data?.kind === "dependency" ? "energy-flow" : "dash-flow"} />
      )}
    </g>
  );
}

const nodeTypes = { planet: Planet };
const edgeTypes = { energy: Energy };

export default function RequirementGraph({ r }: { r: AnalysisResult }) {
  const [sel, setSel] = useState<GraphNode | null>(null);
  const [hidden, setHidden] = useState<Set<Kind>>(new Set());
  const units = Object.fromEntries([...r.sentences, ...r.answers].map((u) => [u.id, u]));
  const byId = useMemo(() => Object.fromEntries(r.graph_nodes.map((g) => [g.id, g])), [r]);

  const linked = useMemo(() => {
    if (!sel) return null;
    const s = new Set([sel.id]);
    r.graph_edges.forEach((e) => { if (e.source === sel.id) s.add(e.target); if (e.target === sel.id) s.add(e.source); });
    return s;
  }, [sel, r]);

  const { nodes, edges } = useMemo(() => {
    const rand = mulberry32(r.graph_nodes.length * 31 + 7);
    const rings: Record<number, GraphNode[]> = {};
    r.graph_nodes.forEach((g) => (rings[KIND[g.kind].ring] ??= []).push(g));
    const nodes: Node<Data>[] = [];
    let prevR = 0;
    Object.entries(rings).sort(([a], [b]) => Number(a) - Number(b)).forEach(([ringStr, list], ri) => {
      // Space rings so neighbouring planets keep at least ~230px of arc between them.
      const ring = Number(ringStr) === 0 ? 0 : Math.max(Number(ringStr), prevR + 120, (list.length * 170) / (2 * Math.PI));
      prevR = ring;
      list.forEach((g, i) => {
        const a = (i / list.length) * Math.PI * 2 + ri * 0.55 + (rand() - 0.5) * 0.18;
        const rr = ring + (ring ? (rand() - 0.5) * 40 : 0);
        const w = g.kind === "objective" ? 260 : 200;
        const h = KIND[g.kind].size;
        nodes.push({
          id: g.id, type: "planet", draggable: true,
          // Elliptical orbits fill a wide screen, so the graph fits at a readable zoom.
          position: { x: Math.cos(a) * rr * 1.55 - w / 2, y: Math.sin(a) * rr * 0.82 - h / 2 },
          data: { g: g.kind === "objective" ? { ...g, label: r.project_title } : g, dim: (hidden.has(g.kind)) || (!!linked && !linked.has(g.id)) },
        });
      });
    });
    const edges: Edge<EData>[] = r.graph_edges.map((e) => ({
      id: e.id, source: e.source, target: e.target, type: "energy",
      data: {
        kind: e.kind, relation: e.relation,
        dim: hidden.has(byId[e.source]?.kind) || hidden.has(byId[e.target]?.kind) || (!!linked && !(linked.has(e.source) && linked.has(e.target))),
      },
    }));
    return { nodes, edges };
  }, [r, hidden, linked, byId]);

  const toggle = (k: Kind) => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const count = (k: Kind) => r.graph_nodes.filter((g) => g.kind === k).length;

  return (
    <section className="relative mx-auto h-[calc(100dvh-100px)] max-w-[1600px] px-3 pb-6 md:px-6">
      <div className="glass absolute left-6 top-4 z-20 max-w-[300px] rounded-3xl bg-surface-strong px-4 py-3">
        <h1 className="font-display text-3xl text-ink">Requirement Graph</h1>
        <p className="mt-1 text-sm text-soft">Your project at the centre, everything in orbit around it. Select a node to light up its connections; tap a type to hide it.</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {FILTERABLE.map((k) => (
            <li key={k}>
              <button onClick={() => toggle(k)} aria-pressed={!hidden.has(k)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-opacity ${hidden.has(k) ? "border-line opacity-50" : "border-transparent bg-accent-soft"} text-ink`}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND[k].color }} />{KIND[k].label} {count(k)}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-faint">
          <span><span className="font-bold" style={{ color: "var(--text-faint)" }}>─</span> related to</span>
          <span><span className="font-bold" style={{ color: "var(--st-dependencies)" }}>━</span> depends on</span>
          <span><span className="font-bold" style={{ color: "var(--st-conflicts)" }}>┅</span> conflicts</span>
          <span><span className="font-bold" style={{ color: "var(--st-risks)" }}>┅</span> risk to</span>
        </p>
      </div>

      <div className="relative h-full overflow-hidden rounded-[32px] border border-line" style={{ background: "radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 10%, var(--surface)), var(--surface) 70%)" }}>
        {/* orbit rings, purely decorative */}
        <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          {[24, 44, 64, 84].map((s) => <div key={s} className="absolute rounded-[50%] border border-dashed border-line" style={{ width: `${s * 1.5}vmin`, height: `${s * 0.8}vmin` }} />)}
        </div>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.06 }}
          minZoom={0.15}
          maxZoom={2}
          nodesConnectable={false}
          onNodeClick={(_, n) => setSel((n.data as Data).g)}
          onPaneClick={() => setSel(null)}
          proOptions={{ hideAttribution: true }}
          aria-label="Requirement graph"
        >
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>

      <AnimatePresence>
        {sel && (
          <motion.aside
            key={sel.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className="glass absolute right-6 top-6 z-20 max-h-[70%] w-[min(360px,calc(100%-3rem))] overflow-y-auto rounded-3xl bg-surface-strong p-5"
            aria-label="Node details"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-soft"><span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND[sel.kind].color }} />{KIND[sel.kind].label} {sel.kind !== "objective" && sel.id}</p>
              <button onClick={() => setSel(null)} aria-label="Close details" className="rounded-full p-1 text-soft hover:text-ink"><X size={16} /></button>
            </div>
            <h2 className="font-display mt-1 text-2xl leading-snug text-ink">{sel.kind === "objective" ? sel.detail : sel.label}</h2>
            {sel.kind !== "objective" && <p className="mt-2 text-[15px] text-soft">{sel.detail.split(/(?<=[.!?])\s/)[0]}</p>}
            {sel.evidence.filter((e) => e.verified).map((e, i) => (
              <figure key={i} className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-sm">
                <blockquote className="text-ink">&ldquo;{e.quote}&rdquo;</blockquote>
                <figcaption className="mt-1 text-xs text-faint">{units[e.unit_id]?.kind === "answer" ? "Your answer" : "Your request"} {e.unit_id}</figcaption>
              </figure>
            ))}
            {r.graph_edges.filter((e) => e.kind !== "structure" && (e.source === sel.id || e.target === sel.id)).map((e) => {
              const other = byId[e.source === sel.id ? e.target : e.source];
              return (
                <button key={e.id} onClick={() => other && setSel(other)} className="mt-2 block w-full rounded-xl px-2 py-1.5 text-left text-sm text-soft hover:bg-accent-soft">
                  {e.source === sel.id ? <>This <span className="font-semibold text-ink">{e.relation}</span> {other?.label ?? e.target}</> : <>{other?.label ?? e.source} <span className="font-semibold text-ink">{e.relation}</span> this</>}
                </button>
              );
            })}
          </motion.aside>
        )}
      </AnimatePresence>
    </section>
  );
}
