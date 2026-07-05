from __future__ import annotations
import datetime
from pydantic import BaseModel, Field
from typing import Optional, Union, Literal

class ExpenseIntent(BaseModel):
    intent: Literal["expense", "income"]
    amount: float = Field(..., description="The transaction amount.")
    currency: str = Field(default="USD", description="Currency of the transaction, typically a 3-letter ISO code.")
    category: str = Field(..., description="Category of the expense (e.g. Food, Groceries, Rent, Utilities, Salary, Savings). Do NOT hardcode.")
    date: Optional[datetime.date] = Field(default=None, description="Date of the transaction in YYYY-MM-DD format.")
    merchant: Optional[str] = Field(default=None, description="Merchant or source name.")
    notes: Optional[str] = Field(default=None, description="Any extra notes or context.")

class SavingsIntent(BaseModel):
    intent: Literal["savings"]
    goal_amount: float = Field(..., description="Total goal amount to save.")
    currency: str = Field(default="USD", description="Currency of the savings goal.")
    target_date: Optional[datetime.date] = Field(default=None, description="Target date to achieve the savings goal (YYYY-MM-DD).")
    monthly_required: Optional[float] = Field(default=None, description="Monthly required amount if specified.")
    priority: Optional[str] = Field(default=None, description="Priority (e.g., high, medium, low).")

class InvestmentIntent(BaseModel):
    intent: Literal["investment"]
    investment_type: str = Field(..., description="Type of investment (e.g., Stock, Mutual Fund, Crypto, FD, Gold, Real Estate, Bonds).")
    amount: float = Field(..., description="Amount invested.")
    currency: str = Field(default="USD", description="Currency of the investment.")
    asset_name: Optional[str] = Field(default=None, description="Specific asset name (e.g., Tesla).")
    notes: Optional[str] = Field(default=None, description="Additional context or notes.")

class QueryIntent(BaseModel):
    intent: Literal["budget_query", "dashboard_query", "unknown"]
    query_text: str = Field(..., description="The query string the user is asking.")

# We use a union to allow the LLM to choose one of these models.
class AgentOutput(BaseModel):
    assistant_message: str = Field(
        ..., description="Your conversational response, financial advice, or personalized insights for the user."
    )
    extraction: Union[ExpenseIntent, SavingsIntent, InvestmentIntent, QueryIntent] = Field(
        ..., description="The exact extracted intent and related financial entities."
    )
