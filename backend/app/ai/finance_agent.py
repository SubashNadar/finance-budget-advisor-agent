import json
import logging
from typing import Dict, Any
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.prebuilt import create_react_agent
from langchain_core.messages import HumanMessage
from langchain_core.output_parsers import PydanticOutputParser
from app.core.config import settings
from app.ai.prompts import PromptService
from app.ai.tool_registry import FINANCE_TOOLS
from app.ai.output_parser import AgentOutput

logger = logging.getLogger(__name__)

class FinanceAgent:
    def __init__(self):
        self.llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL_NAME,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0,
            convert_system_message_to_human=False
        )
        self.parser = PydanticOutputParser(pydantic_object=AgentOutput)
        self.agent = create_react_agent(self.llm, FINANCE_TOOLS)

    async def process_message(self, user_input: str, memory_context: str, preferred_currency: str, preferred_country: str) -> str:
        """
        Process the user's natural language input, execute tools if necessary, 
        and return conversational advice and hints.
        """
        system_prompt = PromptService.get_finance_system_prompt(
            preferred_currency=preferred_currency,
            preferred_country=preferred_country,
            memory_context=memory_context
        )
        
        augmented_input = f"{system_prompt}\n\nUser Message:\n{user_input}\n\nProvide personalized hints and suggestions."
        
        try:
            result = await self.agent.ainvoke({"messages": [HumanMessage(content=augmented_input)]})
            output_msg = result["messages"][-1].content
            return str(output_msg)

        except Exception as e:
            logger.error(f"Failed to process message: {e}")
            return "I'm sorry, but I encountered an error while trying to generate advice. Please try again."

finance_agent = FinanceAgent()
