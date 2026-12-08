"""Deterministic scene classifier.

Maps a request (and the preliminary analysis' project type) to one of a small set
of illustrated environments the frontend can draw. Keyword-based on purpose: the
choice is cheap, explainable and never invents anything about the request.
"""
from __future__ import annotations

import re

SCENES = ("restaurant", "campus", "event", "supply", "marketing", "software", "general")

# Order matters: the business domain wins over the medium ("bakery website" -> restaurant).
_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("restaurant", ("restaurant", "cafe", "café", "bakery", "bakeries", "cake", "food", "kitchen", "menu", "catering",
                    "dhaba", "bistro", "coffee", "pizza", "chef", "dining", "cloud kitchen")),
    ("campus", ("college", "university", "campus", "school", "fest", "student", "hackathon", "alumni", "classroom")),
    ("event", ("event", "wedding", "conference", "concert", "festival", "meetup", "summit", "exhibition", "party",
               "ceremony", "workshop", "launch event", "expo")),
    ("supply", ("vendor", "supplier", "procurement", "inventory", "warehouse", "logistics", "delivery operations",
                "supply chain", "shipment", "purchase order", "onboard a new vendor", "packaging", "fleet")),
    ("marketing", ("campaign", "marketing", "brand", "branding", "advert", "social media", "instagram", "influencer",
                   "promotion", "seo", "launch campaign", "billboard")),
    ("software", ("website", "web app", "app", "software", "platform", "dashboard", "portal", "api", "saas", "crm",
                  "automation", "chatbot", "ai ", "database", "system")),
]


def classify(project_type: str, request: str = "") -> str:
    text = f" {project_type} {request} ".lower()
    for scene, words in _RULES:
        for w in words:
            if re.search(r"(?<![a-z])" + re.escape(w.strip()) + r"(?![a-z])", text):
                return scene
    return "general"
