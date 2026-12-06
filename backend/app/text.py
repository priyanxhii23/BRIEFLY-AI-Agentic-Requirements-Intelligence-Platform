"""Turn user text into numbered evidence units (S1..Sn for the request, A1.. for answers)."""
from __future__ import annotations

import re
import unicodedata

import pysbd

from .models import Answer, EvidenceUnit

_segmenter = pysbd.Segmenter(language="en", clean=False, char_span=True)
UNDECIDED = {"not decided yet", "not sure", "undecided", "i don't know yet"}


def normalise(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", text).strip()


def segment_request(request: str) -> list[EvidenceUnit]:
    """Split the request into sentences, keeping character offsets into the original text.

    Line breaks are treated as sentence boundaries too, because people often
    paste bullet lists.
    """
    units: list[EvidenceUnit] = []
    for line_match in re.finditer(r"[^\n]+", request):
        line, base = line_match.group(0), line_match.start()
        if not line.strip():
            continue
        for span in _segmenter.segment(line):
            sent = span.sent
            stripped = sent.strip(" \t-*•")
            if len(stripped) < 2:
                continue
            offset = sent.find(stripped)
            start = base + span.start + max(offset, 0)
            units.append(
                EvidenceUnit(id=f"S{len(units) + 1}", kind="request", text=stripped, start=start, end=start + len(stripped))
            )
    return units


def answer_units(answers: list[Answer]) -> list[EvidenceUnit]:
    """Answers become quotable evidence, except 'Not decided yet' which confirms nothing."""
    units = []
    for i, a in enumerate(answers, 1):
        text = a.other_text.strip() if (a.other_text and a.selected.lower().startswith("other")) else a.selected
        units.append(EvidenceUnit(id=f"A{i}", kind="answer", text=normalise(text), question=a.question))
    return units


def is_undecided(unit: EvidenceUnit) -> bool:
    return unit.text.strip().lower().rstrip(".") in UNDECIDED


def render_units(units: list[EvidenceUnit]) -> str:
    lines = []
    for u in units:
        if u.kind == "answer":
            lines.append(f"[{u.id}] Q: {u.question}\n     A: {u.text}")
        else:
            lines.append(f"[{u.id}] {u.text}")
    return "\n".join(lines)
