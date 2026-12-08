import type { Session } from "./session";

/**
 * History: every analysed project, kept in this browser (localStorage).
 * A project stores its whole session (request, answers, brief edits, decisions) and up to
 * five analysis versions, so it can be reopened or rolled back later.
 */
export type Project = { id: string; title: string; updatedAt: number; createdAt: number; score: number; scene: string; session: Session };

const KEY = "briefly-history-v1";
const MAX_PROJECTS = 12;

export function listProjects(): Project[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Project[]) : [];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function write(list: Project[]) {
  let items = list.slice(0, MAX_PROJECTS);
  for (let i = 0; i < 4; i++) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return true;
    } catch {
      // Over quota: drop the oldest project (or old versions) and retry.
      if (items.length > 1) items = items.slice(0, -1);
      else items = items.map((p) => ({ ...p, session: { ...p.session, versions: p.session.versions.slice(-1) } }));
    }
  }
  return false;
}

export function upsertProject(s: Session) {
  if (!s.projectId || !s.result) return;
  const list = listProjects();
  const prev = list.find((p) => p.id === s.projectId);
  const entry: Project = {
    id: s.projectId,
    title: s.brief?.title || s.result.project_title,
    createdAt: prev?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
    score: s.result.clarity.score,
    scene: s.result.scene ?? "general",
    session: s,
  };
  write([entry, ...list.filter((p) => p.id !== s.projectId)]);
}

export function removeProject(id: string) {
  write(listProjects().filter((p) => p.id !== id));
}
