from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime

# Expense Schemas
class ExpenseBase(BaseModel):
    amount: float = Field(..., gt=0)
    description: str
    category: str
    date: datetime | None = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    amount: float | None = Field(None, gt=0)
    description: str | None = None
    category: str | None = None
    date: datetime | None = None

class ExpenseInDBBase(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class ExpenseInDB(ExpenseInDBBase):
    pass

class ExpenseResponse(ExpenseInDBBase):
    pass