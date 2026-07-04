from sqlalchemy import Integer, String, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class SessionMemory(Base):
    __tablename__ = "session_memories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    summary: Mapped[str] = mapped_column(String, nullable=True)
    context_data: Mapped[dict] = mapped_column(JSON, nullable=True) # E.g., user preferences for this session
    
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    user = relationship("User", backref="session_memories")
