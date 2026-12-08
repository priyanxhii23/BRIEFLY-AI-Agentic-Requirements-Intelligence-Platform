"""Decision Quest helper: proposes answer options for open decisions.

The options are suggestions only. Whatever the user picks or types is sent back
as an explicit answer, and only then can it confirm anything.
"""
from __future__ import annotations

from pydantic import BaseModel

from ..llm import LLM
from ..models import DecisionItem
from ..text import segment_request, render_units
from ..currency import currency_note
from .base import SYSTEM_BASE

ROLE = """Your role: DECISION GUIDE. For each open decision listed, propose 3 or 4 realistic, mutually exclusive
options the person could choose, in plain language (max 8 words each). Tailor them to this specific request.
Do not include "Other" or "Not decided yet"; the interface adds those. Return one entry per decision id given."""


class DecisionOptionsOut(BaseModel):
    id: str
    options: list[str]


class DecisionOptionSet(BaseModel):
    items: list[DecisionOptionsOut]


async def suggest(request: str, items: list[DecisionItem], llm: LLM) -> dict[str, list[str]]:
    listing = "\n".join(f"[{i.id}] {i.decision}" + (f" - {i.detail}" if i.detail else "") for i in items)
    prompt = (
        f"<request>\n{render_units(segment_request(request))}\n</request>\n{currency_note(request)}\n\n<open_decisions>\n{listing}\n</open_decisions>"
        "\n\nPropose options for each decision."
    )
    out = await llm.structured(system=SYSTEM_BASE + "\n" + ROLE, prompt=prompt, schema=DecisionOptionSet)
    wanted = {i.id for i in items}
    result: dict[str, list[str]] = {}
    for entry in out.items:
        if entry.id not in wanted:
            continue
        opts = [o.strip() for o in entry.options if o.strip() and o.strip().lower() not in {"other", "not decided yet"}]
        result[entry.id] = list(dict.fromkeys(opts))[:4]
    return result
