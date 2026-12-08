"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useReducedMotionPref, useTheme, useWebGL } from "@/lib/theme";
import type { Scene } from "@/lib/types";
import type { BrieMood } from "../world/Brie";
import IdeaIsland, { SCENE_LABEL } from "../world/IdeaIsland";

const World3D = dynamic(() => import("./World3D"), { ssr: false, loading: () => null });

/**
 * Chooses how to draw the world: the real-time 3D scene when WebGL is available,
 * otherwise the illustrated SVG island (same scenes, same character). Rendering pauses
 * while the world is scrolled out of view.
 */
export default function World({
  scene, mood = "idle", built, className = "", interactive = true, compact = false, label = true,
}: { scene: Scene; mood?: BrieMood; built?: number; className?: string; interactive?: boolean; compact?: boolean; label?: boolean }) {
  const webgl = useWebGL();
  const theme = useTheme();
  const reduce = useReducedMotionPref();
  const box = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} className={`relative ${className}`} role="img" aria-label={`${SCENE_LABEL[scene]}: a 3D world matched to your project, with Brie the companion`}>
      {webgl && theme ? (
        <div className="absolute -inset-[6%]">
          <World3D scene={scene} mood={mood} built={built} theme={theme} reduce={reduce} active={inView} interactive={interactive}
            compact={compact || (typeof window !== "undefined" && window.innerWidth < 768)} />
        </div>
      ) : webgl === false ? (
        <IdeaIsland scene={scene} mood={mood} progress={built === undefined ? 1 : Math.min(1, built / 5)} showLabel={false} className="absolute inset-0 m-auto max-h-full" />
      ) : null}
      {label && (
        <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface-strong/80 px-3.5 py-1.5 font-label text-[11px] font-semibold uppercase tracking-[.16em] text-soft shadow-sm backdrop-blur">
          {SCENE_LABEL[scene]}
        </p>
      )}
    </div>
  );
}
