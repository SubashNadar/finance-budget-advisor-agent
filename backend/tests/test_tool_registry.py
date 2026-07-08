from types import SimpleNamespace

import pytest

from app.ai.finance_agent import AgentContext
from app.ai.tool_registry import (
    save_expense_tool,
    save_investment_tool,
    save_savings_goal_tool,
    update_location_tool,
)
from app.core.database import AsyncSessionLocal
from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo
from app.repositories.user import user_repo


def make_runtime(user_id, preferred_currency):
    ctx = AgentContext(user_id=user_id, preferred_currency=preferred_currency, db_session_factory=AsyncSessionLocal)
    return SimpleNamespace(context=ctx)


@pytest.fixture
async def clean_tool_data(db_session, test_user):
    async def _clean():
        for e in await expense_repo.get_by_user(db_session, test_user.id):
            await expense_repo.remove(db_session, id=e.id)
        for i in await investment_repo.get_by_user(db_session, test_user.id):
            await investment_repo.remove(db_session, id=i.id)
        for g in await savings_goal_repo.get_by_user(db_session, test_user.id):
            await savings_goal_repo.remove(db_session, id=g.id)

    await _clean()
    yield
    await _clean()


async def test_save_expense_tool_no_conversion_needed(db_session, test_user, clean_tool_data):
    runtime = make_runtime(test_user.id, "USD")
    result = await save_expense_tool.coroutine(
        intent="expense", amount=25.0, currency="USD", category="Food",
        date=None, merchant="Cafe", notes=None, runtime=runtime,
    )
    assert result["saved"] is True
    assert result["amount"] == 25.0
    assert result["currency"] == "USD"
    assert result["original_amount"] is None
    assert result["original_currency"] is None

    saved = await expense_repo.get(db_session, id=result["id"])
    assert saved.merchant == "Cafe"
    assert saved.category == "Food"


@pytest.mark.external
async def test_save_expense_tool_converts_currency(db_session, test_user, clean_tool_data):
    runtime = make_runtime(test_user.id, "INR")
    result = await save_expense_tool.coroutine(
        intent="expense", amount=10.0, currency="USD", category="Food",
        date=None, merchant=None, notes=None, runtime=runtime,
    )
    assert result["saved"] is True
    assert result["currency"] == "INR"
    assert result["original_amount"] == 10.0
    assert result["original_currency"] == "USD"
    assert result["amount"] > 10.0  # 1 USD is worth well over 1 INR

    saved = await expense_repo.get(db_session, id=result["id"])
    assert saved.original_currency == "USD"


async def test_save_investment_tool_persists_row(db_session, test_user, clean_tool_data):
    runtime = make_runtime(test_user.id, "USD")
    result = await save_investment_tool.coroutine(
        investment_type="Stock", amount=120.0, currency="USD",
        asset_name="HDFC", notes=None, runtime=runtime,
    )
    assert result["saved"] is True
    saved = await investment_repo.get(db_session, id=result["id"])
    assert saved.asset_name == "HDFC"
    assert saved.investment_type == "Stock"
    assert saved.amount == 120.0


async def test_save_savings_goal_tool_no_conversion(db_session, test_user, clean_tool_data):
    runtime = make_runtime(test_user.id, "USD")
    result = await save_savings_goal_tool.coroutine(
        goal_amount=5000.0, currency="EUR", target_date="2027-06-01",
        monthly_required=200.0, priority="high", notes="Wedding fund", runtime=runtime,
    )
    assert result["saved"] is True
    assert result["currency"] == "EUR"  # stored as given, no conversion for goals

    saved = await savings_goal_repo.get(db_session, id=result["id"])
    assert saved.notes == "Wedding fund"
    assert saved.priority == "high"


@pytest.mark.external
async def test_update_location_tool_updates_user_and_context(db_session, test_user):
    runtime = make_runtime(test_user.id, "USD")
    try:
        result = await update_location_tool.coroutine(city="Paris", runtime=runtime)
        assert result["updated"] is True
        assert result["country_code"] == "FR"
        assert result["preferred_currency"] == "EUR"
        assert runtime.context.preferred_currency == "EUR"  # mutated in place for this turn

        refreshed = await user_repo.get(db_session, id=test_user.id)
        assert refreshed.preferred_currency == "EUR"
        assert refreshed.preferred_country == "FR"
    finally:
        refreshed = await user_repo.get(db_session, id=test_user.id)
        await user_repo.update(
            db_session, db_obj=refreshed, obj_in={"preferred_currency": "USD", "preferred_country": "US"}
        )
