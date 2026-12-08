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
    """Answers become quotable evidence units A1, A2...

    - Several selected options are joined with "; " (they were chosen together).
    - "Other" is replaced by the person's own text.
    - "Not decided yet" confirms nothing: the unit is flagged as undecided.
    - A question with no selection and no text was skipped: it stays an open decision (it confirms nothing).
    """
    units = []
    for a in answers:
        picked = [normalise(s) for s in a.selected if normalise(s)]
        undecided = any(p.lower().rstrip(".") in UNDECIDED for p in picked)
        parts = [p for p in picked if p.lower().rstrip(".") not in UNDECIDED and not p.lower().startswith("other")]
        if a.other_text and a.other_text.strip():
            parts.append(normalise(a.other_text))
        if parts:
            undecided = False  # a real choice wins over a stray "Not decided yet"
        text = "; ".join(parts) if parts else ("Not decided yet" if undecided else "")
        if a.note and a.note.strip():
            text = f"{text}. {normalise(a.note)}" if text else normalise(a.note)
        skipped = not text
        if skipped:
            text, undecided = "Not answered", True
        units.append(EvidenceUnit(id=f"A{len(units) + 1}", kind="answer", text=text, question=a.question,
                                  undecided=undecided, skipped=skipped))
    return units


def is_undecided(unit: EvidenceUnit) -> bool:
    return unit.undecided or unit.text.strip().lower().rstrip(".") in UNDECIDED


def render_units(units: list[EvidenceUnit]) -> str:
    lines = []
    for u in units:
        if u.kind == "answer":
            lines.append(f"[{u.id}] Q: {u.question}\n     A: {u.text}")
        else:
            lines.append(f"[{u.id}] {u.text}")
    return "\n".join(lines)
