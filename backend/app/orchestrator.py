"""Central orchestrator for the six-agent analysis council.

Stages (each event below is emitted when the work really starts or finishes):
  0  RAG retrieval + coverage check            (deterministic)
  1  Intent Agent
  2  Requirement Extraction + Ambiguity        (parallel)
  3  Contradiction + Technical Risk            (parallel, need stage-2 ids)
  4  Clarification Agent                       (follow-ups for what is still open)
  5  Validator / consolidation                 (deterministic code)
"""
from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncIterator, Awaitable
from typing import Any, TypeVar

from . import validator as V
from .agents import ambiguity, clarification, contradiction, extraction, intent, preliminary, risk
from .agents.ambiguity import AmbiguityOutput
from .agents.base import AgentContext
from .agents.clarification import FollowUpOutput
from .config import settings
from .llm import LLM, LLMError, LLMNotConfigured
from .models import (
    AgentTrace,
    AnalysisResult,
    AnalyzeRequest,
    ClarifyResponse,
    EvidenceUnit,
)
from .rag.knowledge import KnowledgeBase
from .scene import classify as classify_scene
from .text import answer_units, segment_request

T = TypeVar("T")

AGENTS = {
    "rag": "Knowledge Retrieval",
    "intent": intent.NAME,
    "extraction": extraction.NAME,
    "ambiguity": ambiguity.NAME,
    "contradiction": contradiction.NAME,
    "risk": risk.NAME,
    "clarification": clarification.NAME,
    "validator": "Evidence Validator",
}


def _event(kind: str, **data: Any) -> dict[str, Any]:
    return {"type": kind, **data}


async def clarify_stream(request: str, llm: LLM, kb: KnowledgeBase) -> AsyncIterator[dict[str, Any]]:
    """Same work as `clarify`, announcing each real stage as it starts so the interface can say what is happening."""
    sentences = segment_request(request)
    ctx = AgentContext(request=request, sentences=sentences)
    yield _event("stage", stage="reading", label="Getting to know your idea")
    prelim = await preliminary.run(ctx, llm)
    yield _event("stage", stage="retrieving", label="Finding the details that matter")
    await asyncio.to_thread(kb.ensure_ready)
    ctx.knowledge = await asyncio.to_thread(kb.retrieve, f"{prelim.project_type}. {prelim.objective}. {request}", 8)
    yield _event("stage", stage="questions", label="Preparing questions that make your brief stronger",
                 scene=classify_scene(prelim.project_type, request))
    questions = await clarification.generate_mcqs(ctx, llm, prelim)
    yield _event("result", data=ClarifyResponse(preliminary=prelim, questions=questions, sentences=sentences,
                                                knowledge_used=ctx.knowledge, scene=classify_scene(prelim.project_type, request)).model_dump())


async def clarify(request: str, llm: LLM, kb: KnowledgeBase) -> ClarifyResponse:
    """Stages 3-4 of the product: preliminary analysis, then five personalised MCQs."""
    sentences = segment_request(request)
    ctx = AgentContext(request=request, sentences=sentences)
    prelim = await preliminary.run(ctx, llm)
    await asyncio.to_thread(kb.ensure_ready)
    ctx.knowledge = await asyncio.to_thread(kb.retrieve, f"{prelim.project_type}. {prelim.objective}. {request}", 8)
    questions = await clarification.generate_mcqs(ctx, llm, prelim)
    return ClarifyResponse(preliminary=prelim, questions=questions, sentences=sentences, knowledge_used=ctx.knowledge,
                           scene=classify_scene(prelim.project_type, request))


async def _as_finished(coros: dict[str, Awaitable[Any]]) -> AsyncIterator[tuple[str, Any]]:
    """Run coroutines concurrently and yield (key, result) in the order they finish."""
    tasks = {asyncio.ensure_future(c): k for k, c in coros.items()}
    pending = set(tasks)
    try:
        while pending:
            finished, pending = await asyncio.wait(pending, return_when=asyncio.FIRST_COMPLETED)
            for task in finished:
                yield tasks[task], task.result()
    finally:
        for task in pending:
            task.cancel()


class _Timed:
    def __init__(self, key: str) -> None:
        self.key = key
        self.start = time.perf_counter()

    def ms(self) -> int:
        return int((time.perf_counter() - self.start) * 1000)


async def analyse(req: AnalyzeRequest, llm: LLM, kb: KnowledgeBase) -> AsyncIterator[dict[str, Any]]:
    """Run the full pipeline, yielding progress events and finally {'type': 'result', 'data': ...}."""
    sentences = segment_request(req.request)
    answers = answer_units(req.answers)
    units: dict[str, EvidenceUnit] = {u.id: u for u in [*sentences, *answers]}
    ctx = AgentContext(request=req.request, sentences=sentences, answers=answers)
    trace: list[AgentTrace] = []

    def done(t: _Timed, summary: str, status: str = "done") -> dict[str, Any]:
        trace.append(AgentTrace(agent=AGENTS[t.key], status=status, summary=summary, duration_ms=t.ms()))
        return _event("agent", agent=t.key, name=AGENTS[t.key], status=status, summary=summary, duration_ms=t.ms())

    async def guarded(t: _Timed, coro: Awaitable[T]) -> T | Exception:
        try:
            return await coro
        except LLMNotConfigured:
            raise
        except Exception as exc:  # recorded and surfaced in the trace
            return exc

    # ---- stage 0: retrieval
    t = _Timed("rag")
    yield _event("agent", agent="rag", name=AGENTS["rag"], status="running", summary="Searching the curated knowledge base")
    query = (req.preliminary.project_type + ". " + req.preliminary.objective + ". " if req.preliminary else "") + req.request
    await asyncio.to_thread(kb.ensure_ready)
    ctx.knowledge = await asyncio.to_thread(kb.retrieve, query, 10)
    user_texts = [u.text for u in sentences] + [u.text for u in answers]
    gaps = await asyncio.to_thread(kb.coverage_gaps, ctx.knowledge, user_texts)
    yield done(t, f"{len(ctx.knowledge)} checklist items retrieved, {len(gaps)} not covered by your text"
               if kb.ready else "Knowledge base unavailable; continuing without it", "done" if kb.ready else "skipped")

    # ---- stage 1: intent
    t = _Timed("intent")
    yield _event("agent", agent="intent", name=AGENTS["intent"], status="running", summary="Identifying the objective")
    intent_out = await guarded(t, intent.run(ctx, llm))
    if isinstance(intent_out, Exception):
        yield done(t, "Failed", "failed")
        raise intent_out if isinstance(intent_out, LLMError) else LLMError(str(intent_out))
    yield done(t, intent_out.objective)

    # ---- stage 2: extraction + ambiguity in parallel
    t_ex, t_am = _Timed("extraction"), _Timed("ambiguity")
    yield _event("agent", agent="extraction", name=AGENTS["extraction"], status="running", summary="Extracting explicit requirements")
    yield _event("agent", agent="ambiguity", name=AGENTS["ambiguity"], status="running", summary="Looking for vague and missing information")
    results: dict[str, Any] = {}
    async for key, res in _as_finished({"extraction": guarded(t_ex, extraction.run(ctx, llm)),
                                        "ambiguity": guarded(t_am, ambiguity.run(ctx, llm, gaps))}):
        results[key] = res
        if key == "extraction":
            if isinstance(res, Exception):
                yield done(t_ex, "Failed", "failed")
                raise res if isinstance(res, LLMError) else LLMError(str(res))
            confirmed, downgraded = V.gate_requirements(res, units)
            yield done(t_ex, f"{len(res.requirements)} requirements proposed, {len(confirmed)} verified against your words")
        elif isinstance(res, Exception):
            results[key] = AmbiguityOutput(unclear=[], missing=[])
            yield done(t_am, "Failed; unclear and missing items may be incomplete", "failed")
        else:
            yield done(t_am, f"{len(res.unclear)} unclear statements, {len(res.missing)} missing decisions")
    ex_out, am_out = results["extraction"], results["ambiguity"]

    unclear = V.build_unclear(am_out, units, downgraded)
    missing = V.build_missing(am_out, answers, V.kb_ids(ctx.knowledge), confirmed)
    known = {c.id for c in confirmed} | {u.id for u in unclear} | {m.id for m in missing}

    items_block = "\n".join(
        [f"{c.id} [confirmed] {c.statement}" for c in confirmed]
        + [f"{u.id} [unclear] {u.statement}" for u in unclear]
        + [f"{m.id} [missing] {m.decision}" for m in missing]
    ) or "(none)"

    # ---- stage 3: contradiction + risk in parallel
    t_co, t_ri = _Timed("contradiction"), _Timed("risk")
    yield _event("agent", agent="contradiction", name=AGENTS["contradiction"], status="running", summary="Checking statements against each other")
    yield _event("agent", agent="risk", name=AGENTS["risk"], status="running", summary="Assessing risks and dependencies")
    conflicts, risks, deps = [], [], []
    async for key, res in _as_finished({"contradiction": guarded(t_co, contradiction.run(ctx, llm, items_block)),
                                        "risk": guarded(t_ri, risk.run(ctx, llm, items_block))}):
        if key == "contradiction":
            if isinstance(res, Exception):
                yield done(t_co, "Failed; conflicts may be incomplete", "failed")
            else:
                conflicts = V.build_conflicts(res, units)
                yield done(t_co, f"{len(res.conflicts)} conflicts proposed, {len(conflicts)} verified")
        else:
            if isinstance(res, Exception):
                yield done(t_ri, "Failed; risks may be incomplete", "failed")
            else:
                risks, deps = V.build_risks_and_dependencies(res, known)
                yield done(t_ri, f"{len(risks)} risks, {len(deps)} dependencies")

    # ---- stage 4: follow-up questions
    open_conflicts = [c for c in conflicts if not c.resolved_by]
    open_block = "\n".join(
        [f"{u.id} [unclear] {u.statement} - {u.reason}" for u in unclear]
        + [f"{m.id} [missing] {m.decision} - {m.what_is_missing}" for m in missing]
        + [f"{c.id} [conflict] {c.summary}" for c in open_conflicts]
    )
    t = _Timed("clarification")
    if open_block:
        yield _event("agent", agent="clarification", name=AGENTS["clarification"], status="running", summary="Prioritising follow-up questions")
        fu_out = await guarded(t, clarification.run(ctx, llm, open_block))
        if isinstance(fu_out, Exception):
            fu_out = FollowUpOutput(follow_up_questions=[], next_steps=[])
            yield done(t, "Failed; follow-up questions unavailable", "failed")
        else:
            yield done(t, f"{len(fu_out.follow_up_questions)} prioritised follow-up questions")
    else:
        fu_out = FollowUpOutput(follow_up_questions=[], next_steps=["Share the brief with stakeholders for sign-off."])
        yield done(t, "Nothing left open to ask about", "skipped")
    followups = V.build_followups(fu_out, known | {c.id for c in conflicts})

    # ---- stage 5: deterministic consolidation
    t = _Timed("validator")
    yield _event("agent", agent="validator", name=AGENTS["validator"], status="running", summary="Verifying evidence and building the brief")
    clarity = V.clarity_score(len(confirmed), len(unclear), len(missing), len(open_conflicts))
    nodes, edges = V.build_graph(intent_out.objective, confirmed, unclear, missing, conflicts, risks, deps)
    deliverables = list(dict.fromkeys([d.strip() for d in ex_out.deliverables if d.strip()]
                                      + [c.statement for c in confirmed if c.category == "deliverable"]))
    verified_quotes = sum(len(c.evidence) for c in confirmed)
    yield done(t, f"{verified_quotes} quotes verified; clarity score {clarity.score}")

    result = AnalysisResult(
        project_title=intent_out.project_title,
        overview=intent_out.overview,
        objective=intent_out.objective,
        project_type=intent_out.project_type,
        request=req.request,
        sentences=sentences,
        answers=answers,
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        conflicts=conflicts,
        risks=risks,
        dependencies=deps,
        follow_up_questions=followups,
        deliverables=deliverables,
        next_steps=fu_out.next_steps,
        knowledge_used=ctx.knowledge,
        clarity=clarity,
        graph_nodes=nodes,
        graph_edges=edges,
        trace=trace,
        model=getattr(llm, "model", settings.model),
        scene=classify_scene(intent_out.project_type, req.request),
    )
    yield _event("result", data=result.model_dump())
