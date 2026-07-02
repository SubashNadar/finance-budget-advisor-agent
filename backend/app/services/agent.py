from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.prebuilt import create_react_agent
from langchain_core.messages import HumanMessage
from langchain_core.tools import Tool
from app.services.tools import get_exchange_rate, get_geolocation
from app.core.config import settings

# ... (tools initialization) ...
exchange_tool = Tool(
    name="ExchangeRate",
    func=lambda args: get_exchange_rate(args.split(",")[0].strip(), args.split(",")[1].strip()) if "," in args else "Invalid format, use 'USD, EUR'",
    description="Useful for getting currency exchange rates. Input should be a string of two currencies separated by a comma. Example: 'USD, EUR'"
)

geo_tool = Tool(
    name="Geolocation",
    func=get_geolocation,
    description="Useful for getting the latitude and longitude of a city. Input should be the city name."
)

tools = [exchange_tool, geo_tool]

def get_agent():
    # Initialize the LLM
    llm = ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL_NAME,
        temperature=0.7,
        google_api_key=settings.GEMINI_API_KEY
    )
    
    # LangGraph prebuilt agent handles tool calling automatically
    agent_executor = create_react_agent(llm, tools)
    
    class AgentWrapper:
        def run(self, input_str):
            result = agent_executor.invoke({"messages": [HumanMessage(content=input_str)]})
            return result["messages"][-1].content
            
    return AgentWrapper()
