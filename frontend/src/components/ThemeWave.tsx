"use client";

import { useEffect } from "react";

export type Theme = "light" | "dark";
export type WaveDetail = { x: number; y: number; next: Theme };

export function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("briefly-theme", next);
  } catch {}
}

const DURATION = 1500;

/**
 * Sequential theme transition. Instead of swapping the whole screen at once, the world changes
 * layer by layer (see `.theme-seq` in globals.css): the background crossfades first, then the
 * navigation, then cards and panels, then text, buttons, borders and illustrations. The 3D
 * scenes cross-fade their own materials and lights at the same time. Reduced motion: instant.
 */
export default function ThemeWave() {
  useEffect(() => {
    let timer: number | undefined;
    const onSwitch = (e: Event) => {
      const { next } = (e as CustomEvent<WaveDetail>).detail;
      const root = document.documentElement;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTheme(next);
        return;
      }
      window.clearTimeout(timer);
      root.classList.add("theme-seq");
      // Let the browser register the transition rules before the colours change.
      requestAnimationFrame(() => requestAnimationFrame(() => setTheme(next)));
      timer = window.setTimeout(() => root.classList.remove("theme-seq"), DURATION);
    };
    window.addEventListener("briefly:theme-wave", onSwitch);
    return () => { window.removeEventListener("briefly:theme-wave", onSwitch); window.clearTimeout(timer); };
  }, []);
  return null;
}
