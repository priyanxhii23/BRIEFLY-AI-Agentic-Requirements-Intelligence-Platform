"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { Theme } from "@/lib/theme";

/**
 * One shared material library per canvas. Every surface in every 3D scene uses these,
 * so a theme change is a single, smooth cross-fade of colours, emissive light and
 * metalness: the world itself transforms rather than swapping assets.
 */
type Spec = { color: string; emissive?: string; ei?: number; metal?: number; rough?: number; opacity?: number };
type Palette = Record<MatKey, Spec>;

export type MatKey =
  | "grass" | "grass2" | "soil" | "rock" | "rock2" | "metal" | "chrome" | "pearl" | "accent" | "accent2"
  | "accent3" | "ink" | "glow" | "glass" | "water" | "warm" | "cloud" | "wood" | "white" | "danger" | "ok" | "warn";

const LIGHT: Palette = {
  grass: { color: "#bfe6c9", rough: 0.8 },
  grass2: { color: "#9fd4ad", rough: 0.85 },
  soil: { color: "#f0cdb8", rough: 0.9 },
  rock: { color: "#c9bbea", rough: 0.75, metal: 0.05 },
  rock2: { color: "#a597d6", rough: 0.8 },
  metal: { color: "#d9d4f2", metal: 0.85, rough: 0.22 },
  chrome: { color: "#eef2ff", metal: 1, rough: 0.12 },
  pearl: { color: "#fbf9ff", metal: 0.35, rough: 0.28 },
  accent: { color: "#ffb899", metal: 0.4, rough: 0.35 },
  accent2: { color: "#a9c9f0", metal: 0.45, rough: 0.3 },
  accent3: { color: "#b8a6ef", metal: 0.55, rough: 0.28 },
  ink: { color: "#2f2c4a", rough: 0.4 },
  glow: { color: "#ffd9a8", emissive: "#ffc27a", ei: 1.4, rough: 0.4 },
  glass: { color: "#e8f2ff", metal: 0.1, rough: 0.05, opacity: 0.45 },
  water: { color: "#9fd0f5", emissive: "#bfe4ff", ei: 0.35, rough: 0.1, opacity: 0.6 },
  warm: { color: "#ffe3c4", emissive: "#ffcf8f", ei: 0.9 },
  cloud: { color: "#ffffff", metal: 0.15, rough: 0.18 },
  wood: { color: "#d9a989", rough: 0.85 },
  white: { color: "#ffffff", rough: 0.5 },
  danger: { color: "#f08a7a", emissive: "#f06a5a", ei: 0.6, rough: 0.4 },
  ok: { color: "#6cc0a0", emissive: "#4fb08a", ei: 0.4, rough: 0.4 },
  warn: { color: "#f6c35f", emissive: "#f2a93b", ei: 0.9, rough: 0.4 },
};

const DARK: Palette = {
  grass: { color: "#8ea33a", rough: 0.75 },
  grass2: { color: "#6c7f25", rough: 0.8 },
  soil: { color: "#8a3656", emissive: "#3a0f22", ei: 0.35, rough: 0.9 },
  rock: { color: "#7a2c4c", emissive: "#3d1024", ei: 0.55, rough: 0.7, metal: 0.1 },
  rock2: { color: "#5a1f38", emissive: "#2a0b19", ei: 0.5, rough: 0.75 },
  metal: { color: "#f1a9bb", metal: 0.9, rough: 0.2 },
  chrome: { color: "#ffd9e3", metal: 1, rough: 0.1 },
  pearl: { color: "#fcebf1", metal: 0.45, rough: 0.25 },
  accent: { color: "#c9de70", metal: 0.5, rough: 0.3, emissive: "#9fb83a", ei: 0.25 },
  accent2: { color: "#c97994", metal: 0.6, rough: 0.28 },
  accent3: { color: "#e48fae", metal: 0.65, rough: 0.25 },
  ink: { color: "#1a0a14", rough: 0.4 },
  glow: { color: "#e7f3a6", emissive: "#c9de70", ei: 2.2, rough: 0.4 },
  glass: { color: "#f1a9bb", metal: 0.2, rough: 0.05, opacity: 0.45 },
  water: { color: "#f6c5d3", emissive: "#f1a9bb", ei: 0.9, rough: 0.1, opacity: 0.55 },
  warm: { color: "#f6ffcf", emissive: "#c9de70", ei: 1.6 },
  cloud: { color: "#f6d2dd", metal: 0.35, rough: 0.2 },
  wood: { color: "#8a4a5c", rough: 0.85 },
  white: { color: "#fcf0f4", rough: 0.5 },
  danger: { color: "#ff7f9e", emissive: "#ff4f7a", ei: 1, rough: 0.4 },
  ok: { color: "#c9de70", emissive: "#c9de70", ei: 0.8, rough: 0.4 },
  warn: { color: "#f2c879", emissive: "#f2a93b", ei: 1.3, rough: 0.4 },
};

export const LIGHTS: Record<Theme, { hemiSky: string; hemiGround: string; hemi: number; key: string; keyI: number; rim: string; rimI: number; fill: string; fillI: number }> = {
  light: { hemiSky: "#ffffff", hemiGround: "#d9cff2", hemi: 1.1, key: "#fff1e6", keyI: 2.4, rim: "#bfddf2", rimI: 1.4, fill: "#ffc6ac", fillI: 0.8 },
  dark: { hemiSky: "#f1a9bb", hemiGround: "#24101f", hemi: 0.55, key: "#ffd6e0", keyI: 1.7, rim: "#c9de70", rimI: 2.2, fill: "#c97994", fillI: 1.4 },
};

type Lib = Record<MatKey, THREE.MeshStandardMaterial>;
const Ctx = createContext<Lib | null>(null);

export function useMats(): Lib {
  const m = useContext(Ctx);
  if (!m) throw new Error("useMats outside MaterialProvider");
  return m;
}

function apply(mat: THREE.MeshStandardMaterial, s: Spec, k: number) {
  const c = new THREE.Color(s.color);
  const e = new THREE.Color(s.emissive ?? "#000000");
  mat.color.lerp(c, k);
  mat.emissive.lerp(e, k);
  mat.emissiveIntensity += ((s.ei ?? 0) - mat.emissiveIntensity) * k;
  mat.metalness += ((s.metal ?? 0) - mat.metalness) * k;
  mat.roughness += ((s.rough ?? 0.6) - mat.roughness) * k;
  if (s.opacity !== undefined) mat.opacity += (s.opacity - mat.opacity) * k;
}

export function MaterialProvider({ theme, children, instant = false }: { theme: Theme; children: ReactNode; instant?: boolean }) {
  const lib = useMemo(() => {
    const p = theme === "dark" ? DARK : LIGHT;
    const out = {} as Lib;
    (Object.keys(p) as MatKey[]).forEach((k) => {
      const s = p[k];
      out[k] = new THREE.MeshStandardMaterial({
        color: s.color, emissive: s.emissive ?? "#000000", emissiveIntensity: s.ei ?? 0,
        metalness: s.metal ?? 0, roughness: s.rough ?? 0.6,
        transparent: s.opacity !== undefined, opacity: s.opacity ?? 1, flatShading: k.startsWith("rock") || k === "soil",
      });
    });
    return out;
    // created once per canvas; later theme changes are animated in useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, dt) => {
    const p = theme === "dark" ? DARK : LIGHT;
    const k = instant ? 1 : 1 - Math.pow(0.002, dt); // ~0.9s cross-fade, frame-rate independent
    (Object.keys(p) as MatKey[]).forEach((key) => apply(lib[key], p[key], k));
  });
  return <Ctx.Provider value={lib}>{children}</Ctx.Provider>;
}
