"""Agent 1 - Intent Agent: identifies the objective and intended outcomes."""
from __future__ import annotations

from pydantic import BaseModel

from ..llm import LLM
from .base import SYSTEM_BASE, AgentContext

NAME = "Intent Agent"
ROLE = """Your role: INTENT AGENT. Identify what the person is trying to achieve.
- project_title: a short, neutral title for the project (max 8 words).
- overview: two or three sentences summarising the request and the answers. This is an AI summary, so describe only what was said.
- objective: the primary objective in one sentence.
- intended_outcomes: the concrete outcomes the person expects (only ones supported by their words).
- project_type: a short label, e.g. "bakery website", "college fest", "vendor onboarding".
- audience: who the result is for, or "Not stated" if the text does not say."""


class IntentOutput(BaseModel):
    project_title: str
    overview: str
    objective: str
    intended_outcomes: list[str]
    project_type: str
    audience: str


async def run(ctx: AgentContext, llm: LLM) -> IntentOutput:
    return await llm.structured(
        system=SYSTEM_BASE + "\n" + ROLE, prompt=f"{ctx.evidence_block()}\n\nIdentify the intent.", schema=IntentOutput
    )
