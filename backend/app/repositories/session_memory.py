from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.session_memory import SessionMemory

class SessionMemoryRepository(BaseRepository[SessionMemory]):
    async def get_by_session_id(self, db: AsyncSession, session_id: str) -> Optional[SessionMemory]:
        result = await db.execute(select(self.model).filter(self.model.session_id == session_id))
        return result.scalars().first()

session_memory_repo = SessionMemoryRepository(SessionMemory)
