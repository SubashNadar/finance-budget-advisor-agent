from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ExpenseCreate(BaseModel):
    intent: Literal["expense", "income"]
    amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    category: str
    date: date
    merchant: str | None = None
    notes: str | None = None

class InvestmentCreate(BaseModel):
    investment_type: str
    amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    asset_name: str | None = None
    notes: str | None = None

class SavingsGoalCreate(BaseModel):
    goal_amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    target_date: date
    monthly_required: float | None = None
    priority: str | None = None
    notes: str | None = None

class SavingsGoalContribute(BaseModel):
    amount: float = Field(..., gt=0)

class LocationDetect(BaseModel):
    country_code: str = Field(..., min_length=2, max_length=2)


class BulkExpenseRow(ExpenseCreate):
    source_row: int = Field(..., ge=2)

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        normalized = value.strip().upper()
        if len(normalized) != 3 or not normalized.isalpha():
            raise ValueError("currency must be a three-letter code")
        return normalized

    @field_validator("category")
    @classmethod
    def category_must_not_be_blank(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("category is required")
        return normalized


class BulkExpenseConfirm(BaseModel):
    rows: list[BulkExpenseRow] = Field(..., min_length=1, max_length=500)
