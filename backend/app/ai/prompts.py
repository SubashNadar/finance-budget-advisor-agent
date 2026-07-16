from langfuse import Langfuse
from app.core.config import settings

langfuse = Langfuse(
    public_key=settings.LANGFUSE_PUBLIC_KEY,
    secret_key=settings.LANGFUSE_SECRET_KEY,
    host=settings.LANGFUSE_HOST
)


class PromptService:
    @staticmethod
    def get_finance_system_prompt(preferred_currency: str, preferred_country: str, memory_context: str) -> str:
        # Fetch the active production prompt from Langfuse
        prompt = langfuse.get_prompt(
            "FINANCE_AGENT_SYSTEM_PROMPT",
            label="production"
        )
        
        # Compile it natively using Langfuse (resolves {{variables}})
        return prompt.compile(
            preferred_currency=preferred_currency,
            preferred_country=preferred_country,
            memory_context=memory_context
        )

    @staticmethod
    def get_prompt(name: str):
        """Fetch a named, production-labeled Langfuse prompt object (chat-type, langchain-compatible)."""
        return langfuse.get_prompt(name, label="production")