import asyncio
from datetime import date as date_type

from langchain.tools import ToolRuntime
from langchain_core.tools import tool

from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo
from app.repositories.user import user_repo
from app.services.exchange_tool import ExchangeRateService
from app.services.geocoding_tool import GeocodingService
from app.utils.country_currency import COUNTRY_TO_CURRENCY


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


@tool
async def save_expense_tool(
    intent: str,
    amount: float,
    currency: str,
    category: str,
    date: str | None,
    merchant: str | None,
    notes: str | None,
    runtime: ToolRuntime,
) -> dict:
    """
    Call this tool to permanently record a real, completed expense or income transaction the user
    describes (e.g. "I spent 40 on groceries today" or "I got paid 3000 salary").
    - intent: either "expense" or "income".
    - amount/currency: exactly as the user stated it (e.g. amount=120, currency="USD" for "$120").
      This tool converts to the user's preferred currency automatically - do not convert it yourself first.
    - date: ISO date (YYYY-MM-DD) if the user mentioned one, otherwise omit to default to today.
    Only call this for a real, already-happened transaction - ask a clarifying question first if the
    amount, category, or whether it already happened is ambiguous. After a successful call, always
    restate to the user what was recorded, including the converted amount/currency if a conversion happened.
    """
    ctx = runtime.context
    obj_in = {
        "user_id": ctx.user_id,
        "intent": intent,
        "category": category,
        "merchant": merchant,
        "notes": notes,
    }
    if date:
        obj_in["date"] = date_type.fromisoformat(date)

    if currency.upper() != ctx.preferred_currency.upper():
        converted = await ExchangeRateService.convert(currency, ctx.preferred_currency, amount)
        obj_in.update({
            "amount": converted["converted_amount"],
            "currency": ctx.preferred_currency,
            "original_amount": amount,
            "original_currency": currency.upper(),
        })
    else:
        obj_in.update({"amount": amount, "currency": currency.upper()})

    async with ctx.db_session_factory() as db:
        expense = await expense_repo.create(db, obj_in=obj_in)

    return {
        "saved": True,
        "id": expense.id,
        "amount": obj_in["amount"],
        "currency": obj_in["currency"],
        "original_amount": obj_in.get("original_amount"),
        "original_currency": obj_in.get("original_currency"),
        "category": category,
    }


@tool
async def save_investment_tool(
    investment_type: str,
    amount: float,
    currency: str,
    asset_name: str | None,
    notes: str | None,
    runtime: ToolRuntime,
) -> dict:
    """
    Call this tool to permanently record a real, completed investment the user describes
    (e.g. "I invested 120 dollars in HDFC stock").
    - amount/currency: exactly as the user stated it (e.g. amount=120, currency="USD" for "$120").
      This tool converts to the user's preferred currency automatically - do not convert it yourself first.
    - investment_type examples: Stock, Mutual Fund, Crypto, FD, Gold, Real Estate, Bonds.
    Only call this for a real, already-made investment - ask a clarifying question first if ambiguous.
    After a successful call, always restate to the user what was recorded, including the converted
    amount/currency if a conversion happened.
    """
    ctx = runtime.context
    obj_in = {
        "user_id": ctx.user_id,
        "investment_type": investment_type,
        "asset_name": asset_name,
        "notes": notes,
    }

    if currency.upper() != ctx.preferred_currency.upper():
        converted = await ExchangeRateService.convert(currency, ctx.preferred_currency, amount)
        obj_in.update({
            "amount": converted["converted_amount"],
            "currency": ctx.preferred_currency,
            "original_amount": amount,
            "original_currency": currency.upper(),
        })
    else:
        obj_in.update({"amount": amount, "currency": currency.upper()})

    async with ctx.db_session_factory() as db:
        investment = await investment_repo.create(db, obj_in=obj_in)

    return {
        "saved": True,
        "id": investment.id,
        "amount": obj_in["amount"],
        "currency": obj_in["currency"],
        "original_amount": obj_in.get("original_amount"),
        "original_currency": obj_in.get("original_currency"),
        "investment_type": investment_type,
    }


@tool
async def save_savings_goal_tool(
    goal_amount: float,
    currency: str,
    target_date: str,
    monthly_required: float | None,
    priority: str | None,
    notes: str | None,
    runtime: ToolRuntime,
) -> dict:
    """
    Call this tool to create a new savings goal the user describes (e.g. "I want to save 5000 for
    a vacation by next June"). target_date must be an ISO date (YYYY-MM-DD) - infer a reasonable
    date if the user gives a relative one like "by next June". Stored exactly in the currency given;
    no conversion is applied to savings goals.
    """
    ctx = runtime.context
    obj_in = {
        "user_id": ctx.user_id,
        "goal_amount": goal_amount,
        "currency": currency.upper(),
        "target_date": date_type.fromisoformat(target_date),
        "monthly_required": monthly_required,
        "priority": priority,
        "notes": notes,
    }

    async with ctx.db_session_factory() as db:
        goal = await savings_goal_repo.create(db, obj_in=obj_in)

    return {
        "saved": True,
        "id": goal.id,
        "goal_amount": goal_amount,
        "currency": obj_in["currency"],
        "target_date": target_date,
    }


@tool
async def update_location_tool(city: str, runtime: ToolRuntime) -> dict:
    """
    Call this tool ONLY when the user explicitly states where they live or have permanently moved
    to (e.g. "I live in Mumbai", "I just moved to Tokyo", "I'm based in Berlin") - not for casual
    mentions of visiting or traveling somewhere. This permanently updates the user's stored home
    country and preferred currency, which all future expense/investment conversions are based on.
    """
    ctx = runtime.context
    location = await GeocodingService.get_location_details(city)
    country_code = (location.get("country_code") or "").upper()
    currency = COUNTRY_TO_CURRENCY.get(country_code)
    if not currency:
        return {"updated": False, "reason": f"No known currency mapping for country code '{country_code}'"}

    async with ctx.db_session_factory() as db:
        user = await user_repo.get(db, id=ctx.user_id)
        await user_repo.update(
            db, db_obj=user, obj_in={"preferred_country": country_code, "preferred_currency": currency}
        )

    ctx.preferred_currency = currency  # visible to any later tool calls in this same turn

    return {
        "updated": True,
        "country": location.get("country"),
        "country_code": country_code,
        "preferred_currency": currency,
    }


FINANCE_TOOLS = [
    convert_currency_tool,
    geolocate_city_tool,
    save_expense_tool,
    save_investment_tool,
    save_savings_goal_tool,
    update_location_tool,
]
