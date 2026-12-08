import type { AnalysisResult } from "./types";

/** Compares two analyses of the same project. Items are matched by wording, since ids are reassigned on every run. */
export type Cat = "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies" | "deliverables";
export const CAT_LABEL: Record<Cat, string> = {
  confirmed: "Confirmed requirements", unclear: "Unclear requirements", missing: "Missing decisions", conflicts: "Contradictions",
  risks: "Technical risks", dependencies: "Dependencies", deliverables: "Deliverables",
};
type Entry = { id: string; text: string; detail: string };
export type Diff = { added: Entry[]; removed: Entry[]; changed: { before: Entry; after: Entry }[]; same: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function similar(a: string, b: string) {
  const A = new Set(norm(a).split(" ").filter((w) => w.length > 2)), B = new Set(norm(b).split(" ").filter((w) => w.length > 2));
  if (!A.size || !B.size) return norm(a) === norm(b) ? 1 : 0;
  let n = 0;
  A.forEach((w) => { if (B.has(w)) n++; });
  return n / Math.max(A.size, B.size);
}
function entries(r: AnalysisResult, c: Cat): Entry[] {
  const label = (id: string) => r.confirmed.find((x) => x.id === id)?.statement ?? r.unclear.find((x) => x.id === id)?.statement ?? r.missing.find((x) => x.id === id)?.decision ?? id;
  switch (c) {
    case "confirmed": return r.confirmed.map((x) => ({ id: x.id, text: x.statement, detail: x.category }));
    case "unclear": return r.unclear.map((x) => ({ id: x.id, text: x.statement, detail: x.reason }));
    case "missing": return r.missing.map((x) => ({ id: x.id, text: x.decision, detail: x.what_is_missing }));
    case "conflicts": return r.conflicts.map((x) => ({ id: x.id, text: x.summary, detail: x.resolved_by ? `settled by ${x.resolved_by}` : "open" }));
    case "risks": return r.risks.map((x) => ({ id: x.id, text: x.title, detail: `${x.severity} severity` }));
    case "dependencies": return r.dependencies.map((x) => ({ id: x.id, text: `${label(x.from_id)} ${x.relation} ${label(x.to_id)}`, detail: x.explanation }));
    case "deliverables": return r.deliverables.map((d, i) => ({ id: `D${i + 1}`, text: d, detail: "" }));
  }
}
function diff(a: Entry[], b: Entry[]): Diff {
  const used = new Set<number>();
  const out: Diff = { added: [], removed: [], changed: [], same: 0 };
  a.forEach((x) => {
    let best = -1, score = 0;
    b.forEach((y, j) => { if (!used.has(j)) { const s = similar(x.text, y.text); if (s > score) { score = s; best = j; } } });
    if (best >= 0 && score >= 0.5) {
      used.add(best);
      const y = b[best];
      if (norm(x.text) === norm(y.text) && norm(x.detail) === norm(y.detail)) out.same++;
      else out.changed.push({ before: x, after: y });
    } else out.removed.push(x);
  });
  b.forEach((y, j) => { if (!used.has(j)) out.added.push(y); });
  return out;
}

export function compare(A: AnalysisResult, B: AnalysisResult) {
  const cats = Object.keys(CAT_LABEL) as Cat[];
  const diffs = Object.fromEntries(cats.map((c) => [c, diff(entries(A, c), entries(B, c))])) as Record<Cat, Diff>;
  const touched = cats.filter((c) => diffs[c].added.length + diffs[c].removed.length + diffs[c].changed.length > 0);
  const answersAdded = B.answers.filter((x) => !A.answers.some((y) => y.question === x.question && y.text === x.text));
  return { diffs, touched, delta: B.clarity.score - A.clarity.score, requestChanged: norm(A.request) !== norm(B.request), answersAdded };
}
