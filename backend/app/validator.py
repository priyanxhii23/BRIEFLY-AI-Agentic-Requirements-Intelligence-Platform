"""Deterministic consolidation and validation - the 'code decides' half of BRIEFLY AI.

Agents propose. This module:
- verifies every quote against the user's text (evidence.verify),
- applies the status gate: only verified quotes from S-/A-units can confirm,
- downgrades unverifiable 'requirements' to Unclear instead of hiding them,
- validates ids used in conflicts, risks, dependencies and questions,
- computes a transparent clarity score and the requirement graph.
"""
from __future__ import annotations

from rapidfuzz import fuzz

from .agents.ambiguity import AmbiguityOutput
from .agents.clarification import FollowUpOutput
from .agents.contradiction import ContradictionOutput
from .agents.extraction import ExtractionOutput
from .agents.risk import RiskOutput
from .evidence import verify
from .models import (
    ClarityScore,
    ConfirmedItem,
    Conflict,
    Dependency,
    Evidence,
    EvidenceUnit,
    FollowUpQuestion,
    GraphEdge,
    GraphNode,
    KBReference,
    MissingItem,
    Risk,
    UnclearItem,
)
from .text import is_undecided


def _similar(a: str, b: str, threshold: int = 88) -> bool:
    return fuzz.token_set_ratio(a.lower(), b.lower()) >= threshold


def gate_requirements(
    extraction: ExtractionOutput, units: dict[str, EvidenceUnit]
) -> tuple[list[ConfirmedItem], list[UnclearItem]]:
    confirmed: list[ConfirmedItem] = []
    downgraded: list[UnclearItem] = []
    n = 0
    for req in extraction.requirements:
        n += 1
        rid = f"R{n}"
        checked = [verify(Evidence(unit_id=q.unit_id, quote=q.quote), units) for q in req.evidence]
        good = [e for e in checked if e.verified]
        if not good:
            downgraded.append(
                UnclearItem(
                    id=rid,
                    statement=req.statement,
                    reason="An agent proposed this as a requirement, but its supporting quote could not be found in "
                    "your request or answers, so it is not treated as confirmed.",
                    evidence=[],
                    downgraded=True,
                )
            )
            continue
        if any(_similar(req.statement, c.statement, 92) for c in confirmed):
            continue  # duplicate of an existing confirmed requirement
        source = "answer" if any(units[e.unit_id].kind == "answer" for e in good) else "request"
        confirmed.append(ConfirmedItem(id=rid, category=req.category, statement=req.statement, evidence=good, source=source))
    return confirmed, downgraded


def build_unclear(amb: AmbiguityOutput, units: dict[str, EvidenceUnit], existing: list[UnclearItem]) -> list[UnclearItem]:
    items = list(existing)
    for i, u in enumerate(amb.unclear, 1):
        if any(_similar(u.statement, x.statement) for x in items):
            continue
        ev = verify(Evidence(unit_id=u.unit_id, quote=u.quote), units)
        items.append(UnclearItem(id=f"U{i}", statement=u.statement, reason=u.reason, evidence=[ev] if ev.verified else []))
    return items


def build_missing(
    amb: AmbiguityOutput, answers: list[EvidenceUnit], kb_ids: set[str], confirmed: list[ConfirmedItem]
) -> list[MissingItem]:
    items: list[MissingItem] = []
    for a in answers:
        if is_undecided(a):
            items.append(
                MissingItem(
                    id=f"M{len(items) + 1}",
                    decision=a.question or "Open decision",
                    what_is_missing=("You skipped this question, so this decision is still open." if a.skipped
                                     else "You answered \"Not decided yet\", so this decision is still open."),
                    why_it_matters="Work that depends on this decision cannot be planned with confidence.",
                    source="answer_undecided",
                )
            )
    for m in amb.missing:
        if any(_similar(m.decision, x.decision) for x in items):
            continue
        if any(_similar(m.decision, c.statement, 92) for c in confirmed):
            continue  # already confirmed by the user, so not missing
        ref = m.kb_reference if m.kb_reference in kb_ids else None
        items.append(
            MissingItem(
                id=f"M{len(items) + 1}",
                decision=m.decision,
                what_is_missing=m.what_is_missing,
                why_it_matters=m.why_it_matters,
                source="knowledge_base" if ref else "agent",
                kb_reference=ref,
            )
        )
    return items


def build_conflicts(out: ContradictionOutput, units: dict[str, EvidenceUnit]) -> list[Conflict]:
    conflicts: list[Conflict] = []
    for c in out.conflicts:
        a = verify(Evidence(unit_id=c.a_unit_id, quote=c.a_quote), units)
        b = verify(Evidence(unit_id=c.b_unit_id, quote=c.b_quote), units)
        if not (a.verified and b.verified) or a.quote == b.quote:
            continue  # a conflict must quote two real, different statements
        resolved = c.resolved_by if c.resolved_by in units and units[c.resolved_by].kind == "answer" else None
        if resolved and is_undecided(units[resolved]):
            resolved = None
        conflicts.append(
            Conflict(id=f"C{len(conflicts) + 1}", summary=c.summary, statement_a=a, statement_b=b,
                     explanation=c.explanation, resolved_by=resolved)
        )
    return conflicts


def build_risks_and_dependencies(out: RiskOutput, known_ids: set[str]) -> tuple[list[Risk], list[Dependency]]:
    risks = [
        Risk(id=f"K{i}", title=r.title, description=r.description, impact=r.impact, severity=r.severity,
             related_ids=[x for x in r.related_ids if x in known_ids])
        for i, r in enumerate(out.risks, 1)
    ]
    deps: list[Dependency] = []
    seen: set[tuple[str, str]] = set()
    for d in out.dependencies:
        key = (d.from_id, d.to_id)
        if d.from_id not in known_ids or d.to_id not in known_ids or d.from_id == d.to_id or key in seen:
            continue
        seen.add(key)
        deps.append(Dependency(id=f"D{len(deps) + 1}", from_id=d.from_id, to_id=d.to_id, relation=d.relation,
                               explanation=d.explanation))
    return risks, deps


def build_followups(out: FollowUpOutput, known_ids: set[str]) -> list[FollowUpQuestion]:
    order = {"P1": 0, "P2": 1, "P3": 2}
    qs = [
        FollowUpQuestion(id=f"F{i}", question=q.question, why=q.why, priority=q.priority,
                         resolves=[x for x in q.resolves if x in known_ids])
        for i, q in enumerate(out.follow_up_questions, 1)
    ]
    return sorted(qs, key=lambda q: order[q.priority])


def clarity_score(confirmed: int, unclear: int, missing: int, open_conflicts: int) -> ClarityScore:
    total = confirmed + unclear + missing + open_conflicts
    score = round(100 * confirmed / total) if total else 0
    return ClarityScore(
        score=score,
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        open_conflicts=open_conflicts,
        explanation=(
            f"{confirmed} of {total} identified decisions are explicitly confirmed by your own words "
            f"({unclear} unclear, {missing} missing, {open_conflicts} unresolved conflicts). "
            "A high score means fewer open points were found, not that nothing else could be missing."
        ),
    )


def build_graph(
    objective: str,
    confirmed: list[ConfirmedItem],
    unclear: list[UnclearItem],
    missing: list[MissingItem],
    conflicts: list[Conflict],
    risks: list[Risk],
    deps: list[Dependency],
) -> tuple[list[GraphNode], list[GraphEdge]]:
    nodes = [GraphNode(id="OBJ", kind="objective", label="Objective", detail=objective)]
    edges: list[GraphEdge] = []
    for c in confirmed:
        nodes.append(GraphNode(id=c.id, kind="confirmed", label=c.statement, detail=f"{c.category} · confirmed", evidence=c.evidence))
        edges.append(GraphEdge(id=f"e-OBJ-{c.id}", source="OBJ", target=c.id, relation="part of", kind="structure"))
    for u in unclear:
        nodes.append(GraphNode(id=u.id, kind="unclear", label=u.statement, detail=u.reason, evidence=u.evidence))
        edges.append(GraphEdge(id=f"e-OBJ-{u.id}", source="OBJ", target=u.id, relation="part of", kind="structure"))
    for m in missing:
        nodes.append(GraphNode(id=m.id, kind="missing", label=m.decision, detail=m.what_is_missing))
    for c in conflicts:
        nodes.append(GraphNode(id=c.id, kind="conflict", label=c.summary, detail=c.explanation,
                               evidence=[c.statement_a, c.statement_b]))
        for item in [*confirmed, *unclear]:
            units = {e.unit_id for e in item.evidence}
            quotes = " ".join(e.quote.lower() for e in item.evidence)
            if (c.statement_a.unit_id in units and c.statement_a.quote.lower()[:20] in quotes) or (
                c.statement_b.unit_id in units and c.statement_b.quote.lower()[:20] in quotes
            ):
                edges.append(GraphEdge(id=f"e-{c.id}-{item.id}", source=c.id, target=item.id, relation="conflicts with", kind="conflict"))
        if not any(e.source == c.id for e in edges):
            edges.append(GraphEdge(id=f"e-OBJ-{c.id}", source="OBJ", target=c.id, relation="conflict in", kind="conflict"))
    ids = {n.id for n in nodes}
    for d in deps:
        edges.append(GraphEdge(id=f"e-{d.id}", source=d.from_id, target=d.to_id, relation=d.relation, kind="dependency"))
    for r in risks:
        nodes.append(GraphNode(id=r.id, kind="risk", label=r.title, detail=f"{r.severity} risk · {r.impact}"))
        for rel in r.related_ids:
            if rel in ids:
                edges.append(GraphEdge(id=f"e-{r.id}-{rel}", source=r.id, target=rel, relation="threatens", kind="risk"))
    # Missing decisions with no dependency edge still hang off the objective, so nothing floats.
    linked = {e.source for e in edges} | {e.target for e in edges}
    for m in missing:
        if m.id not in linked:
            edges.append(GraphEdge(id=f"e-OBJ-{m.id}", source="OBJ", target=m.id, relation="open decision", kind="structure"))
    return nodes, edges


def kb_ids(refs: list[KBReference]) -> set[str]:
    return {r.id for r in refs}
