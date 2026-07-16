import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.finance_agent import finance_agent
from app.ai.memory import AIMemoryManager
from app.repositories.conversation_history import conversation_history_repo
from app.repositories.user import user_repo
from app.services.finance_summary import FinanceSummaryService

logger = logging.getLogger(__name__)

class ChatService:
    @staticmethod
    async def process_chat(db: AsyncSession, auth0_sub: str, message: str) -> tuple[str, list[str]]:
        # Get or create user
        user = await user_repo.get_by_auth0_sub(db, auth0_sub)
        if not user:
            # We would normally get email/name from the Auth0 token in a full flow, but for now we initialize
            user = await user_repo.create(db, obj_in={"auth0_sub": auth0_sub})

        # Load context
        memory_context = await AIMemoryManager.load_conversation_memory(db, user_id=user.id)
        summary = await FinanceSummaryService.build_summary(db, user.id)
        financial_summary = FinanceSummaryService.to_prompt_text(summary)

        # Call agent
        reply = await finance_agent.process_message(
            user_input=message,
            memory_context=memory_context,
            preferred_currency=user.preferred_currency,
            preferred_country=user.preferred_country,
            user_id=user.id,
            financial_summary=financial_summary,
        )

        # Save conversation memory (suggestions are ephemeral UI affordances, not persisted)
        await AIMemoryManager.save_interaction(
            db, user_id=user.id, user_input=message, assistant_response=reply.text, metadata={}
        )

        return reply.text, reply.suggestions

    @staticmethod
    async def get_greeting(db: AsyncSession, auth0_sub: str) -> tuple[str, list[str]]:
        """
        Produce (and record) the once-per-session, data-aware greeting shown when the
        chat panel is first opened after login.
        """
        user = await user_repo.get_by_auth0_sub(db, auth0_sub)
        if not user:
            user = await user_repo.create(db, obj_in={"auth0_sub": auth0_sub})

        summary = await FinanceSummaryService.build_summary(db, user.id)
        financial_summary = FinanceSummaryService.to_prompt_text(summary)

        reply = await finance_agent.generate_greeting(
            user_id=user.id,
            preferred_currency=user.preferred_currency,
            preferred_country=user.preferred_country,
            financial_summary=financial_summary,
        )

        # Assistant-only turn - no matching user message, so we call the repo directly
        # rather than AIMemoryManager.save_interaction (which always writes a user+assistant pair).
        await conversation_history_repo.create(
            db, obj_in={"user_id": user.id, "role": "assistant", "content": reply.text, "metadata_json": {}}
        )

        return reply.text, reply.suggestions
