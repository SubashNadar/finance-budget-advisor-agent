import asyncio
import logging
from app.core.database import engine
from sqlalchemy import text

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def main():
    """
    One-off migration for the savings_goals.current_amount column added to
    support goal contributions/progress tracking. No Alembic in this project,
    so init_db.py's create_all won't touch an already-existing table — run
    this once against any DB created before that change.
    """
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "ALTER TABLE savings_goals "
                "ADD COLUMN IF NOT EXISTS current_amount FLOAT NOT NULL DEFAULT 0.0"
            )
        )
    logger.info("current_amount column ensured on savings_goals")


if __name__ == "__main__":
    asyncio.run(main())
