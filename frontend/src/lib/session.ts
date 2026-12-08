import type { BriefDoc } from "./brief";
import type { AnalysisResult, ClarifyResponse } from "./types";

export type Badge = "explorer" | "seeker" | "detective" | "architect";

/** A decision resolved in Decision Quest. Sent to the analysis as an extra explicit answer. */
export type Resolution = { decision: string; selected: string; custom?: string };

/** One saved analysis, used by Change Detective. */
export type Version = { id: string; at: number; label: string; result: AnalysisResult };

/** Scope Radar: the user's own placement of each item. */
export type ScopeZone = "in" | "out" | "unclear" | "later";
export type ScopeItem = { key: string; text: string; zone: ScopeZone; ref?: string; origin: "analysis" | "user" };

export type Session = {
  request: string;
  clarify: ClarifyResponse | null;
  answers: Record<string, { selected: string; other?: string }>;
  result: AnalysisResult | null;
  brief: BriefDoc | null;
  badges: Badge[];
  resolutions: Record<string, Resolution>;
  decisionOptions: Record<string, string[]>;
  versions: Version[];
  scope: ScopeItem[] | null;
};

export const emptySession: Session = {
  request: "", clarify: null, answers: {}, result: null, brief: null, badges: [],
  resolutions: {}, decisionOptions: {}, versions: [], scope: null,
};
const KEY = "briefly-session-v1";
export const MAX_VERSIONS = 6;

export function loadSession(): Session {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...emptySession, ...JSON.parse(raw) } : emptySession;
  } catch {
    return emptySession;
  }
}

export function saveSession(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full: drop the oldest saved versions and try once more.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...s, versions: s.versions.slice(-2) }));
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
