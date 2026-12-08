"""Agent 6 - Clarification Agent.

Two modes:
- `generate_mcqs`: before the full analysis, writes exactly five multiple-choice questions personalised to the request.
- `run`: after the analysis, turns everything still open into prioritised follow-up questions and next steps.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from ..llm import LLM, LLMError
from ..models import MCQ, PreliminaryAnalysis
from .base import SYSTEM_BASE, AgentContext

NAME = "Clarification Agent"

MCQ_ROLE = """Your role: CLARIFICATION AGENT (question-writing mode). Write EXACTLY FIVE multiple-choice questions that
will most improve understanding of THIS request before a full brief is written.
Rules:
- Each question addresses one real ambiguity or missing decision from the preliminary analysis.
- Never ask about something the request already answers clearly.
- Prioritise decisions that change the outcome the most (scope, audience, fulfilment, budget, timing, ownership).
- Use plain, friendly language. No jargon; the person may not be technical.
- Give 3 to 5 meaningful options. Do NOT write "Other" or "Not decided yet" as options;
  instead set allow_other and include_not_decided, which the interface adds automatically.
- multi_select: true when several options can sensibly be chosen together (channels, features, audiences,
  payment methods); false when the options exclude each other (one date, one owner, one budget range).
- Budget options must follow the <currency> note (INR ranges such as ₹25,000-₹50,000 unless another currency was used).
- why: one short sentence explaining why the answer matters.
- addresses: which open point it resolves.
The knowledge-base items show decisions that are typical for this kind of request; use them for inspiration only."""


class MCQOut(BaseModel):
    question: str
    why: str
    addresses: str
    options: list[str]
    allow_other: bool
    include_not_decided: bool
    multi_select: bool = False


class MCQSet(BaseModel):
    questions: list[MCQOut]


def _finalise(raw: MCQSet) -> list[MCQ]:
    out: list[MCQ] = []
    for q in raw.questions:
        opts = [o.strip() for o in q.options if o.strip() and o.strip().lower() not in {"other", "not decided yet"}]
        opts = list(dict.fromkeys(opts))[:5]
        if len(opts) < 2:
            continue
        if q.include_not_decided:
            opts.append("Not decided yet")
        out.append(
            MCQ(id=f"Q{len(out) + 1}", question=q.question.strip(), why=q.why.strip(), options=opts,
                allow_other=q.allow_other, multi_select=q.multi_select, addresses=q.addresses.strip())
        )
    return out


async def generate_mcqs(ctx: AgentContext, llm: LLM, preliminary: PreliminaryAnalysis) -> list[MCQ]:
    prompt = (
        f"{ctx.evidence_block()}\n\n<preliminary_analysis>\n{preliminary.model_dump_json(indent=1)}\n</preliminary_analysis>"
        f"\n\n{ctx.knowledge_block()}\n\nWrite the five questions."
    )
    system = SYSTEM_BASE + "\n" + MCQ_ROLE
    for attempt in range(2):
        questions = _finalise(await llm.structured(system=system, prompt=prompt, schema=MCQSet, effort="medium"))
        if len(questions) >= 5:
            return questions[:5]
        prompt += f"\n\nYour previous answer had {len(questions)} usable questions. Return exactly five, each with 3-5 options."
    raise LLMError("Could not generate five valid questions.")


FOLLOW_ROLE = """Your role: CLARIFICATION AGENT (follow-up mode). The full analysis is done. Some items are still open.
1. follow_up_questions: questions the user should send to their client or stakeholders to resolve the open items.
   Give each a priority: P1 = blocks other work or the core outcome, P2 = important, P3 = nice to settle.
   resolves: the ids of the open items it settles. Max 6 questions, most important first.
2. next_steps: 3-5 short, practical next steps for the user. These are AI suggestions."""


class FollowUpOut(BaseModel):
    question: str
    why: str
    priority: Literal["P1", "P2", "P3"]
    resolves: list[str]


class FollowUpOutput(BaseModel):
    follow_up_questions: list[FollowUpOut]
    next_steps: list[str]


async def run(ctx: AgentContext, llm: LLM, open_items_block: str) -> FollowUpOutput:
    prompt = f"{ctx.evidence_block()}\n\n<open_items>\n{open_items_block}\n</open_items>\n\nWrite follow-up questions and next steps."
    return await llm.structured(system=SYSTEM_BASE + "\n" + FOLLOW_ROLE, prompt=prompt, schema=FollowUpOutput)
