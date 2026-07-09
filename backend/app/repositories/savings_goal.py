from datetime import date as date_type
from typing import List, Optional
from sqlalchemy import Date, cast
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

    async def find_duplicate(
        self,
        db: AsyncSession,
        user_id: int,
        goal_amount: float,
        target_date: date_type,
        notes: Optional[str],
        on_date: date_type,
    ) -> Optional[SavingsGoal]:
        result = await db.execute(
            select(self.model).filter(
                self.model.user_id == user_id,
                self.model.goal_amount == goal_amount,
                self.model.target_date == target_date,
                self.model.notes == notes,
                cast(self.model.created_at, Date) == on_date,
            )
        )
        return result.scalars().first()

savings_goal_repo = SavingsGoalRepository(SavingsGoal)
