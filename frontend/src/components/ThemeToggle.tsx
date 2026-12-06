"use client";

import { motion } from "framer-motion";
import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const getTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => null);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("briefly-theme", next);
    } catch {}
  };

  const dark = theme === "dark";
  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
      className="glass relative grid h-11 w-11 place-items-center rounded-full"
    >
      <motion.span
        className="block h-5 w-5 rounded-full"
        animate={{
          background: dark ? "radial-gradient(circle at 35% 35%, #fff4ec, #ffc6ac 70%)" : "radial-gradient(circle at 35% 35%, #ffffff, #bfddf2 70%)",
          boxShadow: dark ? "0 0 18px 4px rgba(255,198,172,.45)" : "inset -5px -3px 0 0 #a9a2d3",
          rotate: dark ? 0 : -30,
        }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
    </button>
  );
}
