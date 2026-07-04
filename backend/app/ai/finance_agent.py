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

    async def process_message(self, user_input: str, memory_context: str, preferred_currency: str, preferred_country: str) -> AgentOutput:
        """
        Process the user's natural language input, execute tools if necessary, 
        and return a strictly parsed JSON object matching AgentOutput.
        """
        format_instructions = self.parser.get_format_instructions()
        
        system_prompt = PromptService.get_finance_system_prompt(
            preferred_currency=preferred_currency,
            preferred_country=preferred_country,
            memory_context=memory_context
        )
        
        augmented_input = f"{system_prompt}\n\nUser Message:\n{user_input}\n\nIMPORTANT FORMATTING INSTRUCTIONS:\n{format_instructions}\nDo NOT wrap the JSON in ```json blocks. Just output raw JSON."
        
        try:
            result = await self.agent.ainvoke({"messages": [HumanMessage(content=augmented_input)]})
            
            output_msg = result["messages"][-1].content
            
            # Clean up the output if the LLM accidentally wraps it in markdown
            if output_msg.startswith("```json"):
                output_msg = output_msg[7:]
            if output_msg.startswith("```"):
                output_msg = output_msg[3:]
            if output_msg.endswith("```"):
                output_msg = output_msg[:-3]
                
            output_msg = output_msg.strip()
            
            # Parse the JSON string into our Pydantic model
            parsed_output = self.parser.parse(output_msg)
            return parsed_output

        except Exception as e:
            logger.error(f"Failed to process message or parse JSON: {e}")
            from app.ai.output_parser import QueryIntent
            return AgentOutput(
                extraction=QueryIntent(
                    intent="unknown", 
                    query_text="Could not process your request due to an internal error."
                )
            )

finance_agent = FinanceAgent()
