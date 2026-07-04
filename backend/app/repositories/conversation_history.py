from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.conversation_history import ConversationHistory

class ConversationHistoryRepository(BaseRepository[ConversationHistory]):
    async def get_by_user(self, db: AsyncSession, user_id: int, skip: int = 0, limit: int = 50) -> List[ConversationHistory]:
        result = await db.execute(
            select(self.model)
            .filter(self.model.user_id == user_id)
            .offset(skip)
            .limit(limit)
            .order_by(self.model.id.desc())
        )
        # Reverse to get chronological order from the most recent N items
        return list(result.scalars().all())[::-1]

conversation_history_repo = ConversationHistoryRepository(ConversationHistory)
