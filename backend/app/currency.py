"""Currency guidance for the agents.

BRIEFLY AI defaults to Indian Rupees (INR, ₹) with Indian digit grouping. If the person
writes amounts in another currency, that currency is kept exactly as written: amounts are
never converted. The note produced here is added to every agent prompt.
"""
from __future__ import annotations

import re

_PATTERNS: list[tuple[str, str, re.Pattern[str]]] = [
    ("INR", "₹", re.compile(r"₹|\bINR\b|\bRs\.?\s?\d|\brupees?\b|\blakhs?\b|\bcrores?\b", re.I)),
    ("USD", "$", re.compile(r"(?<![A-Za-z])\$\s?\d|\bUSD\b|\bUS\s?dollars?\b|\bdollars?\b", re.I)),
    ("EUR", "€", re.compile(r"€|\bEUR\b|\beuros?\b", re.I)),
    ("GBP", "£", re.compile(r"£|\bGBP\b|\bpounds? sterling\b", re.I)),
    ("AED", "AED", re.compile(r"\bAED\b|\bdirhams?\b", re.I)),
]


def detect_currencies(text: str) -> list[str]:
    """Currencies the person explicitly used, in order of first appearance."""
    found = [(m.start(), code) for code, _, p in _PATTERNS for m in [p.search(text)] if m]
    return [code for _, code in sorted(found)]


def currency_note(text: str) -> str:
    used = detect_currencies(text)
    if not used:
        return ("<currency>No currency is stated. Whenever you mention money (budget options, estimates, ranges), use Indian "
                "Rupees with the ₹ symbol and Indian digit grouping, for example ₹10,000-₹25,000, ₹50,000-₹1,00,000, "
                "₹1,00,000+.</currency>")
    names = ", ".join(used)
    return (f"<currency>The person wrote amounts in {names}. Keep amounts in exactly that currency and never convert them. "
            f"For any new money options, use {used[0]}.</currency>")


def format_inr(amount: int) -> str:
    """₹ with Indian digit grouping: 100000 -> ₹1,00,000."""
    s = str(abs(int(amount)))
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        head = re.sub(r"(\d)(?=(\d{2})+$)", r"\1,", head)
        s = f"{head},{tail}"
    return ("-" if amount < 0 else "") + "₹" + s
