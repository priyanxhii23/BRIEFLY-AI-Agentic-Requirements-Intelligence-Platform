"""Google Gemini implementation of the LLM protocol.

Same interface as ClaudeLLM: `structured(...)` returns a Pydantic object validated
from Gemini's structured-output JSON, or raises one of the shared LLMError types.
Gemini's free tier returns transient 503 "overloaded" / 429 "rate limit" errors,
so this client retries those with backoff.
"""
from __future__ import annotations

import asyncio
import logging
from typing import TypeVar

from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from .config import settings
from .llm import (
    LLMAuthError,
    LLMError,
    LLMNotConfigured,
    LLMRateLimited,
    LLMRefused,
    LLMUnavailable,
)

log = logging.getLogger("briefly.gemini")
T = TypeVar("T", bound=BaseModel)

_RETRY_CODES = {429, 500, 502, 503, 504}
_MAX_ATTEMPTS = 4
_TIMEOUT_MS = 90_000  # per request; a stuck call becomes a clear "could not be reached" error


class GeminiLLM:
    """Gemini via the google-genai SDK, using structured outputs (response_schema)."""

    def __init__(self, api_key: str | None = None, model: str | None = None) -> None:
        self.api_key = api_key or settings.gemini_api_key
        self.model = model or settings.gemini_model
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if self._client is None:
            if not self.api_key:
                raise LLMNotConfigured()
            # These models are served under the v1beta API surface.
            self._client = genai.Client(api_key=self.api_key, http_options=types.HttpOptions(api_version="v1beta", timeout=_TIMEOUT_MS))
        return self._client

    async def structured(self, *, system: str, prompt: str, schema: type[T], effort: str | None = None) -> T:
        client = self._get_client()
        config = types.GenerateContentConfig(
            system_instruction=system,
            response_mime_type="application/json",
            response_schema=schema,
            temperature=0.0,
        )
        last_exc: Exception | None = None
        for attempt in range(_MAX_ATTEMPTS):
            try:
                response = await asyncio.wait_for(
                    client.aio.models.generate_content(model=self.model, contents=prompt, config=config), timeout=_TIMEOUT_MS / 1000 + 5)
            except errors.APIError as exc:
                code = getattr(exc, "code", None)
                if code in _RETRY_CODES and attempt < _MAX_ATTEMPTS - 1:
                    delay = 2 ** attempt
                    log.warning("Gemini %s on attempt %d; retrying in %ds", code, attempt + 1, delay)
                    last_exc = exc
                    await asyncio.sleep(delay)
                    continue
                raise self._map_error(exc) from exc
            except asyncio.TimeoutError as exc:
                err = LLMUnavailable()
                err.user_message = "The AI engine took too long to answer. Please try again."
                raise err from exc
            except Exception as exc:  # network / transport
                raise LLMUnavailable() from exc

            parsed = response.parsed
            if parsed is not None:
                return parsed  # type: ignore[return-value]
            # No parsed output: surface the reason (safety block, truncation, empty).
            raise self._empty_error(response)

        raise self._map_error(last_exc) if isinstance(last_exc, errors.APIError) else LLMUnavailable()

    @staticmethod
    def _map_error(exc: errors.APIError) -> LLMError:
        code = getattr(exc, "code", None)
        message = str(getattr(exc, "message", "") or exc)
        if code in (401, 403) or "API_KEY_INVALID" in message or "API key not valid" in message:
            err = LLMAuthError()
            err.user_message = "The server's Gemini API key was rejected. Check LLM_API_KEY in backend/.env.local or in the hosting platform's environment variables."
            return err
        if code == 429:
            return LLMRateLimited()
        if code in _RETRY_CODES:
            err = LLMUnavailable()
            err.user_message = "The AI engine (Gemini) is busy right now. Please try again in a moment."
            return err
        if code == 400:
            err = LLMError()
            err.user_message = f"The AI engine rejected the request: {message[:200]}"
            return err
        return LLMUnavailable()

    @staticmethod
    def _empty_error(response: object) -> LLMError:
        feedback = getattr(response, "prompt_feedback", None)
        if feedback and getattr(feedback, "block_reason", None):
            return LLMRefused()
        err = LLMError()
        err.user_message = "The AI engine returned an empty answer. Please try again."
        return err
