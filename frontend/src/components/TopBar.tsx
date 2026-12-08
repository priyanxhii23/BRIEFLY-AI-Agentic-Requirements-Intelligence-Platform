"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Camera, ChevronDown, ClipboardCheck, FileText, HeartPulse, History, Map, MessagesSquare, Plus, Share2, ShieldCheck, Sparkles, Swords,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Logo from "./brand/Logo";
import ThemeToggle from "./ThemeToggle";

export type View = "world" | "brief" | "graph" | "decisions" | "health" | "deliverables" | "scope" | "questions" | "snapshot";

type Item = { key: View; label: string; hint: string; Icon: typeof Map };
type Primary = Item & { short: string };
export const PRIMARY: Primary[] = [
  { key: "world", label: "Clarity World", short: "World", hint: "Your project as a world", Icon: Map },
  { key: "brief", label: "Brief Studio", short: "Brief", hint: "Edit the brief", Icon: FileText },
  { key: "graph", label: "Requirement Graph", short: "Graph", hint: "How it all connects", Icon: Share2 },
  { key: "decisions", label: "Decision Quest", short: "Decisions", hint: "Settle open decisions", Icon: Swords },
];
export const TOOLS: Item[] = [
  { key: "health", label: "Brief Health Check", hint: "What's holding the project back", Icon: HeartPulse },
  { key: "deliverables", label: "Deliverable Builder", hint: "Requirements into deliverables", Icon: ClipboardCheck },
  { key: "scope", label: "Scope Guard", hint: "Check additions before they creep in", Icon: ShieldCheck },
  { key: "questions", label: "Client Question Pack", hint: "Questions ready to send", Icon: MessagesSquare },
  { key: "snapshot", label: "Project Snapshot", hint: "A one-glance summary", Icon: Camera },
];
const ALL = [...PRIMARY, ...TOOLS];

function useDismiss(open: boolean, close: () => void, refs: React.RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => { if (!refs.some((r) => r.current?.contains(e.target as Node))) close(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [open, close, refs]);
}

/** Feature hub popover: the five tools, each with a one-line purpose. */
function Toolkit({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), [btn, panel]);
  const active = TOOLS.find((t) => t.key === view);
  return (
    <div className="relative">
      <button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true"
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "bg-surface-strong text-ink shadow-sm" : "text-soft hover:text-ink"}`}>
        <Sparkles size={15} aria-hidden className="text-accent" /> {active ? active.label : "Toolkit"} <ChevronDown size={14} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div ref={panel} role="menu" aria-label="Toolkit"
            initial={{ opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }} style={{ transformOrigin: "top right" }}
            className="glass absolute right-0 top-[calc(100%+10px)] z-50 w-[360px] rounded-[26px] bg-surface-strong p-2.5">
            <p className="px-3 pb-1.5 pt-1 font-label text-[11px] font-semibold uppercase tracking-[.16em] text-faint">Toolkit</p>
            {TOOLS.map(({ key, label, hint, Icon }, i) => (
              <motion.button key={key} role="menuitem" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}
                onClick={() => { onChange(key); setOpen(false); }} aria-current={view === key ? "page" : undefined}
                className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${view === key ? "bg-accent-soft" : "hover:bg-accent-soft/60"}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-transform group-hover:-rotate-6 group-hover:scale-105"><Icon size={19} aria-hidden /></span>
                <span><span className="block text-[15px] font-bold text-ink">{label}</span><span className="block text-[13px] text-soft">{hint}</span></span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Small screens: one button that opens every workspace view. */
function MobileNav({ view, onChange, openDecisions }: { view: View; onChange: (v: View) => void; openDecisions: number }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), [btn, panel]);
  const cur = ALL.find((v) => v.key === view)!;
  return (
    <div className="xl:hidden">
      <button ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label={`Project views. Current: ${cur.label}`}
        className="glass flex items-center gap-2 rounded-full px-3.5 py-2.5 text-sm font-semibold text-ink">
        <cur.Icon size={16} aria-hidden className="text-accent" /> <span className="max-w-[9rem] truncate">{cur.label}</span> <ChevronDown size={14} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav ref={panel} aria-label="Project views" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass fixed inset-x-3 top-[76px] z-50 grid grid-cols-2 gap-1.5 rounded-[26px] bg-surface-strong p-2.5">
            {ALL.map(({ key, label, Icon }) => (
              <button key={key} onClick={() => { onChange(key); setOpen(false); }} aria-current={view === key ? "page" : undefined}
                className={`flex items-center gap-2 rounded-2xl px-3 py-3 text-left text-sm font-semibold ${view === key ? "bg-accent-soft text-ink" : "text-soft"}`}>
                <Icon size={17} aria-hidden className="shrink-0 text-accent" /> {label}
                {key === "decisions" && openDecisions > 0 && <span className="ml-auto rounded-full bg-[var(--st-missing)] px-1.5 text-[10px] font-bold text-white">{openDecisions}</span>}
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TopBar({
  showNav, view, onView, onHome, onHistory, onNew, canNew, openDecisions, historyActive, hideLogo,
}: {
  showNav: boolean; view: View; onView: (v: View) => void; onHome: () => void; onHistory: () => void; onNew: () => void;
  canNew: boolean; openDecisions: number; historyActive: boolean; hideLogo?: boolean;
}) {
  return (
    <header className="relative z-40 flex items-center justify-between gap-3 px-4 py-3.5 md:px-8 md:py-5">
      <button onClick={onHome} aria-label="BRIEFLY AI home" className={`shrink-0 rounded-xl transition-transform hover:scale-[1.03] active:scale-95 ${hideLogo ? "invisible" : ""}`}>
        <span className="hidden md:block"><Logo height={54} /></span>
        <span className="block md:hidden"><Logo height={38} /></span>
      </button>

      {showNav && (
        <nav aria-label="Project views" className="glass absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full p-1.5 xl:flex">
          {PRIMARY.map(({ key, label, short, Icon }) => (
            <button key={key} onClick={() => onView(key)} aria-current={view === key ? "page" : undefined} aria-label={label} title={label}
              className="relative flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-soft transition-colors hover:text-ink">
              {view === key && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-surface-strong shadow-sm" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <Icon size={16} aria-hidden className="relative" />
              <span className={`relative ${view === key ? "text-ink" : ""}`}><span className="2xl:hidden">{short}</span><span className="hidden 2xl:inline">{label}</span></span>
              {key === "decisions" && openDecisions > 0 && <span className="relative rounded-full bg-[var(--st-missing)] px-1.5 font-label text-[10px] font-bold text-white">{openDecisions}</span>}
            </button>
          ))}
          <span className="mx-1 h-6 w-px bg-line" />
          <Toolkit view={view} onChange={onView} />
        </nav>
      )}

      <div className="flex items-center gap-2">
        {showNav && <MobileNav view={view} onChange={onView} openDecisions={openDecisions} />}
        <button onClick={onHistory} aria-label="History" aria-current={historyActive ? "page" : undefined}
          className={`glass flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors ${historyActive ? "text-ink ring-2 ring-[var(--accent)]" : "text-soft hover:text-ink"}`}>
          <History size={17} aria-hidden /> <span className="hidden 2xl:inline">History</span>
        </button>
        {canNew && (
          <button onClick={onNew} aria-label="Start a New Journey" title="Start a New Journey"
            className="btn-primary flex h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold">
            <Plus size={16} aria-hidden /> <span className="hidden sm:inline 2xl:hidden">New journey</span><span className="hidden 2xl:inline">Start a New Journey</span>
          </button>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
