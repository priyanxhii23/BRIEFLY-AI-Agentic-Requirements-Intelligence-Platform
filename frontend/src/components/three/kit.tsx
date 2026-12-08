"use client";

import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mulberry32 } from "@/lib/prng";
import type { Theme } from "@/lib/theme";
import { LIGHTS, MatKey, useMats } from "./materials";

type V3 = [number, number, number];

/* ------------------------------------------------------------------ primitives */
export function Box({ p, s, m, r, rad = 0.04, cast = true }: { p: V3; s: V3; m: MatKey; r?: V3; rad?: number; cast?: boolean }) {
  const mats = useMats();
  return rad > 0 ? (
    <RoundedBox args={s} radius={Math.min(rad, Math.min(...s) / 2.2)} smoothness={3} position={p} rotation={r} material={mats[m]} castShadow={cast} receiveShadow />
  ) : (
    <mesh position={p} rotation={r} material={mats[m]} castShadow={cast} receiveShadow><boxGeometry args={s} /></mesh>
  );
}
export function Cyl({ p, rt, rb, h, m, seg = 24, r }: { p: V3; rt: number; rb?: number; h: number; m: MatKey; seg?: number; r?: V3 }) {
  const mats = useMats();
  return <mesh position={p} rotation={r} material={mats[m]} castShadow receiveShadow><cylinderGeometry args={[rt, rb ?? rt, h, seg]} /></mesh>;
}
export function Sph({ p, rad, m, s, seg = 24 }: { p: V3; rad: number; m: MatKey; s?: V3; seg?: number }) {
  const mats = useMats();
  return <mesh position={p} scale={s} material={mats[m]} castShadow><sphereGeometry args={[rad, seg, seg]} /></mesh>;
}
export function Cone({ p, rad, h, m, seg = 16, r }: { p: V3; rad: number; h: number; m: MatKey; seg?: number; r?: V3 }) {
  const mats = useMats();
  return <mesh position={p} rotation={r} material={mats[m]} castShadow><coneGeometry args={[rad, h, seg]} /></mesh>;
}
export function Torus({ p, rad, tube, m, arc = Math.PI * 2, r }: { p: V3; rad: number; tube: number; m: MatKey; arc?: number; r?: V3 }) {
  const mats = useMats();
  return <mesh position={p} rotation={r} material={mats[m]} castShadow><torusGeometry args={[rad, tube, 12, 48, arc]} /></mesh>;
}
export function Capsule({ p, rad, len, m, r }: { p: V3; rad: number; len: number; m: MatKey; r?: V3 }) {
  const mats = useMats();
  return <mesh position={p} rotation={r} material={mats[m]} castShadow><capsuleGeometry args={[rad, len, 6, 12]} /></mesh>;
}

/** Four-point star from the BRIEFLY AI mark, extruded. */
export function starGeometry(size = 0.2, depth = 0.06) {
  const s = new THREE.Shape();
  const k = size * 0.32;
  s.moveTo(0, size); s.lineTo(k, k); s.lineTo(size, 0); s.lineTo(k, -k);
  s.lineTo(0, -size); s.lineTo(-k, -k); s.lineTo(-size, 0); s.lineTo(-k, k); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  g.center();
  return g;
}

/** Grows its children in (springy scale) after `delay` seconds; shrinks to nothing when `show` is false. */
export function Appear({ children, delay = 0, show = true, p = [0, 0, 0] }: { children: ReactNode; delay?: number; show?: boolean; p?: V3 }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  const v = useRef(0);
  useFrame((_, dt) => {
    if (!g.current) return;
    t.current += dt;
    const target = show && t.current > delay ? 1 : 0;
    const cur = g.current.scale.x;
    v.current = (v.current + (target - cur) * 0.22) * 0.72; // damped spring
    const n = Math.max(0.0001, cur + v.current);
    g.current.scale.setScalar(n);
    g.current.visible = n > 0.002;
  });
  return <group ref={g} position={p} scale={0.0001}>{children}</group>;
}

/* ------------------------------------------------------------------ lighting */
export function Lights({ theme, instant = false }: { theme: Theme; instant?: boolean }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    const L = LIGHTS[theme];
    const k = instant ? 1 : 1 - Math.pow(0.002, dt);
    if (hemi.current) {
      hemi.current.color.lerp(new THREE.Color(L.hemiSky), k);
      hemi.current.groundColor.lerp(new THREE.Color(L.hemiGround), k);
      hemi.current.intensity += (L.hemi - hemi.current.intensity) * k;
    }
    if (key.current) { key.current.color.lerp(new THREE.Color(L.key), k); key.current.intensity += (L.keyI - key.current.intensity) * k; }
    if (rim.current) { rim.current.color.lerp(new THREE.Color(L.rim), k); rim.current.intensity += (L.rimI * 6 - rim.current.intensity) * k; }
    if (fill.current) { fill.current.color.lerp(new THREE.Color(L.fill), k); fill.current.intensity += (L.fillI * 5 - fill.current.intensity) * k; }
  });
  const L = LIGHTS[theme];
  return (
    <>
      <hemisphereLight ref={hemi} args={[L.hemiSky, L.hemiGround, L.hemi]} />
      <directionalLight ref={key} position={[4, 7, 5]} intensity={L.keyI} color={L.key} castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-0.0005} />
      <pointLight ref={rim} position={[-4, 2, -3]} intensity={L.rimI * 6} color={L.rim} distance={14} />
      <pointLight ref={fill} position={[3, -1, 3]} intensity={L.fillI * 5} color={L.fill} distance={12} />
      {/* Local studio environment for metallic reflections (no network download). */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, -2]} scale={[10, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.4} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color={theme === "dark" ? "#f1a9bb" : "#bfddf2"} />
        <Lightformer form="rect" intensity={1.2} position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color={theme === "dark" ? "#c9de70" : "#ffc6ac"} />
        <Lightformer form="ring" intensity={1.5} position={[0, 2, 4]} scale={2} color={theme === "dark" ? "#c97994" : "#d9cff2"} />
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ the island */
function jitteredCone(radius: number, height: number, seed: number) {
  const g = new THREE.ConeGeometry(radius, height, 11, 4, true);
  const pos = g.attributes.position;
  const rand = mulberry32(seed);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > height / 2 - 0.01) continue; // keep the rim flat so it meets the soil band
    const f = 1 + (rand() - 0.5) * 0.28;
    pos.setX(i, pos.getX(i) * f);
    pos.setZ(i, pos.getZ(i) * f);
    pos.setY(i, y + (rand() - 0.5) * 0.12);
  }
  g.computeVertexNormals();
  return g;
}

export function Tree({ p, s = 1, seed = 1 }: { p: V3; s?: number; seed?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 1.2 + seed) * 0.04; });
  return (
    <group ref={g} position={p} scale={s}>
      <Cyl p={[0, 0.14, 0]} rt={0.03} rb={0.045} h={0.28} m="wood" seg={6} />
      <Cone p={[0, 0.42, 0]} rad={0.17} h={0.38} m="grass2" seg={7} />
      <Cone p={[0, 0.58, 0]} rad={0.12} h={0.28} m="grass" seg={7} />
    </group>
  );
}

/** A faceted floating island: grass, a soil band and a rocky underside, plus a waterfall. */
export function Island({ radius = 2, seed = 7, waterfall = true, trees = true, children }: { radius?: number; seed?: number; waterfall?: boolean; trees?: boolean; children?: ReactNode }) {
  const mats = useMats();
  const rock = useMemo(() => jitteredCone(radius * 0.92, radius * 1.25, seed), [radius, seed]);
  const drops = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    drops.current?.children.forEach((c, i) => {
      c.position.y -= dt * (1.1 + (i % 3) * 0.2);
      if (c.position.y < -radius * 0.8) c.position.y = -0.1;
    });
  });
  return (
    <group>
      <mesh position={[0, 0, 0]} material={mats.grass} receiveShadow castShadow><cylinderGeometry args={[radius, radius * 0.985, 0.16, 11]} /></mesh>
      <mesh position={[0, -0.24, 0]} material={mats.soil} receiveShadow castShadow><cylinderGeometry args={[radius * 0.985, radius * 0.93, 0.34, 11]} /></mesh>
      <mesh position={[0, -0.41 - radius * 0.625, 0]} rotation={[Math.PI, 0, 0]} geometry={rock} material={mats.rock} castShadow />
      <mesh position={[radius * 0.45, -0.7, radius * 0.2]} rotation={[Math.PI, 0.4, 0]} material={mats.rock2} castShadow><coneGeometry args={[radius * 0.22, radius * 0.6, 6]} /></mesh>
      <mesh position={[-radius * 0.4, -0.65, -radius * 0.25]} rotation={[Math.PI, 0.9, 0]} material={mats.rock2} castShadow><coneGeometry args={[radius * 0.18, radius * 0.5, 6]} /></mesh>
      {waterfall && (
        <group position={[radius * 0.62, -0.25, radius * 0.66]}>
          <mesh material={mats.water} position={[0, -radius * 0.38, 0]}><boxGeometry args={[0.14, radius * 0.76, 0.02]} /></mesh>
          <group ref={drops}>
            {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[(i % 2 - 0.5) * 0.08, -i * 0.3, 0.03]} material={mats.water}><sphereGeometry args={[0.035, 8, 8]} /></mesh>)}
          </group>
        </group>
      )}
      {trees && (
        <>
          <Tree p={[-radius * 0.78, 0.08, radius * 0.25]} s={0.9} seed={1} />
          <Tree p={[-radius * 0.6, 0.08, -radius * 0.55]} s={1.1} seed={2} />
          <Tree p={[radius * 0.75, 0.08, -radius * 0.45]} s={0.8} seed={3} />
        </>
      )}
      <group position={[0, 0.08, 0]}>{children}</group>
    </group>
  );
}

/** Thin metallic orbit ring: the futuristic signature around every world. */
export function OrbitRing({ radius = 3, tilt = 0.22, speed = 0.15 }: { radius?: number; tilt?: number; speed?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * speed; });
  const mats = useMats();
  return (
    <group rotation={[tilt, 0, 0.1]}>
      <group ref={g}>
        {/* torus geometry lies in XY; turn it flat so it circles the world */}
        <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={mats.chrome}><torusGeometry args={[radius, 0.018, 8, 160]} /></mesh>
        <mesh material={mats.metal}><torusGeometry args={[radius * 1.06, 0.008, 6, 160]} /></mesh>
        <mesh position={[radius, 0, 0]} material={mats.glow}><sphereGeometry args={[0.07, 16, 16]} /></mesh>
        <mesh position={[-radius * 1.06, 0, 0]} material={mats.accent}><octahedronGeometry args={[0.09]} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** Small drifting rocks in the distance for depth. */
export function DriftRocks({ count = 6, spread = 6, seed = 3 }: { count?: number; spread?: number; seed?: number }) {
  const mats = useMats();
  const items = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: count }, () => ({
      p: [(r() - 0.5) * spread * 2, (r() - 0.3) * spread * 0.7, -2 - r() * 4] as V3, s: 0.12 + r() * 0.25, ph: r() * 6,
    }));
  }, [count, spread, seed]);
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      c.position.y = items[i].p[1] + Math.sin(clock.elapsedTime * 0.5 + items[i].ph) * 0.15;
      c.rotation.x += 0.002; c.rotation.y += 0.003;
    });
  });
  return (
    <group ref={g}>
      {items.map((it, i) => (
        <mesh key={i} position={it.p} scale={it.s} material={i % 3 ? mats.rock : mats.metal} castShadow><dodecahedronGeometry args={[1, 0]} /></mesh>
      ))}
    </group>
  );
}

/** Glossy bubble cloud, like a soft chrome sculpture. */
export function Cloud({ p, s = 1 }: { p: V3; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = p[1] + Math.sin(clock.elapsedTime * 0.6) * 0.08; });
  return (
    <group ref={g} position={p} scale={s}>
      <Sph p={[0, 0, 0]} rad={0.42} m="cloud" />
      <Sph p={[0.45, -0.08, 0.05]} rad={0.3} m="cloud" />
      <Sph p={[-0.45, -0.1, 0]} rad={0.32} m="cloud" />
      <Sph p={[0.15, 0.28, -0.05]} rad={0.28} m="cloud" />
    </group>
  );
}
