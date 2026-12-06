"""Agent 2 - Requirement Extraction Agent: explicit requirements and deliverables, each with quotes."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from ..llm import LLM
from .base import SYSTEM_BASE, AgentContext, Quote

NAME = "Requirement Extraction Agent"
ROLE = """Your role: REQUIREMENT EXTRACTION AGENT. List the requirements the person EXPLICITLY stated in the request
or chose in their answers. Each requirement must be specific enough to act on and must cite at least one verbatim quote.
- category: objective, deliverable, feature, constraint, date, responsibility, budget, audience or other.
- statement: a short, clear restatement of the requirement.
- evidence: one or more {unit_id, quote} pairs copied exactly from S- or A- units.
Do NOT include: vague wishes ("modern", "premium"), hedged ideas ("maybe..."), or anything you infer.
Also list `deliverables`: the concrete things that must be produced, using only what the text supports."""


class ExtractedRequirement(BaseModel):
    category: Literal["objective", "deliverable", "feature", "constraint", "date", "responsibility", "budget", "audience", "other"]
    statement: str
    evidence: list[Quote]


class ExtractionOutput(BaseModel):
    requirements: list[ExtractedRequirement]
    deliverables: list[str]


async def run(ctx: AgentContext, llm: LLM) -> ExtractionOutput:
    return await llm.structured(
        system=SYSTEM_BASE + "\n" + ROLE,
        prompt=f"{ctx.evidence_block()}\n\nExtract the explicit requirements.",
        schema=ExtractionOutput,
    )
