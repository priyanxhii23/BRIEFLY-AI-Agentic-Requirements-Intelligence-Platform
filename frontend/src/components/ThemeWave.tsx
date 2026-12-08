"use client";

import { useEffect, useRef } from "react";

export type Theme = "light" | "dark";
export type WaveDetail = { x: number; y: number; next: Theme };

const FILL: Record<Theme, string> = {
  light: "radial-gradient(circle at 30% 30%, #faf9ff 0%, #e4dcf7 45%, #cfe6f7 75%, #ffe3d4 100%)",
  dark: "radial-gradient(circle at 70% 30%, #4a1a2c 0%, #351321 40%, #24101f 80%, #1a0b16 100%)",
};
const RING: Record<Theme, string> = {
  light: "0 0 0 3px rgba(255,198,172,.9), 0 0 60px 18px rgba(217,207,242,.85), inset 0 0 60px 10px rgba(191,221,242,.7)",
  dark: "0 0 0 3px rgba(201,222,112,.9), 0 0 70px 20px rgba(241,169,187,.6), inset 0 0 70px 12px rgba(201,222,112,.35)",
};

export function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("briefly-theme", next);
  } catch {}
}

/**
 * Full-screen "travel between worlds" transition.
 * A wave of the next world expands from the toggle, the theme switches while the
 * page is covered, then the wave dissolves to reveal the transformed interface.
 * It never captures pointer events.
 */
export default function ThemeWave() {
  const wrap = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const onWave = (e: Event) => {
      const { x, y, next } = (e as CustomEvent<WaveDetail>).detail;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || !wrap.current || !fill.current || !ring.current) {
        setTheme(next);
        return;
      }
      if (busy.current) return;
      busy.current = true;
      const w = window.innerWidth, h = window.innerHeight;
      const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 40;
      const el = wrap.current, f = fill.current, r = ring.current;
      el.style.opacity = "1";
      f.style.background = FILL[next];
      r.style.boxShadow = RING[next];
      r.style.width = r.style.height = `${R * 2}px`;
      r.style.left = `${x - R}px`;
      r.style.top = `${y - R}px`;
      const ease = "cubic-bezier(.65,0,.35,1)";
      const grow = f.animate(
        [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }],
        { duration: 780, easing: ease, fill: "forwards" },
      );
      r.animate(
        [{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1)", opacity: 0.9, offset: 0.85 }, { transform: "scale(1.04)", opacity: 0 }],
        { duration: 860, easing: ease, fill: "forwards" },
      );
      grow.onfinish = () => {
        setTheme(next);
        const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, easing: "ease-out", fill: "forwards" });
        fade.onfinish = () => {
          grow.cancel();
          fade.cancel();
          el.style.opacity = "0";
          busy.current = false;
        };
      };
    };
    window.addEventListener("briefly:theme-wave", onWave);
    return () => window.removeEventListener("briefly:theme-wave", onWave);
  }, []);

  return (
    <div ref={wrap} aria-hidden className="pointer-events-none fixed inset-0 z-[100] opacity-0">
      <div ref={fill} className="absolute inset-0" style={{ clipPath: "circle(0px at 0 0)" }} />
      <div ref={ring} className="absolute rounded-full" style={{ transform: "scale(0)" }} />
    </div>
  );
}
