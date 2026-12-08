import type { BriefDoc } from "./brief";
import type { AnalysisResult, ClarifyResponse } from "./types";

/** An answer in progress: several options may be selected (multi-select questions). */
export type AnswerDraft = { selected: string[]; other?: string; note?: string };

export type Badge = "explorer" | "seeker" | "detective" | "architect";

/** A decision resolved in Decision Quest, or an addition accepted in Scope Guard.
 *  Sent with the next analysis as one of the user's own explicit answers. */
export type Resolution = { decision: string; selected: string; custom?: string };

/** One saved analysis of a project (History). */
export type Version = { id: string; at: number; label: string; result: AnalysisResult };

/** A Scope Guard check and what the user decided about it. */
export type ScopeEntry = {
  key: string; text: string; at: number;
  verdict: "already_covered" | "related" | "new" | "scope_expanding";
  impact: string; reason: string; related_ids: string[];
  status: "pending" | "accepted" | "rejected";
};

/** Client Question Pack edits. */
export type QuestionPack = { intro: string; excluded: string[]; edits: Record<string, string> };

export type Session = {
  projectId: string | null;
  request: string;
  clarify: ClarifyResponse | null;
  answers: Record<string, AnswerDraft>;
  result: AnalysisResult | null;
  brief: BriefDoc | null;
  badges: Badge[];
  resolutions: Record<string, Resolution>;
  decisionOptions: Record<string, string[]>;
  versions: Version[];
  scopeLog: ScopeEntry[];
  pack: QuestionPack | null;
};

export const emptySession: Session = {
  projectId: null, request: "", clarify: null, answers: {}, result: null, brief: null, badges: [],
  resolutions: {}, decisionOptions: {}, versions: [], scopeLog: [], pack: null,
};
const KEY = "briefly-session-v1";
export const MAX_VERSIONS = 5;

export function loadSession(): Session {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySession;
    const s = { ...emptySession, ...JSON.parse(raw) } as Session;
    // Older saves stored a single selected option as a string.
    for (const k of Object.keys(s.answers)) {
      const a = s.answers[k] as unknown as { selected: string | string[] };
      if (typeof a.selected === "string") s.answers[k] = { ...s.answers[k], selected: [a.selected] };
    }
    return s;
  } catch {
    return emptySession;
  }
}

export function saveSession(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full: keep the latest version only and try once more.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...s, versions: s.versions.slice(-1) }));
    } catch {
      /* blocked: the session simply won't survive a reload */
    }
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

export const newId = () => `p${Date.now().toString(36)}${Math.floor(performance.now() % 1e6).toString(36)}`;
