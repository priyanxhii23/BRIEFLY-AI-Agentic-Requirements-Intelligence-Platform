"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase, CakeSlice, Feather, GraduationCap, HeartPulse, Megaphone, PartyPopper, Plane, Rocket, ShoppingBag, Truck,
} from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { burstFrom } from "@/lib/burst";
import { classifyScene } from "@/lib/scene";
import World from "../three/World";
import Magnetic from "../ui/Magnetic";
import type { BrieMood } from "../world/Brie";
import { SCENE_LABEL } from "../world/IdeaIsland";

/** Ten starting points. Clicking one fills the canvas so it can be edited; it is never submitted automatically. */
export const INSPIRATIONS: { title: string; Icon: typeof Feather; text: string }[] = [
  { title: "Bakery Website", Icon: CakeSlice, text: "We run three bakeries and need a modern website. Customers should order custom cakes online and pay through UPI. Orders are pickup-only for now, but customers should also track their delivery. Maybe a loyalty programme. Staff should update prices." },
  { title: "College Tech Fest", Icon: GraduationCap, text: "We are organising a college technology festival in March for approximately 1,500 students. It should include a hackathon, workshops and a cultural night. We have some interested sponsors, but no venue has been booked yet. We are considering a combination of campus and outdoor spaces. The budget is under $5,000." },
  { title: "Vendor Onboarding", Icon: Truck, text: "We need to onboard a new packaging vendor for our three warehouses before the festive season. They should deliver weekly and payments should follow our usual terms. Quality checks are needed but we haven't agreed who does them." },
  { title: "Product Launch", Icon: Rocket, text: "Product launch for our new smart water bottle in two months. We want a launch event, a landing page with pre-orders and press coverage. The price isn't final and we're unsure whether to launch online-only or in stores too." },
  { title: "Marketing Campaign", Icon: Megaphone, text: "Launch campaign for our new cold-brew coffee. Make it feel premium but fun, target young professionals, mostly Instagram. Budget is flexible-ish and we'd like influencers involved." },
  { title: "Healthcare Platform", Icon: HeartPulse, text: "A telemedicine platform for our clinic so patients can book appointments, have video consultations and see prescriptions. Doctors need a simple schedule view. We must keep patient data private, but we don't know which regulations apply." },
  { title: "E-commerce Store", Icon: ShoppingBag, text: "An online store for our handmade jewellery with a cart, checkout and order tracking. We ship within the country for now, maybe international later. We want customers to leave reviews and we need an easy way to add new products." },
  { title: "Travel Planning Platform", Icon: Plane, text: "A travel planning platform where people build trip itineraries, compare hotels and share plans with friends. We'd like booking eventually, but we haven't decided whether to partner with an agency or build it ourselves." },
  { title: "Business Operations System", Icon: Briefcase, text: "A system to run our cleaning business operations: scheduling staff, tracking jobs, invoicing clients and seeing weekly reports. Staff should use it on their phones. We currently use spreadsheets and WhatsApp." },
  { title: "Event Management Platform", Icon: PartyPopper, text: "A platform to manage our community events: event pages, ticket sales, check-in at the door and volunteer sign-ups. Some events are free and some paid. We're not sure how refunds should work." },
];
export const MAX_CHARS = 6000;
export const MIN_CHARS = 15;

function speech(len: number, typing: boolean): string {
  if (len === 0) return "Hi, I'm Brie. Tell me anything, even if it's messy.";
  if (len < MIN_CHARS) return "Keep going, I'm listening…";
  if (typing) return len > 400 ? "Ooh, lots of detail. I love it." : "Writing that down…";
  return len > 160 ? "That's a lovely start. Ready when you are." : "Nice. Add whatever else comes to mind.";
}

export default function IdeaInput({
  value, onChange, onSubmit, busy, error,
}: { value: string; onChange: (v: string) => void; onSubmit: () => void; busy: boolean; error: string | null }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const idle = useRef<number | undefined>(undefined);
  const [typing, setTyping] = useState(false);
  const [focused, setFocused] = useState(false);
  const deferred = useDeferredValue(value);
  const scene = classifyScene(deferred);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 232), 480)}px`;
  }, [value]);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(idle.current);
  }, []);

  const len = value.trim().length;
  const ok = len >= MIN_CHARS && value.length <= MAX_CHARS && !busy;
  const mood: BrieMood = busy ? "think" : typing ? "write" : len >= MIN_CHARS ? "cheer" : focused ? "idle" : "sleepy";

  const handle = (v: string) => {
    onChange(v);
    setTyping(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setTyping(false), 900);
  };

  return (
    <section className="relative mx-auto grid max-w-[1500px] gap-8 px-4 pb-16 md:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <div className="relative z-10 flex flex-col">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 font-label text-xs font-semibold uppercase tracking-[.18em] text-accent">
          <Feather size={14} aria-hidden /> Your idea, in your words
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="font-display mt-3 text-balance text-[clamp(2.6rem,5vw,4.4rem)] leading-[0.98] text-ink">
          What are we dreaming up <em className="text-accent">today?</em>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-4 max-w-[54ch] text-lg leading-relaxed text-soft">
          Paste the message, the email or the half-formed thought. We keep your exact words.
        </motion.p>

        <motion.form
          initial={{ opacity: 0, y: 24, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.2, type: "spring", stiffness: 120, damping: 18 }}
          onSubmit={(e) => { e.preventDefault(); if (ok) onSubmit(); }}
          className="relative mt-8"
        >
          {/* notebook: a page with a spine, margin and ruled lines that lifts when you write */}
          <div className={`notebook relative rounded-[22px] transition-[transform,box-shadow] duration-500 ${focused ? "-translate-y-1 shadow-[0_40px_80px_-30px_var(--glow)]" : "shadow-[var(--shadow)]"}`}>
            <div aria-hidden className="absolute -bottom-2 left-3 right-3 h-4 rounded-b-[20px] bg-surface opacity-70" />
            <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface-strong">
              <div aria-hidden className="absolute inset-y-0 left-0 w-9 border-r border-line bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">
                {Array.from({ length: 9 }, (_, i) => <span key={i} className="mx-auto mt-[26px] block h-3 w-3 rounded-full border border-line bg-[var(--bg)]" />)}
              </div>
              <div aria-hidden className="pointer-events-none absolute inset-0 left-9 opacity-60"
                style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 39px, var(--line) 39px 40px)", backgroundPosition: "0 26px" }} />
              <div aria-hidden className="pointer-events-none absolute bottom-0 left-[76px] top-0 w-px bg-[var(--prop-1)] opacity-70" />
              <div className="relative py-6 pl-[96px] pr-6">
                <label htmlFor="idea" className="sr-only">Describe your project idea</label>
                <textarea
                  id="idea" ref={ref} value={value} rows={6} maxLength={MAX_CHARS}
                  onChange={(e) => handle(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ok) onSubmit(); }}
                  placeholder="We want to build something that…"
                  className="block min-h-[232px] w-full resize-none bg-transparent text-[1.2rem] leading-[40px] text-ink outline-none placeholder:text-faint focus-visible:outline-none"
                />
              </div>
              <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 pl-[60px] pr-5">
                <div className="flex items-center gap-3">
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-line" aria-hidden>
                    <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${Math.min(100, (len / 240) * 100)}%` }} />
                  </div>
                  <span className={`font-label text-sm tabular-nums ${value.length > MAX_CHARS * 0.9 ? "text-[var(--st-missing)]" : "text-faint"}`} aria-live="polite">
                    {value.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                  </span>
                </div>
                <Magnetic strength={ok ? 8 : 0}>
                  <motion.button type="submit" disabled={!ok} onClick={(e) => ok && burstFrom(e.currentTarget, 12)}
                    whileHover={ok ? { scale: 1.03 } : undefined} whileTap={ok ? { scale: 0.96 } : undefined}
                    className="btn-primary rounded-full px-7 py-3.5 text-[15px] font-bold">
                    {busy ? "Reading your idea…" : "Bring it to life"}
                  </motion.button>
                </Magnetic>
              </div>
            </div>
          </div>
          <p className="mt-3 hidden text-right font-label text-xs text-faint md:block">Ctrl / ⌘ + Enter to send</p>
        </motion.form>
        {error && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-4 rounded-2xl border border-[var(--st-missing)]/40 bg-[color-mix(in_srgb,var(--st-missing)_12%,transparent)] px-4 py-3 text-[15px] text-ink">{error}</motion.p>
        )}

        <div className="mt-8">
          <p className="mb-3 font-label text-xs font-semibold uppercase tracking-[.16em] text-faint">Need a spark? Pick one and make it yours</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            {INSPIRATIONS.map(({ title, Icon, text }, i) => (
              <motion.button key={title} type="button" onClick={() => { handle(text); ref.current?.focus({ preventScroll: true }); }}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.03 }}
                whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }}
                aria-label={`Use the ${title} example`}
                className={`glass group flex flex-col items-start gap-2 rounded-2xl p-3.5 text-left transition-colors hover:bg-surface-strong ${value === text ? "ring-2 ring-[var(--accent)]" : ""}`}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent transition-transform group-hover:-rotate-6 group-hover:scale-110"><Icon size={18} aria-hidden /></span>
                <span className="text-sm font-semibold leading-tight text-ink">{title}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative order-first lg:order-none">
        <div className="sticky top-4">
          <AnimatePresence mode="wait">
            <motion.p key={speech(len, typing)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="relative z-10 mx-auto w-fit max-w-[300px] rounded-2xl bg-surface-strong px-4 py-2.5 text-center text-[15px] font-medium text-ink shadow-[var(--shadow)]" aria-live="polite">
              {speech(len, typing)}
            </motion.p>
          </AnimatePresence>
          <World scene={scene} mood={mood} className="mx-auto aspect-square w-full max-w-[640px] max-lg:max-h-[42vh]" />
          <p className="sr-only" aria-live="polite">The world now shows: {SCENE_LABEL[scene]}.</p>
        </div>
      </div>
    </section>
  );
}
