from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.conversation_history import conversation_history_repo


class AIMemoryManager:
    @staticmethod
    async def load_conversation_memory(db: AsyncSession, user_id: int, limit: int = 10) -> str:
        """
        Loads the most recent conversation history for the user from the database.
        Returns a formatted string for the LLM prompt.
        """
        history = await conversation_history_repo.get_by_user(db, user_id=user_id, limit=limit)
        if not history:
            return "No previous conversation history found."

        memory_lines = []
        for msg in history:
            role = "User" if msg.role == "user" else "Assistant"
            memory_lines.append(f"{role}: {msg.content}")

        return "\n".join(memory_lines)

    @staticmethod
    async def save_interaction(
        db: AsyncSession,
        user_id: int,
        user_input: str,
        assistant_response: str,
        metadata: dict | None = None,
    ):
        """
        Saves the user input and assistant response into the conversation history.
        """
        await conversation_history_repo.create(db, obj_in={
            "user_id": user_id,
            "role": "user",
            "content": user_input,
            "metadata_json": metadata
        })
        
        await conversation_history_repo.create(db, obj_in={
            "user_id": user_id,
            "role": "assistant",
            "content": assistant_response,
            "metadata_json": metadata
        })
