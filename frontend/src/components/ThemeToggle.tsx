"use client";

import { motion } from "framer-motion";
import { useSyncExternalStore } from "react";
import type { WaveDetail } from "./ThemeWave";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const getTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Switches worlds. The ThemeWave component performs the transition from this button's position. */
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => null);
  const dark = theme === "dark";

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const detail: WaveDetail = { x: r.left + r.width / 2, y: r.top + r.height / 2, next: dark ? "light" : "dark" };
    window.dispatchEvent(new CustomEvent("briefly:theme-wave", { detail }));
  };

  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Travel to the light world" : "Travel to the dark world"}
      title={dark ? "Light world" : "Dark world"}
      className="glass relative grid h-11 w-11 place-items-center rounded-full"
    >
      <motion.span
        className="block h-5 w-5 rounded-full"
        animate={{
          background: dark ? "radial-gradient(circle at 35% 35%, #f6ffc9, #c9de70 70%)" : "radial-gradient(circle at 35% 35%, #ffffff, #ffc6ac 70%)",
          boxShadow: dark ? "0 0 18px 5px rgba(201,222,112,.55)" : "inset -5px -3px 0 0 #a9a2d3, 0 0 14px 2px rgba(255,198,172,.6)",
          rotate: dark ? 0 : -30,
        }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
    </button>
  );
}
