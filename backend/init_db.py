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
from sqlalchemy import text

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# There's no Alembic in this project, so create_all only creates missing
# tables - it never alters an already-existing one. Columns added to a model
# after the table first existed need an explicit ADD COLUMN here too, or a
# pre-existing DB (e.g. a teammate's) silently keeps the old schema.
async def apply_column_migrations(conn):
    await conn.execute(
        text(
            "ALTER TABLE savings_goals "
            "ADD COLUMN IF NOT EXISTS current_amount FLOAT NOT NULL DEFAULT 0.0"
        )
    )

async def init_db():
    logger.info("Creating database tables...")
    async with engine.begin() as conn:
        # Create all tables defined in models inheriting from Base
        await conn.run_sync(Base.metadata.create_all)
        await apply_column_migrations(conn)
    logger.info("Database tables created successfully!")

if __name__ == "__main__":
    asyncio.run(init_db())
