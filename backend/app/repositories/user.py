from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.repositories.base import BaseRepository
from app.models.user import User

class UserRepository(BaseRepository[User]):
    async def get_by_auth0_sub(self, db: AsyncSession, auth0_sub: str) -> Optional[User]:
        result = await db.execute(select(self.model).filter(self.model.auth0_sub == auth0_sub))
        return result.scalars().first()

user_repo = UserRepository(User)
