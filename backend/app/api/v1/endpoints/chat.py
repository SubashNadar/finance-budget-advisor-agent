from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user_sub, require_chat_access
from app.core.database import get_db
from app.services.chat_service import ChatService

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    suggestions: list[str] = []

@router.post("/", response_model=ChatResponse, dependencies=[Depends(require_chat_access)])
async def chat_with_agent(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    try:
        response_text, suggestions = await ChatService.process_chat(db, auth0_sub, request.message)
        return ChatResponse(response=response_text, suggestions=suggestions)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/greeting", response_model=ChatResponse, dependencies=[Depends(require_chat_access)])
async def get_chat_greeting(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    """
    Called once per login session by the frontend, right before the chat panel first opens,
    to produce a data-aware greeting summarizing the user's current financial picture.
    """
    try:
        greeting_text, suggestions = await ChatService.get_greeting(db, auth0_sub)
        return ChatResponse(response=greeting_text, suggestions=suggestions)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

