"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { burst } from "@/lib/burst";
import type { AnswerDraft } from "@/lib/session";
import type { MCQ } from "@/lib/types";
import Brie from "../world/Brie";

type Answers = Record<string, AnswerDraft>;
const UNDECIDED = "Not decided yet";

/** An answer counts once something is chosen, and "Other" has its text. */
function isAnswered(a?: AnswerDraft) {
  if (!a || !a.selected.length) return false;
  const rest = a.selected.filter((x) => x !== "Other");
  return rest.length > 0 || !!a.other?.trim();
}

function summary(a?: AnswerDraft) {
  if (!a || !a.selected.length) return "Not answered";
  return a.selected.map((x) => (x === "Other" ? a.other?.trim() || "Other" : x)).join(", ");
}

const STOPS = [
  { x: 40, y: 104 }, { x: 170, y: 72 }, { x: 300, y: 108 }, { x: 430, y: 74 }, { x: 560, y: 100 },
];
const PATH = "M40 104 C 100 104, 110 72, 170 72 S 250 108, 300 108 S 380 74, 430 74 S 510 100, 560 100";

/** A stepping-stone journey. Brie walks to the stone of the current question. */
function ProgressPath({ current, answered, onJump, walking }: { current: number; answered: boolean[]; onJump: (i: number) => void; walking: boolean }) {
  const done = answered.filter(Boolean).length;
  const at = current < 0 ? Math.min(done, 4) : current;
  const finished = current < 0 && done === 5;
  return (
    <div className="w-full max-w-[620px]">
      <svg viewBox="0 0 600 130" className="w-full overflow-visible" role="img" aria-label={`${done} of 5 questions answered`}>
        <path d={PATH} fill="none" stroke="var(--line)" strokeWidth="12" strokeLinecap="round" />
        <motion.path d={PATH} fill="none" stroke="var(--prop-1)" strokeWidth="12" strokeLinecap="round" initial={false}
          animate={{ pathLength: done / 5 }} transition={{ duration: 0.8, ease: "easeInOut" }} />
        <path d={PATH} fill="none" stroke="var(--surface-strong)" strokeWidth="2" strokeLinecap="round" className="dash-flow" opacity=".7" />
        {STOPS.map((s, i) => {
          const isCurrent = i === current;
          const reachable = answered[i] || i <= done;
          return (
            <g key={i} onClick={() => reachable && onJump(i)} style={{ cursor: reachable ? "pointer" : "default" }} aria-hidden>
              {isCurrent && <circle cx={s.x} cy={s.y} r="22" fill="var(--accent-soft)" className="pulse-soft" style={{ transformOrigin: `${s.x}px ${s.y}px` }} />}
              <ellipse cx={s.x} cy={s.y + 4} rx="17" ry="7" fill="var(--island-rock-2)" />
              <ellipse cx={s.x} cy={s.y} rx="17" ry="9" fill={answered[i] ? "var(--accent)" : "var(--surface-strong)"} stroke={isCurrent ? "var(--accent)" : "var(--line)"} strokeWidth="2" />
              <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill={answered[i] ? "var(--btn-text)" : "var(--text)"}>
                {answered[i] ? "✓" : i + 1}
              </text>
            </g>
          );
        })}
        <motion.g initial={false} animate={{ x: STOPS[at].x - 22, y: STOPS[at].y - 56 }} transition={{ type: "spring", stiffness: 90, damping: 16 }}>
          <Brie x={0} y={0} size={44} mood={finished ? "cheer" : walking ? "walk" : "idle"} title="Brie on the clarity path" />
        </motion.g>
        {finished && (
          <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: "590px 100px" }}>
            <path d="M590 100 V66" stroke="var(--prop-ink)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M590 67 L612 74 L590 81 Z" fill="#ffd166" stroke="var(--prop-ink)" strokeWidth="1.8" />
          </motion.g>
        )}
      </svg>
    </div>
  );
}

export default function Questions({
  questions, answers, onAnswer, onFinish, onEditIdea,
}: { questions: MCQ[]; answers: Answers; onAnswer: (id: string, a: AnswerDraft) => void; onFinish: () => void; onEditIdea: () => void }) {
  const firstOpen = questions.findIndex((q) => !answers[q.id]);
  const [step, setStep] = useState<number>(firstOpen === -1 ? questions.length : -1); // -1 = intro
  const [dir, setDir] = useState(1);
  const [walking, setWalking] = useState(false);
  const [noteOpen, setNoteOpen] = useState<string | null>(null);
  const answered = questions.map((q) => isAnswered(answers[q.id]));
  const count = answered.filter(Boolean).length;

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    setWalking(true);
    window.setTimeout(() => setWalking(false), 1100);
  };
  const q = step >= 0 && step < questions.length ? questions[step] : null;

  const cur: AnswerDraft = q ? answers[q.id] ?? { selected: [] } : { selected: [] };
  const otherDraft = cur.other ?? "";
  const multi = !!q?.multi_select;

  /** Single-choice questions replace the choice (and move on); multi-select questions toggle.
   *  "Not decided yet" is always exclusive. Selecting an option again deselects it. */
  const choose = (option: string, el?: HTMLElement | null) => {
    if (!q) return;
    const on = cur.selected.includes(option);
    if (el && !on) {
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 12);
    }
    let next: string[];
    if (on) next = cur.selected.filter((x) => x !== option);
    else if (option === UNDECIDED) next = [UNDECIDED];
    else if (multi) next = [...cur.selected.filter((x) => x !== UNDECIDED), option];
    else next = [option];
    onAnswer(q.id, { ...cur, selected: next, other: next.includes("Other") ? cur.other : undefined });
    if (!multi && !on && option !== "Other") window.setTimeout(() => go(step + 1), 420);
  };

  useEffect(() => {
    if (!q) return;
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      const opts = [...q.options, ...(q.allow_other ? ["Other"] : [])];
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) choose(opts[n - 1]);
      if (e.key === "ArrowLeft" && step > 0) go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-96px)] max-w-4xl flex-col items-center justify-center px-6 pb-20">
      <AnimatePresence mode="wait" custom={dir}>
        {step === -1 && (
          <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center text-center">
            <Brie mood="think" size={96} className="mb-4" />
            <p className="text-lg text-soft">Before we turn this into a brief, let&apos;s clear a few things up.</p>
            <h1 className="font-display mt-4 text-[clamp(2.2rem,5vw,3.8rem)] font-light leading-tight text-ink">
              Five little challenges.
              <br />
              Much clearer decisions.
            </h1>
            <p className="mx-auto mt-5 max-w-[48ch] text-soft">
              Each one was written for your request. Pick the closest answer, or choose &ldquo;Not decided yet&rdquo;. That&apos;s useful information too.
            </p>
            <div className="mt-9 flex justify-center gap-3">
              <button onClick={onEditIdea} className="glass rounded-full px-5 py-3 font-semibold text-soft hover:text-ink">Edit my idea</button>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => go(0)} className="btn-primary rounded-full px-7 py-3 font-bold">
                Start the questions
              </motion.button>
            </div>
          </motion.div>
        )}

        {q && (
          <motion.div
            key={q.id}
            custom={dir}
            initial={{ opacity: 0, x: 60 * dir }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 * dir }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            className="flex w-full flex-col items-center"
          >
            <ProgressPath current={step} answered={answered} onJump={go} walking={walking} />
            <p className="mt-2 font-label text-sm font-semibold uppercase tracking-[.16em] text-accent" aria-live="polite">
              Question {step + 1} of 5
            </p>
            <h2 className="font-display text-balance mt-5 text-center text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] text-ink">{q.question}</h2>
            <p className="mt-3 max-w-[56ch] text-center text-lg text-soft">{q.why}</p>
            <p className="mt-4 rounded-full bg-accent-soft px-3.5 py-1 font-label text-xs font-semibold uppercase tracking-[.14em] text-accent">
              {multi ? "Choose all that apply" : "Choose one"}
            </p>
            <div className="mt-5 grid w-full gap-3 sm:grid-cols-2" role={multi ? "group" : "radiogroup"} aria-label={q.question}>
              {[...q.options, ...(q.allow_other ? ["Other"] : [])].map((opt, i) => {
                const selected = cur.selected.includes(opt);
                const undecided = opt === UNDECIDED;
                return (
                  <motion.button
                    key={opt}
                    role={multi ? "checkbox" : "radio"}
                    aria-checked={selected}
                    onClick={(e) => choose(opt, e.currentTarget)}
                    initial={{ opacity: 0, y: 18, rotate: i % 2 ? 1.2 : -1.2 }}
                    animate={selected ? { opacity: 1, y: -4, rotate: 0, scale: [1, 1.06, 1] } : { opacity: 1, y: 0, rotate: 0, scale: 1 }}
                    whileHover={{ y: -6, rotate: i % 2 ? -1 : 1 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18, delay: selected ? 0 : 0.04 * i, scale: { type: "tween", duration: 0.35, ease: "easeOut" } }}
                    className={`group relative flex min-h-[72px] items-center gap-3.5 overflow-hidden rounded-[22px] border px-5 py-4 text-left text-[17px] font-semibold transition-colors ${
                      selected ? "border-transparent bg-[var(--accent)] text-[var(--btn-text)] shadow-[0_16px_36px_-14px_var(--glow)]" : "glass text-ink hover:border-[var(--accent)]"
                    } ${undecided ? "italic" : ""} ${opt === "Other" || undecided ? "sm:col-span-1" : ""}`}
                  >
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-bold transition-transform group-hover:rotate-6 ${selected ? "bg-white/25" : "bg-accent-soft text-ink"}`}>
                      {selected ? <Check size={16} aria-hidden /> : undecided ? "?" : opt === "Other" ? "✎" : multi ? <span className="h-3.5 w-3.5 rounded border-2 border-current opacity-60" /> : i + 1}
                    </span>
                    <span className="relative">{opt}</span>
                    {selected && !multi && <motion.span layoutId={`sel-${q.id}`} className="absolute inset-0 -z-0 rounded-[22px] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)]" />}
                  </motion.button>
                );
              })}
            </div>
            {cur.selected.includes("Other") && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-5 flex w-full max-w-lg gap-2"
                onSubmit={(e) => { e.preventDefault(); if (otherDraft.trim()) { onAnswer(q.id, { ...cur, other: otherDraft.trim() }); if (!multi) go(step + 1); } }}
              >
                <label htmlFor="other" className="sr-only">Your answer</label>
                <input
                  id="other"
                  autoFocus
                  value={otherDraft}
                  maxLength={200}
                  onChange={(e) => onAnswer(q.id, { ...cur, other: e.target.value })}
                  placeholder="Type your answer"
                  className="glass flex-1 rounded-full px-5 py-3 text-ink outline-none"
                />
                <button disabled={!otherDraft.trim()} className="btn-primary rounded-full px-5 font-bold">Save</button>
              </motion.form>
            )}
            <div className="mt-5 w-full max-w-lg">
              {noteOpen === q.id || cur.note ? (
                <>
                  <label htmlFor={`note-${q.id}`} className="font-label text-xs font-semibold uppercase tracking-[.14em] text-soft">Extra context (optional)</label>
                  <textarea id={`note-${q.id}`} rows={2} maxLength={300} value={cur.note ?? ""} onChange={(e) => onAnswer(q.id, { ...cur, note: e.target.value })}
                    placeholder="Anything that helps, in your own words" className="glass mt-1.5 w-full resize-none rounded-2xl px-4 py-3 text-[15px] text-ink outline-none" />
                </>
              ) : (
                <button onClick={() => setNoteOpen(q.id)} className="mx-auto block text-sm font-semibold text-accent hover:underline">+ Add extra context</button>
              )}
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => (step === 0 ? go(-1) : go(step - 1))} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">Back</button>
              {step < questions.length - 1 ? (
                <button onClick={() => go(step + 1)} className={`rounded-full px-5 py-2.5 font-semibold ${answered[step] ? "btn-primary" : "glass text-ink"}`}>
                  {answered[step] ? "Next question" : "Skip for now"}
                </button>
              ) : (
                <button onClick={() => go(questions.length)} className={`rounded-full px-5 py-2.5 font-semibold ${answered[step] ? "btn-primary" : "glass text-ink"}`}>
                  {answered[step] ? "Review answers" : "Skip and review"}
                </button>
              )}
            </div>
            <p className="mt-4 hidden text-xs text-faint md:block">Tip: press 1–{q.options.length + (q.allow_other ? 1 : 0)} to choose.</p>
          </motion.div>
        )}

        {step === questions.length && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="w-full text-center">
            <ProgressPath current={-1} answered={answered} onJump={go} walking={false} />
            <h1 className="font-display mt-6 text-[clamp(2.2rem,5vw,3.6rem)] font-light text-ink">
              {count === 5 ? "Lovely. We have a clearer picture now." : `${count} of 5 answered so far.`}
            </h1>
            <ul className="mx-auto mt-8 max-w-xl space-y-2 text-left">
              {questions.map((qq, i) => (
                <li key={qq.id}>
                  <button onClick={() => go(i)} className="glass flex w-full items-start justify-between gap-4 rounded-2xl px-5 py-3 text-left">
                    <span className="text-[15px] text-soft">{qq.question}</span>
                    <span className="max-w-[45%] shrink-0 text-right text-[15px] font-semibold text-ink">
                      {summary(answers[qq.id])}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={count === 0}
              onClick={onFinish}
              className="btn-primary mt-9 rounded-full px-8 py-4 text-lg font-bold"
            >
              Build my brief
            </motion.button>
            {count > 0 && count < 5 && (
              <p className="mt-3 text-[15px] text-soft">Unanswered questions stay open and will show up as missing decisions in your brief.</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
