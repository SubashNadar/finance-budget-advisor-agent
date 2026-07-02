from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    email: str
    username: str

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    email: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None

class UserInDBBase(UserBase):
    id: int
    is_active: bool

    class Config:
        orm_mode = True

class UserInDB(UserInDBBase):
    hashed_password: str

class UserResponse(UserInDBBase):
    pass

# Expense Schemas
class ExpenseBase(BaseModel):
    amount: float = Field(..., gt=0)
    description: str
    category: str
    date: Optional[datetime] = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = Field(None, gt=0)
    description: Optional[str] = None
    category: Optional[str] = None
    date: Optional[datetime] = None

class ExpenseInDBBase(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True

class ExpenseInDB(ExpenseInDBBase):
    pass

class ExpenseResponse(ExpenseInDBBase):
    pass

# Dashboard Response
class DashboardResponse(BaseModel):
    total_income: float
    total_expenses: float
    remaining_balance: float
    savings_goal: float
    savings_percentage: float
    expenses_by_category: dict[str, float]
    recent_transactions: list[ExpenseResponse]

# Profile
class ProfileBase(BaseModel):
    monthly_income: float = Field(..., gt=0)
    monthly_savings_goal: float = Field(..., gt=0)

class ProfileCreate(ProfileBase):
    pass

class ProfileUpdate(BaseModel):
    monthly_income: Optional[float] = Field(None, gt=0)
    monthly_savings_goal: Optional[float] = Field(None, gt=0)

class ProfileInDBBase(ProfileBase):
    id: int
    user_id: int

    class Config:
        orm_mode = True

class ProfileInDB(ProfileInDBBase):
    pass

class ProfileResponse(ProfileInDBBase):
    pass

# AI Chat
class ChatMessage(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str