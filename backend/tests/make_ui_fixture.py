"""Generate UI test fixtures by running the real pipeline with a scripted test double.

Usage (from backend/):  python -m tests.make_ui_fixture ../frontend/e2e/fixtures

The request is the college technology festival sample. The agent outputs below are
scripted (no AI is called), but everything after them is the real backend: sentence
segmentation, evidence verification, the status gate, id validation, clarity score,
graph, scene classification and the SSE stream. The running app never reads these files.
"""
from __future__ import annotations

import json
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")

from fastapi.testclient import TestClient  # noqa: E402

from app.agents.ambiguity import AmbiguityOutput, MissingOut, UnclearOut  # noqa: E402
from app.agents.base import Quote  # noqa: E402
from app.agents.clarification import FollowUpOut, FollowUpOutput, MCQOut, MCQSet  # noqa: E402
from app.agents.contradiction import ConflictOut, ContradictionOutput  # noqa: E402
from app.agents.decisions import DecisionOptionSet, DecisionOptionsOut  # noqa: E402
from app.agents.extraction import ExtractedRequirement, ExtractionOutput  # noqa: E402
from app.agents.intent import IntentOutput  # noqa: E402
from app.agents.risk import DependencyOut, RiskOut, RiskOutput  # noqa: E402
from app.agents.scope import DeliverableOut, DeliverableSet, ScopeVerdictOut  # noqa: E402
from app.models import KBReference, PreliminaryAnalysis  # noqa: E402

REQUEST = (
    "We are organising a college technology festival in March for approximately 1,500 students. "
    "It should include a hackathon, workshops and a cultural night. "
    "We have some interested sponsors, but no venue has been booked yet. "
    "We are considering a combination of campus and outdoor spaces. "
    "The budget is under $5,000."
)

QUESTIONS = [
    ("Which spaces should the festival use?", "No venue is booked, and the hackathon and cultural night need different spaces.",
     ["Campus auditorium and halls", "Outdoor grounds", "Sports complex"]),
    ("How will students register?", "1,500 people need a clear way to sign up and check in.",
     ["Free online registration", "Paid tickets", "Free for students, paid for outsiders"]),
    ("How should the budget be split?", "Under $5,000 has to cover venue, food, prizes and production.",
     ["Mostly prizes and food", "Mostly venue and production", "Equal split"]),
    ("What happens if sponsors don't commit?", "Sponsor interest is not yet money in hand.",
     ["Scale the festival down", "Charge a small entry fee", "Ask the college for funds"]),
    ("Who runs the cultural night?", "It needs an owner for performers, sound and safety.",
     ["Student cultural committee", "An external event company", "Faculty coordinators"]),
]


class Scripted:
    model = "test-double"

    def __init__(self) -> None:
        self.outputs: dict = {}

    async def structured(self, *, system, prompt, schema, effort=None):
        return self.outputs[schema]


class KB:
    ready = True
    error = None
    chunks = [object()] * 4

    def build(self):
        pass

    def retrieve(self, query, top_k=10):
        return [
            KBReference(id="event-03", domain="event", category="Checklist: venue", text="Venue booking with a backup for outdoor sessions.", score=0.71),
            KBReference(id="event-07", domain="event", category="Checklist: safety", text="Crowd safety, first aid and permissions for large gatherings.", score=0.64),
        ]

    def coverage_gaps(self, items, texts, threshold=0.55):
        return items


def outputs(second: bool) -> dict:
    reqs = [
        ExtractedRequirement(category="date", statement="Festival held in March", evidence=[Quote(unit_id="S1", quote="college technology festival in March")]),
        ExtractedRequirement(category="audience", statement="About 1,500 student attendees", evidence=[Quote(unit_id="S1", quote="approximately 1,500 students")]),
        ExtractedRequirement(category="feature", statement="Hackathon, workshops and a cultural night", evidence=[Quote(unit_id="S2", quote="a hackathon, workshops and a cultural night")]),
        ExtractedRequirement(category="budget", statement="Total budget under $5,000", evidence=[Quote(unit_id="S5", quote="The budget is under $5,000")]),
        ExtractedRequirement(category="feature", statement="Events across campus halls and outdoor grounds", evidence=[Quote(unit_id="A1", quote="Campus auditorium and halls; Outdoor grounds")]),
        ExtractedRequirement(category="responsibility", statement="Student council runs the cultural night with faculty support", evidence=[Quote(unit_id="A5", quote="Student council with faculty support")]),
        # An invented requirement: its quote is not in the request, so the gate must downgrade it.
        ExtractedRequirement(category="feature", statement="Live streaming of every session", evidence=[Quote(unit_id="S2", quote="live stream all sessions")]),
    ]
    missing = [
        MissingOut(decision="Venue booking", what_is_missing="No venue has been booked for March.", why_it_matters="Every session depends on having confirmed spaces.", kb_reference="event-03"),
        MissingOut(decision="Weather backup for outdoor sessions", what_is_missing="No plan if it rains.", why_it_matters="Outdoor events can be cancelled at short notice."),
        MissingOut(decision="Crowd safety and permissions", what_is_missing="No safety or permission plan for 1,500 people.", why_it_matters="Large gatherings usually need college approval and first aid.", kb_reference="event-07"),
    ]
    if second:
        reqs.append(ExtractedRequirement(category="feature", statement="Venue: main auditorium plus sports ground",
                                         evidence=[Quote(unit_id="A6", quote="Main auditorium plus sports ground")]))
        missing = missing[1:]
    return {
        PreliminaryAnalysis: PreliminaryAnalysis(
            objective="Run a March technology festival for about 1,500 students", project_type="college technology festival",
            explicit_requirements=["hackathon", "workshops", "cultural night"], vague_expressions=["some interested sponsors"],
            missing_decisions=["venue", "registration"], possible_contradictions=["1,500 students on under $5,000"], needs_clarification=["venue"]),
        MCQSet: MCQSet(questions=[MCQOut(question=q, why=w, addresses="x", options=o, allow_other=True, include_not_decided=True,
                                         multi_select=(i in (0, 2))) for i, (q, w, o) in enumerate(QUESTIONS)]),
        IntentOutput: IntentOutput(project_title="College Technology Festival", overview="A three-part technology festival for about 1,500 students in March: a hackathon, workshops and a cultural night.",
                                   objective="Run a March technology festival for about 1,500 students", intended_outcomes=["a well-attended festival"],
                                   project_type="college technology festival", audience="College students"),
        ExtractionOutput: ExtractionOutput(requirements=reqs, deliverables=["Festival schedule", "Registration page", "Sponsor package"]),
        AmbiguityOutput: AmbiguityOutput(
            unclear=[UnclearOut(statement="Sponsor support", reason="Sponsors are interested but nothing is committed.", unit_id="S3", quote="some interested sponsors")],
            missing=missing),
        ContradictionOutput: ContradictionOutput(conflicts=[ConflictOut(
            summary="1,500 attendees on a budget under $5,000", a_unit_id="S1", a_quote="approximately 1,500 students",
            b_unit_id="S5", b_quote="The budget is under $5,000",
            explanation="That is about $3 per person, which may not cover venue, food, prizes and safety for all three events.")]),
        RiskOutput: RiskOutput(risks=[], dependencies=[]),  # filled in after the ids are known
        FollowUpOutput: FollowUpOutput(follow_up_questions=[
            FollowUpOut(question="Which venue can host the hackathon and the cultural night in March?", why="Nothing can be scheduled without it.", priority="P1", resolves=[]),
            FollowUpOut(question="How much have sponsors actually committed, and by when?", why="It decides whether the budget is enough.", priority="P1", resolves=[]),
            FollowUpOut(question="Who approves events with 1,500 people on campus?", why="Permissions take time.", priority="P2", resolves=[]),
        ], next_steps=["Shortlist two venues and request quotes", "Confirm sponsor amounts in writing", "Draft a budget split for the three events"]),
        DecisionOptionSet: DecisionOptionSet(items=[]),
        ScopeVerdictOut: ScopeVerdictOut(verdict="scope_expanding", related_ids=[], impact="Adds a large paid performance that the current budget does not cover.",
                                         reason="A headline concert is a new event on top of the three already planned."),
        DeliverableSet: DeliverableSet(deliverables=[]),
    }


def run(c: TestClient, body: dict) -> tuple[str, dict]:
    with c.stream("POST", "/api/analyze", json=body) as r:
        sse = "".join(line + "\n" for line in r.iter_lines())
    res = json.loads([ln for ln in sse.splitlines() if ln.startswith("data: ")][-1][6:])["data"]
    return sse, res


def wire_risks(llm: Scripted, res: dict) -> None:
    """Point the scripted risk output at the real ids the validator assigned."""
    rid = {c["statement"]: c["id"] for c in res["confirmed"]}
    mid = {m["decision"]: m["id"] for m in res["missing"]}
    venue = mid.get("Venue booking")
    events = rid["Hackathon, workshops and a cultural night"]
    budget = rid["Total budget under $5,000"]
    risks = [RiskOut(title="Budget may not cover 1,500 attendees", description="About $3 per person.", impact="Cuts to food, prizes or safety.", severity="high", related_ids=[budget]),
             RiskOut(title="Weather can cancel outdoor sessions", description="No backup plan yet.", impact="Last-minute cancellations.", severity="medium",
                     related_ids=[mid["Weather backup for outdoor sessions"]])]
    deps = [DependencyOut(from_id=events, to_id=mid["Crowd safety and permissions"], relation="needs", explanation="Large events need approval first.")]
    if venue:
        risks.insert(0, RiskOut(title="No venue booked for March", description="Spaces fill early in the term.", impact="The festival date could slip.", severity="high", related_ids=[venue, events]))
        deps.insert(0, DependencyOut(from_id=events, to_id=venue, relation="is blocked by", explanation="Sessions cannot be scheduled without a venue."))
    llm.outputs[RiskOutput] = RiskOutput(risks=risks, dependencies=deps)


def main(out_dir: str) -> None:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*"):
        old.unlink()
    llm = Scripted()
    llm.outputs = outputs(second=False)
    from app.main import app
    app.state.llm = llm
    app.state.kb = KB()
    with TestClient(app) as c:
        clar = c.post("/api/clarify", json={"request": REQUEST}).json()
        assert clar["scene"] == "campus", clar["scene"]
        (out / "clarify.json").write_text(json.dumps(clar, indent=1))
        with c.stream("POST", "/api/clarify/stream", json={"request": REQUEST}) as r:
            (out / "clarify-stream.sse").write_text("".join(line + "\n" for line in r.iter_lines()))
        qs = clar["questions"]
        # Q1 multi-select (two spaces), Q2 single, Q3 "Not decided yet", Q4 skipped, Q5 "Other" with the person's own words.
        picks = [(["Campus auditorium and halls", "Outdoor grounds"], None), (["Free online registration"], None), (["Not decided yet"], None),
                 ([], None), (["Other"], "Student council with faculty support")]
        body = {"request": REQUEST, "preliminary": clar["preliminary"],
                "answers": [{"question_id": q["id"], "question": q["question"], "selected": p, "other_text": o} for q, (p, o) in zip(qs, picks)]}
        _, first = run(c, body)
        wire_risks(llm, first)
        sse, res = run(c, body)
        (out / "analyze.sse").write_text(sse)

        items = [{"id": m["id"], "decision": m["decision"], "detail": m["why_it_matters"]} for m in res["missing"]]
        options = {"Venue booking": ["Main auditorium plus sports ground", "Two lecture halls and the lawn", "Rent an external hall"],
                   "Weather backup for outdoor sessions": ["Move indoors to the gym", "Rent a large tent", "Reschedule within the week"],
                   "Crowd safety and permissions": ["Student council and campus security", "Hire event security", "Faculty committee approves"],
                   "How should the budget be split?": ["Prizes 40%, food 40%, other 20%", "Venue and production first", "Equal thirds"]}
        llm.outputs[DecisionOptionSet] = DecisionOptionSet(items=[DecisionOptionsOut(id=i["id"], options=options.get(i["decision"], ["Option A", "Option B"])) for i in items])
        (out / "decision-options.json").write_text(json.dumps(c.post("/api/decision-options", json={"request": REQUEST, "items": items}).json(), indent=1))

        # Second analysis after a Decision Quest answer for the venue.
        llm.outputs.update({k: v for k, v in outputs(second=True).items() if k in {ExtractionOutput, AmbiguityOutput}})
        venue = next(i for i in items if i["decision"] == "Venue booking")
        body2 = {**body, "answers": [*body["answers"], {"question_id": f"DQ-{venue['id']}", "question": "Venue booking", "selected": "Main auditorium plus sports ground"}]}
        _, tmp = run(c, body2)
        wire_risks(llm, tmp)
        sse2, res2 = run(c, body2)
        (out / "analyze-2.sse").write_text(sse2)

        scope = [{"id": x["id"], "text": x["statement"], "status": "confirmed"} for x in res2["confirmed"]]
        (out / "scope-check.json").write_text(json.dumps(c.post("/api/scope-check", json={"request": REQUEST, "scope": scope, "addition": "Add a celebrity DJ concert on the last night"}).json(), indent=1))

        rid = {x["statement"]: x["id"] for x in res2["confirmed"]}
        llm.outputs[DeliverableSet] = DeliverableSet(deliverables=[
            DeliverableOut(title="Hackathon brief and judging rubric", phase="Plan", priority="High", requirement_ids=[rid["Hackathon, workshops and a cultural night"]]),
            DeliverableOut(title="Workshop schedule and speaker list", phase="Design", priority="Medium", requirement_ids=[rid["Hackathon, workshops and a cultural night"]]),
            DeliverableOut(title="Venue floor plan for auditorium and ground", phase="Design", priority="High", requirement_ids=[rid["Venue: main auditorium plus sports ground"]]),
            DeliverableOut(title="Budget sheet under $5,000", phase="Plan", priority="High", requirement_ids=[rid["Total budget under $5,000"]]),
            DeliverableOut(title="Cultural night run sheet", phase="Launch", priority="Medium", requirement_ids=[rid["Hackathon, workshops and a cultural night"]]),
            DeliverableOut(title="Invented item", phase="Build", priority="Low", requirement_ids=["R99"]),
        ])
        reqs = [{"id": x["id"], "statement": x["statement"]} for x in res2["confirmed"]]
        (out / "deliverables.json").write_text(json.dumps(c.post("/api/deliverables", json={"request": REQUEST, "requirements": reqs}).json(), indent=1))

    (out / "health.json").write_text(json.dumps({"status": "ok", "llm_configured": True, "model": "test-double", "rag_ready": True, "knowledge_items": 127}))
    print("fixtures written to", out)
    print(" first:", res["clarity"]["score"], [x["statement"] for x in res["confirmed"]], [m["decision"] for m in res["missing"]], [u["statement"] for u in res["unclear"]])
    print(" second:", res2["clarity"]["score"], len(res2["confirmed"]), [m["decision"] for m in res2["missing"]])


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../frontend/e2e/fixtures")
