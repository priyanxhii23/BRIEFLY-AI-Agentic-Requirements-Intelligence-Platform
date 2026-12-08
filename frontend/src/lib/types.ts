// Mirrors backend/app/models.py
export type Scene = "restaurant" | "campus" | "event" | "supply" | "marketing" | "product" | "software" | "travel" | "healthcare" | "retail" | "general";
export type EvidenceUnit = { id: string; kind: "request" | "answer"; text: string; start?: number | null; end?: number | null; question?: string | null };
export type Evidence = { unit_id: string; quote: string; verified: boolean; match: string };
export type MCQ = { id: string; question: string; why: string; options: string[]; allow_other: boolean; multi_select?: boolean; addresses: string };
export type Preliminary = {
  objective: string; project_type: string; explicit_requirements: string[]; vague_expressions: string[];
  missing_decisions: string[]; possible_contradictions: string[]; needs_clarification: string[];
};
export type KBReference = { id: string; domain: string; category: string; text: string; score: number };
export type ClarifyResponse = { preliminary: Preliminary; questions: MCQ[]; sentences: EvidenceUnit[]; knowledge_used: KBReference[]; scene?: Scene };
export type Answer = { question_id: string; question: string; selected: string[]; other_text?: string; note?: string };

export type ConfirmedItem = { id: string; category: string; statement: string; evidence: Evidence[]; source: "request" | "answer" };
export type UnclearItem = { id: string; statement: string; reason: string; evidence: Evidence[]; downgraded: boolean };
export type MissingItem = { id: string; decision: string; what_is_missing: string; why_it_matters: string; source: "agent" | "answer_undecided" | "knowledge_base"; kb_reference?: string | null };
export type Conflict = { id: string; summary: string; statement_a: Evidence; statement_b: Evidence; explanation: string; resolved_by?: string | null };
export type Risk = { id: string; title: string; description: string; impact: string; severity: "low" | "medium" | "high"; related_ids: string[] };
export type Dependency = { id: string; from_id: string; to_id: string; relation: string; explanation: string };
export type FollowUp = { id: string; question: string; why: string; priority: "P1" | "P2" | "P3"; resolves: string[] };
export type Clarity = { score: number; confirmed: number; unclear: number; missing: number; open_conflicts: number; explanation: string };
export type GraphNode = { id: string; kind: "objective" | "confirmed" | "unclear" | "missing" | "conflict" | "risk"; label: string; detail: string; evidence: Evidence[] };
export type GraphEdge = { id: string; source: string; target: string; relation: string; kind: "structure" | "dependency" | "conflict" | "risk" };
export type AgentTrace = { agent: string; status: "done" | "failed" | "skipped"; summary: string; duration_ms: number };

export type AnalysisResult = {
  project_title: string; overview: string; objective: string; project_type: string; request: string;
  sentences: EvidenceUnit[]; answers: EvidenceUnit[];
  confirmed: ConfirmedItem[]; unclear: UnclearItem[]; missing: MissingItem[]; conflicts: Conflict[];
  risks: Risk[]; dependencies: Dependency[]; follow_up_questions: FollowUp[];
  deliverables: string[]; next_steps: string[]; knowledge_used: KBReference[]; clarity: Clarity;
  graph_nodes: GraphNode[]; graph_edges: GraphEdge[]; trace: AgentTrace[]; model: string; scene?: Scene;
};

export type AgentKey = "rag" | "intent" | "extraction" | "ambiguity" | "contradiction" | "risk" | "clarification" | "validator";
export type AgentStatus = "waiting" | "running" | "done" | "failed" | "skipped";
export type AgentEvent = { type: "agent"; agent: AgentKey; name: string; status: AgentStatus; summary: string; duration_ms?: number };
export type StreamEvent = AgentEvent | { type: "result"; data: AnalysisResult } | { type: "error"; message: string };
