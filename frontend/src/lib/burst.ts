/** Small celebratory particle burst at a screen point (skipped when reduced motion is requested). */
const LIGHT = ["#ffc6ac", "#a9a2d3", "#bfddf2", "#6e66a8", "#f6a587"];
const DARK = ["#c9de70", "#f1a9bb", "#c97994", "#fcf0f4", "#e8f59b"];

export function burst(x: number, y: number, count = 16) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = document.documentElement.dataset.theme === "dark" ? DARK : LIGHT;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("span");
    dot.className = "burst-dot";
    dot.style.left = `${x - 3.5}px`;
    dot.style.top = `${y - 3.5}px`;
    dot.style.background = colors[i % colors.length];
    document.body.appendChild(dot);
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
    const dist = 38 + ((i * 37) % 46);
    const anim = dot.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 620 + (i % 4) * 90, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
    anim.onfinish = () => dot.remove();
  }
}

export function burstFrom(el: Element | null, count?: number) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, count);
}
