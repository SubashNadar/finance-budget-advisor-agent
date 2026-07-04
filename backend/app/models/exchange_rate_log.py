from sqlalchemy import Integer, String, Float
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base

class ExchangeRateLog(Base):
    __tablename__ = "exchange_rate_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    base_currency: Mapped[str] = mapped_column(String, nullable=False)
    target_currency: Mapped[str] = mapped_column(String, nullable=False)
    rate: Mapped[float] = mapped_column(Float, nullable=False)
    original_amount: Mapped[float] = mapped_column(Float, nullable=False)
    converted_amount: Mapped[float] = mapped_column(Float, nullable=False)
