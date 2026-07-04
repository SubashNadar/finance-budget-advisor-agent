from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.investment import Investment

class InvestmentRepository(BaseRepository[Investment]):
    async def get_by_user(self, db: AsyncSession, user_id: int, skip: int = 0, limit: int = 100) -> List[Investment]:
        result = await db.execute(
            select(self.model)
            .filter(self.model.user_id == user_id)
            .offset(skip)
            .limit(limit)
            .order_by(self.model.date.desc())
        )
        return list(result.scalars().all())

investment_repo = InvestmentRepository(Investment)
