"""Runtime configuration, read once from environment variables (.env supported)."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

VALID_EFFORTS = {"low", "medium", "high", "xhigh", "max"}


def _origins() -> list[str]:
    raw = os.getenv("BRIEFLY_CORS_ORIGINS", "http://localhost:3000")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


@dataclass(frozen=True)
class Settings:
    model: str = field(default_factory=lambda: os.getenv("BRIEFLY_MODEL", "claude-opus-5-5"))
    effort: str = field(default_factory=lambda: os.getenv("BRIEFLY_EFFORT", "low"))
    cors_origins: list[str] = field(default_factory=_origins)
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


def llm_credentials_present() -> bool:
    """True when the Anthropic SDK has an obvious credential to use.

    The SDK can also authenticate with an `ant auth login` profile, which we
    cannot cheaply detect, so a missing variable is reported as 'not configured'
    while a real call still gets a chance to succeed.
    """
    return bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN"))
