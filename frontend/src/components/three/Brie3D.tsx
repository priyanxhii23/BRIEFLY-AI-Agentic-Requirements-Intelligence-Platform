"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { BrieMood } from "../world/Brie";
import { Capsule, Sph, starGeometry } from "./kit";
import { useMats } from "./materials";

/**
 * Brie in 3D: a small living page in pearl metal, with a folded corner, text lines,
 * expressive eyes and the BRIEFLY AI four-point star as an antenna. Original character.
 * Looks toward the pointer and changes behaviour with `mood`.
 */
export default function Brie3D({ mood = "idle", position = [0, 0, 0], scale = 1 }: { mood?: BrieMood; position?: [number, number, number]; scale?: number }) {
  const mats = useMats();
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const star = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const corner = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.26, 0); s.lineTo(0, -0.26); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
    return g;
  }, []);
  const starGeo = useMemo(() => starGeometry(0.17, 0.05), []);

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    if (!root.current || !body.current) return;
    // look toward the pointer
    const ty = pointer.x * 0.45, tx = -pointer.y * 0.25 + (mood === "think" ? -0.18 : mood === "write" ? 0.2 : 0);
    root.current.rotation.y += (ty - root.current.rotation.y) * Math.min(1, dt * 4);
    body.current.rotation.x += (tx - body.current.rotation.x) * Math.min(1, dt * 4);
    // body motion
    const walking = mood === "walk" || mood === "carry";
    const y = mood === "cheer" ? Math.abs(Math.sin(t * 5)) * 0.35 : walking ? Math.abs(Math.sin(t * 7)) * 0.06 : Math.sin(t * 1.8) * 0.05;
    body.current.position.y = 0.95 + y;
    body.current.rotation.z = walking ? Math.sin(t * 7) * 0.06 : mood === "cheer" ? Math.sin(t * 5) * 0.08 : Math.sin(t * 0.9) * 0.02;
    // limbs
    const sw = walking ? Math.sin(t * 7) * 0.6 : 0;
    if (legL.current) legL.current.rotation.x = sw;
    if (legR.current) legR.current.rotation.x = -sw;
    const up = mood === "cheer" || mood === "carry";
    // (rotation.z < 0 swings the left arm outward, > 0 swings the right arm outward)
    if (armL.current) armL.current.rotation.z += ((up ? -2.4 - Math.sin(t * 8) * 0.2 : -0.3) - armL.current.rotation.z) * Math.min(1, dt * 8);
    if (armR.current) armR.current.rotation.z += ((up ? 2.4 + Math.sin(t * 8) * 0.2 : mood === "write" ? 1.1 + Math.sin(t * 14) * 0.15 : 0.3) - armR.current.rotation.z) * Math.min(1, dt * 8);
    // blink
    if (eyes.current) {
      const b = (t % 4.2) > 4.05 ? 0.12 : mood === "sleepy" ? 0.25 : 1;
      eyes.current.scale.y += (b - eyes.current.scale.y) * Math.min(1, dt * 20);
    }
    if (star.current) {
      star.current.rotation.z += dt * (mood === "think" ? 4 : 0.8);
      const s = 1 + Math.sin(t * (mood === "think" ? 6 : 2.5)) * 0.12;
      star.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={root} position={position} scale={scale}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.42, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {/* legs */}
      <group ref={legL} position={[-0.18, 0.42, 0]}>
        <Capsule p={[0, -0.18, 0]} rad={0.05} len={0.26} m="ink" />
        <Sph p={[0, -0.36, 0.06]} rad={0.09} m="ink" s={[1, 0.55, 1.4]} />
      </group>
      <group ref={legR} position={[0.18, 0.42, 0]}>
        <Capsule p={[0, -0.18, 0]} rad={0.05} len={0.26} m="ink" />
        <Sph p={[0, -0.36, 0.06]} rad={0.09} m="ink" s={[1, 0.55, 1.4]} />
      </group>
      <group ref={body} position={[0, 0.95, 0]}>
        {/* page body */}
        <RoundedBox args={[0.92, 1.12, 0.26]} radius={0.1} smoothness={4} material={mats.pearl} castShadow />
        <mesh geometry={corner} material={mats.accent} position={[0.2, 0.56, 0.1]} rotation={[0, 0, 0]} castShadow />
        {/* text lines */}
        <RoundedBox args={[0.46, 0.05, 0.02]} radius={0.02} position={[-0.08, -0.28, 0.135]} material={mats.accent3} />
        <RoundedBox args={[0.3, 0.05, 0.02]} radius={0.02} position={[-0.16, -0.38, 0.135]} material={mats.accent3} />
        {/* face */}
        <group ref={eyes} position={[0, 0.12, 0.135]}>
          <Sph p={[-0.17, 0, 0]} rad={0.075} m="ink" s={[1, 1.3, 0.5]} />
          <Sph p={[0.17, 0, 0]} rad={0.075} m="ink" s={[1, 1.3, 0.5]} />
          <Sph p={[-0.15, 0.04, 0.04]} rad={0.022} m="white" />
          <Sph p={[0.19, 0.04, 0.04]} rad={0.022} m="white" />
        </group>
        <Sph p={[-0.3, -0.04, 0.13]} rad={0.06} m="accent" s={[1, 0.6, 0.3]} />
        <Sph p={[0.3, -0.04, 0.13]} rad={0.06} m="accent" s={[1, 0.6, 0.3]} />
        <mesh position={[0, -0.06, 0.14]} rotation={[0, 0, Math.PI]} material={mats.ink}>
          <torusGeometry args={[mood === "cheer" ? 0.09 : 0.065, 0.016, 8, 24, Math.PI]} />
        </mesh>
        {/* arms */}
        <group ref={armL} position={[-0.46, 0.0, 0]}>
          <Capsule p={[0, -0.2, 0]} rad={0.045} len={0.3} m="ink" />
        </group>
        <group ref={armR} position={[0.46, 0.0, 0]}>
          <Capsule p={[0, -0.2, 0]} rad={0.045} len={0.3} m="ink" />
        </group>
        {/* antenna + star */}
        <mesh position={[0.05, 0.72, 0]} rotation={[0, 0, -0.2]} material={mats.ink}><cylinderGeometry args={[0.018, 0.018, 0.3, 8]} /></mesh>
        <mesh ref={star} geometry={starGeo} position={[0.1, 0.92, 0]} material={mats.glow} />
      </group>
    </group>
  );
}
