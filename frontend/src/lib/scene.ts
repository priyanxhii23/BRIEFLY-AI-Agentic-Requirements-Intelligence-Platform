import type { Scene } from "./types";

/**
 * Live, client-side preview of the backend's scene classifier (backend/app/scene.py).
 * Used only to react while the person is typing; the backend's result is authoritative
 * once the request is analysed. Keep the two rule sets in step.
 */
const FORM: [Scene, string[]][] = [
  ["campus", ["tech fest", "college fest", "techfest", "hackathon", "cultural fest", "college festival", "technology festival"]],
  ["marketing", ["campaign", "social media plan", "influencer", "advertising", "brand awareness"]],
  ["product", ["product launch", "launch our product", "launching our product", "new product launch", "unveil"]],
  ["event", ["wedding", "conference", "concert", "summit", "exhibition", "trade show", "gala"]],
  ["supply", ["vendor onboarding", "onboard a new vendor", "onboard a vendor", "procurement", "supply chain", "inventory management", "stock levels", "warehouse management"]],
  ["software", ["analytics dashboard", "business dashboard", "customer support", "support automation", "chatbot", "helpdesk", "crm", "saas"]],
];
const DOMAIN: [Scene, string[]][] = [
  ["restaurant", ["restaurant", "cafe", "café", "bakery", "bakeries", "cake", "food", "kitchen", "menu", "catering", "dhaba", "bistro", "coffee", "pizza", "chef", "dining", "cloud kitchen"]],
  ["healthcare", ["clinic", "hospital", "patient", "doctor", "healthcare", "health care", "medical", "pharmacy", "telemedicine", "appointment booking", "diagnostic", "wellness", "therapy"]],
  ["travel", ["travel", "trip", "tour", "itinerary", "hotel", "flight", "tourism", "holiday", "vacation", "booking platform"]],
  ["retail", ["e-commerce", "ecommerce", "online store", "shop", "store", "cart", "checkout", "retail", "marketplace", "boutique"]],
  ["campus", ["college", "university", "campus", "school", "fest", "student", "alumni", "classroom"]],
  ["event", ["event", "festival", "meetup", "party", "ceremony", "workshop", "expo"]],
  ["supply", ["vendor", "supplier", "inventory", "warehouse", "logistics", "shipment", "purchase order", "packaging", "fleet"]],
  ["marketing", ["marketing", "brand", "branding", "advert", "instagram", "promotion", "seo", "billboard"]],
  ["product", ["product", "launch", "gadget", "device", "prototype"]],
  ["software", ["website", "web app", "app", "software", "platform", "dashboard", "portal", "api", "saas", "crm", "automation", "chatbot", "database", "system", "operations"]],
];
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text: string, words: string[]) => words.some((w) => new RegExp(`(?<![a-z])${esc(w)}(?![a-z])`).test(text));

export function classifyScene(request: string, projectType = ""): Scene {
  const text = ` ${projectType} ${request} `.toLowerCase();
  for (const tier of [FORM, DOMAIN]) for (const [scene, words] of tier) if (has(text, words)) return scene;
  return "general";
}
