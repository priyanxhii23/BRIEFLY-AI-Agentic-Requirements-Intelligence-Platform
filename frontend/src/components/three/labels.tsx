"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import * as THREE from "three";

/**
 * Screen-space labels for 3D objects without extra React roots.
 * 3D components register an anchor Object3D; ordinary DOM buttons rendered next to the
 * canvas are moved to the anchor's projected position every frame.
 */
const v = new THREE.Vector3();

export type Register = (key: string, obj: THREE.Object3D | null) => void;
type Update = (camera: THREE.Camera, w: number, h: number) => void;

export function useLabels() {
  const anchors = useRef<Record<string, THREE.Object3D | null>>({});
  const labels = useRef<Record<string, HTMLElement | null>>({});
  const register = useCallback<Register>((key, obj) => { anchors.current[key] = obj; }, []);
  const label = useCallback((key: string) => (el: HTMLElement | null) => { labels.current[key] = el; }, []);
  const update = useCallback<Update>((camera, w, h) => {
    for (const key of Object.keys(labels.current)) {
      const el = labels.current[key];
      const obj = anchors.current[key];
      if (!el || !obj) continue;
      obj.getWorldPosition(v).project(camera);
      el.style.opacity = v.z > 1 ? "0" : "1";
      el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    }
  }, []);
  return { register, label, update };
}

export function LabelTracker({ update }: { update: Update }) {
  const { camera, size } = useThree();
  useFrame(() => update(camera, size.width, size.height));
  return null;
}
