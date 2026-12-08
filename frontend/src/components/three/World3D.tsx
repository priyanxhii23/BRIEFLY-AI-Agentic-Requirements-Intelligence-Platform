"use client";

import { PresentationControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Theme } from "@/lib/theme";
import type { Scene } from "@/lib/types";
import type { BrieMood } from "../world/Brie";
import Brie3D from "./Brie3D";
import { Appear, Cloud, DriftRocks, Island, Lights, OrbitRing } from "./kit";
import { MaterialProvider } from "./materials";
import { SCENE_PIECES } from "./scenes";

export type WorldProps = {
  scene: Scene;
  mood?: BrieMood;
  /** How many scene pieces are built (0..all). Used to assemble the world step by step. */
  built?: number;
  theme: Theme;
  reduce: boolean;
  active: boolean;
  interactive?: boolean;
  compact?: boolean;
};

/** Gentle tilt toward the pointer, on top of the drag controls. */
function Parallax({ children, strength = 1 }: { children: ReactNode; strength?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ pointer }, dt) => {
    if (!g.current) return;
    const k = Math.min(1, dt * 2.5);
    g.current.rotation.y += (pointer.x * 0.28 * strength - g.current.rotation.y) * k;
    g.current.rotation.x += (-pointer.y * 0.08 * strength - g.current.rotation.x) * k;
  });
  return <group ref={g}>{children}</group>;
}

function Hover({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.12; });
  return <group ref={g}>{children}</group>;
}

function Contents({ scene, mood = "idle", built, reduce }: Pick<WorldProps, "scene" | "mood" | "built" | "reduce">) {
  const pieces = SCENE_PIECES[scene]();
  const n = built ?? pieces.length;
  return (
    <Hover>
      <Island radius={2} seed={scene.length * 7 + 3}>
        <group key={scene}>
          {pieces.map((piece, i) => (
            <Appear key={i} delay={reduce ? 0 : 0.15 + i * 0.14} show={i < n}>{piece}</Appear>
          ))}
        </group>
        <Brie3D mood={mood} position={[-0.95, 0, 0.95]} scale={0.62} />
      </Island>
      <Cloud p={[-1.3, 2.4, -0.8]} s={0.75} />
      <OrbitRing radius={2.75} />
    </Hover>
  );
}

/**
 * A living 3D world: a faceted floating island whose scenery matches the project,
 * Brie the companion, a metallic orbit ring and drifting rocks. Drag to turn it.
 */
export default function World3D({ scene, mood, built, theme, reduce, active, interactive = true, compact = false }: WorldProps) {
  const content = <Contents scene={scene} mood={mood} built={built} reduce={reduce} />;
  return (
    <Canvas
      shadows
      dpr={compact ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 2.4, compact ? 10 : 9.2], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={!active ? "never" : reduce ? "demand" : "always"}
      onCreated={({ camera }) => camera.lookAt(0, 0.15, 0)}
      style={{ touchAction: interactive ? "pan-y" : "auto" }}
      aria-hidden
    >
      <MaterialProvider theme={theme} instant={reduce}>
        <Lights theme={theme} instant={reduce} />
        <DriftRocks count={compact ? 4 : 7} />
        {interactive && !compact ? (
          <PresentationControls global={false} cursor snap rotation={[0, -0.25, 0]} polar={[-0.12, 0.2]} azimuth={[-0.7, 0.7]} speed={1.2}>
            <Parallax>{content}</Parallax>
          </PresentationControls>
        ) : (
          <group rotation={[0, -0.25, 0]}><Parallax strength={compact ? 0.5 : 1}>{content}</Parallax></group>
        )}
      </MaterialProvider>
    </Canvas>
  );
}
