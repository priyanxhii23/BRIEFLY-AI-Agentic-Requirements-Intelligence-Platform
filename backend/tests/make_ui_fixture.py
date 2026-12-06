"""Generate UI test fixtures by running the real pipeline with the scripted test double.

Usage (from backend/):  python -m tests.make_ui_fixture ../frontend/e2e/fixtures
The output is only used by the frontend's Playwright tests; the running app never reads it.
"""
from __future__ import annotations

import json
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")

from fastapi.testclient import TestClient  # noqa: E402

from app.agents.clarification import MCQOut, MCQSet  # noqa: E402
from tests.test_pipeline import REQUEST, ScriptedLLM, StubKB  # noqa: E402


def main(out_dir: str) -> None:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    llm = ScriptedLLM()
    llm.outputs[MCQSet] = MCQSet(questions=[
        MCQOut(question="At launch, how will customers get their cakes?", why="This decides whether delivery tracking is in scope.",
               addresses="pickup vs delivery", options=["Pickup only", "Delivery only", "Both pickup and delivery"], allow_other=False, include_not_decided=True),
        MCQOut(question="Who will process online payments?", why="UPI payments cannot be built until a provider is chosen.",
               addresses="payment gateway", options=["Our bank's payment gateway", "A payment service like a UPI aggregator"], allow_other=True, include_not_decided=True),
        MCQOut(question="Should customers need an account to order?", why="It changes the checkout flow and what data you store.",
               addresses="accounts", options=["Guest checkout", "Account required", "Optional account"], allow_other=False, include_not_decided=False),
        MCQOut(question="When should the loyalty programme start?", why="Your request says 'maybe', so its scope is open.",
               addresses="loyalty", options=["At launch", "In a later phase", "Not needed"], allow_other=False, include_not_decided=True),
        MCQOut(question="How should staff hear about new orders?", why="Orders need someone to act on them quickly.",
               addresses="notifications", options=["WhatsApp message", "Email", "A dashboard with alerts"], allow_other=True, include_not_decided=True),
    ])
    from app.main import app
    app.state.llm = llm
    app.state.kb = StubKB()
    with TestClient(app) as c:
        clar = c.post("/api/clarify", json={"request": REQUEST}).json()
        (out / "clarify.json").write_text(json.dumps(clar, indent=1))
        body = {"request": REQUEST, "answers": [
            {"question_id": "Q1", "question": clar["questions"][0]["question"], "selected": "Pickup only"},
            {"question_id": "Q2", "question": clar["questions"][1]["question"], "selected": "Not decided yet"},
        ]}
        with c.stream("POST", "/api/analyze", json=body) as r:
            sse = "".join(line + "\n" for line in r.iter_lines())
        (out / "analyze.sse").write_text(sse)
    (out / "health.json").write_text(json.dumps({"status": "ok", "llm_configured": True, "model": "test-double",
                                                "rag_ready": True, "knowledge_items": 127}))
    print("fixtures written to", out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../frontend/e2e/fixtures")
