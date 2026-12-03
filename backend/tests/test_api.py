import pytest
from fastapi.testclient import TestClient

from app.llm import load_openai_config
from app.main import app, get_llm_client


class FakeLLMClient:
    def __init__(self, reply: str = "I found a few gift ideas for you.") -> None:
        self.reply = reply
        self.calls: list[list[dict[str, str]]] = []

    async def complete(self, messages: list[dict[str, str]]) -> str:
        self.calls.append(messages)
        return self.reply


@pytest.fixture
def test_client():
    fake = FakeLLMClient()
    app.dependency_overrides[get_llm_client] = lambda: fake
    with TestClient(app) as client:
        yield client, fake
    app.dependency_overrides.pop(get_llm_client, None)


def test_health(test_client) -> None:
    client, _ = test_client
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "elf-on-the-chat"}


def test_chat_uses_mocked_llm(test_client) -> None:
    client, fake = test_client

    response = client.post(
        "/api/chat",
        json={
            "message": "Find a gift for Maya who loves hiking and photography.",
            "history": [
                {"role": "user", "content": "I need Secret Santa ideas."},
                {"role": "assistant", "content": "I can help narrow that down."},
            ],
        },
    )

    assert response.status_code == 200
    assert response.json() == {"reply": "I found a few gift ideas for you."}

    assert len(fake.calls) == 1
    messages = fake.calls[0]
    assert messages[0]["role"] == "system"
    assert messages[-1] == {
        "role": "user",
        "content": "Find a gift for Maya who loves hiking and photography.",
    }
    assert messages[1]["role"] == "user"
    assert messages[2]["role"] == "assistant"


def test_chat_rejects_empty_message(test_client) -> None:
    client, fake = test_client

    response = client.post("/api/chat", json={"message": ""})

    assert response.status_code == 422
    assert fake.calls == []


def test_openai_config_defaults_to_openai(monkeypatch) -> None:
    monkeypatch.delenv("OPENAI_BASE_URL", raising=False)
    monkeypatch.delenv("OPENAI_MODEL", raising=False)

    config = load_openai_config()

    assert config.base_url == "https://api.openai.com/v1"
    assert config.model == "gpt-4o-mini"
