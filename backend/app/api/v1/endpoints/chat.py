from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    session_id: str

class ChatResponse(BaseModel):
    response: str

from app.services.agent import get_agent

@router.post("/", response_model=ChatResponse)
async def chat_with_agent(request: ChatRequest):
    try:
        # For a full implementation, you would extract the user's latest message and pass it
        # while keeping the history synced with `request.messages`.
        latest_message = request.messages[-1].content if request.messages else ""
        
        agent = get_agent()
        response = agent.run(latest_message)
        
        return ChatResponse(response=response)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
