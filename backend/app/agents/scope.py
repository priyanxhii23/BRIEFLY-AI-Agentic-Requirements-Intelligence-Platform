"""Scope Guard and Deliverable Builder agents.

Scope Guard: judges whether a proposed addition is already covered, related to the
current scope, new, or likely to expand the scope. It never approves anything; the
user accepts or rejects the addition in the interface.

Deliverable Builder: turns *confirmed* requirements into concrete deliverables. Every
deliverable must point at one or more confirmed requirement ids; anything else is dropped.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from ..llm import LLM
from ..text import render_units, segment_request
from ..currency import currency_note
from .base import SYSTEM_BASE

Verdict = Literal["already_covered", "related", "new", "scope_expanding"]
Phase = Literal["Plan", "Design", "Build", "Test", "Launch"]
Priority = Literal["High", "Medium", "Low"]

SCOPE_ROLE = """Your role: SCOPE GUARD. A person proposes adding something to their project. Compare it with the
current scope items listed (each has an id and a status). Choose exactly one verdict:
- already_covered: an existing item already says this.
- related: it refines or details an existing item without adding meaningful work.
- new: it is a new item of modest size that does not change the project's shape.
- scope_expanding: it adds significant new work, cost, time or a new audience or channel.
Give related_ids (existing ids it touches; empty if none), a one-sentence impact and a one-sentence reason.
Judge only from the request and the listed items. Do not approve or reject; the person decides."""

DELIVERABLE_ROLE = """Your role: DELIVERABLE BUILDER. Turn the confirmed requirements listed into concrete, checkable
deliverables (things that can be handed over or ticked off). For each deliverable give: a short title (max 10 words),
a phase (Plan, Design, Build, Test or Launch), a priority (High, Medium or Low) and requirement_ids: the ids of the
confirmed requirements it delivers. Use only the ids listed. Do not invent requirements that are not listed.
Return between 3 and 12 deliverables, merging tiny ones."""


class ScopeVerdictOut(BaseModel):
    verdict: Verdict
    related_ids: list[str]
    impact: str
    reason: str


class DeliverableOut(BaseModel):
    title: str
    phase: Phase
    priority: Priority
    requirement_ids: list[str]


class DeliverableSet(BaseModel):
    deliverables: list[DeliverableOut]


async def check_scope(request: str, scope: list[tuple[str, str, str]], addition: str, llm: LLM) -> ScopeVerdictOut:
    listing = "\n".join(f"[{i}] ({status}) {text}" for i, text, status in scope) or "(no items yet)"
    prompt = (
        f"<request>\n{render_units(segment_request(request))}\n</request>\n{currency_note(request)}\n\n<current_scope>\n{listing}\n</current_scope>\n\n"
        f"<proposed_addition>\n{addition}\n</proposed_addition>\n\nJudge the proposed addition."
    )
    out = await llm.structured(system=SYSTEM_BASE + "\n" + SCOPE_ROLE, prompt=prompt, schema=ScopeVerdictOut)
    known = {i for i, _, _ in scope}
    out.related_ids = [i for i in dict.fromkeys(out.related_ids) if i in known]
    if out.verdict in {"already_covered", "related"} and not out.related_ids:
        # A claim of overlap must name what it overlaps with; otherwise treat it as new.
        out.verdict = "new"
    return out


async def build_deliverables(request: str, requirements: list[tuple[str, str]], llm: LLM) -> list[DeliverableOut]:
    listing = "\n".join(f"[{i}] {text}" for i, text in requirements)
    prompt = (
        f"<request>\n{render_units(segment_request(request))}\n</request>\n{currency_note(request)}\n\n<confirmed_requirements>\n{listing}\n"
        "</confirmed_requirements>\n\nBuild the deliverables."
    )
    out = await llm.structured(system=SYSTEM_BASE + "\n" + DELIVERABLE_ROLE, prompt=prompt, schema=DeliverableSet)
    known = {i for i, _ in requirements}
    result: list[DeliverableOut] = []
    seen: set[str] = set()
    for d in out.deliverables:
        d.title = d.title.strip()
        d.requirement_ids = [i for i in dict.fromkeys(d.requirement_ids) if i in known]
        if not d.title or not d.requirement_ids or d.title.lower() in seen:
            continue  # no grounding in a confirmed requirement: dropped
        seen.add(d.title.lower())
        result.append(d)
    return result[:12]
