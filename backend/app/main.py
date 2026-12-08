"""BRIEFLY AI - FastAPI application."""
from __future__ import annotations

import asyncio
import json
import logging
import warnings
from contextlib import asynccontextmanager

warnings.filterwarnings("ignore", category=SyntaxWarning, module="pysbd")

from fastapi import FastAPI, HTTPException, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse, StreamingResponse  # noqa: E402

from . import orchestrator  # noqa: E402
from .config import llm_credentials_present, settings  # noqa: E402
from .config import active_model  # noqa: E402
from .llm import LLMError, make_llm  # noqa: E402
from .agents import decisions  # noqa: E402
from .models import AnalyzeRequest, ClarifyRequest, ClarifyResponse, DecisionOptionsRequest, DecisionOptionsResponse  # noqa: E402
from .rag.knowledge import knowledge_base  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("briefly")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.llm = getattr(app.state, "llm", None) or make_llm()
    app.state.kb = getattr(app.state, "kb", None) or knowledge_base
    # Index the knowledge base in the background so the server answers health checks immediately.
    asyncio.get_running_loop().run_in_executor(None, app.state.kb.build)
    yield


app = FastAPI(title="BRIEFLY AI", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(LLMError)
async def llm_error_handler(_: Request, exc: LLMError) -> JSONResponse:
    log.warning("LLM error: %s (%s)", exc.user_message, exc.__cause__ or exc)
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.user_message})


def _check_request(text: str) -> str:
    text = text.strip()
    if len(text) < settings.min_request_chars:
        raise HTTPException(422, f"Please describe your idea in at least {settings.min_request_chars} characters.")
    if len(text) > settings.max_request_chars:
        raise HTTPException(422, f"Please keep the request under {settings.max_request_chars} characters.")
    return text


@app.get("/api/health")
async def health(request: Request) -> dict:
    kb = request.app.state.kb
    return {
        "status": "ok",
        "llm_configured": llm_credentials_present(),
        "provider": settings.provider,
        "model": active_model(),
        "rag_ready": kb.ready,
        "rag_error": kb.error,
        "knowledge_items": len(kb.chunks),
        "agents": [v for k, v in orchestrator.AGENTS.items() if k not in {"rag", "validator"}],
    }


@app.post("/api/clarify", response_model=ClarifyResponse)
async def clarify(body: ClarifyRequest, request: Request) -> ClarifyResponse:
    text = _check_request(body.request)
    return await orchestrator.clarify(text, request.app.state.llm, request.app.state.kb)


@app.post("/api/decision-options", response_model=DecisionOptionsResponse)
async def decision_options(body: DecisionOptionsRequest, request: Request) -> DecisionOptionsResponse:
    """Suggest answer options for open decisions (Decision Quest). Suggestions only; nothing is confirmed here."""
    text = _check_request(body.request)
    if not body.items:
        return DecisionOptionsResponse(options={})
    if len(body.items) > 15:
        raise HTTPException(422, "Too many decisions at once.")
    return DecisionOptionsResponse(options=await decisions.suggest(text, body.items, request.app.state.llm))


@app.post("/api/analyze")
async def analyze(body: AnalyzeRequest, request: Request) -> StreamingResponse:
    body.request = _check_request(body.request)
    if len(body.answers) > 25:
        raise HTTPException(422, "Too many answers.")

    async def stream():
        try:
            async for event in orchestrator.analyse(body, request.app.state.llm, request.app.state.kb):
                yield f"data: {json.dumps(event)}\n\n"
        except LLMError as exc:
            log.warning("Analysis failed: %s (%s)", exc.user_message, exc.__cause__ or exc)
            yield f"data: {json.dumps({'type': 'error', 'message': exc.user_message})}\n\n"
        except Exception:
            log.exception("Unexpected analysis failure")
            yield f"data: {json.dumps({'type': 'error', 'message': 'Something went wrong while analysing. Please try again.'})}\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
