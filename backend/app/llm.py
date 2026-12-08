"""Thin, typed wrapper around the Claude API.

Every agent calls `LLM.structured(...)`, which returns a validated Pydantic
object (structured outputs) or raises one of the `LLMError` subclasses below,
which the API layer turns into clear user-facing messages.
"""
from __future__ import annotations

from typing import Protocol, TypeVar

import anthropic
from pydantic import BaseModel

from .config import llm_credentials_present, settings

T = TypeVar("T", bound=BaseModel)


class LLMError(Exception):
    user_message = "The AI engine could not complete this step."
    status_code = 502


class LLMNotConfigured(LLMError):
    user_message = (
        "The AI engine is not configured: the server has no API key. "
        "Add LLM_API_KEY=your-key to backend/.env.local (or set it in the host's environment variables) and restart the backend."
    )
    status_code = 503


class LLMAuthError(LLMError):
    user_message = "The server's Anthropic API key was rejected. Check LLM_API_KEY (or ANTHROPIC_API_KEY)."
    status_code = 503


class LLMRateLimited(LLMError):
    user_message = "The AI engine is busy (rate limited). Please wait a moment and try again."
    status_code = 429


class LLMUnavailable(LLMError):
    user_message = "The AI engine could not be reached. Please try again shortly."
    status_code = 502


class LLMRefused(LLMError):
    user_message = "The AI model declined to analyse this request. Try rephrasing it."
    status_code = 422


class LLM(Protocol):
    model: str

    async def structured(self, *, system: str, prompt: str, schema: type[T], effort: str | None = None) -> T: ...


def make_llm() -> "LLM":
    """Pick the LLM provider from configuration (Gemini if its key is set, else Claude)."""
    if settings.provider == "gemini":
        from .llm_gemini import GeminiLLM  # imported lazily so google-genai is only needed when used

        return GeminiLLM()
    return ClaudeLLM()


class ClaudeLLM:
    """Claude via the official SDK, with structured outputs validated against Pydantic schemas."""

    def __init__(self, model: str | None = None, effort: str | None = None) -> None:
        self.model = model or settings.model
        self.effort = effort or settings.effort
        self._client: anthropic.AsyncAnthropic | None = None

    def _get_client(self) -> anthropic.AsyncAnthropic:
        if self._client is None:
            if not llm_credentials_present():
                raise LLMNotConfigured()
            self._client = anthropic.AsyncAnthropic(timeout=180.0, max_retries=2)
        return self._client

    async def structured(self, *, system: str, prompt: str, schema: type[T], effort: str | None = None) -> T:
        client = self._get_client()
        request = dict(
            model=self.model,
            max_tokens=16000,
            system=system,
            messages=[{"role": "user", "content": prompt}],
            output_format=schema,
            output_config={"effort": effort or self.effort},
        )
        try:
            try:
                # Server-side refusal fallback: a policy decline on the primary model
                # is retried automatically on a fallback model inside the same call.
                response = await client.beta.messages.parse(
                    **request, betas=["server-side-fallback-2026-07-01"], fallbacks="default"
                )
            except anthropic.BadRequestError as exc:
                if "fallback" not in str(exc).lower():
                    raise
                # Account or model without the fallback feature: run the plain request instead.
                response = await client.messages.parse(**request)
        except anthropic.AuthenticationError as exc:
            raise LLMAuthError() from exc
        except anthropic.PermissionDeniedError as exc:
            raise LLMAuthError() from exc
        except anthropic.RateLimitError as exc:
            raise LLMRateLimited() from exc
        except anthropic.BadRequestError as exc:
            err = LLMError()
            err.user_message = f"The AI engine rejected the request: {exc.message}"
            raise err from exc
        except anthropic.APIStatusError as exc:
            raise LLMUnavailable() from exc
        except anthropic.APIConnectionError as exc:
            raise LLMUnavailable() from exc

        if response.stop_reason == "refusal":
            raise LLMRefused()
        if response.stop_reason == "max_tokens" or response.parsed_output is None:
            err = LLMError()
            err.user_message = "The AI engine returned an incomplete answer. Please try again."
            raise err
        return response.parsed_output
