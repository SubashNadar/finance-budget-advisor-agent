from langchain_core.tools import tool
from app.services.exchange_tool import ExchangeRateService
from app.services.geocoding_tool import GeocodingService
import asyncio

@tool
def convert_currency_tool(base_currency: str, target_currency: str, amount: float) -> dict:
    """
    Call this tool to convert a specific amount of money from one currency (base_currency) to another (target_currency).
    Never guess the conversion rate. Always use this tool if you need to perform an exchange.
    Returns exchange_rate and converted_amount.
    """
    # Since Langchain tools can be synchronous, we run the async function in a new loop 
    # or just use the synchronous method. We'll run it synchronously for the tool wrapper.
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    if loop.is_running():
        # If in an active loop, we should technically use async tools, but for simplicity:
        import nest_asyncio
        nest_asyncio.apply()
        
    return loop.run_until_complete(ExchangeRateService.convert(base_currency, target_currency, amount))

@tool
def geolocate_city_tool(city: str) -> dict:
    """
    Call this tool to get geolocation information (country, country_code, latitude, longitude, timezone) for a given city.
    Useful when you need to figure out the user's default location or currency based on their city.
    """
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    if loop.is_running():
        import nest_asyncio
        nest_asyncio.apply()

    return loop.run_until_complete(GeocodingService.get_location_details(city))

FINANCE_TOOLS = [convert_currency_tool, geolocate_city_tool]
