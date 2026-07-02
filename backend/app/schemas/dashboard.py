from pydantic import BaseModel
from typing import List, Dict
from .expense import ExpenseResponse

class DashboardResponse(BaseModel):
    total_income: float
    total_expenses: float
    remaining_balance: float
    savings_goal: float
    savings_percentage: float
    expenses_by_category: Dict[str, float]
    recent_transactions: List[ExpenseResponse]