import asyncio
import logging
from app.core.database import engine, Base
# Import all models so Base knows about them before creating tables
from app.models.user import User
from app.models.expense import Expense
from app.models.investment import Investment
from app.models.savings_goal import SavingsGoal
from app.models.conversation_history import ConversationHistory
from app.models.exchange_rate_log import ExchangeRateLog
from app.models.location import Location
from app.models.session_memory import SessionMemory

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def init_db():
    logger.info("Creating database tables...")
    async with engine.begin() as conn:
        # Create all tables defined in models inheriting from Base
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created successfully!")

if __name__ == "__main__":
    asyncio.run(init_db())
