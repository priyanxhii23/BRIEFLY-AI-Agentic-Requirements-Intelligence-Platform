"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { analyse, ApiError, clarify, getHealth } from "@/lib/api";
import { BriefDoc, buildBrief } from "@/lib/brief";
import { Badge, clearSession, emptySession, loadSession, saveSession, Session } from "@/lib/session";
import type { Answer } from "@/lib/types";
import Ambient from "./Ambient";
import { BadgeToast } from "./Badges";
import ClarityField from "./ClarityField";
import JourneyDock, { View } from "./JourneyDock";
import ThemeToggle from "./ThemeToggle";
import Wordmark from "./Wordmark";
import AgentsRun, { AgentState, initialAgents } from "./stages/AgentsRun";
import BriefStudio from "./stages/BriefStudio";
import Constellation from "./stages/Constellation";
import GraphView from "./stages/GraphView";
import IdeaInput from "./stages/IdeaInput";
import Questions from "./stages/Questions";
import Welcome from "./stages/Welcome";

type Stage = "welcome" | "input" | "thinking" | "questions" | "analysing" | "results";
type Health = Awaited<ReturnType<typeof getHealth>>;

const fade = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -14, filter: "blur(6px)" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export default function Experience() {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [stage, setStage] = useState<Stage>("welcome");
  const [view, setView] = useState<View>("constellation");
  const [s, setS] = useState<Session>(() => (typeof window === "undefined" ? emptySession : loadSession()));
  const [agents, setAgents] = useState<AgentState>(initialAgents);
  const [inputError, setInputError] = useState<string | null>(null);
  const [analyseError, setAnalyseError] = useState<string | null>(null);
  const [badgeQueue, setBadgeQueue] = useState<Badge[]>([]);
  const [health, setHealth] = useState<Health | undefined>(undefined);
  const [welcomeOrder, setWelcomeOrder] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    getHealth().then(setHealth);
    const t = window.setTimeout(() => setWelcomeOrder(1), 1200);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (ready) saveSession(s);
  }, [s, ready]);

  const earn = useCallback((b: Badge) => {
    setS((prev) => {
      if (prev.badges.includes(b)) return prev;
      setBadgeQueue((q) => [...q, b]);
      return { ...prev, badges: [...prev.badges, b] };
    });
  }, []);

  const submitIdea = async () => {
    setInputError(null);
    setStage("thinking");
    earn("explorer");
    abortRef.current?.abort();
    const ctrl = (abortRef.current = new AbortController());
    try {
      const res = await clarify(s.request, ctrl.signal);
      setS((prev) => ({ ...prev, clarify: res, answers: {}, result: null, brief: null }));
      setStage("questions");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setInputError(e instanceof ApiError ? e.message : "Something went wrong while reading your idea. Please try again.");
      setStage("input");
    }
  };

  const runAnalysis = async () => {
    if (!s.clarify) return;
    setAnalyseError(null);
    setAgents(initialAgents());
    setStage("analysing");
    abortRef.current?.abort();
    const ctrl = (abortRef.current = new AbortController());
    const answers: Answer[] = s.clarify.questions.map((q) => {
      const a = s.answers[q.id];
      return { question_id: q.id, question: q.question, selected: a?.selected ?? "Not decided yet", other_text: a?.other };
    });
    try {
      let got = false;
      await analyse(
        { request: s.request, answers, preliminary: s.clarify.preliminary },
        (ev) => {
          if (ev.type === "agent") setAgents((prev) => ({ ...prev, [ev.agent]: { status: ev.status, summary: ev.summary } }));
          else if (ev.type === "error") setAnalyseError(ev.message);
          else if (ev.type === "result") {
            got = true;
            setS((prev) => ({ ...prev, result: ev.data, brief: buildBrief(ev.data) }));
            earn("detective");
            window.setTimeout(() => { setView("constellation"); setStage("results"); }, 1300);
          }
        },
        ctrl.signal,
      );
      if (!got) setAnalyseError((prev) => prev ?? "The analysis ended without a result. Please try again.");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setAnalyseError(e instanceof ApiError ? e.message : "The connection to the analysis engine was interrupted. Please try again.");
    }
  };

  const newBrief = () => {
    abortRef.current?.abort();
    clearSession();
    setS({ ...emptySession, badges: s.badges });
    setStage("input");
  };

  const resume = () => {
    if (s.result) { setView("constellation"); setStage("results"); }
    else if (s.clarify) setStage("questions");
    else setStage("input");
  };

  const answeredCount = s.clarify ? s.clarify.questions.filter((q) => s.answers[q.id]).length : 0;
  const agentsDone = Object.values(agents).filter((a) => ["done", "skipped", "failed"].includes(a.status)).length;
  const field = {
    welcome: { order: welcomeOrder, cx: 0.72, cy: 0.52, intensity: 1 },
    input: { order: 0.18, cx: 0.5, cy: 0.5, intensity: 0.55 },
    thinking: { order: 0.45, cx: 0.5, cy: 0.5, intensity: 1 },
    questions: { order: 0.3 + answeredCount * 0.1, cx: 0.5, cy: 0.5, intensity: 0.5 },
    analysing: { order: 0.55 + agentsDone * 0.05, cx: 0.5, cy: 0.5, intensity: 0.35 },
    results: { order: 1, cx: 0.5, cy: 0.5, intensity: view === "constellation" ? 0.45 : 0.18 },
  }[stage];

  return (
    <MotionConfig reducedMotion="user">
      <Ambient />
      <ClarityField order={field.order} cx={typeof window !== "undefined" && window.innerWidth < 768 ? 0.5 : field.cx} cy={field.cy} intensity={field.intensity} />
      <div className="relative z-10 min-h-dvh">
        <header className="flex items-center justify-between px-5 py-5 md:px-8">
          <Wordmark onClick={() => setStage("welcome")} />
          <div className="flex items-center gap-2">
            {stage !== "welcome" && (s.request || s.result) && (
              <button onClick={newBrief} className="glass rounded-full px-4 py-2.5 text-sm font-semibold text-soft hover:text-ink">New brief</button>
            )}
            <ThemeToggle />
          </div>
        </header>
        <main>
          <AnimatePresence mode="wait">
            {stage === "welcome" && (
              <motion.div key="welcome" {...fade}>
                <Welcome onStart={() => setStage("input")} health={health} hasSession={ready && !!(s.result || s.clarify)} onResume={resume} />
              </motion.div>
            )}
            {stage === "input" && (
              <motion.div key="input" {...fade}>
                <IdeaInput value={s.request} onChange={(v) => setS((p) => ({ ...p, request: v }))} onSubmit={submitIdea} busy={false} error={inputError} />
              </motion.div>
            )}
            {stage === "thinking" && (
              <motion.div key="thinking" {...fade} className="mx-auto flex min-h-[calc(100dvh-88px)] max-w-2xl flex-col items-center justify-center px-6 pb-24 text-center">
                <h1 className="font-display text-balance text-[clamp(2rem,4.5vw,3.2rem)] font-light text-ink">We&apos;re getting to know your idea…</h1>
                <p className="mt-4 max-w-[48ch] text-soft">Mapping what you said, what you left open, and which five questions would help most.</p>
                <button onClick={() => { abortRef.current?.abort(); setStage("input"); }} className="mt-10 rounded-full px-5 py-2.5 text-sm font-semibold text-soft hover:text-ink">Cancel</button>
              </motion.div>
            )}
            {stage === "questions" && s.clarify && (
              <motion.div key="questions" {...fade}>
                <Questions
                  questions={s.clarify.questions}
                  answers={s.answers}
                  onAnswer={(id, a) => setS((p) => {
                    const answers = { ...p.answers, [id]: a };
                    if (p.clarify && p.clarify.questions.every((q) => answers[q.id])) window.setTimeout(() => earn("seeker"), 0);
                    return { ...p, answers };
                  })}
                  onFinish={runAnalysis}
                  onEditIdea={() => setStage("input")}
                />
              </motion.div>
            )}
            {stage === "analysing" && (
              <motion.div key="analysing" {...fade}>
                <AgentsRun agents={agents} error={analyseError} onRetry={runAnalysis} onBack={() => setStage("questions")} />
              </motion.div>
            )}
            {stage === "results" && s.result && s.brief && (
              <motion.div key={`results-${view}`} {...fade}>
                {view === "constellation" && <Constellation r={s.result} onOpenBrief={() => setView("brief")} onOpenGraph={() => setView("graph")} />}
                {view === "brief" && (
                  <BriefStudio
                    result={s.result}
                    doc={s.brief}
                    onChange={(d: BriefDoc) => setS((p) => ({ ...p, brief: d }))}
                    onReanalyse={runAnalysis}
                    onEarn={() => earn("architect")}
                  />
                )}
                {view === "graph" && <GraphView r={s.result} />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        {stage === "results" && s.result && <JourneyDock view={view} onChange={setView} badges={s.badges} score={s.result.clarity.score} />}
      </div>
      <BadgeToast badge={badgeQueue[0] ?? null} onDone={() => undefined} />
      {badgeQueue[0] && <BadgeTimer onElapsed={() => setBadgeQueue((q) => q.slice(1))} key={badgeQueue[0] + badgeQueue.length} />}
    </MotionConfig>
  );
}

const noopSubscribe = () => () => {};

function BadgeTimer({ onElapsed }: { onElapsed: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onElapsed, 2800);
    return () => window.clearTimeout(t);
  }, [onElapsed]);
  return null;
}
