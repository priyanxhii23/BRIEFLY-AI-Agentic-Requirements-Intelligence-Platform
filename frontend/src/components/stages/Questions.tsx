"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import type { MCQ } from "@/lib/types";

type Answers = Record<string, { selected: string; other?: string }>;

const STOPS = [
  { x: 40, y: 54 }, { x: 170, y: 22 }, { x: 300, y: 58 }, { x: 430, y: 24 }, { x: 560, y: 50 },
];
const PATH = "M40 54 C 100 54, 110 22, 170 22 S 250 58, 300 58 S 380 24, 430 24 S 510 50, 560 50";

function ProgressPath({ current, answered, onJump }: { current: number; answered: boolean[]; onJump: (i: number) => void }) {
  const done = answered.filter(Boolean).length;
  return (
    <div className="w-full max-w-[600px]">
      <svg viewBox="0 0 600 80" className="w-full" role="img" aria-label={`${done} of 5 questions answered`}>
        <path d={PATH} fill="none" stroke="var(--line)" strokeWidth="10" strokeLinecap="round" />
        <motion.path
          d={PATH}
          fill="none"
          stroke="var(--peach)"
          strokeWidth="10"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: done / 5 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
        {STOPS.map((s, i) => {
          const isCurrent = i === current;
          return (
            <g key={i} onClick={() => (answered[i] || i <= answered.filter(Boolean).length) && onJump(i)} style={{ cursor: "pointer" }}>
              {isCurrent && <circle cx={s.x} cy={s.y} r="20" fill="var(--lavender)" className="pulse-soft" style={{ transformOrigin: `${s.x}px ${s.y}px` }} />}
              <circle cx={s.x} cy={s.y} r="14" fill={answered[i] ? "var(--accent)" : "var(--surface-strong)"} stroke={isCurrent ? "var(--accent)" : "var(--line)"} strokeWidth="2" />
              <text x={s.x} y={s.y + 4.5} textAnchor="middle" fontSize="12" fontWeight="700" fill={answered[i] ? "var(--cloud)" : "var(--text)"}>
                {answered[i] ? "✓" : i + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function Questions({
  questions, answers, onAnswer, onFinish, onEditIdea,
}: { questions: MCQ[]; answers: Answers; onAnswer: (id: string, a: { selected: string; other?: string }) => void; onFinish: () => void; onEditIdea: () => void }) {
  const firstOpen = questions.findIndex((q) => !answers[q.id]);
  const [step, setStep] = useState<number>(firstOpen === -1 ? questions.length : -1); // -1 = intro
  const [dir, setDir] = useState(1);
  const answered = questions.map((q) => {
    const a = answers[q.id];
    return !!a && (a.selected !== "Other" || !!a.other?.trim());
  });
  const count = answered.filter(Boolean).length;

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };
  const q = step >= 0 && step < questions.length ? questions[step] : null;

  const otherDraft = q ? answers[q.id]?.other ?? "" : "";

  const choose = (option: string) => {
    if (!q) return;
    if (option === "Other") {
      onAnswer(q.id, { selected: "Other", other: otherDraft });
      return;
    }
    onAnswer(q.id, { selected: option });
    window.setTimeout(() => go(step + 1), 420);
  };

  useEffect(() => {
    if (!q) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const opts = [...q.options, ...(q.allow_other ? ["Other"] : [])];
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) choose(opts[n - 1]);
      if (e.key === "ArrowLeft" && step > 0) go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-88px)] max-w-3xl flex-col items-center justify-center px-6 pb-20">
      <AnimatePresence mode="wait" custom={dir}>
        {step === -1 && (
          <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="text-center">
            <p className="text-lg text-soft">Before we turn this into a brief, let&apos;s clear a few things up.</p>
            <h1 className="font-display mt-4 text-[clamp(2.2rem,5vw,3.8rem)] font-light leading-tight text-ink">
              Five little questions.
              <br />
              Much clearer decisions.
            </h1>
            <p className="mx-auto mt-5 max-w-[48ch] text-soft">
              Each one was written for your request. Pick the closest answer, or choose &ldquo;Not decided yet&rdquo;. That&apos;s useful information too.
            </p>
            <div className="mt-9 flex justify-center gap-3">
              <button onClick={onEditIdea} className="glass rounded-full px-5 py-3 font-semibold text-soft hover:text-ink">Edit my idea</button>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => go(0)} className="rounded-full bg-[var(--ink)] px-7 py-3 font-semibold text-[var(--cloud)] [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]">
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
            <ProgressPath current={step} answered={answered} onJump={go} />
            <p className="mt-2 text-sm font-semibold text-accent" aria-live="polite">
              Getting closer to clarity — {step + 1} of 5
            </p>
            <h2 className="font-display text-balance mt-6 text-center text-[clamp(1.7rem,3.6vw,2.6rem)] font-light leading-snug text-ink">{q.question}</h2>
            <p className="mt-3 max-w-[56ch] text-center text-soft">{q.why}</p>
            <div className="mt-9 flex w-full flex-wrap justify-center gap-3" role="radiogroup" aria-label={q.question}>
              {[...q.options, ...(q.allow_other ? ["Other"] : [])].map((opt, i) => {
                const selected = answers[q.id]?.selected === opt;
                return (
                  <motion.button
                    key={opt}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => choose(opt)}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.95 }}
                    animate={selected ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className={`relative flex min-h-[64px] items-center gap-3 rounded-[24px] border px-5 py-3.5 text-left text-base font-semibold transition-colors ${
                      selected ? "border-transparent bg-[var(--accent)] text-[var(--cloud)] shadow-[0_12px_30px_-12px_var(--glow)] [[data-theme=dark]_&]:text-[var(--ink)]" : "glass text-ink hover:border-[var(--periwinkle)]"
                    } ${opt === "Not decided yet" ? "italic" : ""}`}
                  >
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs ${selected ? "bg-white/25" : "bg-accent-soft text-ink"}`}>
                      {selected ? <Check size={14} aria-hidden /> : i + 1}
                    </span>
                    {opt}
                  </motion.button>
                );
              })}
            </div>
            {answers[q.id]?.selected === "Other" && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-5 flex w-full max-w-lg gap-2"
                onSubmit={(e) => { e.preventDefault(); if (otherDraft.trim()) { onAnswer(q.id, { selected: "Other", other: otherDraft.trim() }); go(step + 1); } }}
              >
                <label htmlFor="other" className="sr-only">Your answer</label>
                <input
                  id="other"
                  autoFocus
                  value={otherDraft}
                  maxLength={200}
                  onChange={(e) => onAnswer(q.id, { selected: "Other", other: e.target.value })}
                  placeholder="Type your answer"
                  className="glass flex-1 rounded-full px-5 py-3 text-ink outline-none"
                />
                <button disabled={!otherDraft.trim()} className="rounded-full bg-[var(--accent)] px-5 font-semibold text-[var(--cloud)] disabled:opacity-40 [[data-theme=dark]_&]:text-[var(--ink)]">Save</button>
              </motion.form>
            )}
            <div className="mt-10 flex gap-3">
              <button onClick={() => (step === 0 ? go(-1) : go(step - 1))} className="rounded-full px-5 py-2.5 font-semibold text-soft hover:text-ink">Back</button>
              {answered[step] && step < questions.length - 1 && (
                <button onClick={() => go(step + 1)} className="glass rounded-full px-5 py-2.5 font-semibold text-ink">Next question</button>
              )}
              {answered[step] && step === questions.length - 1 && (
                <button onClick={() => go(questions.length)} className="glass rounded-full px-5 py-2.5 font-semibold text-ink">Review answers</button>
              )}
            </div>
            <p className="mt-4 hidden text-xs text-faint md:block">Tip: press 1–{q.options.length + (q.allow_other ? 1 : 0)} to choose.</p>
          </motion.div>
        )}

        {step === questions.length && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="w-full text-center">
            <ProgressPath current={-1} answered={answered} onJump={go} />
            <h1 className="font-display mt-6 text-[clamp(2.2rem,5vw,3.6rem)] font-light text-ink">
              {count === 5 ? "Lovely. We have a clearer picture now." : `${count} of 5 answered so far.`}
            </h1>
            <ul className="mx-auto mt-8 max-w-xl space-y-2 text-left">
              {questions.map((qq, i) => (
                <li key={qq.id}>
                  <button onClick={() => go(i)} className="glass flex w-full items-start justify-between gap-4 rounded-2xl px-5 py-3 text-left">
                    <span className="text-sm text-soft">{qq.question}</span>
                    <span className="shrink-0 text-sm font-semibold text-ink">
                      {answers[qq.id] ? (answers[qq.id].selected === "Other" ? answers[qq.id].other || "Other" : answers[qq.id].selected) : "Not answered"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={count < 5}
              onClick={onFinish}
              className="mt-9 rounded-full bg-[var(--ink)] px-8 py-4 text-lg font-semibold text-[var(--cloud)] disabled:opacity-40 [[data-theme=dark]_&]:bg-[var(--peach)] [[data-theme=dark]_&]:text-[var(--ink)]"
            >
              Build my brief
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
