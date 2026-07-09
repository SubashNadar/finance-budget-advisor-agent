from sqlalchemy import Integer, Float, ForeignKey, Date, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import date
from app.core.database import Base

class SavingsGoal(Base):
    __tablename__ = "savings_goals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    goal_amount: Mapped[float] = mapped_column(Float, nullable=False)
    current_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    currency: Mapped[str] = mapped_column(String, nullable=False, default="USD")
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    monthly_required: Mapped[float] = mapped_column(Float, nullable=True)
    priority: Mapped[str] = mapped_column(String, nullable=True) # e.g. high, medium, low
    notes: Mapped[str] = mapped_column(String, nullable=True)
    
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    user = relationship("User", backref="savings_goals")
