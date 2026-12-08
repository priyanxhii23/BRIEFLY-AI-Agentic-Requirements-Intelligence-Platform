"""Stage 3: preliminary request analysis that feeds the five personalised questions."""
from __future__ import annotations

from ..llm import LLM
from ..models import PreliminaryAnalysis
from .base import SYSTEM_BASE, AgentContext

ROLE = """Your role: PRELIMINARY ANALYST. Read the request once and map what is known and what is not, so that the
best five clarification questions can be chosen next. Be specific to this request, not generic.
- objective: the main outcome the person wants, in one sentence.
- project_type: a short label such as "bakery website", "college fest", "vendor onboarding", "product launch campaign".
- explicit_requirements: things the person clearly asked for.
- vague_expressions: words or phrases that are subjective or undefined (quote them).
- missing_decisions: important decisions the request leaves open.
- possible_contradictions: statements that may conflict with each other.
- needs_clarification: the open points that most affect the final outcome, most important first."""


async def run(ctx: AgentContext, llm: LLM) -> PreliminaryAnalysis:
    prompt = f"{ctx.evidence_block()}\n\nMap this request as instructed."
    return await llm.structured(system=SYSTEM_BASE + "\n" + ROLE, prompt=prompt, schema=PreliminaryAnalysis)
