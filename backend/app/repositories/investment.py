from datetime import date as date_type
from typing import List, Optional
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

    async def find_duplicate(
        self,
        db: AsyncSession,
        user_id: int,
        investment_type: str,
        amount: float,
        asset_name: Optional[str],
        on_date: date_type,
    ) -> Optional[Investment]:
        result = await db.execute(
            select(self.model).filter(
                self.model.user_id == user_id,
                self.model.investment_type == investment_type,
                self.model.amount == amount,
                self.model.asset_name == asset_name,
                self.model.date == on_date,
            )
        )
        return result.scalars().first()

investment_repo = InvestmentRepository(Investment)
