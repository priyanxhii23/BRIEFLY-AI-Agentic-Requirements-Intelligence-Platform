"use client";

import {
  Background, BackgroundVariant, Controls, Edge, Handle, MarkerType, Node, NodeProps, Position, ReactFlow,
} from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import type { AnalysisResult, GraphNode } from "@/lib/types";

const KIND: Record<GraphNode["kind"], { label: string; color: string; col: number }> = {
  objective: { label: "Objective", color: "var(--peach)", col: 0 },
  confirmed: { label: "Confirmed", color: "var(--st-confirmed)", col: 1 },
  unclear: { label: "Unclear", color: "var(--st-unclear)", col: 2 },
  missing: { label: "Missing decision", color: "var(--st-missing)", col: 3 },
  conflict: { label: "Conflict", color: "var(--st-conflicts)", col: 2 },
  risk: { label: "Risk", color: "var(--st-risks)", col: 4 },
};

type Data = { g: GraphNode };

function ReqNode({ data, selected }: NodeProps<Node<Data>>) {
  const k = KIND[data.g.kind];
  const objective = data.g.kind === "objective";
  return (
    <div
      className={`rounded-2xl border bg-surface-strong px-3.5 py-2.5 text-left shadow-sm backdrop-blur ${objective ? "w-[250px]" : "w-[220px]"}`}
      style={{ borderColor: k.color, borderStyle: data.g.kind === "missing" ? "dashed" : "solid", borderWidth: selected ? 2.5 : 1.5, boxShadow: selected ? `0 0 24px -4px ${k.color}` : undefined }}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-[var(--periwinkle)]" />
      <p className="flex items-center gap-1.5 text-[10px] font-bold text-soft">
        <span className="h-2 w-2 rounded-full" style={{ background: k.color }} />
        {k.label}
        {data.g.kind !== "objective" && <span className="ml-auto text-faint">{data.g.id}</span>}
      </p>
      <p className={`mt-1 line-clamp-3 font-semibold leading-snug text-ink ${objective ? "text-sm" : "text-[13px]"}`}>{objective ? data.g.detail : data.g.label}</p>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-[var(--periwinkle)]" />
    </div>
  );
}

const nodeTypes = { req: ReqNode };

export default function GraphView({ r }: { r: AnalysisResult }) {
  const [sel, setSel] = useState<GraphNode | null>(null);
  const units = Object.fromEntries([...r.sentences, ...r.answers].map((u) => [u.id, u]));

  const { nodes, edges } = useMemo(() => {
    const rows: Record<number, number> = {};
    const nodes: Node<Data>[] = r.graph_nodes.map((g) => {
      const col = KIND[g.kind].col;
      const row = (rows[col] = (rows[col] ?? 0) + 1) - 1;
      return { id: g.id, type: "req", position: { x: col * 300, y: row * 118 + (col === 0 ? 120 : 0) }, data: { g } };
    });
    const edges: Edge[] = r.graph_edges.map((e) => {
      const style =
        e.kind === "dependency" ? { stroke: "var(--st-dependencies)", strokeWidth: 2 }
        : e.kind === "conflict" ? { stroke: "var(--st-conflicts)", strokeWidth: 2, strokeDasharray: "6 4" }
        : e.kind === "risk" ? { stroke: "var(--st-risks)", strokeWidth: 1.4, strokeDasharray: "2 4" }
        : { stroke: "var(--periwinkle)", strokeWidth: 1, opacity: 0.55 };
      return {
        id: e.id, source: e.source, target: e.target, style,
        label: e.kind === "structure" ? undefined : e.relation,
        animated: e.kind === "dependency",
        markerEnd: e.kind === "dependency" ? { type: MarkerType.ArrowClosed, color: "var(--st-dependencies)" } : undefined,
      };
    });
    return { nodes, edges };
  }, [r]);

  return (
    <section className="relative mx-auto h-[calc(100dvh-88px)] max-w-[1400px] px-3 pb-24">
      <div className="glass pointer-events-none absolute left-6 top-4 z-20 max-w-xs rounded-2xl bg-surface-strong px-4 py-3">
        <h1 className="font-display text-3xl font-light text-ink">Requirement graph</h1>
        <p className="mt-1 text-sm text-soft">Drag to pan, scroll to zoom, select a node for details. Arrows show what depends on what.</p>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-soft">
          {(["confirmed", "unclear", "missing", "conflict", "risk"] as const).map((k) => (
            <li key={k} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: KIND[k].color }} />{KIND[k].label}</li>
          ))}
        </ul>
      </div>
      <div className="glass h-full overflow-hidden rounded-[28px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={1.8}
          nodesConnectable={false}
          onNodeClick={(_, n) => setSel((n.data as Data).g)}
          onPaneClick={() => setSel(null)}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--periwinkle)" />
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
            className="glass absolute right-6 top-6 z-20 w-[min(360px,calc(100%-3rem))] rounded-3xl bg-surface-strong p-5"
            aria-label="Node details"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold text-soft">{KIND[sel.kind].label} {sel.kind !== "objective" && sel.id}</p>
              <button onClick={() => setSel(null)} aria-label="Close details" className="rounded-full p-1 text-soft hover:text-ink"><X size={16} /></button>
            </div>
            <h2 className="font-display mt-1 text-xl font-light leading-snug text-ink">{sel.kind === "objective" ? sel.detail : sel.label}</h2>
            {sel.kind !== "objective" && <p className="mt-2 text-sm text-soft">{sel.detail}</p>}
            {sel.evidence.filter((e) => e.verified).map((e, i) => (
              <figure key={i} className="mt-3 rounded-xl bg-accent-soft/40 px-3 py-2 text-sm">
                <blockquote className="text-ink">&ldquo;{e.quote}&rdquo;</blockquote>
                <figcaption className="mt-1 text-xs text-faint">{units[e.unit_id]?.kind === "answer" ? "Your answer" : "Your request"} {e.unit_id}</figcaption>
              </figure>
            ))}
            {r.graph_edges.filter((e) => e.kind === "dependency" && (e.source === sel.id || e.target === sel.id)).map((e) => (
              <p key={e.id} className="mt-2 text-sm text-soft">
                {e.source === sel.id ? <>This item <span className="font-semibold text-ink">{e.relation}</span> {e.target}</> : <>{e.source} <span className="font-semibold text-ink">{e.relation}</span> this item</>}
              </p>
            ))}
          </motion.aside>
        )}
      </AnimatePresence>
    </section>
  );
}
