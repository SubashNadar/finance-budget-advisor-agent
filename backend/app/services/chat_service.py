import logging
from sqlalchemy.ext.asyncio import AsyncSession
from app.ai.finance_agent import finance_agent
from app.ai.memory import AIMemoryManager
from app.repositories.user import user_repo
from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo

logger = logging.getLogger(__name__)

class ChatService:
    @staticmethod
    async def process_chat(db: AsyncSession, auth0_sub: str, message: str) -> str:
        # Get or create user
        user = await user_repo.get_by_auth0_sub(db, auth0_sub)
        if not user:
            # We would normally get email/name from the Auth0 token in a full flow, but for now we initialize
            user = await user_repo.create(db, obj_in={"auth0_sub": auth0_sub})

        # Load context
        memory_context = await AIMemoryManager.load_session_memory(db, user_id=user.id)
        
        # Call agent
        response_text = await finance_agent.process_message(
            user_input=message, 
            memory_context=memory_context, 
            preferred_currency=user.preferred_currency, 
            preferred_country=user.preferred_country
        )
        
        # Save conversation memory
        await AIMemoryManager.save_interaction(
            db, user_id=user.id, user_input=message, assistant_response=response_text, metadata={}
        )
        
        return response_text
