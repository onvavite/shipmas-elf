import os
from dataclasses import dataclass
from typing import Any

import httpx

DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1"
NEBIUS_TOKEN_FACTORY_BASE_URL = "https://api.tokenfactory.nebius.com/v1/"


class LLMError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


@dataclass(frozen=True)
class OpenAIConfig:
    base_url: str
    api_key: str
    model: str
    timeout_seconds: float = 30.0


def load_openai_config() -> OpenAIConfig:
    base_url = os.getenv("OPENAI_BASE_URL", DEFAULT_OPENAI_BASE_URL).strip()
    if not base_url:
        base_url = DEFAULT_OPENAI_BASE_URL

    return OpenAIConfig(
        base_url=base_url.rstrip("/"),
        api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        model=os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini",
        timeout_seconds=float(os.getenv("OPENAI_TIMEOUT_SECONDS", "30")),
    )


class OpenAICompatibleClient:
    def __init__(self, config: OpenAIConfig) -> None:
        self.config = config

    @classmethod
    def from_env(cls) -> "OpenAICompatibleClient":
        return cls(load_openai_config())

    async def complete(self, messages: list[dict[str, str]]) -> str:
        if not self.config.api_key:
            raise LLMError(
                "OPENAI_API_KEY is not configured for the OpenAI-compatible provider.",
                status_code=503,
            )

        payload: dict[str, Any] = {
            "model": self.config.model,
            "messages": messages,
            "temperature": 0.7,
        }

        try:
            async with httpx.AsyncClient(timeout=self.config.timeout_seconds) as client:
                response = await client.post(
                    f"{self.config.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.config.api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                response.raise_for_status()
                data = response.json()
        except httpx.HTTPStatusError as exc:
            detail = exc.response.text[:500]
            raise LLMError(
                f"LLM provider returned HTTP {exc.response.status_code}: {detail}",
                status_code=502,
            ) from exc
        except httpx.HTTPError as exc:
            raise LLMError(f"Could not reach the LLM provider: {exc}", status_code=502) from exc
        except ValueError as exc:
            raise LLMError("LLM provider returned invalid JSON.", status_code=502) from exc

        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise LLMError("LLM provider returned an unexpected response shape.", status_code=502) from exc

        if not isinstance(content, str) or not content.strip():
            raise LLMError("LLM provider returned an empty reply.", status_code=502)

        return content.strip()
