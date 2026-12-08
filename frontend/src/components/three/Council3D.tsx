"use client";

import { Line } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { Theme } from "@/lib/theme";
import type { AgentKey, AgentStatus } from "@/lib/types";
import Brie3D from "./Brie3D";
import { LabelTracker, Register, useLabels } from "./labels";
import { Lights, starGeometry } from "./kit";
import { MaterialProvider, MatKey, useMats } from "./materials";

export type CouncilAgent = { key: AgentKey; persona: string; status: AgentStatus };

const RING = 2.35;
const MAT: Record<string, MatKey> = { intent: "accent2", extraction: "accent3", ambiguity: "accent", contradiction: "metal", risk: "chrome", clarification: "glow" };

/** Each agent's distinct silhouette. */
function Body({ k }: { k: AgentKey }) {
  const mats = useMats();
  const m = mats[MAT[k] ?? "pearl"];
  const star = useMemo(() => starGeometry(0.22, 0.08), []);
  switch (k) {
    case "intent": // The Navigator: a compass gem
      return <group><mesh material={m} castShadow><octahedronGeometry args={[0.36, 0]} /></mesh><mesh material={mats.chrome} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.42, 0.025, 8, 40]} /></mesh></group>;
    case "extraction": // The Collector: a faceted cube with slots
      return <group><mesh material={m} castShadow><boxGeometry args={[0.52, 0.52, 0.52]} /></mesh>{[-0.1, 0.06].map((y) => <mesh key={y} position={[0, y, 0.265]} material={mats.ink}><boxGeometry args={[0.32, 0.04, 0.01]} /></mesh>)}</group>;
    case "ambiguity": // The Fog Spotter: a cloud with a lens
      return <group>{[[0, 0, 0, 0.26], [0.24, -0.04, 0, 0.19], [-0.24, -0.05, 0, 0.2], [0.08, 0.17, -0.02, 0.17]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} material={m} castShadow><sphereGeometry args={[r, 20, 20]} /></mesh>)}<mesh position={[0.12, -0.02, 0.26]} material={mats.chrome}><torusGeometry args={[0.1, 0.022, 8, 24]} /></mesh></group>;
    case "contradiction": // The Balancer: a beam weighing two spheres
      return <group><mesh material={mats.chrome} castShadow><cylinderGeometry args={[0.03, 0.05, 0.5, 12]} /></mesh><mesh position={[0, 0.25, 0]} material={m} rotation={[0, 0, 0.12]}><boxGeometry args={[0.8, 0.04, 0.06]} /></mesh><mesh position={[-0.38, 0.12, 0]} material={mats.accent} castShadow><sphereGeometry args={[0.12, 20, 20]} /></mesh><mesh position={[0.38, 0.2, 0]} material={mats.accent3} castShadow><sphereGeometry args={[0.1, 20, 20]} /></mesh></group>;
    case "risk": // The Guardian: a shield
      return <group><mesh material={m} castShadow scale={[1, 1.2, 0.35]}><sphereGeometry args={[0.32, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.62]} /></mesh><mesh position={[0, -0.02, 0.1]} material={mats.warn}><boxGeometry args={[0.06, 0.24, 0.04]} /></mesh></group>;
    case "clarification": // The Questioner: a speech bubble with the star
      return <group><mesh material={mats.pearl} castShadow scale={[1.15, 0.85, 0.6]}><sphereGeometry args={[0.34, 24, 24]} /></mesh><mesh position={[-0.22, -0.28, 0]} rotation={[0, 0, 0.6]} material={mats.pearl}><coneGeometry args={[0.08, 0.2, 8]} /></mesh><mesh geometry={star} position={[0, 0, 0.2]} material={m} /></group>;
    default:
      return <mesh material={m}><sphereGeometry args={[0.3]} /></mesh>;
  }
}

function Agent({ a, i, n, selected, onSelect, register }: { a: CouncilAgent; i: number; n: number; selected: boolean; onSelect: (k: AgentKey) => void; register: Register }) {
  const mats = useMats();
  const g = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
  const pos: [number, number, number] = [Math.cos(angle) * RING, 0.35, Math.sin(angle) * RING];
  const s = a.status;
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    const working = s === "running";
    g.current.position.y = pos[1] + (working ? Math.sin(t * 5 + i) * 0.12 : s === "waiting" ? 0 : Math.sin(t * 1.2 + i) * 0.04);
    g.current.rotation.y += dt * (working ? 2.6 : s === "waiting" ? 0.15 : 0.5);
    const target = (s === "waiting" ? 0.72 : 1) * (hover || selected ? 1.15 : 1);
    g.current.scale.setScalar(g.current.scale.x + (target - g.current.scale.x) * Math.min(1, dt * 6));
    if (halo.current) halo.current.scale.setScalar(1 + (working ? Math.sin(t * 6) * 0.15 : 0));
  });
  const ring: MatKey = s === "done" ? "ok" : s === "failed" ? "danger" : s === "running" ? "glow" : "rock2";
  return (
    <group position={[pos[0], 0, pos[2]]}>
      {/* hovering pad */}
      <mesh position={[0, -0.2, 0]} material={mats.metal} receiveShadow castShadow><cylinderGeometry args={[0.5, 0.42, 0.1, 32]} /></mesh>
      <mesh ref={halo} position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats[ring]}><torusGeometry args={[0.5, 0.03, 8, 48]} /></mesh>
      <group ref={g} position={[0, 0.35, 0]}
        onClick={(e) => { e.stopPropagation(); onSelect(a.key); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}>
        <Body k={a.key} />
      </group>
      <object3D ref={(o) => register(a.key, o)} position={[0, -0.6, 0]} />
    </group>
  );
}

/** Energy beams from each working agent to the orchestrator. */
function Beams({ agents }: { agents: CouncilAgent[] }) {
  const refs = useRef<(THREE.Object3D | null)[]>([]);
  useFrame((_, dt) => refs.current.forEach((l) => {
    const m = (l as unknown as { material?: { dashOffset: number } })?.material;
    if (m) m.dashOffset -= dt * 1.4;
  }));
  return (
    <>
      {agents.map((a, i) => {
        const angle = (i / agents.length) * Math.PI * 2 - Math.PI / 2;
        const end = new THREE.Vector3(Math.cos(angle) * RING, 0.55, Math.sin(angle) * RING);
        const mid = end.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.6, 0));
        const pts = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.9, 0), mid, end).getPoints(24);
        const on = a.status === "running", done = a.status === "done";
        return (
          <Line key={a.key} ref={(r) => { refs.current[i] = r as unknown as THREE.Object3D; }} points={pts}
            color={on ? "#ffc27a" : done ? "#6cc0a0" : "#9d8fd0"} lineWidth={on ? 3 : 1.4} dashed dashSize={0.12} gapSize={on ? 0.08 : 0.16}
            transparent opacity={a.status === "waiting" ? 0.25 : 0.9} />
        );
      })}
    </>
  );
}

function Platform({ active }: { active: boolean }) {
  const mats = useMats();
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ring.current) ring.current.rotation.z += dt * (active ? 1.2 : 0.2); });
  return (
    <group>
      <mesh position={[0, -0.12, 0]} material={mats.chrome} receiveShadow castShadow><cylinderGeometry args={[0.95, 0.8, 0.2, 48]} /></mesh>
      <mesh position={[0, -0.45, 0]} material={mats.rock} castShadow><coneGeometry args={[0.8, 0.6, 9]} /></mesh>
      <mesh ref={ring} position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glow}><torusGeometry args={[1.0, 0.02, 8, 64, Math.PI * 1.5]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} material={mats.metal}><torusGeometry args={[RING, 0.012, 6, 120]} /></mesh>
    </group>
  );
}

function Rig({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ pointer }, dt) => {
    if (!g.current) return;
    g.current.rotation.y += (pointer.x * 0.3 - g.current.rotation.y) * Math.min(1, dt * 2);
    g.current.rotation.x += (-pointer.y * 0.06 - g.current.rotation.x) * Math.min(1, dt * 2);
  });
  return <group ref={g}>{children}</group>;
}

/**
 * The Agent Council in 3D. Every motion reflects a real event from the orchestrator:
 * agents only animate while they are actually running, settle when done and turn red on failure.
 */
export default function Council3D({ agents, orchestrating, finishedAll, selected, onSelect, theme, reduce, compact }: {
  agents: CouncilAgent[]; orchestrating: boolean; finishedAll: boolean; selected: AgentKey | null; onSelect: (k: AgentKey) => void;
  theme: Theme; reduce: boolean; compact: boolean;
}) {
  const { register, label, update } = useLabels();
  return (
    <div className="relative h-full w-full">
    <Canvas shadows dpr={compact ? [1, 1.25] : [1, 1.75]} camera={{ position: [0, 3.6, 7.4], fov: 38 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.2, 0)} gl={{ antialias: true, alpha: true }} frameloop={reduce ? "demand" : "always"}>
      <MaterialProvider theme={theme} instant={reduce}>
        <Lights theme={theme} instant={reduce} />
        <Rig>
          <Platform active={orchestrating} />
          <Brie3D position={[0, -0.02, 0]} scale={0.6} mood={finishedAll ? "cheer" : orchestrating || agents.some((a) => a.status === "running") ? "think" : "idle"} />
          <Beams agents={agents} />
          {agents.map((a, i) => <Agent key={a.key} a={a} i={i} n={agents.length} selected={selected === a.key} onSelect={onSelect} register={register} />)}
        </Rig>
        <LabelTracker update={update} />
      </MaterialProvider>
    </Canvas>
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {agents.map((a) => (
        <button key={a.key} ref={label(a.key)} onClick={() => onSelect(a.key)} aria-pressed={selected === a.key}
          className={`pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-full px-3 py-1 font-label text-[13px] font-semibold opacity-0 shadow-sm backdrop-blur transition-colors ${selected === a.key ? "bg-[var(--accent)] text-[var(--btn-text)]" : "bg-surface-strong/90 text-ink"}`}>
          {a.persona}
        </button>
      ))}
    </div>
    </div>
  );
}
