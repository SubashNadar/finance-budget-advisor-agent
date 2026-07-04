from pydantic import BaseModel
from .expense import ExpenseResponse

class DashboardResponse(BaseModel):
    total_income: float
    total_expenses: float
    remaining_balance: float
    savings_goal: float
    savings_percentage: float
    expenses_by_category: dict[str, float]
    recent_transactions: list[ExpenseResponse]