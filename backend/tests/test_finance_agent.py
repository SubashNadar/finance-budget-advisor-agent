from types import SimpleNamespace

import pytest
from langchain_core.messages import AIMessage, HumanMessage

from app.ai.finance_agent import AgentContext, FinanceAgent
from app.core.config import settings


class FakeAgent:
    def __init__(self, *, response: str | None = None, error: Exception | None = None):
        self.response = response
        self.error = error
        self.calls = []

    async def ainvoke(self, payload, *, context, config):
        self.calls.append({"payload": payload, "context": context, "config": config})
        if self.error:
            raise self.error
        return {"messages": [AIMessage(content=self.response or "")]}


@pytest.fixture
def agent_context():
    return AgentContext(
        user_id=42,
        preferred_currency="INR",
        db_session_factory=SimpleNamespace(),
    )


@pytest.fixture(autouse=True)
def disable_langfuse(monkeypatch):
    """Fallback behavior must remain usable without observability credentials."""
    monkeypatch.setattr(settings, "LANGFUSE_PUBLIC_KEY", None)
    monkeypatch.setattr(settings, "LANGFUSE_SECRET_KEY", None)


async def test_invoke_returns_first_success_and_passes_tier_metadata(agent_context):
    gemini = FakeAgent(response="Gemini response")
    fallback = FakeAgent(response="Fallback response")
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._tiers = [("Gemini", gemini), ("Ollama", fallback)]

    response = await finance_agent._invoke([HumanMessage(content="Hello")], agent_context)

    assert response == "Gemini response"
    assert len(gemini.calls) == 1
    assert fallback.calls == []
    assert gemini.calls[0]["config"]["metadata"] == {
        "llm_tier": "Gemini",
        "attempt": 1,
        "user_id": 42,
    }
    assert "callbacks" not in gemini.calls[0]["config"]


async def test_invoke_falls_back_to_next_tier(agent_context):
    gemini = FakeAgent(error=RuntimeError("quota exceeded"))
    groq = FakeAgent(response="Groq response")
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._tiers = [("Gemini", gemini), ("Groq", groq)]

    response = await finance_agent._invoke([HumanMessage(content="Hello")], agent_context)

    assert response == "Groq response"
    assert len(gemini.calls) == 1
    assert len(groq.calls) == 1
    assert groq.calls[0]["config"]["metadata"]["attempt"] == 2


async def test_invoke_raises_when_every_tier_fails(agent_context):
    gemini = FakeAgent(error=RuntimeError("gemini failed"))
    ollama = FakeAgent(error=ConnectionError("ollama unavailable"))
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._tiers = [("Gemini", gemini), ("Ollama", ollama)]

    with pytest.raises(ConnectionError, match="ollama unavailable"):
        await finance_agent._invoke([HumanMessage(content="Hello")], agent_context)

    assert len(gemini.calls) == 1
    assert len(ollama.calls) == 1
