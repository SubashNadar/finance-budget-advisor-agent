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
        agent_output = await finance_agent.process_message(
            user_input=message, 
            memory_context=memory_context, 
            preferred_currency=user.preferred_currency, 
            preferred_country=user.preferred_country
        )
        
        extraction = agent_output.extraction
        response_text = ""
        
        # Save to DB based on intent
        if extraction.intent in ["expense", "income"]:
            await expense_repo.create(db, obj_in={
                "user_id": user.id,
                "intent": extraction.intent,
                "amount": extraction.amount,
                "currency": extraction.currency,
                "category": extraction.category,
                "date": extraction.date,
                "merchant": getattr(extraction, "merchant", None),
                "notes": getattr(extraction, "notes", None)
            })
            response_text = f"Got it. I've recorded your {extraction.intent} of {extraction.amount} {extraction.currency} for {extraction.category}."
            
        elif extraction.intent == "investment":
            await investment_repo.create(db, obj_in={
                "user_id": user.id,
                "investment_type": extraction.investment_type,
                "amount": extraction.amount,
                "currency": extraction.currency,
                "asset_name": getattr(extraction, "asset_name", None),
                "notes": getattr(extraction, "notes", None)
            })
            response_text = f"Awesome. I've tracked your investment of {extraction.amount} {extraction.currency} in {extraction.investment_type}."
            
        elif extraction.intent == "savings":
            await savings_goal_repo.create(db, obj_in={
                "user_id": user.id,
                "goal_amount": extraction.goal_amount,
                "currency": extraction.currency,
                "target_date": extraction.target_date,
                "monthly_required": getattr(extraction, "monthly_required", None),
                "priority": getattr(extraction, "priority", None)
            })
            response_text = f"Saved your goal to reach {extraction.goal_amount} {extraction.currency}."
            
        else:
            response_text = f"I understood your request: {getattr(extraction, 'query_text', 'Unknown Query')}"

        # Save conversation memory
        await AIMemoryManager.save_interaction(
            db, user_id=user.id, user_input=message, assistant_response=response_text, metadata=extraction.model_dump(mode="json")
        )
        
        return response_text
