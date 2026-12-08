"""Agent 5 - Technical Risk Agent: implementation risks, constraints and dependencies between items."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from ..llm import LLM
from .base import SYSTEM_BASE, AgentContext

NAME = "Technical Risk Agent"
ROLE = """Your role: TECHNICAL RISK AGENT. Using the extracted items below (each has an id such as R1, U1, M1):
1. risks: delivery or implementation risks and constraints. For each: title, description, impact (what could go
   wrong for the project), severity (low, medium, high), and related_ids from the listed items.
2. dependencies: relationships where one item cannot be done or decided before another. from_id depends on to_id.
   Use ONLY ids that appear in the list. relation is a short verb phrase such as "requires", "blocked by",
   "must be decided before". Explain each in one sentence.
Base risks on the request itself; the knowledge-base items are background, not user requirements."""


class RiskOut(BaseModel):
    title: str
    description: str
    impact: str
    severity: Literal["low", "medium", "high"]
    related_ids: list[str]


class DependencyOut(BaseModel):
    from_id: str
    to_id: str
    relation: str
    explanation: str


class RiskOutput(BaseModel):
    risks: list[RiskOut]
    dependencies: list[DependencyOut]


async def run(ctx: AgentContext, llm: LLM, items_block: str) -> RiskOutput:
    prompt = (
        f"{ctx.evidence_block()}\n\n<items>\n{items_block}\n</items>\n\n{ctx.knowledge_block()}\n\n"
        "Identify risks and dependencies."
    )
    return await llm.structured(system=SYSTEM_BASE + "\n" + ROLE, prompt=prompt, schema=RiskOutput)
