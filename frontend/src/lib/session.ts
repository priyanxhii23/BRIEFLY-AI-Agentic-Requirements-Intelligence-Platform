import type { BriefDoc } from "./brief";
import type { AnalysisResult, ClarifyResponse } from "./types";

export type Badge = "explorer" | "seeker" | "detective" | "architect";

export type Session = {
  request: string;
  clarify: ClarifyResponse | null;
  answers: Record<string, { selected: string; other?: string }>;
  result: AnalysisResult | null;
  brief: BriefDoc | null;
  badges: Badge[];
};

export const emptySession: Session = { request: "", clarify: null, answers: {}, result: null, brief: null, badges: [] };
const KEY = "briefly-session-v1";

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
    /* storage full or blocked: the session simply won't survive a reload */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
