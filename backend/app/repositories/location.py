from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.location import Location

class LocationRepository(BaseRepository[Location]):
    async def get_by_user(self, db: AsyncSession, user_id: int) -> Optional[Location]:
        result = await db.execute(select(self.model).filter(self.model.user_id == user_id))
        return result.scalars().first()

location_repo = LocationRepository(Location)
