from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.services.chat_service import ChatService

router = APIRouter()

# TODO(auth): authorization was intentionally removed from every endpoint below - re-add
# `auth0_sub: str = Depends(get_current_user_sub)` (from app.api.auth) per-route when ready.
DEV_AUTH0_SUB = "auth0|test_user"

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

@router.post("/", response_model=ChatResponse)
async def chat_with_agent(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        response_text = await ChatService.process_chat(db, DEV_AUTH0_SUB, request.message)
        return ChatResponse(response=response_text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/greeting", response_model=ChatResponse)
async def get_chat_greeting(
    db: AsyncSession = Depends(get_db),
):
    """
    Called once per login session by the frontend, right before the chat panel first opens,
    to produce a data-aware greeting summarizing the user's current financial picture.
    """
    try:
        greeting_text = await ChatService.get_greeting(db, DEV_AUTH0_SUB)
        return ChatResponse(response=greeting_text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

