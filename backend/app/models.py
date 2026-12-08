"""API and analysis data models.

The central rule lives here and in `pipeline/validator.py`:
NO EVIDENCE, NO CONFIRMATION - a requirement is only `confirmed` when it carries
at least one quote that code has verified against the user's request (S-units)
or the user's explicit answers (A-units).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

# ---------------------------------------------------------------- evidence units


class EvidenceUnit(BaseModel):
    """A piece of user-provided text that findings may quote.

    S1..Sn are sentences of the original request; A1..A5 are the user's answers
    to the five clarification questions.
    """

    id: str
    kind: Literal["request", "answer"]
    text: str
    start: Optional[int] = None  # character offsets for request sentences
    end: Optional[int] = None
    question: Optional[str] = None  # for answers: the question that was asked
    undecided: bool = False  # for answers: the person chose "Not decided yet"
    skipped: bool = False  # for answers: the question was left unanswered


class Evidence(BaseModel):
    unit_id: str
    quote: str
    verified: bool = False
    match: Literal["exact", "normalized", "fuzzy", "none"] = "none"


# ---------------------------------------------------------------- MCQ stage


class MCQ(BaseModel):
    id: str
    question: str
    why: str
    options: list[str]
    allow_other: bool = True
    multi_select: bool = False  # several options can be chosen together
    addresses: str = ""  # which ambiguity / missing decision it resolves


class PreliminaryAnalysis(BaseModel):
    objective: str
    project_type: str
    explicit_requirements: list[str]
    vague_expressions: list[str]
    missing_decisions: list[str]
    possible_contradictions: list[str]
    needs_clarification: list[str]


class ClarifyRequest(BaseModel):
    request: str = Field(min_length=1)


class ClarifyResponse(BaseModel):
    preliminary: PreliminaryAnalysis
    questions: list[MCQ]
    sentences: list[EvidenceUnit]
    knowledge_used: list["KBReference"] = []
    scene: str = "general"


class DecisionItem(BaseModel):
    id: str
    decision: str
    detail: str = ""


class DecisionOptionsRequest(BaseModel):
    request: str = Field(min_length=1)
    items: list[DecisionItem]


class DecisionOptionsResponse(BaseModel):
    options: dict[str, list[str]]


class ScopeItemIn(BaseModel):
    id: str
    text: str
    status: str = "confirmed"


class ScopeCheckRequest(BaseModel):
    request: str = Field(min_length=1)
    scope: list[ScopeItemIn] = []
    addition: str = Field(min_length=3, max_length=300)


class ScopeCheckResponse(BaseModel):
    verdict: Literal["already_covered", "related", "new", "scope_expanding"]
    related_ids: list[str]
    impact: str
    reason: str


class RequirementIn(BaseModel):
    id: str
    statement: str


class DeliverablesRequest(BaseModel):
    request: str = Field(min_length=1)
    requirements: list[RequirementIn]


class DeliverableItem(BaseModel):
    title: str
    phase: Literal["Plan", "Design", "Build", "Test", "Launch"]
    priority: Literal["High", "Medium", "Low"]
    requirement_ids: list[str]


class DeliverablesResponse(BaseModel):
    deliverables: list[DeliverableItem]


class Answer(BaseModel):
    """One answer. `selected` may hold several options (multi-select questions); an empty
    selection with no custom text means the question was left unanswered."""

    question_id: str
    question: str
    selected: list[str] = []
    other_text: Optional[str] = Field(default=None, max_length=300)
    note: Optional[str] = Field(default=None, max_length=300)  # optional extra context in the person's words

    @field_validator("selected", mode="before")
    @classmethod
    def _as_list(cls, v):
        if v is None:
            return []
        if isinstance(v, str):
            return [v] if v.strip() else []
        return [str(x) for x in v if str(x).strip()][:8]


class AnalyzeRequest(BaseModel):
    request: str = Field(min_length=1)
    answers: list[Answer] = []
    preliminary: Optional[PreliminaryAnalysis] = None


# ---------------------------------------------------------------- findings

Category = Literal[
    "objective", "deliverable", "feature", "constraint", "date", "responsibility", "budget", "audience", "other"
]


class ConfirmedItem(BaseModel):
    id: str
    category: str
    statement: str
    evidence: list[Evidence]
    source: Literal["request", "answer"]


class UnclearItem(BaseModel):
    id: str
    statement: str
    reason: str
    evidence: list[Evidence] = []
    downgraded: bool = False  # true when a 'confirmed' candidate failed evidence checks


class MissingItem(BaseModel):
    id: str
    decision: str
    what_is_missing: str
    why_it_matters: str
    source: Literal["agent", "answer_undecided", "knowledge_base"] = "agent"
    kb_reference: Optional[str] = None


class Conflict(BaseModel):
    id: str
    summary: str
    statement_a: Evidence
    statement_b: Evidence
    explanation: str
    resolved_by: Optional[str] = None  # answer id that settles it, if any


class Risk(BaseModel):
    id: str
    title: str
    description: str
    impact: str
    severity: Literal["low", "medium", "high"]
    related_ids: list[str] = []


class Dependency(BaseModel):
    id: str
    from_id: str
    to_id: str
    relation: str
    explanation: str


class FollowUpQuestion(BaseModel):
    id: str
    question: str
    why: str
    priority: Literal["P1", "P2", "P3"]
    resolves: list[str] = []


class KBReference(BaseModel):
    id: str
    domain: str
    category: str
    text: str
    score: float


class ClarityScore(BaseModel):
    score: int
    confirmed: int
    unclear: int
    missing: int
    open_conflicts: int
    explanation: str


class GraphNode(BaseModel):
    id: str
    kind: Literal["objective", "confirmed", "unclear", "missing", "conflict", "risk"]
    label: str
    detail: str
    evidence: list[Evidence] = []


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relation: str
    kind: Literal["structure", "dependency", "conflict", "risk"]


class AgentTrace(BaseModel):
    agent: str
    status: Literal["done", "failed", "skipped"]
    summary: str
    duration_ms: int


class AnalysisResult(BaseModel):
    project_title: str
    overview: str
    objective: str
    project_type: str
    request: str
    sentences: list[EvidenceUnit]
    answers: list[EvidenceUnit]
    confirmed: list[ConfirmedItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    conflicts: list[Conflict]
    risks: list[Risk]
    dependencies: list[Dependency]
    follow_up_questions: list[FollowUpQuestion]
    deliverables: list[str]
    next_steps: list[str]
    knowledge_used: list[KBReference]
    clarity: ClarityScore
    graph_nodes: list[GraphNode]
    graph_edges: list[GraphEdge]
    trace: list[AgentTrace]
    model: str
    scene: str = "general"


ClarifyResponse.model_rebuild()
