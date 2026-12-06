"""Deterministic evidence verification.

The LLM proposes quotes; this module decides whether each quote really occurs
in the evidence unit it cites. Nothing the model says is trusted on its own.
"""
from __future__ import annotations

from rapidfuzz import fuzz

from .models import Evidence, EvidenceUnit
from .text import is_undecided, normalise

FUZZY_THRESHOLD = 90


def verify(evidence: Evidence, units: dict[str, EvidenceUnit]) -> Evidence:
    unit = units.get(evidence.unit_id.strip().upper())
    quote = normalise(evidence.quote.strip().strip('"').strip("'"))
    if unit is None or not quote or is_undecided(unit):
        return evidence.model_copy(update={"verified": False, "match": "none"})
    if quote in unit.text:
        match = "exact"
    elif quote.lower() in normalise(unit.text).lower():
        match = "normalized"
    elif len(quote) >= 8 and fuzz.partial_ratio(quote.lower(), unit.text.lower()) >= FUZZY_THRESHOLD:
        match = "fuzzy"
    else:
        return evidence.model_copy(update={"verified": False, "match": "none", "unit_id": unit.id})
    return evidence.model_copy(update={"verified": True, "match": match, "unit_id": unit.id, "quote": quote})


def verify_all(items: list[Evidence], units: dict[str, EvidenceUnit]) -> list[Evidence]:
    return [verify(e, units) for e in items]
