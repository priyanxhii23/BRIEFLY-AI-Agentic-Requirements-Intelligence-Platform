"""Agent 3 - Ambiguity Agent: vague wording and missing decisions (uses RAG checklist gaps)."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel

from ..llm import LLM
from ..models import KBReference
from .base import SYSTEM_BASE, AgentContext

NAME = "Ambiguity Agent"
ROLE = """Your role: AMBIGUITY AGENT. Find what is unclear or missing.
1. unclear: statements that ARE in the text but are vague, subjective, hedged ("maybe", "if possible"), unmeasurable,
   or undefined. For each give the statement, the reason it is ambiguous, and a verbatim quote with its unit id.
2. missing: important decisions the text does NOT address at all, or that an answer marked "Not decided yet".
   For each give the decision, what information is absent, and why it matters for the outcome.
   You may use the knowledge-base checklist items as prompts for what is commonly needed. When a missing decision
   comes from a checklist item, put that item's id in kb_reference; otherwise leave it null.
   Only include checklist items that genuinely apply to THIS request. Prefer fewer, important items (max 8)."""


class UnclearOut(BaseModel):
    statement: str
    reason: str
    unit_id: str
    quote: str


class MissingOut(BaseModel):
    decision: str
    what_is_missing: str
    why_it_matters: str
    kb_reference: Optional[str] = None


class AmbiguityOutput(BaseModel):
    unclear: list[UnclearOut]
    missing: list[MissingOut]


async def run(ctx: AgentContext, llm: LLM, gaps: list[KBReference]) -> AmbiguityOutput:
    prompt = f"{ctx.evidence_block()}\n\n{ctx.knowledge_block(gaps)}\n\nFind unclear statements and missing decisions."
    return await llm.structured(system=SYSTEM_BASE + "\n" + ROLE, prompt=prompt, schema=AmbiguityOutput)
