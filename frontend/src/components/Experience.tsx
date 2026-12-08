"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { analyse, ApiError, clarifyStream } from "@/lib/api";
import { BriefDoc, buildBrief } from "@/lib/brief";
import { Project, upsertProject } from "@/lib/history";
import { classifyScene } from "@/lib/scene";
import { Badge, clearSession, emptySession, loadSession, MAX_VERSIONS, newId, saveSession, ScopeEntry, Session, Version } from "@/lib/session";
import type { AnalysisResult, Answer, Scene } from "@/lib/types";
import Atmosphere from "./Atmosphere";
import EngineNotice from "./EngineNotice";
import { BadgeToast } from "./Badges";
import ThemeWave from "./ThemeWave";
import TopBar, { View } from "./TopBar";
import DecisionQuest, { openDecisions } from "./features/DecisionQuest";
import DeliverableBuilder from "./features/DeliverableBuilder";
import HealthCheck from "./features/HealthCheck";
import History from "./features/History";
import QuestionPack, { emptyPack } from "./features/QuestionPack";
import ScopeGuard from "./features/ScopeGuard";
import Snapshot from "./features/Snapshot";
import AgentsRun, { AgentState, initialAgents } from "./stages/AgentsRun";
import BriefStudio from "./stages/BriefStudio";
import ClarityWorld from "./stages/ClarityWorld";
import IdeaInput from "./stages/IdeaInput";
import Questions from "./stages/Questions";
import RequirementGraph from "./stages/RequirementGraph";
import Thinking from "./stages/Thinking";
import Landing from "./stages/Landing";
import Welcome from "./stages/Welcome";

type Stage = "landing" | "welcome" | "input" | "thinking" | "questions" | "analysing" | "results" | "history";

const fade = {
  initial: { opacity: 0, y: 22, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -16, filter: "blur(8px)" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

const loose = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
/** Has this extra answer (Decision Quest / Scope Guard) already been part of the current analysis? */
const applied = (r: AnalysisResult | null, decision: string, value: string) =>
  !!r?.answers.some((a) => a.question === decision && loose(a.text) === loose(value));

const SCOPE_Q = "Additional requirement accepted into scope";

export default function Experience() {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [stage, setStage] = useState<Stage>("landing");
  const [back, setBack] = useState<Stage>("landing");
  const [clarifyStage, setClarifyStage] = useState<string>("reading");
  const [view, setView] = useState<View>("world");
  const [s, setS] = useState<Session>(() => (typeof window === "undefined" ? emptySession : loadSession()));
  const [agents, setAgents] = useState<AgentState>(initialAgents);
  const [inputError, setInputError] = useState<string | null>(null);
  const [analyseError, setAnalyseError] = useState<string | null>(null);
  const [badgeQueue, setBadgeQueue] = useState<Badge[]>([]);
  const [scopePrefill, setScopePrefill] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  // Persist the session, and keep the project's History entry up to date (debounced).
  useEffect(() => {
    if (!ready) return;
    saveSession(s);
    if (!s.result) return;
    const t = window.setTimeout(() => upsertProject(s), 600);
    return () => window.clearTimeout(t);
  }, [s, ready]);

  const earn = useCallback((b: Badge) => {
    setS((prev) => {
      if (prev.badges.includes(b)) return prev;
      setBadgeQueue((q) => [...q, b]);
      return { ...prev, badges: [...prev.badges, b] };
    });
  }, []);

  const go = (st: Stage) => { setStage(st); window.scrollTo({ top: 0 }); };
  const goView = (v: View) => { setView(v); setStage("results"); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const submitIdea = async () => {
    setInputError(null);
    go("thinking");
    earn("explorer");
    abortRef.current?.abort();
    const ctrl = (abortRef.current = new AbortController());
    setClarifyStage("reading");
    try {
      const res = await clarifyStream(s.request, (st) => setClarifyStage(st), ctrl.signal);
      setS((prev) => ({ ...prev, projectId: null, clarify: res, answers: {}, result: null, brief: null, resolutions: {}, decisionOptions: {}, versions: [], scopeLog: [], pack: null }));
      go("questions");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setInputError(e instanceof ApiError ? e.message : "Something went wrong while reading your idea. Please try again.");
      go("input");
    }
  };

  const runAnalysis = async () => {
    if (!s.clarify) return;
    setAnalyseError(null);
    setAgents(initialAgents());
    go("analysing");
    abortRef.current?.abort();
    const ctrl = (abortRef.current = new AbortController());
    // Unanswered questions are sent with an empty selection; the backend skips them.
    const answers: Answer[] = s.clarify.questions.map((q) => {
      const a = s.answers[q.id];
      return { question_id: q.id, question: q.question, selected: a?.selected ?? [], other_text: a?.other || undefined, note: a?.note || undefined };
    });
    // Decision Quest decisions and accepted Scope Guard additions travel as the user's own explicit answers.
    Object.entries(s.resolutions).slice(0, 20).forEach(([id, r]) =>
      answers.push({ question_id: id, question: r.decision, selected: [r.custom ? "Other" : r.selected], other_text: r.custom }));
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
              const version: Version = { id: `v${Date.now().toString(36)}`, at: Date.now(), label, result: ev.data };
              return { ...prev, projectId: prev.projectId ?? newId(), result: ev.data, brief: buildBrief(ev.data), versions: [...prev.versions, version].slice(-MAX_VERSIONS) };
            });
            earn("detective");
            window.setTimeout(() => { setView("world"); go("results"); }, 1300);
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

  /** Start a New Journey: clears only the active project. Saved projects stay in History. */
  const newBrief = () => {
    abortRef.current?.abort();
    if (s.result) upsertProject(s); // make sure the current project is saved before clearing it
    clearSession();
    setS({ ...emptySession, badges: s.badges });
    setView("world");
    go("landing");
  };

  const resume = () => {
    if (s.result) { setView("world"); go("results"); }
    else if (s.clarify) go("questions");
    else go("input");
  };

  const openHistory = () => { if (stage !== "history") setBack(stage); go("history"); };
  const openProject = (p: Project) => {
    abortRef.current?.abort();
    setS({ ...emptySession, ...p.session, badges: s.badges });
    setView("world");
    go(p.session.result ? "results" : p.session.clarify ? "questions" : "input");
  };
  const restoreVersion = (p: Project, v: Version) => {
    const restored: Version = { id: `v${Date.now().toString(36)}`, at: Date.now(), label: `Restored: ${v.label}`, result: v.result };
    setS({ ...emptySession, ...p.session, badges: s.badges, result: v.result, brief: buildBrief(v.result), versions: [...p.session.versions, restored].slice(-MAX_VERSIONS) });
    setView("world");
    go("results");
  };

  const scene: Scene = s.result?.scene ?? s.clarify?.scene ?? classifyScene(s.request);
  const openCount = s.result ? openDecisions(s.result).length : 0;
  const scopePending = Object.entries(s.resolutions).filter(([k, r]) => k.startsWith("SG-") && !applied(s.result, r.decision, r.custom || r.selected)).length;

  return (
    <MotionConfig reducedMotion="user">
      <Atmosphere />
      <div className="relative z-10 min-h-dvh">
        <TopBar
          showNav={stage === "results" && !!s.result}
          view={view}
          onView={goView}
          onHome={() => go("landing")}
          onHistory={openHistory}
          onNew={newBrief}
          canNew={stage !== "landing" && !!(s.request || s.result || s.clarify)}
          openDecisions={openCount}
          historyActive={stage === "history"}
        />
        {(stage === "welcome" || stage === "input") && <EngineNotice />}
        <main>
          <AnimatePresence mode="wait">
            {stage === "landing" && (
              <motion.div key="landing" {...fade}>
                <Landing onEnter={() => go("welcome")} />
              </motion.div>
            )}
            {stage === "welcome" && (
              <motion.div key="welcome" {...fade}>
                <Welcome onStart={() => go("input")} hasSession={ready && !!(s.result || s.clarify)} onResume={resume} scene={undefined} />
              </motion.div>
            )}
            {stage === "input" && (
              <motion.div key="input" {...fade}>
                <IdeaInput value={s.request} onChange={(v) => setS((p) => ({ ...p, request: v }))} onSubmit={submitIdea} busy={false} error={inputError} />
              </motion.div>
            )}
            {stage === "thinking" && (
              <motion.div key="thinking" {...fade}>
                <Thinking scene={classifyScene(s.request)} stage={clarifyStage} onCancel={() => { abortRef.current?.abort(); go("input"); }} />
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
                  onEditIdea={() => go("input")}
                />
              </motion.div>
            )}
            {stage === "analysing" && (
              <motion.div key="analysing" {...fade}>
                <AgentsRun agents={agents} error={analyseError} onRetry={runAnalysis} onBack={() => go(s.result ? "results" : "questions")}
                  backLabel={s.result ? "Back to the project" : "Back to the questions"} />
              </motion.div>
            )}
            {stage === "history" && (
              <motion.div key="history" {...fade}>
                <History currentId={s.projectId} onOpen={openProject} onRestore={restoreVersion} onClose={() => go(back === "history" ? "landing" : back)} />
              </motion.div>
            )}
            {stage === "results" && s.result && s.brief && (
              <motion.div key={`results-${view}`} {...fade}>
                {view === "world" && <ClarityWorld r={s.result} scene={scene} onOpenBrief={() => goView("brief")} onOpenGraph={() => goView("graph")} onOpenDecisions={() => goView("decisions")} />}
                {view === "brief" && (
                  <BriefStudio
                    result={s.result}
                    doc={s.brief}
                    onChange={(d: BriefDoc) => setS((p) => ({ ...p, brief: d }))}
                    onReanalyse={runAnalysis}
                    onEarn={() => earn("architect")}
                    onCheckScope={(t) => { setScopePrefill(t); goView("scope"); }}
                  />
                )}
                {view === "graph" && <RequirementGraph r={s.result} />}
                {view === "decisions" && (
                  <DecisionQuest
                    r={s.result}
                    request={s.request}
                    resolutions={Object.fromEntries(Object.entries(s.resolutions).filter(([k]) => !k.startsWith("SG-")))}
                    options={s.decisionOptions}
                    onOptions={(o) => setS((p) => ({ ...p, decisionOptions: { ...p.decisionOptions, ...o } }))}
                    onResolve={(k, res) => setS((p) => ({ ...p, resolutions: { ...p.resolutions, [k]: res } }))}
                    onUnresolve={(k) => setS((p) => { const next = { ...p.resolutions }; delete next[k]; return { ...p, resolutions: next }; })}
                    onApply={runAnalysis}
                  />
                )}
                {view === "health" && <HealthCheck r={s.result} doc={s.brief} onGo={goView} />}
                {view === "deliverables" && (
                  <DeliverableBuilder r={s.result} doc={s.brief} request={s.request} onChange={(d) => { setS((p) => ({ ...p, brief: d })); earn("architect"); }} />
                )}
                {view === "scope" && (
                  <ScopeGuard
                    key={scopePrefill}
                    r={s.result}
                    request={s.request}
                    log={s.scopeLog}
                    prefill={scopePrefill}
                    onLog={(log: ScopeEntry[]) => setS((p) => ({ ...p, scopeLog: log }))}
                    onAccept={(e) => setS((p) => ({ ...p, resolutions: { ...p.resolutions, [`SG-${e.key}`]: { decision: SCOPE_Q, selected: "Other", custom: e.text } } }))}
                    onUnaccept={(e) => setS((p) => { const next = { ...p.resolutions }; delete next[`SG-${e.key}`]; return { ...p, resolutions: next }; })}
                    onApply={runAnalysis}
                    pendingApply={scopePending}
                  />
                )}
                {view === "questions" && (
                  <QuestionPack r={s.result} doc={s.brief} log={s.scopeLog} pack={s.pack ?? emptyPack(s.brief.title)} onPack={(pk) => setS((p) => ({ ...p, pack: pk }))} />
                )}
                {view === "snapshot" && <Snapshot r={s.result} doc={s.brief} />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
      <BadgeToast badge={badgeQueue[0] ?? null} onDone={() => undefined} />
      {badgeQueue[0] && <BadgeTimer onElapsed={() => setBadgeQueue((q) => q.slice(1))} key={badgeQueue[0] + badgeQueue.length} />}
      <ThemeWave />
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
