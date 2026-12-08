"""Deterministic scene classifier.

Maps a request (and the preliminary analysis' project type) to one of a set of
3D environments the frontend can build. Keyword-based on purpose: the choice is
cheap, explainable and never invents anything about the request. Unknown kinds of
project fall back to "general", which has its own adaptable environment.

Two tiers:
1. Project-form words decide first ("marketing campaign for a bakery" is a campaign).
2. Otherwise the business domain decides ("bakery website" is a restaurant scene).

The frontend mirrors these rules in src/lib/scene.ts for live previews while typing;
the backend result is authoritative once the request is analysed.
"""
from __future__ import annotations

import re

SCENES = (
    "restaurant", "campus", "event", "supply", "marketing", "product", "software",
    "travel", "healthcare", "retail", "general",
)

_FORM: list[tuple[str, tuple[str, ...]]] = [
    ("campus", ("tech fest", "college fest", "techfest", "hackathon", "cultural fest", "college festival", "technology festival")),
    ("marketing", ("campaign", "social media plan", "influencer", "advertising", "brand awareness")),
    ("product", ("product launch", "launch our product", "launching our product", "new product launch", "unveil")),
    ("event", ("wedding", "conference", "concert", "summit", "exhibition", "trade show", "gala")),
    ("supply", ("vendor onboarding", "onboard a new vendor", "onboard a vendor", "procurement", "supply chain", "inventory management",
                "stock levels", "warehouse management")),
    ("software", ("analytics dashboard", "business dashboard", "customer support", "support automation", "chatbot", "helpdesk",
                  "crm", "saas")),
]

_DOMAIN: list[tuple[str, tuple[str, ...]]] = [
    ("restaurant", ("restaurant", "cafe", "café", "bakery", "bakeries", "cake", "food", "kitchen", "menu", "catering",
                    "dhaba", "bistro", "coffee", "pizza", "chef", "dining", "cloud kitchen")),
    ("healthcare", ("clinic", "hospital", "patient", "doctor", "healthcare", "health care", "medical", "pharmacy",
                    "telemedicine", "appointment booking", "diagnostic", "wellness", "therapy")),
    ("travel", ("travel", "trip", "tour", "itinerary", "hotel", "flight", "tourism", "holiday", "vacation", "booking platform")),
    ("retail", ("e-commerce", "ecommerce", "online store", "shop", "store", "cart", "checkout", "retail", "marketplace", "boutique")),
    ("campus", ("college", "university", "campus", "school", "fest", "student", "alumni", "classroom")),
    ("event", ("event", "festival", "meetup", "party", "ceremony", "workshop", "expo")),
    ("supply", ("vendor", "supplier", "inventory", "warehouse", "logistics", "shipment", "purchase order", "packaging", "fleet")),
    ("marketing", ("marketing", "brand", "branding", "advert", "instagram", "promotion", "seo", "billboard")),
    ("product", ("product", "launch", "gadget", "device", "prototype")),
    ("software", ("website", "web app", "app", "software", "platform", "dashboard", "portal", "api", "saas", "crm",
                  "automation", "chatbot", "database", "system", "operations")),
]


def _match(text: str, words: tuple[str, ...]) -> bool:
    return any(re.search(r"(?<![a-z])" + re.escape(w.strip()) + r"(?![a-z])", text) for w in words)


def classify(project_type: str, request: str = "") -> str:
    text = f" {project_type} {request} ".lower()
    for tier in (_FORM, _DOMAIN):
        for scene, words in tier:
            if _match(text, words):
                return scene
    return "general"
