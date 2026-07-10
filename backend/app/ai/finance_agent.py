import logging
from contextlib import nullcontext
from dataclasses import dataclass
from time import perf_counter

from langchain.agents import create_agent
from langchain_core.messages import HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from langchain_nvidia_ai_endpoints import ChatNVIDIA
from langchain_ollama import ChatOllama
from langfuse.langchain import CallbackHandler
from langgraph.graph.state import CompiledStateGraph
from pydantic import SecretStr
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.ai.prompts import PromptService, langfuse
from app.ai.tool_registry import FINANCE_TOOLS
from app.core.config import settings
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)

NATURAL_LANGUAGE_INSTRUCTION = (
    "Respond with a single natural, conversational plain-text reply for the user to read. "
    "Never output raw JSON, code blocks, or structured data as your reply - if you called a tool, "
    "just describe in plain sentences what you did and why."
)


def _extract_text(content) -> str:
    """
    ChatGoogleGenerativeAI messages can return `content` as a plain string or as a list of
    content blocks (e.g. [{"type": "text", "text": "...", "extras": {...}}]). Pull out just
    the human-readable text, ignoring non-text blocks and metadata like thought signatures.
    """
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = [
            block.get("text", "") for block in content
            if isinstance(block, dict) and block.get("type") == "text"
        ]
        return "".join(parts).strip()
    return str(content)


@dataclass
class AgentContext:
    """Per-request context threaded through a single agent turn's tool calls."""
    user_id: int
    preferred_currency: str
    db_session_factory: async_sessionmaker


class FinanceAgent:
    def __init__(self):
        self.llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL_NAME,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0,
            convert_system_message_to_human=False
        )

        # Fallback chain tried in order when Gemini errors out (rate limits, network issues,
        # etc.): Groq and Nvidia NIM are cloud API-key fallbacks and are only added if their
        # key is configured; Ollama is always last since it needs no API key and keeps the
        # app responding even with no internet access at all.
        self._tiers: list[tuple[str, CompiledStateGraph]] = [
            ("Gemini", create_agent(self.llm, FINANCE_TOOLS, context_schema=AgentContext)),
        ]

        if settings.GROQ_API_KEY:
            groq_llm = ChatGroq(
                model=settings.GROQ_MODEL_NAME,
                api_key=SecretStr(settings.GROQ_API_KEY),
                temperature=0,
            )
            self._tiers.append(("Groq", create_agent(groq_llm, FINANCE_TOOLS, context_schema=AgentContext)))

        if settings.NVIDIA_API_KEY:
            nvidia_llm = ChatNVIDIA(
                model=settings.NVIDIA_MODEL_NAME,
                api_key=settings.NVIDIA_API_KEY,
                temperature=0,
            )
            self._tiers.append(
                ("Nvidia NIM", create_agent(nvidia_llm, FINANCE_TOOLS, context_schema=AgentContext))
            )

        self.fallback_llm = ChatOllama(
            base_url=settings.OLLAMA_BASE_URL,
            model=settings.OLLAMA_MODEL_NAME,
            temperature=0,
        )
        self.fallback_agent = create_agent(self.fallback_llm, FINANCE_TOOLS, context_schema=AgentContext)
        self._tiers.append(("Ollama", self.fallback_agent))

    async def _invoke(self, messages: list, context: AgentContext) -> str:
        """
        Run one agent turn, trying each configured LLM tier in order (Gemini, then any
        configured cloud fallbacks, then local Ollama last) until one succeeds. Only the
        final tier's exception propagates.
        """
        tracing_enabled = bool(settings.LANGFUSE_PUBLIC_KEY and settings.LANGFUSE_SECRET_KEY)
        request_observation = (
            langfuse.start_as_current_observation(
                name="finance-agent-request",
                as_type="agent",
                metadata={
                    "user_id": context.user_id,
                    "preferred_currency": context.preferred_currency,
                    "configured_tiers": [name for name, _ in self._tiers],
                },
            )
            if tracing_enabled
            else nullcontext()
        )

        with request_observation:
            for i, (name, agent) in enumerate(self._tiers):
                started_at = perf_counter()
                attempt_observation = (
                    langfuse.start_as_current_observation(
                        name=f"llm-tier-{name.lower().replace(' ', '-')}",
                        as_type="generation",
                        model=name,
                        metadata={"tier": name, "attempt": i + 1},
                    )
                    if tracing_enabled
                    else nullcontext()
                )
                attempt = None

                try:
                    with attempt_observation as attempt:
                        config = {
                            "metadata": {
                                "llm_tier": name,
                                "attempt": i + 1,
                                "user_id": context.user_id,
                            },
                            "tags": ["finance-agent", f"llm-tier:{name}"],
                        }
                        if tracing_enabled:
                            config["callbacks"] = [CallbackHandler(public_key=settings.LANGFUSE_PUBLIC_KEY)]

                        result = await agent.ainvoke({"messages": messages}, context=context, config=config)
                        response_text = _extract_text(result["messages"][-1].content)
                        if attempt is not None:
                            attempt.update(
                                metadata={
                                    "tier": name,
                                    "attempt": i + 1,
                                    "latency_ms": round((perf_counter() - started_at) * 1000, 2),
                                    "succeeded": True,
                                }
                            )

                    if tracing_enabled:
                        langfuse.update_current_span(metadata={"selected_llm_tier": name})
                    return response_text
                except Exception as e:
                    is_last = i == len(self._tiers) - 1
                    next_name = None if is_last else self._tiers[i + 1][0]
                    if tracing_enabled and attempt is not None:
                        attempt.update(
                            level="ERROR",
                            status_message=f"{type(e).__name__}: {e}",
                            metadata={
                                "tier": name,
                                "attempt": i + 1,
                                "latency_ms": round((perf_counter() - started_at) * 1000, 2),
                                "succeeded": False,
                                "fallback_to": next_name,
                            },
                        )
                    if is_last:
                        raise
                    logger.warning("%s call failed, falling back to %s: %s", name, next_name, e)
        raise RuntimeError("_invoke: no LLM tiers configured")

    async def process_message(
        self,
        user_input: str,
        memory_context: str,
        preferred_currency: str,
        preferred_country: str,
        user_id: int,
        financial_summary: str,
    ) -> str:
        """
        Process the user's natural language input, execute tools if necessary,
        and return conversational advice and hints.
        """
        system_prompt = PromptService.get_finance_system_prompt(
            preferred_currency=preferred_currency,
            preferred_country=preferred_country,
            memory_context=memory_context
        )

        augmented_input = (
            f"{system_prompt}\n\n"
            f"User's Current Financial Snapshot:\n{financial_summary}\n\n"
            f"User Message:\n{user_input}\n\nProvide personalized hints and suggestions.\n\n"
            f"{NATURAL_LANGUAGE_INSTRUCTION}"
        )

        context = AgentContext(
            user_id=user_id, preferred_currency=preferred_currency, db_session_factory=AsyncSessionLocal
        )

        try:
            return await self._invoke([HumanMessage(content=augmented_input)], context)
        except Exception as e:
            logger.error(f"Failed to process message on every configured LLM tier: {e}")
            return "I'm sorry, but I encountered an error while trying to generate advice. Please try again."

    async def generate_greeting(
        self, user_id: int, preferred_currency: str, preferred_country: str, financial_summary: str
    ) -> str:
        """
        Produce a one-time, data-aware greeting summarizing the user's current financial snapshot.
        Triggered by the frontend once per login session, not by a user-typed message.
        """
        system_prompt = PromptService.get_finance_system_prompt(
            preferred_currency=preferred_currency,
            preferred_country=preferred_country,
            memory_context="No previous conversation history found."
        )

        instruction = (
            f"{system_prompt}\n\n"
            f"User's Current Financial Snapshot:\n{financial_summary}\n\n"
            "This is the start of a new session. Greet the user warmly, summarize their financial "
            "snapshot above in a couple of natural sentences, and invite them to share more or ask a question.\n\n"
            f"{NATURAL_LANGUAGE_INSTRUCTION}"
        )

        context = AgentContext(
            user_id=user_id, preferred_currency=preferred_currency, db_session_factory=AsyncSessionLocal
        )

        try:
            return await self._invoke([HumanMessage(content=instruction)], context)
        except Exception as e:
            logger.error(f"Failed to generate greeting on every configured LLM tier: {e}")
            return "Welcome back! Ask me anything about your finances."


finance_agent = FinanceAgent()
