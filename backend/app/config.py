"""Runtime configuration, read once from environment variables.

Local files are supported: backend/.env.local (preferred) and backend/.env. Both are git-ignored.
LLM_API_KEY is a provider-neutral name for the key: it is used by whichever provider is active
(Gemini by default). Provider-specific names (GEMINI_API_KEY, ANTHROPIC_API_KEY) still work.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
# Real environment variables win; then .env.local; then .env (load_dotenv never overrides).
load_dotenv(BACKEND_DIR / ".env.local")
load_dotenv(BACKEND_DIR / ".env")

VALID_EFFORTS = {"low", "medium", "high", "xhigh", "max"}


def _origins() -> list[str]:
    raw = os.getenv("BRIEFLY_CORS_ORIGINS", "http://localhost:3000")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


def _provider() -> str:
    explicit = os.getenv("BRIEFLY_PROVIDER", "").strip().lower()
    if explicit in {"gemini", "anthropic"}:
        return explicit
    # Auto-detect: prefer whichever key is present, Gemini first (it has a free tier).
    if os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("LLM_API_KEY"):
        return "gemini"
    return "anthropic"


def _neutral_key() -> str:
    return os.getenv("LLM_API_KEY", "").strip()


@dataclass(frozen=True)
class Settings:
    provider: str = field(default_factory=_provider)
    model: str = field(default_factory=lambda: os.getenv("BRIEFLY_MODEL", "claude-opus-5-5"))
    effort: str = field(default_factory=lambda: os.getenv("BRIEFLY_EFFORT", "low"))
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or _neutral_key())
    gemini_model: str = field(default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest"))
    cors_origins: list[str] = field(default_factory=_origins)
    # Optional regex for extra allowed origins, e.g. Vercel preview URLs: https://briefly-ai-.*\.vercel\.app
    cors_origin_regex: str | None = field(default_factory=lambda: os.getenv("BRIEFLY_CORS_ORIGIN_REGEX") or None)
    chroma_dir: Path = field(
        default_factory=lambda: (BACKEND_DIR / os.getenv("BRIEFLY_CHROMA_DIR", ".chroma")).resolve()
    )
    knowledge_dir: Path = BACKEND_DIR / "knowledge_base"
    max_request_chars: int = 6000
    min_request_chars: int = 15

    def __post_init__(self) -> None:
        if self.effort not in VALID_EFFORTS:
            object.__setattr__(self, "effort", "low")


settings = Settings()

# The Anthropic SDK reads ANTHROPIC_API_KEY itself; let LLM_API_KEY feed it when Claude is selected.
if settings.provider == "anthropic" and _neutral_key() and not os.getenv("ANTHROPIC_API_KEY"):
    os.environ["ANTHROPIC_API_KEY"] = _neutral_key()


def llm_credentials_present() -> bool:
    """True when the selected provider has a credential configured.

    For Anthropic, the SDK can also authenticate with an `ant auth login` profile,
    which we cannot cheaply detect, so a missing variable is reported as
    'not configured' while a real call still gets a chance to succeed.
    """
    if settings.provider == "gemini":
        return bool(settings.gemini_api_key)
    return bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN"))


def active_model() -> str:
    return settings.gemini_model if settings.provider == "gemini" else settings.model


def _secrets() -> list[str]:
    vals = [os.getenv(k, "") for k in ("LLM_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN")]
    return [v for v in vals if len(v) >= 8]


def redact(text: str) -> str:
    """Remove any configured secret from a message before it is logged or sent to a browser."""
    for v in _secrets():
        text = text.replace(v, "[redacted]")
    return text
