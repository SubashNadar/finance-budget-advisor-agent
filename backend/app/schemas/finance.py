from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import date

class ExpenseCreate(BaseModel):
    intent: Literal["expense", "income"]
    amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    category: str
    date: date
    merchant: Optional[str] = None
    notes: Optional[str] = None

class InvestmentCreate(BaseModel):
    investment_type: str
    amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    asset_name: Optional[str] = None
    notes: Optional[str] = None

class SavingsGoalCreate(BaseModel):
    goal_amount: float = Field(..., gt=0)
    currency: str = Field(default="USD")
    target_date: date
    monthly_required: Optional[float] = None
    priority: Optional[str] = None
    notes: Optional[str] = None

class SavingsGoalContribute(BaseModel):
    amount: float = Field(..., gt=0)

class LocationDetect(BaseModel):
    country_code: str = Field(..., min_length=2, max_length=2)
