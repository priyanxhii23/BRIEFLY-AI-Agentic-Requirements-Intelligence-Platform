"use client";

import { useEffect, useRef } from "react";
import { mulberry32 } from "@/lib/prng";

type Props = {
  /** 0 = scattered thoughts, 1 = organised constellation. Animated smoothly when it changes. */
  order: number;
  /** Centre of the structure as a fraction of the viewport. */
  cx?: number;
  cy?: number;
  /** Overall opacity of the field. */
  intensity?: number;
};

type P = { hx: number; hy: number; sx: number; sy: number; x: number; y: number; r: number; shape: 0 | 1 | 2; hue: number; phase: number; speed: number; ring: number };

const COUNT = 96;
const PALETTE_LIGHT = ["#8fb9dc", "#a9a2d3", "#f3a98a", "#7d74b8", "#b9a6ea"];
const PALETTE_DARK = ["#f1a9bb", "#c97994", "#c9de70", "#fcd5df", "#e7f3a6"];

function buildParticles(): P[] {
  const rand = mulberry32(27);
  const rings = [0.09, 0.16, 0.235, 0.31];
  const perRing = [8, 18, 28, 42];
  const out: P[] = [];
  let ring = 0;
  let inRing = 0;
  for (let i = 0; i < COUNT; i++) {
    if (inRing >= perRing[ring] && ring < rings.length - 1) {
      ring++;
      inRing = 0;
    }
    const angle = (inRing / perRing[ring]) * Math.PI * 2 + ring * 0.37;
    inRing++;
    out.push({
      hx: (rand() - 0.5) * 1.6, // chaotic home, relative to viewport
      hy: (rand() - 0.5) * 1.3,
      sx: Math.cos(angle) * rings[ring], // structured target, relative to min(w,h)
      sy: Math.sin(angle) * rings[ring],
      x: 0,
      y: 0,
      r: 1.2 + rand() * 2.6,
      shape: (rand() < 0.75 ? 0 : rand() < 0.5 ? 1 : 2) as 0 | 1 | 2,
      hue: Math.floor(rand() * 5),
      phase: rand() * Math.PI * 2,
      speed: 0.15 + rand() * 0.35,
      ring,
    });
  }
  return out;
}

export default function ClarityField({ order, cx = 0.5, cy = 0.5, intensity = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef({ order, cx, cy, intensity });
  useEffect(() => {
    target.current = { order, cx, cy, intensity };
  }, [order, cx, cy, intensity]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const particles = buildParticles();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dark = document.documentElement.dataset.theme === "dark";
    const observer = new MutationObserver(() => (dark = document.documentElement.dataset.theme === "dark"));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const live = { order: target.current.order, cx: target.current.cx, cy: target.current.cy, intensity: 0 };
    const pointer = { x: -9999, y: -9999 };
    let w = 0, h = 0, dpr = 1, raf = 0, t = 0, first = true, last = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const onMove = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; };
    const onLeave = () => { pointer.x = pointer.y = -9999; };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    // Time-based easing: the same transformation speed at 20 fps or 120 fps.
    const k = (perFrameAt60: number, dt: number) => 1 - Math.pow(1 - perFrameAt60, dt / 16.67);
    const frame = (now: number) => {
      const dt = Math.min(last ? now - last : 16.67, 100);
      last = now;
      t += reduced ? 0 : 0.008 * (dt / 16.67);
      const tgt = target.current;
      const ease = reduced ? 1 : k(0.03, dt);
      const follow = reduced ? 1 : k(0.09, dt);
      live.order += (tgt.order - live.order) * ease;
      live.cx += (tgt.cx - live.cx) * ease;
      live.cy += (tgt.cy - live.cy) * ease;
      live.intensity += (tgt.intensity - live.intensity) * (reduced ? 1 : k(0.04, dt));
      const o = Math.max(0, Math.min(1, live.order));
      const centerX = w * live.cx, centerY = h * live.cy, unit = Math.min(w, h) * 0.95;
      const palette = dark ? PALETTE_DARK : PALETTE_LIGHT;

      ctx.clearRect(0, 0, w, h);
      // faint orbits fade in as the structure forms
      if (o > 0.55) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = dark ? `rgba(241,169,187,${(o - 0.55) * 0.3 * live.intensity})` : `rgba(110,102,168,${(o - 0.55) * 0.3 * live.intensity})`;
        for (const radius of [0.09, 0.16, 0.235, 0.31]) {
          ctx.beginPath();
          ctx.arc(w * live.cx, h * live.cy, radius * Math.min(w, h) * 0.95, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const p of particles) {
        const wob = 1 - o * 0.95;
        const chaosX = w * (0.5 + p.hx * 0.62) + Math.sin(t * p.speed * 6 + p.phase) * 38 * wob;
        const chaosY = h * (0.5 + p.hy * 0.62) + Math.cos(t * p.speed * 5 + p.phase) * 30 * wob;
        const spin = t * 0.25 * (p.ring % 2 ? -1 : 1) * o;
        const sx = p.sx * Math.cos(spin) - p.sy * Math.sin(spin);
        const sy = p.sx * Math.sin(spin) + p.sy * Math.cos(spin);
        let tx = chaosX + (centerX + sx * unit - chaosX) * o;
        let ty = chaosY + (centerY + sy * unit - chaosY) * o;
        const dx = tx - pointer.x, dy = ty - pointer.y, dist = Math.hypot(dx, dy);
        if (dist < 140) {
          const push = (1 - dist / 140) * 26;
          tx += (dx / (dist || 1)) * push;
          ty += (dy / (dist || 1)) * push;
        }
        if (first) { p.x = tx; p.y = ty; }
        p.x += (tx - p.x) * follow;
        p.y += (ty - p.y) * follow;
      }
      first = false;

      // connections appear as the structure forms
      const maxD = 40 + o * 30;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxD) {
            const alpha = (1 - d / maxD) * (0.08 + o * 0.32) * live.intensity;
            ctx.strokeStyle = dark ? `rgba(241,169,187,${alpha})` : `rgba(110,102,168,${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of particles) {
        ctx.globalAlpha = (0.55 + 0.45 * Math.sin(t * 3 + p.phase) ** 2) * live.intensity;
        ctx.fillStyle = palette[p.hue];
        const r = p.r * (1 + o * 0.25);
        ctx.beginPath();
        if (p.shape === 0) ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        else if (p.shape === 1) ctx.rect(p.x - r, p.y - r, r * 2, r * 2);
        else { ctx.moveTo(p.x, p.y - r * 1.3); ctx.lineTo(p.x + r * 1.2, p.y + r); ctx.lineTo(p.x - r * 1.2, p.y + r); ctx.closePath(); }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // the core, which brightens as clarity grows
      if (o > 0.05) {
        const g = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 70 + o * 40);
        g.addColorStop(0, dark ? `rgba(201,222,112,${0.42 * o * live.intensity})` : `rgba(255,198,172,${0.75 * o * live.intensity})`);
        g.addColorStop(1, dark ? "rgba(201,222,112,0)" : "rgba(255,198,172,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 110 + o * 40, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
