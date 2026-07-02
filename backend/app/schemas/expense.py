from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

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