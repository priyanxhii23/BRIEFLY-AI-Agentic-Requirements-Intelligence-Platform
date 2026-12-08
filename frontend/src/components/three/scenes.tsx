"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Scene } from "@/lib/types";
import { Box, Capsule, Cone, Cyl, Sph, Torus } from "./kit";
import type { MatKey } from "./materials";

/**
 * Procedural scene pieces for each kind of project. Every scene is a list of pieces so the
 * world can assemble them one by one (e.g. while the request is being read).
 * Coordinates are on the island's top surface (y = 0), radius about 1.7; Brie stands at (-0.9, 0, 0.95).
 */

function Spin({ children, speed = 0.6, p = [0, 0, 0] as [number, number, number] }: { children: ReactNode; speed?: number; p?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * speed; });
  return <group ref={g} position={p}>{children}</group>;
}
function Bob({ children, amp = 0.08, speed = 1.4, p = [0, 0, 0] as [number, number, number], phase = 0 }: { children: ReactNode; amp?: number; speed?: number; p?: [number, number, number]; phase?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = p[1] + Math.sin(clock.elapsedTime * speed + phase) * amp; });
  return <group ref={g} position={p}>{children}</group>;
}
function Pulse({ children, p = [0, 0, 0] as [number, number, number], speed = 3 }: { children: ReactNode; p?: [number, number, number]; speed?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * speed) * 0.08); });
  return <group ref={g} position={p}>{children}</group>;
}

/** A simple building block reused by several scenes. */
function House({ p, w = 0.9, h = 0.7, d = 0.7, wall = "pearl", roof = "accent" as MatKey, windows = true }: { p: [number, number, number]; w?: number; h?: number; d?: number; wall?: MatKey; roof?: MatKey; windows?: boolean }) {
  return (
    <group position={p}>
      <Box p={[0, h / 2, 0]} s={[w, h, d]} m={wall} rad={0.05} />
      <Cone p={[0, h + 0.18, 0]} rad={Math.max(w, d) * 0.76} h={0.38} m={roof} seg={4} r={[0, Math.PI / 4, 0]} />
      {windows && <>
        <Box p={[-w * 0.25, h * 0.6, d / 2 + 0.005]} s={[w * 0.22, h * 0.26, 0.02]} m="warm" rad={0.01} cast={false} />
        <Box p={[w * 0.25, h * 0.6, d / 2 + 0.005]} s={[w * 0.22, h * 0.26, 0.02]} m="warm" rad={0.01} cast={false} />
      </>}
      <Box p={[0, h * 0.22, d / 2 + 0.005]} s={[w * 0.2, h * 0.44, 0.03]} m="accent2" rad={0.01} cast={false} />
    </group>
  );
}

const restaurant = (): ReactNode[] => [
  <House key="cafe" p={[0.3, 0, -0.5]} w={1.2} h={0.85} d={0.8} roof="accent3" />,
  <group key="awning" position={[0.3, 0.72, -0.05]}>
    {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[-0.5 + i * 0.2, 0, 0.08]} s={[0.2, 0.04, 0.32]} m={i % 2 ? "white" : "accent"} r={[0.35, 0, 0]} rad={0.01} />)}
  </group>,
  <group key="cake" position={[1.1, 0, 0.5]}>
    <Cyl p={[0, 0.06, 0]} rt={0.05} h={0.12} m="metal" />
    <Cyl p={[0, 0.13, 0]} rt={0.36} h={0.03} m="pearl" />
    <Cyl p={[0, 0.25, 0]} rt={0.28} h={0.2} m="accent" />
    <Cyl p={[0, 0.42, 0]} rt={0.2} h={0.16} m="pearl" />
    <Cyl p={[0, 0.55, 0]} rt={0.13} h={0.12} m="accent3" />
    <Sph p={[0, 0.66, 0]} rad={0.05} m="danger" />
  </group>,
  <Bob key="cup" p={[0.15, 0.35, 0.75]} amp={0.05}>
    <Cyl p={[0, 0, 0]} rt={0.12} rb={0.09} h={0.22} m="pearl" />
    <Torus p={[0.13, 0, 0]} rad={0.06} tube={0.018} m="pearl" r={[0, 0, Math.PI / 2]} />
    <Sph p={[0, 0.25, 0]} rad={0.05} m="cloud" s={[1, 1.6, 1]} />
  </Bob>,
  <group key="cupcakes" position={[-0.3, 0, -0.9]}>
    {[-0.25, 0, 0.25].map((x, i) => <group key={i} position={[x, 0, 0]}><Cyl p={[0, 0.07, 0]} rt={0.08} rb={0.06} h={0.14} m="accent2" /><Sph p={[0, 0.17, 0]} rad={0.085} m={i === 1 ? "accent" : "pearl"} /></group>)}
  </group>,
  <Spin key="order" p={[-0.2, 1.4, 0.2]} speed={0.4}><Bob amp={0.1}><Box p={[0, 0, 0]} s={[0.5, 0.34, 0.04]} m="glass" rad={0.04} /><Box p={[0, 0.05, 0.03]} s={[0.3, 0.04, 0.01]} m="glow" rad={0.01} /><Box p={[0, -0.05, 0.03]} s={[0.22, 0.04, 0.01]} m="accent" rad={0.01} /></Bob></Spin>,
];

const campus = (): ReactNode[] => [
  <group key="hall" position={[0.2, 0, -0.6]}>
    <Box p={[0, 0.08, 0]} s={[1.5, 0.16, 0.8]} m="pearl" />
    <Box p={[0, 0.85, 0]} s={[1.5, 0.12, 0.8]} m="pearl" />
    {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => <Cyl key={x} p={[x, 0.47, 0.32]} rt={0.06} h={0.66} m="white" />)}
    <Box p={[0, 0.5, -0.1]} s={[1.4, 0.7, 0.5]} m="accent2" rad={0.02} />
    <Cone p={[0, 1.1, 0]} rad={0.95} h={0.4} m="accent3" seg={3} r={[0, 0, 0]} />
    <Cyl p={[0, 1.05, 0.42]} rt={0.12} h={0.03} m="glow" r={[Math.PI / 2, 0, 0]} />
  </group>,
  <group key="stage" position={[1.05, 0, 0.5]}>
    <Box p={[0, 0.1, 0]} s={[0.9, 0.2, 0.6]} m="metal" />
    <Box p={[-0.42, 0.5, -0.25]} s={[0.05, 0.8, 0.05]} m="chrome" />
    <Box p={[0.42, 0.5, -0.25]} s={[0.05, 0.8, 0.05]} m="chrome" />
    <Box p={[0, 0.9, -0.25]} s={[0.9, 0.06, 0.06]} m="chrome" />
    {[-0.25, 0.25].map((x) => <Pulse key={x} p={[x, 0.82, -0.2]}><Cone p={[0, 0, 0]} rad={0.06} h={0.1} m="glow" r={[Math.PI, 0, 0]} /></Pulse>)}
    <Box p={[0, 0.5, -0.27]} s={[0.6, 0.38, 0.02]} m="glow" rad={0.02} />
  </group>,
  <group key="crowd" position={[0.4, 0, 0.75]}>
    {[[-0.3, 0], [-0.1, 0.12], [0.1, -0.05], [0.3, 0.1], [0.0, 0.3], [-0.25, 0.3]].map(([x, z], i) => (
      <Bob key={i} p={[x, 0.16, z]} amp={0.03} speed={4} phase={i}><Capsule p={[0, 0, 0]} rad={0.055} len={0.12} m={(["accent", "accent2", "accent3"] as MatKey[])[i % 3]} /><Sph p={[0, 0.15, 0]} rad={0.05} m="pearl" /></Bob>
    ))}
  </group>,
  <group key="bunting" position={[-0.4, 0, -0.1]}>
    <Box p={[-0.5, 0.45, 0]} s={[0.04, 0.9, 0.04]} m="chrome" />
    <Box p={[0.5, 0.45, 0]} s={[0.04, 0.9, 0.04]} m="chrome" />
    {[-0.35, -0.12, 0.12, 0.35].map((x, i) => <Cone key={x} p={[x, 0.78, 0]} rad={0.07} h={0.16} m={(["accent", "glow", "accent2", "accent3"] as MatKey[])[i]} seg={3} r={[Math.PI, 0, 0]} />)}
  </group>,
  <Bob key="laptop" p={[-0.1, 1.5, 0.3]} amp={0.1}><Box p={[0, 0, 0]} s={[0.46, 0.03, 0.32]} m="chrome" /><Box p={[0, 0.16, -0.15]} s={[0.46, 0.3, 0.03]} m="chrome" r={[-0.25, 0, 0]} /><Box p={[0, 0.16, -0.13]} s={[0.4, 0.24, 0.01]} m="glow" r={[-0.25, 0, 0]} rad={0.01} /></Bob>,
];

const eventScene = (): ReactNode[] => [
  <group key="tent" position={[0.3, 0, -0.5]}>
    <Cyl p={[0, 0.3, 0]} rt={0.75} h={0.6} m="pearl" seg={10} />
    <Cone p={[0, 0.9, 0]} rad={0.85} h={0.6} m="accent" seg={10} />
    <Cyl p={[0, 1.3, 0]} rt={0.02} h={0.3} m="chrome" />
    <Bob p={[0.12, 1.42, 0]} amp={0.02} speed={4}><Box p={[0, 0, 0]} s={[0.2, 0.12, 0.01]} m="accent3" rad={0.01} /></Bob>
    <Box p={[0, 0.22, 0.74]} s={[0.4, 0.44, 0.04]} m="accent2" rad={0.02} />
  </group>,
  <group key="balloons" position={[1.2, 0, 0.3]}>
    {[[0, 1.1, 0, "accent"], [0.25, 1.3, 0.1, "accent2"], [-0.2, 1.25, -0.1, "accent3"]].map(([x, y, z, m], i) => (
      <Bob key={i} p={[x as number, y as number, z as number]} amp={0.08} phase={i}><Sph p={[0, 0, 0]} rad={0.17} m={m as MatKey} s={[1, 1.15, 1]} /><Cyl p={[0, -0.55, 0]} rt={0.004} h={0.9} m="ink" /></Bob>
    ))}
  </group>,
  <group key="lights" position={[0, 0, 0.9]}>
    {Array.from({ length: 9 }, (_, i) => <Pulse key={i} speed={2 + i * 0.3} p={[-1.2 + i * 0.3, 0.7 + Math.sin(i / 8 * Math.PI) * 0.15, 0]}><Sph p={[0, 0, 0]} rad={0.045} m="glow" /></Pulse>)}
    <Box p={[-1.3, 0.4, 0]} s={[0.03, 0.8, 0.03]} m="chrome" /><Box p={[1.3, 0.4, 0]} s={[0.03, 0.8, 0.03]} m="chrome" />
  </group>,
  <group key="tables" position={[-0.3, 0, -1.0]}>
    {[-0.3, 0.3].map((x) => <group key={x} position={[x, 0, 0]}><Cyl p={[0, 0.2, 0]} rt={0.18} h={0.03} m="pearl" /><Cyl p={[0, 0.1, 0]} rt={0.02} h={0.2} m="chrome" /><Sph p={[0, 0.27, 0]} rad={0.04} m="glow" /></group>)}
  </group>,
];

const supply = (): ReactNode[] => [
  <group key="warehouse" position={[0.3, 0, -0.55]}>
    <Box p={[0, 0.35, 0]} s={[1.4, 0.7, 0.9]} m="metal" rad={0.03} />
    <Cyl p={[0, 0.7, 0]} rt={0.45} h={1.4} m="accent2" r={[0, 0, Math.PI / 2]} seg={16} />
    <Box p={[0, 0.25, 0.46]} s={[0.6, 0.5, 0.02]} m="ink" rad={0.01} />
    {[0.1, 0.2, 0.3, 0.4].map((y) => <Box key={y} p={[0, y, 0.475]} s={[0.58, 0.015, 0.01]} m="chrome" rad={0} cast={false} />)}
  </group>,
  <group key="crates" position={[1.15, 0, 0.35]}>
    <Box p={[0, 0.15, 0]} s={[0.3, 0.3, 0.3]} m="wood" rad={0.02} />
    <Box p={[0.32, 0.15, 0.05]} s={[0.3, 0.3, 0.3]} m="wood" rad={0.02} />
    <Box p={[0.16, 0.45, 0.02]} s={[0.3, 0.3, 0.3]} m="accent" rad={0.02} />
  </group>,
  <Bob key="truck" p={[0.1, 0, 0.75]} amp={0.01} speed={8}>
    <Box p={[0, 0.25, 0]} s={[0.7, 0.36, 0.36]} m="pearl" />
    <Box p={[0.48, 0.2, 0]} s={[0.26, 0.28, 0.34]} m="accent3" />
    <Box p={[0.56, 0.27, 0]} s={[0.1, 0.12, 0.3]} m="glass" rad={0.02} />
    {[-0.22, 0.22, 0.48].map((x) => [-0.18, 0.18].map((z) => <Cyl key={`${x}${z}`} p={[x, 0.07, z]} rt={0.07} h={0.04} m="ink" r={[Math.PI / 2, 0, 0]} />))}
  </Bob>,
  <Bob key="parcel" p={[-0.2, 1.35, 0.1]} amp={0.12}><Spin speed={0.8}><Box p={[0, 0, 0]} s={[0.32, 0.24, 0.32]} m="wood" rad={0.02} /><Box p={[0, 0.125, 0]} s={[0.33, 0.01, 0.06]} m="accent" rad={0} /></Spin></Bob>,
];

const marketing = (): ReactNode[] => [
  <group key="billboard" position={[0.3, 0, -0.6]}>
    <Box p={[-0.45, 0.4, 0]} s={[0.05, 0.8, 0.05]} m="chrome" /><Box p={[0.45, 0.4, 0]} s={[0.05, 0.8, 0.05]} m="chrome" />
    <Box p={[0, 1.0, 0]} s={[1.3, 0.7, 0.06]} m="pearl" />
    {[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.4 + i * 0.26, 0.8 + (0.08 + i * 0.07), 0.04]} s={[0.14, 0.16 + i * 0.14, 0.02]} m={i === 3 ? "glow" : "accent3"} rad={0.01} />)}
  </group>,
  <group key="megaphone" position={[1.1, 0.35, 0.4]} rotation={[0, -0.6, 0.35]}>
    <Cone p={[0, 0, 0]} rad={0.2} h={0.42} m="accent" seg={20} r={[0, 0, Math.PI / 2]} />
    <Cyl p={[0.26, 0, 0]} rt={0.05} h={0.14} m="chrome" r={[0, 0, Math.PI / 2]} />
  </group>,
  <group key="likes">
    {[0, 1, 2].map((i) => <Bob key={i} p={[-0.2 + i * 0.35, 1.3 + i * 0.12, 0.4]} amp={0.1} phase={i * 1.4}><Box p={[0, 0, 0]} s={[0.26, 0.2, 0.06]} m={i === 1 ? "accent2" : "glass"} rad={0.06} /><Sph p={[-0.03, 0.01, 0.04]} rad={0.035} m="danger" /><Sph p={[0.03, 0.01, 0.04]} rad={0.035} m="danger" /></Bob>)}
  </group>,
  <group key="studio" position={[0.5, 0, 0.8]}>
    <Cyl p={[0, 0.3, 0]} rt={0.02} h={0.6} m="chrome" />
    <Cone p={[0, 0.62, 0.05]} rad={0.1} h={0.16} m="metal" r={[-0.9, 0, 0]} />
    <Sph p={[0, 0.6, 0.14]} rad={0.05} m="glow" />
  </group>,
];

const product = (): ReactNode[] => [
  <group key="podium" position={[0.35, 0, -0.2]}>
    <Cyl p={[0, 0.08, 0]} rt={0.7} h={0.16} m="chrome" seg={40} />
    <Cyl p={[0, 0.22, 0]} rt={0.52} h={0.12} m="metal" seg={40} />
    <Torus p={[0, 0.29, 0]} rad={0.52} tube={0.012} m="glow" r={[Math.PI / 2, 0, 0]} />
  </group>,
  <Spin key="device" p={[0.35, 0.75, -0.2]} speed={0.7}><Bob amp={0.06}><Box p={[0, 0, 0]} s={[0.36, 0.66, 0.06]} m="chrome" rad={0.06} /><Box p={[0, 0, 0.035]} s={[0.3, 0.58, 0.01]} m="glow" rad={0.04} /></Bob></Spin>,
  <group key="lights">
    {[[-0.6, -0.8], [1.3, -0.6]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <Cyl p={[0, 0.45, 0]} rt={0.02} h={0.9} m="chrome" />
        <Cone p={[0, 0.95, 0]} rad={0.13} h={0.22} m="ink" r={[0.7, i ? -0.6 : 0.6, 0]} />
        <Sph p={[0, 0.9, 0.08]} rad={0.05} m="glow" />
      </group>
    ))}
  </group>,
  <group key="boxes" position={[1.15, 0, 0.55]}>
    <Box p={[0, 0.14, 0]} s={[0.28, 0.28, 0.2]} m="pearl" rad={0.03} />
    <Box p={[0, 0.14, 0.105]} s={[0.12, 0.12, 0.01]} m="accent" rad={0.01} />
  </group>,
];

const software = (): ReactNode[] => [
  <group key="monitor" position={[0.3, 0, -0.45]}>
    <Box p={[0, 0.03, 0]} s={[0.4, 0.06, 0.3]} m="chrome" />
    <Box p={[0, 0.3, 0]} s={[0.06, 0.5, 0.06]} m="chrome" />
    <Box p={[0, 0.75, 0]} s={[1.25, 0.75, 0.08]} m="ink" rad={0.06} />
    <Box p={[0, 0.75, 0.045]} s={[1.13, 0.64, 0.01]} m="glass" rad={0.03} />
    {[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.32 + (i % 2) * 0.08 + i * 0.05, 0.95 - i * 0.13, 0.055]} s={[0.36 + (i * 0.11) % 0.3, 0.05, 0.01]} m={(["glow", "accent", "accent2", "accent3"] as MatKey[])[i]} rad={0.015} />)}
  </group>,
  <group key="windows">
    {[[-0.4, 1.45, 0.3, "accent"], [1.1, 1.3, -0.2, "accent2"]].map(([x, y, z, m], i) => (
      <Bob key={i} p={[x as number, y as number, z as number]} amp={0.1} phase={i * 2}>
        <Box p={[0, 0, 0]} s={[0.5, 0.36, 0.04]} m="pearl" rad={0.05} />
        <Box p={[0, 0.14, 0.025]} s={[0.5, 0.08, 0.01]} m={m as MatKey} rad={0.02} />
      </Bob>
    ))}
  </group>,
  <group key="server" position={[1.15, 0, 0.45]}>
    <Box p={[0, 0.35, 0]} s={[0.34, 0.7, 0.34]} m="metal" />
    {[0.15, 0.32, 0.49].map((y, i) => <Pulse key={y} p={[0.1, y, 0.175]} speed={4 + i}><Sph p={[0, 0, 0]} rad={0.025} m={i === 1 ? "glow" : "ok"} /></Pulse>)}
  </group>,
  <Spin key="gear" p={[-0.1, 0.2, 0.8]} speed={0.8}><Torus p={[0, 0, 0]} rad={0.14} tube={0.05} m="chrome" r={[Math.PI / 2, 0, 0]} /></Spin>,
];

const travel = (): ReactNode[] => [
  <group key="mountains" position={[0.4, 0, -0.7]}>
    <Cone p={[-0.35, 0.45, 0]} rad={0.5} h={0.9} m="rock" seg={6} />
    <Cone p={[-0.35, 0.8, 0]} rad={0.2} h={0.25} m="white" seg={6} />
    <Cone p={[0.3, 0.35, 0.1]} rad={0.42} h={0.7} m="grass2" seg={6} />
    <Cone p={[0.3, 0.62, 0.1]} rad={0.16} h={0.18} m="white" seg={6} />
  </group>,
  <Spin key="plane" speed={0.5}><group position={[1.3, 1.4, 0]} rotation={[0, 0, -0.1]}>
    <Capsule p={[0, 0, 0]} rad={0.07} len={0.4} m="pearl" r={[Math.PI / 2, 0, 0]} />
    <Box p={[0, 0, 0]} s={[0.6, 0.02, 0.12]} m="accent" rad={0.01} />
    <Box p={[0, 0.08, -0.22]} s={[0.02, 0.14, 0.08]} m="accent" rad={0.01} />
  </group></Spin>,
  <group key="suitcase" position={[1.0, 0, 0.55]}>
    <Box p={[0, 0.22, 0]} s={[0.36, 0.44, 0.18]} m="accent3" rad={0.05} />
    <Torus p={[0, 0.47, 0]} rad={0.07} tube={0.015} m="chrome" arc={Math.PI} />
    <Box p={[0, 0.22, 0.095]} s={[0.36, 0.04, 0.01]} m="accent" rad={0} />
  </group>,
  <group key="sign" position={[0.1, 0, 0.75]}>
    <Cyl p={[0, 0.35, 0]} rt={0.025} h={0.7} m="wood" seg={8} />
    <Box p={[0.12, 0.6, 0]} s={[0.3, 0.1, 0.03]} m="pearl" rad={0.02} r={[0, 0, 0.1]} />
    <Box p={[-0.1, 0.45, 0]} s={[0.26, 0.09, 0.03]} m="accent2" rad={0.02} r={[0, 0, -0.1]} />
  </group>,
];

const healthcare = (): ReactNode[] => [
  <House key="clinic" p={[0.3, 0, -0.55]} w={1.3} h={0.8} d={0.8} wall="white" roof="accent2" />,
  <Pulse key="cross" p={[0.3, 1.45, -0.1]} speed={2.5}><Box p={[0, 0, 0]} s={[0.36, 0.12, 0.06]} m="ok" rad={0.02} /><Box p={[0, 0, 0]} s={[0.12, 0.36, 0.06]} m="ok" rad={0.02} /></Pulse>,
  <Bob key="heart" p={[1.15, 0.9, 0.35]} amp={0.08}><Pulse speed={4}><Sph p={[-0.07, 0, 0]} rad={0.1} m="danger" /><Sph p={[0.07, 0, 0]} rad={0.1} m="danger" /><Cone p={[0, -0.12, 0]} rad={0.15} h={0.2} m="danger" seg={16} r={[Math.PI, 0, 0]} /></Pulse></Bob>,
  <group key="pills" position={[0.3, 0, 0.75]}>
    {[0, 1, 2].map((i) => <Capsule key={i} p={[-0.2 + i * 0.2, 0.06, 0]} rad={0.05} len={0.1} m={i % 2 ? "accent" : "pearl"} r={[0, i * 0.6, Math.PI / 2]} />)}
  </group>,
  <Bob key="tablet" p={[-0.3, 1.45, 0.3]} amp={0.1}><Box p={[0, 0, 0]} s={[0.42, 0.3, 0.03]} m="chrome" rad={0.04} /><Box p={[0, 0, 0.02]} s={[0.34, 0.03, 0.01]} m="ok" rad={0} /></Bob>,
];

const retail = (): ReactNode[] => [
  <House key="shop" p={[0.3, 0, -0.55]} w={1.3} h={0.8} d={0.8} roof="accent" />,
  <group key="awning" position={[0.3, 0.68, -0.08]}>
    {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[-0.55 + i * 0.22, 0, 0.1]} s={[0.22, 0.04, 0.34]} m={i % 2 ? "white" : "accent3"} r={[0.4, 0, 0]} rad={0.01} />)}
  </group>,
  <group key="cart" position={[1.05, 0, 0.45]}>
    <Box p={[0, 0.28, 0]} s={[0.42, 0.26, 0.3]} m="glass" rad={0.02} />
    <Box p={[0.26, 0.42, 0]} s={[0.04, 0.04, 0.3]} m="chrome" rad={0} />
    {[-0.14, 0.14].map((x) => [-0.12, 0.12].map((z) => <Sph key={`${x}${z}`} p={[x, 0.06, z]} rad={0.045} m="ink" />))}
    <Box p={[0, 0.3, 0]} s={[0.2, 0.18, 0.14]} m="accent" rad={0.02} />
  </group>,
  <group key="bags" position={[0.0, 0, 0.75]}>
    {[0, 1].map((i) => <group key={i} position={[i * 0.3, 0, 0]}><Box p={[0, 0.17, 0]} s={[0.24, 0.32, 0.12]} m={i ? "accent2" : "pearl"} rad={0.02} /><Torus p={[0, 0.36, 0]} rad={0.06} tube={0.012} m="ink" arc={Math.PI} /></group>)}
  </group>,
  <Spin key="tag" p={[-0.2, 1.4, 0.2]} speed={0.7}><Bob amp={0.1}><Box p={[0, 0, 0]} s={[0.34, 0.2, 0.03]} m="glow" rad={0.04} /><Sph p={[-0.12, 0, 0.02]} rad={0.025} m="ink" /></Bob></Spin>,
];

function Beam() {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.6; });
  return (
    <group ref={g} position={[0, 1.36, 0]}>
      <mesh position={[0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.25, 1.6, 24, 1, true]} />
        <meshBasicMaterial color="#ffe7a6" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

const general = (): ReactNode[] => [
  <group key="lighthouse" position={[0.7, 0, -0.4]}>
    <Cyl p={[0, 0.5, 0]} rt={0.18} rb={0.28} h={1} m="white" seg={20} />
    {[0.25, 0.6].map((y) => <Cyl key={y} p={[0, y, 0]} rt={0.24 - y * 0.08} rb={0.25 - y * 0.08} h={0.14} m="accent" seg={20} />)}
    <Cyl p={[0, 1.15, 0]} rt={0.15} h={0.26} m="glass" seg={16} />
    <Sph p={[0, 1.15, 0]} rad={0.08} m="glow" />
    <Cone p={[0, 1.38, 0]} rad={0.22} h={0.2} m="accent3" seg={16} />
    <Beam />
  </group>,
  <Bob key="bulb" p={[-0.2, 1.3, 0]} amp={0.12}>
    <Sph p={[0, 0, 0]} rad={0.26} m="glow" />
    <Cyl p={[0, -0.3, 0]} rt={0.1} h={0.14} m="chrome" />
    <Torus p={[0, -0.24, 0]} rad={0.1} tube={0.015} m="metal" r={[Math.PI / 2, 0, 0]} />
  </Bob>,
  <group key="path" position={[0.1, 0, 0.6]}>
    {[0, 1, 2, 3].map((i) => <Cyl key={i} p={[-0.3 + i * 0.3, 0.02, (i % 2) * 0.12]} rt={0.11} h={0.04} m="pearl" seg={8} />)}
  </group>,
  <group key="bench" position={[-0.2, 0, -0.8]}>
    <Box p={[0, 0.2, 0]} s={[0.5, 0.05, 0.16]} m="wood" rad={0.01} />
    <Box p={[-0.2, 0.1, 0]} s={[0.04, 0.2, 0.14]} m="chrome" rad={0} />
    <Box p={[0.2, 0.1, 0]} s={[0.04, 0.2, 0.14]} m="chrome" rad={0} />
  </group>,
];

export const SCENE_PIECES: Record<Scene, () => ReactNode[]> = {
  restaurant, campus, event: eventScene, supply, marketing, product, software, travel, healthcare, retail, general,
};
