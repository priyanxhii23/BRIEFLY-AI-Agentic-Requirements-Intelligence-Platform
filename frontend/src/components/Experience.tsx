"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { analyse, ApiError, clarify } from "@/lib/api";
import { BriefDoc, buildBrief } from "@/lib/brief";
import { Badge, clearSession, emptySession, loadSession, MAX_VERSIONS, saveSession, ScopeItem, Session } from "@/lib/session";
import type { AnalysisResult, Answer, Scene } from "@/lib/types";
import Ambient from "./Ambient";
import { BadgeToast } from "./Badges";
import ClarityField from "./ClarityField";
import Logo from "./brand/Logo";
import OrbNav, { View } from "./OrbNav";
import ThemeToggle from "./ThemeToggle";
import ThemeWave from "./ThemeWave";
import ChangeDetective from "./features/ChangeDetective";
import ClientPreview from "./features/ClientPreview";
import DecisionQuest, { openDecisions } from "./features/DecisionQuest";
import QuestBoard from "./features/QuestBoard";
import ScopeRadar, { deriveScope } from "./features/ScopeRadar";
import AgentsRun, { AgentState, initialAgents } from "./stages/AgentsRun";
import BriefStudio from "./stages/BriefStudio";
import ClarityWorld from "./stages/ClarityWorld";
import IdeaInput from "./stages/IdeaInput";
import ProjectUniverse from "./stages/ProjectUniverse";
import Questions from "./stages/Questions";
import Welcome from "./stages/Welcome";
import IdeaIsland from "./world/IdeaIsland";

type Stage = "welcome" | "input" | "thinking" | "questions" | "analysing" | "results";

/** Keep the user's own scope items and placements when a new analysis arrives. */
function mergeScope(prev: ScopeItem[] | null, r: AnalysisResult): ScopeItem[] {
  const fresh = deriveScope(r);
  if (!prev) return fresh;
  const placed = new Map(prev.filter((p) => p.origin === "analysis").map((p) => [p.text.toLowerCase(), p.zone]));
  return [...fresh.map((f) => ({ ...f, zone: placed.get(f.text.toLowerCase()) ?? f.zone })), ...prev.filter((p) => p.origin === "user")];
}

const fade = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -14, filter: "blur(6px)" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export default function Experience() {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [stage, setStage] = useState<Stage>("welcome");
  const [view, setView] = useState<View>("world");
  const [s, setS] = useState<Session>(() => (typeof window === "undefined" ? emptySession : loadSession()));
  const [agents, setAgents] = useState<AgentState>(initialAgents);
  const [inputError, setInputError] = useState<string | null>(null);
  const [analyseError, setAnalyseError] = useState<string | null>(null);
  const [badgeQueue, setBadgeQueue] = useState<Badge[]>([]);
  const [welcomeOrder, setWelcomeOrder] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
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
      setS((prev) => ({ ...prev, clarify: res, answers: {}, result: null, brief: null, resolutions: {}, decisionOptions: {}, scope: null }));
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
    // Decision Quest answers travel as the user's own explicit answers.
    Object.entries(s.resolutions).slice(0, 20).forEach(([id, r]) =>
      answers.push({ question_id: id, question: r.decision, selected: r.custom ? "Other" : r.selected, other_text: r.custom }));
    const decided = Object.keys(s.resolutions).length;
    try {
      let got = false;
      await analyse(
        { request: s.request, answers, preliminary: s.clarify.preliminary },
        (ev) => {
          if (ev.type === "agent") setAgents((prev) => ({ ...prev, [ev.agent]: { status: ev.status, summary: ev.summary } }));
          else if (ev.type === "error") setAnalyseError(ev.message);
          else if (ev.type === "result") {
            got = true;
            setS((prev) => {
              const n = prev.versions.length;
              const label = n === 0 ? "First analysis" : decided ? `With ${decided} decision${decided === 1 ? "" : "s"}` : "Reanalysis";
              const version = { id: `v${Date.now().toString(36)}`, at: Date.now(), label, result: ev.data };
              return { ...prev, result: ev.data, brief: buildBrief(ev.data), scope: mergeScope(prev.scope, ev.data), versions: [...prev.versions, version].slice(-MAX_VERSIONS) };
            });
            earn("detective");
            window.setTimeout(() => { setView("world"); setStage("results"); window.scrollTo({ top: 0 }); }, 1300);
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
    setView("world");
    setStage("input");
  };

  const resume = () => {
    if (s.result) { setView("world"); setStage("results"); }
    else if (s.clarify) setStage("questions");
    else setStage("input");
  };

  const scene: Scene = s.result?.scene ?? s.clarify?.scene ?? "general";
  const goView = (v: View) => { setView(v); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const answeredCount = s.clarify ? s.clarify.questions.filter((q) => s.answers[q.id]).length : 0;
  const agentsDone = Object.values(agents).filter((a) => ["done", "skipped", "failed"].includes(a.status)).length;
  const field = {
    welcome: { order: welcomeOrder, cx: 0.72, cy: 0.52, intensity: 1 },
    input: { order: 0.18, cx: 0.5, cy: 0.5, intensity: 0.55 },
    thinking: { order: 0.45, cx: 0.5, cy: 0.5, intensity: 1 },
    questions: { order: 0.3 + answeredCount * 0.1, cx: 0.5, cy: 0.5, intensity: 0.5 },
    analysing: { order: 0.55 + agentsDone * 0.05, cx: 0.5, cy: 0.5, intensity: 0.35 },
    results: { order: 1, cx: 0.5, cy: 0.5, intensity: view === "world" || view === "universe" ? 0.35 : 0.14 },
  }[stage];

  return (
    <MotionConfig reducedMotion="user">
      <Ambient />
      <ClarityField order={field.order} cx={typeof window !== "undefined" && window.innerWidth < 768 ? 0.5 : field.cx} cy={field.cy} intensity={field.intensity} />
      <div className="relative z-10 min-h-dvh">
        <header className="flex items-center justify-between px-5 py-5 md:px-8">
          <button onClick={() => setStage("welcome")} aria-label="BRIEFLY AI home" className="rounded-xl transition-transform hover:scale-[1.03] active:scale-95">
            <Logo height={30} className={stage === "welcome" ? "md:invisible" : ""} />
          </button>
          <div className="flex items-center gap-2">
            {stage !== "welcome" && (s.request || s.result) && (
              <button onClick={newBrief} className="glass rounded-full px-4 py-2.5 text-sm font-semibold text-soft transition-colors hover:text-ink">New brief</button>
            )}
            <ThemeToggle />
          </div>
        </header>
        <main>
          <AnimatePresence mode="wait">
            {stage === "welcome" && (
              <motion.div key="welcome" {...fade}>
                <Welcome onStart={() => setStage("input")} hasSession={ready && !!(s.result || s.clarify)} onResume={resume} />
              </motion.div>
            )}
            {stage === "input" && (
              <motion.div key="input" {...fade}>
                <IdeaInput value={s.request} onChange={(v) => setS((p) => ({ ...p, request: v }))} onSubmit={submitIdea} busy={false} error={inputError} />
              </motion.div>
            )}
            {stage === "thinking" && (
              <motion.div key="thinking" {...fade} className="mx-auto flex min-h-[calc(100dvh-88px)] max-w-2xl flex-col items-center justify-center px-6 pb-24 text-center">
                <IdeaIsland scene="general" mood="think" progress={0.2} showLabel={false} className="w-full max-w-[420px]" brieSize={90} />
                <h1 className="font-display text-balance text-[clamp(2rem,4.5vw,3.2rem)] text-ink">We&apos;re getting to know your idea…</h1>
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
                <AgentsRun agents={agents} error={analyseError} onRetry={runAnalysis} onBack={() => setStage(s.result ? "results" : "questions")} />
              </motion.div>
            )}
            {stage === "results" && s.result && s.brief && (
              <motion.div key={`results-${view}`} {...fade}>
                {view === "world" && <ClarityWorld r={s.result} scene={scene} onOpenBrief={() => goView("brief")} onOpenUniverse={() => goView("universe")} onOpenDecisions={() => goView("decisions")} />}
                {view === "brief" && (
                  <BriefStudio
                    result={s.result}
                    doc={s.brief}
                    onChange={(d: BriefDoc) => setS((p) => ({ ...p, brief: d }))}
                    onReanalyse={runAnalysis}
                    onEarn={() => earn("architect")}
                  />
                )}
                {view === "universe" && <ProjectUniverse r={s.result} />}
                {view === "decisions" && (
                  <DecisionQuest
                    r={s.result}
                    request={s.request}
                    resolutions={s.resolutions}
                    options={s.decisionOptions}
                    onOptions={(o) => setS((p) => ({ ...p, decisionOptions: { ...p.decisionOptions, ...o } }))}
                    onResolve={(k, res) => setS((p) => ({ ...p, resolutions: { ...p.resolutions, [k]: res } }))}
                    onUnresolve={(k) => setS((p) => { const next = { ...p.resolutions }; delete next[k]; return { ...p, resolutions: next }; })}
                    onApply={runAnalysis}
                  />
                )}
                {view === "scope" && <ScopeRadar r={s.result} items={s.scope ?? deriveScope(s.result)} onChange={(items) => setS((p) => ({ ...p, scope: items }))} />}
                {view === "changes" && <ChangeDetective versions={s.versions} onReanalyse={runAnalysis} />}
                {view === "quests" && <QuestBoard doc={s.brief} onChange={(d) => { setS((p) => ({ ...p, brief: d })); earn("architect"); }} />}
                {view === "client" && <ClientPreview doc={s.brief} r={s.result} scope={s.scope} />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        {stage === "results" && s.result && (
          <OrbNav view={view} onChange={goView} badges={s.badges} score={s.result.clarity.score} openDecisions={openDecisions(s.result).length} />
        )}
      </div>
      <BadgeToast badge={badgeQueue[0] ?? null} onDone={() => undefined} />
      <ThemeWave />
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
