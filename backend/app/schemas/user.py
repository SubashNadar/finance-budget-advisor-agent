from pydantic import BaseModel, Field, ConfigDict

# User Schemas
class UserBase(BaseModel):
    email: str
    username: str

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    email: str | None = None
    username: str | None = None
    password: str | None = None

class UserInDBBase(UserBase):
    id: int
    is_active: bool

    model_config = ConfigDict(from_attributes=True)

class UserInDB(UserInDBBase):
    hashed_password: str

class UserResponse(UserInDBBase):
    pass