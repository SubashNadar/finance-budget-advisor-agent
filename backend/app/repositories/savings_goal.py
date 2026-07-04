from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.savings_goal import SavingsGoal

class SavingsGoalRepository(BaseRepository[SavingsGoal]):
    async def get_by_user(self, db: AsyncSession, user_id: int, skip: int = 0, limit: int = 100) -> List[SavingsGoal]:
        result = await db.execute(
            select(self.model)
            .filter(self.model.user_id == user_id)
            .offset(skip)
            .limit(limit)
            .order_by(self.model.target_date.asc())
        )
        return list(result.scalars().all())

savings_goal_repo = SavingsGoalRepository(SavingsGoal)
