import type { AnalysisResult, Evidence } from "./types";

/** Where a line of the brief comes from. Only "user" lines are confirmed by the user's own words. */
export type Provenance = "user" | "ai" | "kb";

export type BriefItem = {
  key: string;
  ref?: string; // analysis id, e.g. R2, M1
  text: string;
  note?: string;
  provenance: Provenance;
  evidence?: Evidence[];
  done?: boolean;
  priority?: string;
  phase?: string; // Deliverable Builder: Plan, Design, Build, Test, Launch
  reqs?: string[]; // Deliverable Builder: confirmed requirement ids this delivers
};

export type SectionKey =
  | "confirmed" | "unclear" | "missing" | "conflicts" | "risks" | "dependencies" | "deliverables" | "questions" | "nextSteps";

export type BriefDoc = {
  title: string;
  overview: string;
  sections: Record<SectionKey, BriefItem[]>;
  edited: Partial<Record<SectionKey | "overview" | "title", boolean>>;
};

export const SECTION_META: Record<SectionKey, { title: string; blurb: string }> = {
  confirmed: { title: "Confirmed requirements", blurb: "Stated in your request or answers, each with a verified quote." },
  unclear: { title: "Unclear requirements", blurb: "Mentioned, but too vague or tentative to build from yet." },
  missing: { title: "Missing decisions", blurb: "Needed for the project, but not decided anywhere yet." },
  conflicts: { title: "Contradictions", blurb: "Statements that cannot both be true as written." },
  risks: { title: "Technical risks", blurb: "What could go wrong, and why it matters." },
  dependencies: { title: "Dependencies", blurb: "Items that have to wait for another decision or requirement." },
  deliverables: { title: "Deliverables checklist", blurb: "Tick items off as they are agreed or delivered." },
  questions: { title: "Questions to send", blurb: "Prioritised follow-ups for your client or stakeholders." },
  nextSteps: { title: "Suggested next steps", blurb: "AI suggestions to move the project forward." },
};

let counter = 0;
export const newKey = () => `k${Date.now().toString(36)}${(counter++).toString(36)}`;

export function buildBrief(r: AnalysisResult): BriefDoc {
  const label = (id: string) => {
    const all = [
      ...r.confirmed.map((c) => [c.id, c.statement]),
      ...r.unclear.map((u) => [u.id, u.statement]),
      ...r.missing.map((m) => [m.id, m.decision]),
    ];
    return all.find(([i]) => i === id)?.[1] ?? id;
  };
  const tbc = r.missing.map((m) => ({
    key: `del-${m.id}`, ref: m.id, text: `${m.decision} (to be confirmed)`, provenance: (m.source === "knowledge_base" ? "kb" : "ai") as Provenance, done: false,
  }));
  return {
    title: r.project_title,
    overview: r.overview,
    edited: {},
    sections: {
      confirmed: r.confirmed.map((c) => ({ key: c.id, ref: c.id, text: c.statement, note: c.category, provenance: "user", evidence: c.evidence })),
      unclear: r.unclear.map((u) => ({ key: u.id, ref: u.id, text: u.statement, note: u.reason, provenance: "ai", evidence: u.evidence })),
      missing: r.missing.map((m) => ({
        key: m.id, ref: m.id, text: m.decision, note: `${m.what_is_missing} ${m.why_it_matters}`.trim(),
        provenance: m.source === "knowledge_base" ? "kb" : m.source === "answer_undecided" ? "user" : "ai",
      })),
      conflicts: r.conflicts.map((c) => ({
        key: c.id, ref: c.id, text: c.summary,
        note: `${c.explanation}${c.resolved_by ? ` Settled by your answer ${c.resolved_by}.` : ""}`,
        provenance: "ai", evidence: [c.statement_a, c.statement_b],
      })),
      risks: r.risks.map((k) => ({ key: k.id, ref: k.id, text: k.title, note: `${k.impact} (${k.severity} severity)`, provenance: "ai" })),
      dependencies: r.dependencies.map((d) => ({
        key: d.id, ref: d.id, text: `${label(d.from_id)} ${d.relation} ${label(d.to_id)}`, note: d.explanation, provenance: "ai",
      })),
      deliverables: [
        ...r.deliverables.map((d, i) => ({ key: `del-${i}`, text: d, provenance: "user" as Provenance, done: false })),
        ...tbc,
      ],
      questions: r.follow_up_questions.map((q) => ({ key: q.id, ref: q.id, text: q.question, note: q.why, provenance: "ai", priority: q.priority })),
      nextSteps: r.next_steps.map((s, i) => ({ key: `ns-${i}`, text: s, provenance: "ai" })),
    },
  };
}

const PROV_LABEL: Record<Provenance, string> = { user: "your words", ai: "AI suggestion", kb: "knowledge base suggestion" };

function itemToMd(section: SectionKey, it: BriefItem): string {
  const box = section === "deliverables" ? (it.done ? "[x] " : "[ ] ") : "";
  const pri = it.priority ? `**${it.priority}** ` : "";
  const quotes = (it.evidence ?? []).filter((e) => e.verified).map((e) => `"${e.quote}" (${e.unit_id})`).join("; ");
  let line = `- ${box}${pri}${it.text}`;
  if (it.note && section !== "deliverables") line += ` - ${it.note}`;
  if (quotes) line += `\n  - Evidence: ${quotes}`;
  if (section !== "confirmed" && section !== "deliverables") line += ` _(${PROV_LABEL[it.provenance]})_`;
  return line;
}

export function sectionToMarkdown(doc: BriefDoc, key: SectionKey): string {
  const items = doc.sections[key];
  const body = items.length ? items.map((i) => itemToMd(key, i)).join("\n") : "_None identified._";
  return `## ${SECTION_META[key].title}\n${body}`;
}

export function briefToMarkdown(doc: BriefDoc, r: AnalysisResult): string {
  const answers = r.answers.map((a) => `- ${a.question}\n  - **${a.text}** (${a.id})`).join("\n");
  const order: SectionKey[] = ["confirmed", "unclear", "missing", "conflicts", "risks", "dependencies", "deliverables", "questions", "nextSteps"];
  return [
    `# ${doc.title}`,
    `_Generated with BRIEFLY AI. Clarity score ${r.clarity.score}: ${r.clarity.explanation}_`,
    `## Project overview\n${doc.overview}`,
    `## Original request\n${r.request.split("\n").map((l) => `> ${l}`).join("\n")}`,
    answers ? `## Your answers\n${answers}` : "",
    ...order.map((k) => sectionToMarkdown(doc, k)),
  ].filter(Boolean).join("\n\n");
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}
