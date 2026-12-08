"use client";

import { PresentationControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { LabelTracker, Register, useLabels } from "./labels";
import * as THREE from "three";
import type { Theme } from "@/lib/theme";
import Brie3D from "./Brie3D";
import { Appear, Box, Cone, Cyl, Island, Lights, Sph } from "./kit";
import { MaterialProvider, useMats } from "./materials";

export type District = "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies";
export type DistrictInfo = { key: District; label: string; count: number; color: string };

const PLACE: Record<District, [number, number, number]> = {
  confirmed: [-3.6, 0.5, -1.4], unclear: [0, 1.0, -3.8], missing: [3.6, 0.5, -1.4],
  risks: [-3.3, -0.55, 2.3], dependencies: [0, -0.9, 3.6], conflicts: [3.3, -0.55, 2.3],
};

/** Positions on a small islet's surface for n structures. */
function slots(n: number, max = 9): [number, number, number][] {
  const k = Math.min(n, max);
  return Array.from({ length: k }, (_, i) => {
    if (k === 1) return [0, 0, 0];
    const ring = i < 4 ? 0.35 : 0.62;
    const inRing = i < 4 ? Math.min(k, 4) : k - 4;
    const idx = i < 4 ? i : i - 4;
    const a = (idx / inRing) * Math.PI * 2 + (i < 4 ? 0.3 : 0.8);
    return [Math.cos(a) * ring, 0, Math.sin(a) * ring];
  });
}

/** Category structures, one per item (up to nine), built from the real counts. */
function Structures({ k, n }: { k: District; n: number }) {
  const pts = slots(n);
  return (
    <>
      {pts.map((p, i) => (
        <Appear key={i} delay={0.3 + i * 0.08} p={p}>
          {k === "confirmed" && (<>
            <Box p={[0, 0.2, 0]} s={[0.24, 0.4, 0.24]} m="pearl" rad={0.03} />
            <Box p={[0, 0.27, 0.125]} s={[0.12, 0.1, 0.01]} m="warm" rad={0.01} cast={false} />
            <Cone p={[0, 0.5, 0]} rad={0.2} h={0.2} m="ok" seg={4} r={[0, Math.PI / 4, 0]} />
          </>)}
          {k === "unclear" && (<>
            <Box p={[0, 0.1, 0]} s={[0.24, 0.2, 0.24]} m="pearl" rad={0.02} />
            <mesh position={[0, 0.32, 0]}><boxGeometry args={[0.24, 0.24, 0.24]} /><meshStandardMaterial color="#f2c879" wireframe /></mesh>
          </>)}
          {k === "missing" && (<>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[0.1, 0.14, 24]} /><meshStandardMaterial color="#df7259" emissive="#df7259" emissiveIntensity={0.5} /></mesh>
            <Cyl p={[0, 0.18, 0]} rt={0.012} h={0.36} m="wood" seg={6} />
            <Box p={[0, 0.36, 0]} s={[0.18, 0.12, 0.02]} m="white" rad={0.01} />
          </>)}
          {k === "risks" && (<Beacon />)}
          {k === "conflicts" && (<>
            <Box p={[-0.05, 0.2, 0]} s={[0.06, 0.4, 0.22]} m="danger" rad={0.01} r={[0, 0, 0.35]} />
            <Box p={[0.05, 0.2, 0]} s={[0.06, 0.4, 0.22]} m="accent3" rad={0.01} r={[0, 0, -0.35]} />
          </>)}
          {k === "dependencies" && (<>
            <Cyl p={[0, 0.2, 0]} rt={0.015} h={0.4} m="chrome" seg={6} />
            <Box p={[0.08, 0.35, 0]} s={[0.2, 0.07, 0.02]} m="accent2" rad={0.01} />
            <Box p={[-0.07, 0.24, 0]} s={[0.18, 0.06, 0.02]} m="accent" rad={0.01} />
          </>)}
        </Appear>
      ))}
    </>
  );
}

function Beacon() {
  const light = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (light.current) (light.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + Math.abs(Math.sin(clock.elapsedTime * 3)) * 1.6; });
  return (
    <>
      <Cone p={[0, 0.17, 0]} rad={0.14} h={0.34} m="warn" seg={3} />
      <mesh ref={light} position={[0, 0.4, 0]}><sphereGeometry args={[0.05, 12, 12]} /><meshStandardMaterial color="#f2a93b" emissive="#f2a93b" emissiveIntensity={1} /></mesh>
    </>
  );
}

function Islet({ d, selected, dim, onSelect, register }: { d: DistrictInfo; selected: boolean; dim: boolean; onSelect: (k: District) => void; register: Register }) {
  const g = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const base = PLACE[d.key];
  const phase = useMemo(() => base[0] * 0.7 + base[2], [base]);
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    g.current.position.y = base[1] + Math.sin(clock.elapsedTime * 0.8 + phase) * 0.1 + (selected ? 0.25 : 0);
    const s = (hover || selected ? 1.1 : 1) * (dim ? 0.92 : 1);
    g.current.scale.setScalar(g.current.scale.x + (s - g.current.scale.x) * Math.min(1, dt * 6));
  });
  return (
    <>
    <group ref={g} position={base}
      onClick={(e) => { e.stopPropagation(); onSelect(d.key); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}>
      <Island radius={0.9} seed={d.key.length * 13} waterfall={false} trees={false}>
        <Structures k={d.key} n={d.count} />
      </Island>
      {(hover || selected) && (
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.05, 0.03, 8, 64]} /><meshBasicMaterial color={d.color} /></mesh>
      )}
    </group>
    {/* label anchor sits at the island's resting position, so the label stays still while the island floats */}
    <object3D ref={(o) => register(d.key, o)} position={[base[0], base[1] - 1.15, base[2]]} />
    </>
  );
}

/** Dependency bridges: glowing tubes from the core to each district, with travelling sparks. */
function Bridges({ strong }: { strong: District | null }) {
  const mats = useMats();
  const curves = useMemo(() => (Object.keys(PLACE) as District[]).map((k) => {
    const end = new THREE.Vector3(...PLACE[k]).multiplyScalar(0.72);
    const mid = end.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.5, 0));
    return { k, curve: new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.1, 0), mid, end) };
  }), []);
  const sparks = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    sparks.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.25 + i / curves.length) % 1;
      c.position.copy(curves[i].curve.getPoint(t));
    });
  });
  return (
    <>
      {curves.map(({ k, curve }) => (
        <mesh key={k} material={strong === k ? mats.glow : mats.metal}><tubeGeometry args={[curve, 32, strong === k ? 0.035 : 0.02, 8, false]} /></mesh>
      ))}
      <group ref={sparks}>{curves.map(({ k }) => <mesh key={k} material={mats.glow}><sphereGeometry args={[0.05, 10, 10]} /></mesh>)}</group>
    </>
  );
}

function ScoreRing({ score }: { score: number }) {
  const mats = useMats();
  const arc = useRef<THREE.Mesh>(null);
  const shown = useRef(0);
  useFrame((_, dt) => {
    const next = shown.current + (score / 100 - shown.current) * Math.min(1, dt * 1.5);
    if (Math.abs(next - shown.current) < 0.0005) return; // settled: stop rebuilding the arc
    shown.current = next;
    if (arc.current) {
      arc.current.geometry.dispose();
      arc.current.geometry = new THREE.TorusGeometry(1.25, 0.06, 10, 80, Math.max(0.001, shown.current * Math.PI * 2));
    }
  });
  return (
    <group position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
      <mesh material={mats.rock2}><torusGeometry args={[1.25, 0.035, 8, 80]} /></mesh>
      <mesh ref={arc} material={mats.glow}><torusGeometry args={[1.25, 0.06, 10, 80, 0.01]} /></mesh>
    </group>
  );
}

function Drift({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ pointer }, dt) => {
    if (!g.current) return;
    g.current.rotation.y += (pointer.x * 0.18 - g.current.rotation.y) * Math.min(1, dt * 2);
  });
  return <group ref={g}>{children}</group>;
}

/**
 * Clarity World in 3D. Confirmed requirements are lit buildings, unclear ones half-built
 * frames, missing decisions empty plots with signs, conflicts clashing slabs, risks pulsing
 * beacons, dependencies signposts and the bridges. Everything is driven by the analysis counts.
 */
export default function ClarityWorld3D({ districts, score, selected, onSelect, theme, reduce, compact }: {
  districts: DistrictInfo[]; score: number; selected: District | null; onSelect: (k: District | null) => void; theme: Theme; reduce: boolean; compact: boolean;
}) {
  const { register, label, update } = useLabels();
  return (
    <div className="relative h-full w-full">
    <Canvas shadows dpr={compact ? [1, 1.25] : [1, 1.75]} camera={{ position: [0, compact ? 8 : 6, compact ? 18 : 12.4], fov: 38 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.2, 0)} gl={{ antialias: true, alpha: true }} frameloop={reduce ? "demand" : "always"}
      onPointerMissed={() => onSelect(null)}>
      <MaterialProvider theme={theme} instant={reduce}>
        <Lights theme={theme} instant={reduce} />
        <PresentationControls global={false} cursor snap polar={[-0.08, 0.15]} azimuth={[-0.5, 0.5]} enabled={!compact}>
          <Drift>
            <Island radius={1.5} seed={11}>
              <ScoreRing score={score} />
              <Brie3D position={[0, 0, 0]} scale={0.55} mood={score >= 70 ? "cheer" : "idle"} />
              <Sph p={[0.9, 0.12, 0.6]} rad={0.08} m="glow" />
            </Island>
            <Bridges strong={selected} />
            {districts.map((d) => <Islet key={d.key} d={d} selected={selected === d.key} dim={!!selected && selected !== d.key} onSelect={onSelect} register={register} />)}
          </Drift>
        </PresentationControls>
        <LabelTracker update={update} />
      </MaterialProvider>
    </Canvas>
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {districts.map((d) => (
        <button key={d.key} ref={label(d.key)} onClick={() => onSelect(d.key)} aria-label={`${d.label} island: ${d.count} items`}
          aria-pressed={selected === d.key}
          className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 font-label text-[15px] font-semibold opacity-0 shadow-md backdrop-blur transition-colors ${selected === d.key ? "bg-[var(--accent)] text-[var(--btn-text)]" : "bg-surface-strong/90 text-ink hover:bg-surface-strong"}`}
          style={{ borderColor: d.color }}>
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />{d.label} <span className="tabular-nums">{d.count}</span>
        </button>
      ))}
    </div>
    </div>
  );
}
