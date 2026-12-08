"""Agent 4 - Contradiction Agent: statements that cannot all be true."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel

from ..llm import LLM
from .base import SYSTEM_BASE, AgentContext

NAME = "Contradiction Agent"
ROLE = """Your role: CONTRADICTION AGENT. Find pairs of statements in the user's text that conflict: they cannot both
be true or both be delivered as written (scope, dates, budget, fulfilment, audience, quantities...).
For each conflict quote both sides verbatim with their unit ids (the two quotes may come from the same sentence).
If one of the user's answers (A-units) settles the conflict, give that answer's id in resolved_by; otherwise null.
Only report real conflicts. An empty list is a valid answer.
Never report options the person selected together in one answer (separated by ";") as conflicting with each other."""


class ConflictOut(BaseModel):
    summary: str
    a_unit_id: str
    a_quote: str
    b_unit_id: str
    b_quote: str
    explanation: str
    resolved_by: Optional[str] = None


class ContradictionOutput(BaseModel):
    conflicts: list[ConflictOut]


async def run(ctx: AgentContext, llm: LLM, requirements_block: str) -> ContradictionOutput:
    prompt = f"{ctx.evidence_block()}\n\n<extracted_requirements>\n{requirements_block}\n</extracted_requirements>\n\nFind conflicts."
    return await llm.structured(system=SYSTEM_BASE + "\n" + ROLE, prompt=prompt, schema=ContradictionOutput)
