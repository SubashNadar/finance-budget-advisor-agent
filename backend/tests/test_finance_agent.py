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
    finance_agent._tiers = [("Gemini", gemini), ("Nvidia NIM", fallback)]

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
    nvidia = FakeAgent(error=ConnectionError("nvidia unavailable"))
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._tiers = [("Gemini", gemini), ("Nvidia NIM", nvidia)]

    with pytest.raises(ConnectionError, match="nvidia unavailable"):
        await finance_agent._invoke([HumanMessage(content="Hello")], agent_context)

    assert len(gemini.calls) == 1
    assert len(nvidia.calls) == 1


class FakeChain:
    def __init__(self, *, response=None, error: Exception | None = None):
        self.response = response
        self.error = error
        self.calls = []

    async def ainvoke(self, input, *, config):
        self.calls.append({"input": input, "config": config})
        if self.error:
            raise self.error
        return self.response


async def test_invoke_chain_returns_first_success_and_passes_tier_metadata():
    gemini_chain = FakeChain(response="Gemini greeting")
    fallback_chain = FakeChain(response="Fallback greeting")
    chains = iter([gemini_chain, fallback_chain])
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._llms = [("Gemini", object()), ("Nvidia NIM", object())]

    result = await finance_agent._invoke_chain(
        lambda llm: next(chains),
        {"financial_summary": "Balance: 100"},
        user_id=42,
        observation_name="test-chain",
    )

    assert result == "Gemini greeting"
    assert len(gemini_chain.calls) == 1
    assert fallback_chain.calls == []
    assert gemini_chain.calls[0]["config"]["metadata"] == {
        "llm_tier": "Gemini",
        "attempt": 1,
        "user_id": 42,
    }
    assert "callbacks" not in gemini_chain.calls[0]["config"]


async def test_invoke_chain_falls_back_to_next_tier():
    gemini_chain = FakeChain(error=RuntimeError("quota exceeded"))
    groq_chain = FakeChain(response="Groq greeting")
    chains = iter([gemini_chain, groq_chain])
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._llms = [("Gemini", object()), ("Groq", object())]

    result = await finance_agent._invoke_chain(
        lambda llm: next(chains),
        {"financial_summary": "Balance: 100"},
        user_id=7,
        observation_name="test-chain",
    )

    assert result == "Groq greeting"
    assert len(gemini_chain.calls) == 1
    assert len(groq_chain.calls) == 1
    assert groq_chain.calls[0]["config"]["metadata"]["attempt"] == 2


async def test_invoke_chain_raises_when_every_tier_fails():
    gemini_chain = FakeChain(error=RuntimeError("gemini failed"))
    nvidia_chain = FakeChain(error=ConnectionError("nvidia unavailable"))
    chains = iter([gemini_chain, nvidia_chain])
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._llms = [("Gemini", object()), ("Nvidia NIM", object())]

    with pytest.raises(ConnectionError, match="nvidia unavailable"):
        await finance_agent._invoke_chain(
            lambda llm: next(chains),
            {"financial_summary": "Balance: 100"},
            user_id=1,
            observation_name="test-chain",
        )

    assert len(gemini_chain.calls) == 1
    assert len(nvidia_chain.calls) == 1


async def test_generate_suggestions_returns_empty_list_on_total_failure(monkeypatch):
    finance_agent = FinanceAgent.__new__(FinanceAgent)
    finance_agent._llms = [("Gemini", object())]

    async def raise_error(*args, **kwargs):
        raise RuntimeError("every tier failed")

    monkeypatch.setattr(finance_agent, "_invoke_chain", raise_error)

    result = await finance_agent._generate_suggestions(
        user_id=1, assistant_reply="Hello!", financial_summary="Balance: 100"
    )

    assert result == []
