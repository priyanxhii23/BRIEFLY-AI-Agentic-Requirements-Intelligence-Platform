"""Pipeline tests.

`ScriptedLLM` is a test double: it returns fixed agent outputs so we can check
what the *deterministic* code does with them (evidence verification, status
gate, conflicts, ids, graph, SSE stream). It is never used by the running app.
"""
from __future__ import annotations

import json
import warnings

import pytest
from fastapi.testclient import TestClient

warnings.filterwarnings("ignore", category=SyntaxWarning)

from app.agents.ambiguity import AmbiguityOutput, MissingOut, UnclearOut  # noqa: E402
from app.agents.base import Quote  # noqa: E402
from app.agents.clarification import FollowUpOut, FollowUpOutput, MCQOut, MCQSet  # noqa: E402
from app.agents.contradiction import ConflictOut, ContradictionOutput  # noqa: E402
from app.agents.decisions import DecisionOptionSet, DecisionOptionsOut  # noqa: E402
from app.agents.extraction import ExtractedRequirement, ExtractionOutput  # noqa: E402
from app.agents.intent import IntentOutput  # noqa: E402
from app.agents.risk import DependencyOut, RiskOut, RiskOutput  # noqa: E402
from app.agents.scope import DeliverableOut, DeliverableSet, ScopeVerdictOut  # noqa: E402
from app.evidence import verify  # noqa: E402
from app.models import Evidence, PreliminaryAnalysis  # noqa: E402
from app.text import segment_request  # noqa: E402

REQUEST = (
    "We run three bakeries and need a modern website. Customers should be able to order custom cakes online "
    "and pay through UPI. Orders are pickup-only for now, but customers should also track their delivery. "
    "Maybe we should add a loyalty programme. Our staff should be able to update prices."
)


class ScriptedLLM:
    model = "test-double"

    def __init__(self) -> None:
        self.calls: list[str] = []
        self.outputs = {
            PreliminaryAnalysis: PreliminaryAnalysis(
                objective="Online cake ordering for three bakeries", project_type="bakery website",
                explicit_requirements=["online ordering"], vague_expressions=["modern"],
                missing_decisions=["payment gateway"], possible_contradictions=["pickup vs delivery"],
                needs_clarification=["fulfilment"],
            ),
            MCQSet: MCQSet(questions=[
                MCQOut(question=f"Question {i}?", why="Because.", addresses="x", options=["A", "B", "C", "Other"],
                       allow_other=True, include_not_decided=True) for i in range(1, 7)
            ]),
            IntentOutput: IntentOutput(project_title="Bakery ordering website", overview="A website for three bakeries.",
                                       objective="Let customers order cakes online", intended_outcomes=["online orders"],
                                       project_type="bakery website", audience="Bakery customers"),
            ExtractionOutput: ExtractionOutput(
                requirements=[
                    ExtractedRequirement(category="feature", statement="Custom cake ordering online",
                                         evidence=[Quote(unit_id="S2", quote="order custom cakes online")]),
                    ExtractedRequirement(category="feature", statement="UPI payments",
                                         evidence=[Quote(unit_id="S2", quote="pay through UPI")]),
                    ExtractedRequirement(category="feature", statement="Pickup only at launch",
                                         evidence=[Quote(unit_id="A1", quote="Pickup only")]),
                    # Hallucinated quote: must NOT become confirmed.
                    ExtractedRequirement(category="feature", statement="Mobile app for iOS",
                                         evidence=[Quote(unit_id="S1", quote="we need an iOS app")]),
                ],
                deliverables=["Bakery website", "Online ordering flow"],
            ),
            AmbiguityOutput: AmbiguityOutput(
                unclear=[UnclearOut(statement="Modern website", reason="No visual reference", unit_id="S1", quote="modern website")],
                missing=[MissingOut(decision="Payment gateway selection", what_is_missing="Provider not named",
                                    why_it_matters="Blocks UPI", kb_reference="website-01"),
                         MissingOut(decision="Hosting owner", what_is_missing="Not stated", why_it_matters="Maintenance",
                                    kb_reference="made-up-id")],
            ),
            ContradictionOutput: ContradictionOutput(conflicts=[
                ConflictOut(summary="Pickup vs delivery tracking", a_unit_id="S3", a_quote="Orders are pickup-only for now",
                            b_unit_id="S3", b_quote="customers should also track their delivery",
                            explanation="Cannot track delivery if there is no delivery.", resolved_by="A1"),
                ConflictOut(summary="Invented conflict", a_unit_id="S1", a_quote="budget is huge",
                            b_unit_id="S2", b_quote="budget is tiny", explanation="Not real."),
            ]),
            RiskOutput: RiskOutput(
                risks=[RiskOut(title="Gateway not chosen", description="d", impact="Payments delayed", severity="high",
                               related_ids=["R2", "M2", "ZZ9"])],
                dependencies=[DependencyOut(from_id="R2", to_id="M2", relation="blocked by", explanation="e"),
                              DependencyOut(from_id="R2", to_id="NOPE", relation="x", explanation="dropped")],
            ),
            DecisionOptionSet: DecisionOptionSet(items=[
                DecisionOptionsOut(id="M2", options=["Bank payment gateway", "UPI aggregator", "Other", "Payment service"]),
                DecisionOptionsOut(id="ZZ", options=["ignored"]),
            ]),
            ScopeVerdictOut: ScopeVerdictOut(verdict="related", related_ids=["R1", "NOPE"], impact="Small.", reason="Refines ordering."),
            DeliverableSet: DeliverableSet(deliverables=[
                DeliverableOut(title="Cake ordering flow", phase="Build", priority="High", requirement_ids=["R1", "R9"]),
                DeliverableOut(title="Invented thing", phase="Plan", priority="Low", requirement_ids=["ZZ"]),
                DeliverableOut(title="cake ordering flow", phase="Test", priority="Low", requirement_ids=["R1"]),
            ]),
            FollowUpOutput: FollowUpOutput(
                follow_up_questions=[FollowUpOut(question="Which payment gateway?", why="Blocks UPI", priority="P1",
                                                 resolves=["M2", "BAD"])],
                next_steps=["Choose a payment provider"],
            ),
        }

    async def structured(self, *, system, prompt, schema, effort=None):
        self.calls.append(schema.__name__)
        return self.outputs[schema]


class StubKB:
    ready = True
    error = None
    chunks = [object()] * 3

    def build(self):
        pass

    def ensure_ready(self):
        self.waited = True
        return True

    def retrieve(self, query, top_k=10):
        from app.models import KBReference
        return [KBReference(id="website-01", domain="website", category="Checklist: commerce",
                            text="Payment gateway or payment service provider.", score=0.6)]

    def coverage_gaps(self, items, texts, threshold=0.55):
        return items


@pytest.fixture()
def client():
    from app.main import app
    app.state.llm = ScriptedLLM()
    app.state.kb = StubKB()
    with TestClient(app) as c:
        yield c


def test_segmentation_offsets_point_into_original():
    units = segment_request(REQUEST)
    assert [u.id for u in units] == ["S1", "S2", "S3", "S4", "S5"]
    for u in units:
        assert REQUEST[u.start:u.end] == u.text


def test_verify_rejects_invented_quotes():
    units = {u.id: u for u in segment_request(REQUEST)}
    assert verify(Evidence(unit_id="S2", quote="pay through UPI"), units).verified
    assert verify(Evidence(unit_id="s2", quote="Pay  through UPI"), units).verified  # case/space tolerant
    assert not verify(Evidence(unit_id="S1", quote="we need an iOS app"), units).verified
    assert not verify(Evidence(unit_id="S9", quote="pay through UPI"), units).verified  # unknown unit


def test_clarify_returns_exactly_five_personalised_questions(client):
    r = client.post("/api/clarify", json={"request": REQUEST})
    assert r.status_code == 200, r.text
    data = r.json()
    assert len(data["questions"]) == 5
    q = data["questions"][0]
    assert "Other" not in q["options"] and q["options"][-1] == "Not decided yet"
    assert len(data["sentences"]) == 5


def _run_analysis(client):
    body = {
        "request": REQUEST,
        "answers": [
            {"question_id": "Q1", "question": "At launch, how will customers get orders?", "selected": "Pickup only"},
            {"question_id": "Q2", "question": "Who processes online payments?", "selected": "Not decided yet"},
        ],
    }
    events = []
    with client.stream("POST", "/api/analyze", json=body) as r:
        assert r.status_code == 200
        for line in r.iter_lines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    return events


def test_full_analysis_enforces_no_evidence_no_confirmation(client):
    events = _run_analysis(client)
    assert events[-1]["type"] == "result", events[-1]
    res = events[-1]["data"]

    confirmed = {c["statement"]: c for c in res["confirmed"]}
    assert "Custom cake ordering online" in confirmed
    assert confirmed["Pickup only at launch"]["source"] == "answer"
    assert "Mobile app for iOS" not in confirmed
    downgraded = [u for u in res["unclear"] if u["downgraded"]]
    assert downgraded and downgraded[0]["statement"] == "Mobile app for iOS"
    for c in res["confirmed"]:
        assert c["evidence"] and all(e["verified"] for e in c["evidence"])

    # 'Not decided yet' becomes a missing decision, never a confirmation
    assert any(m["source"] == "answer_undecided" for m in res["missing"])
    kb_items = [m for m in res["missing"] if m["source"] == "knowledge_base"]
    assert [m["kb_reference"] for m in kb_items] == ["website-01"]  # invented kb id rejected

    assert len(res["conflicts"]) == 1 and res["conflicts"][0]["resolved_by"] == "A1"
    assert res["risks"][0]["related_ids"] == ["R2", "M2"]
    assert [(d["from_id"], d["to_id"]) for d in res["dependencies"]] == [("R2", "M2")]
    assert res["follow_up_questions"][0]["resolves"] == ["M2"]

    c = res["clarity"]
    total = c["confirmed"] + c["unclear"] + c["missing"] + c["open_conflicts"]
    assert c["score"] == round(100 * c["confirmed"] / total)
    node_ids = {n["id"] for n in res["graph_nodes"]}
    assert all(e["source"] in node_ids and e["target"] in node_ids for e in res["graph_edges"])


def test_progress_events_cover_every_agent(client):
    events = _run_analysis(client)
    finished = {e["agent"] for e in events if e["type"] == "agent" and e["status"] in {"done", "skipped"}}
    assert {"intent", "extraction", "ambiguity", "contradiction", "risk", "clarification", "validator"} <= finished


def test_missing_api_key_gives_clear_error(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_AUTH_TOKEN", raising=False)
    from app.llm import ClaudeLLM
    from app.main import app
    app.state.llm = ClaudeLLM()
    app.state.kb = StubKB()
    with TestClient(app) as c:
        r = c.post("/api/clarify", json={"request": REQUEST})
        assert r.status_code == 503
        assert "LLM_API_KEY" in r.json()["detail"]
        assert c.get("/api/health").json()["llm_configured"] is False


def test_rejects_too_short_requests(client):
    assert client.post("/api/clarify", json={"request": "hi"}).status_code == 422


def test_scene_classifier_prefers_business_domain():
    from app.scene import classify
    assert classify("bakery website", REQUEST) == "restaurant"
    assert classify("college fest", "tech fest for 1,500 students") == "campus"
    assert classify("event", "We are organising a college technology festival in March with a hackathon") == "campus"
    assert classify("vendor onboarding", "onboard a new packaging vendor") == "supply"
    assert classify("", "Launch campaign for our new cold-brew coffee") == "marketing"
    assert classify("", "A telemedicine app so patients can book a doctor") == "healthcare"
    assert classify("", "A travel planning platform with itineraries and hotel booking") == "travel"
    assert classify("", "An online store for handmade jewellery with cart and checkout") == "retail"
    assert classify("", "Product launch for our new smart water bottle") == "product"
    assert classify("community garden", "shared garden plots") == "general"
    assert classify("", "An inventory management system for our chain of five pharmacies") == "supply"
    assert classify("", "A business analytics dashboard for our D2C clothing brand") == "software"
    assert classify("", "Automate customer support for our electronics store with a chatbot") == "software"


def test_scope_check_drops_unknown_ids(client):
    r = client.post("/api/scope-check", json={"request": REQUEST, "addition": "Photo upload for cake designs",
                                              "scope": [{"id": "R1", "text": "Custom cake ordering online", "status": "confirmed"}]})
    assert r.status_code == 200, r.text
    assert r.json()["verdict"] == "related" and r.json()["related_ids"] == ["R1"]


def test_scope_check_overlap_without_ids_becomes_new(client):
    from app.main import app
    app.state.llm.outputs[ScopeVerdictOut] = ScopeVerdictOut(verdict="already_covered", related_ids=["ZZ"], impact="i", reason="r")
    r = client.post("/api/scope-check", json={"request": REQUEST, "addition": "A mobile app", "scope": []})
    assert r.json()["verdict"] == "new" and r.json()["related_ids"] == []


def test_deliverables_must_cite_confirmed_requirements(client):
    r = client.post("/api/deliverables", json={"request": REQUEST, "requirements": [{"id": "R1", "statement": "Custom cake ordering online"}]})
    assert r.status_code == 200, r.text
    d = r.json()["deliverables"]
    assert [x["title"] for x in d] == ["Cake ordering flow"] and d[0]["requirement_ids"] == ["R1"]
    assert client.post("/api/deliverables", json={"request": REQUEST, "requirements": []}).status_code == 422


def test_clarify_and_analysis_report_scene(client):
    assert client.post("/api/clarify", json={"request": REQUEST}).json()["scene"] == "restaurant"
    assert _run_analysis(client)[-1]["data"]["scene"] == "restaurant"


def test_decision_options_are_filtered_to_known_ids(client):
    r = client.post("/api/decision-options", json={"request": REQUEST, "items": [
        {"id": "M2", "decision": "Payment gateway selection", "detail": "Provider not named"}]})
    assert r.status_code == 200, r.text
    opts = r.json()["options"]
    assert list(opts) == ["M2"]                       # unknown id "ZZ" dropped
    assert "Other" not in opts["M2"] and len(opts["M2"]) == 3


def test_resolved_decision_answers_become_evidence(client):
    """A Decision Quest answer is sent as an extra answer; it is quotable evidence like any other."""
    body = {"request": REQUEST, "answers": [
        {"question_id": "Q1", "question": "At launch, how will customers get orders?", "selected": "Pickup only"},
        {"question_id": "DQ-M2", "question": "Payment gateway selection", "selected": "Other", "other_text": "Bank payment gateway"},
    ]}
    events = []
    with client.stream("POST", "/api/analyze", json=body) as r:
        for line in r.iter_lines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    res = events[-1]["data"]
    assert [a["text"] for a in res["answers"]] == ["Pickup only", "Bank payment gateway"]


def test_llm_api_key_and_env_local_are_read(tmp_path):
    """LLM_API_KEY works as the provider-neutral key; real environment variables win over files."""
    import os
    import subprocess
    import sys
    code = ("from app.config import settings, llm_credentials_present;"
            "print(settings.provider, settings.gemini_api_key, llm_credentials_present())")
    env = {k: v for k, v in os.environ.items() if not k.endswith("API_KEY") and k != "BRIEFLY_PROVIDER"}
    env["LLM_API_KEY"] = "test-key-123"
    out = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, cwd=os.path.dirname(os.path.dirname(__file__)))
    assert out.stdout.split() == ["gemini", "test-key-123", "True"], out.stderr


def test_multi_select_unanswered_and_undecided_answers():
    from app.models import Answer
    from app.text import answer_units, is_undecided
    units = answer_units([
        Answer(question_id="Q1", question="Channels?", selected=["Instagram", "WhatsApp"]),
        Answer(question_id="Q2", question="Owner?", selected=[]),                                  # unanswered: skipped
        Answer(question_id="Q3", question="Date?", selected=["Not decided yet"], note="Probably after exams"),
        Answer(question_id="Q4", question="Payment?", selected=["Other"], other_text="Cash on pickup"),
        Answer(question_id="Q5", question="Budget?", selected="₹25,000-₹50,000"),                  # legacy single string
    ])
    assert [u.id for u in units] == ["A1", "A2", "A3", "A4", "A5"]
    assert units[0].text == "Instagram; WhatsApp" and not is_undecided(units[0])
    assert units[1].skipped and is_undecided(units[1])
    assert is_undecided(units[2]) and "Probably after exams" in units[2].text
    assert units[3].text == "Cash on pickup"
    assert units[4].text == "₹25,000-₹50,000"


def test_multi_select_answers_flow_through_analysis(client):
    body = {"request": REQUEST, "answers": [
        {"question_id": "Q1", "question": "How will customers get orders?", "selected": ["Pickup only"]},
        {"question_id": "Q2", "question": "Which payment methods?", "selected": ["UPI", "Cards"]},
        {"question_id": "Q3", "question": "Skipped?", "selected": []},
    ]}
    events = []
    with client.stream("POST", "/api/analyze", json=body) as r:
        for line in r.iter_lines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    res = events[-1]["data"]
    assert [a["text"] for a in res["answers"]] == ["Pickup only", "UPI; Cards", "Not answered"]
    skipped = [m for m in res["missing"] if m["decision"] == "Skipped?"]
    assert skipped and "skipped" in skipped[0]["what_is_missing"]


def test_currency_defaults_to_inr_and_preserves_explicit_currency():
    from app.currency import currency_note, detect_currencies, format_inr
    assert format_inr(100000) == "₹1,00,000" and format_inr(2500000) == "₹25,00,000" and format_inr(999) == "₹999"
    assert detect_currencies("Budget is under $5,000") == ["USD"]
    assert detect_currencies("Budget around 2 lakh") == ["INR"]
    assert detect_currencies("We need a website") == []
    assert "₹" in currency_note("We need a website") and "Indian" in currency_note("We need a website")
    note = currency_note("The budget is under $5,000.")
    assert "USD" in note and "never convert" in note


def test_agent_prompts_carry_the_currency_rule(client):
    from app.main import app
    seen = []
    llm = app.state.llm
    orig = llm.structured

    async def spy(*, system, prompt, schema, effort=None):
        seen.append(prompt)
        return await orig(system=system, prompt=prompt, schema=schema, effort=effort)
    llm.structured = spy
    client.post("/api/clarify", json={"request": "We need a bakery website with online cake orders and delivery."})
    assert seen and all("<currency>" in p and "₹" in p for p in seen)


def test_clarify_stream_reports_real_stages(client):
    events = []
    with client.stream("POST", "/api/clarify/stream", json={"request": REQUEST}) as r:
        assert r.status_code == 200
        for line in r.iter_lines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    assert [e["stage"] for e in events if e["type"] == "stage"] == ["reading", "retrieving", "questions"]
    assert events[-1]["type"] == "result" and len(events[-1]["data"]["questions"]) == 5


def test_secrets_are_redacted(monkeypatch):
    from app.config import redact
    monkeypatch.setenv("LLM_API_KEY", "test-secret-value-123")
    assert redact("upstream said test-secret-value-123 is bad") == "upstream said [redacted] is bad"


def test_clarify_waits_for_the_knowledge_base_before_retrieving(client):
    """On serverless hosts the background index build can be paused; clarification must wait for it, not skip RAG."""
    from app.main import app

    class SlowKB(StubKB):
        ready = False

        def ensure_ready(self):
            self.ready = True
            return True

        def retrieve(self, query, top_k=10):
            assert self.ready, "retrieved before the index was ready"
            return super().retrieve(query, top_k)

    app.state.kb = SlowKB()
    r = client.post("/api/clarify", json={"request": REQUEST})
    assert r.status_code == 200, r.text
    assert [k["id"] for k in r.json()["knowledge_used"]] == ["website-01"]
    assert app.state.kb.ready
