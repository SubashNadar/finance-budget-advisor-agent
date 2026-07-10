from datetime import date

import pytest

from app.repositories.expense import expense_repo
from app.services.finance_insights import FinanceInsightsService


@pytest.fixture
async def clean_insight_data(db_session, test_user):
    async def clean():
        for transaction in await expense_repo.get_by_user(db_session, test_user.id, limit=1000):
            await expense_repo.remove(db_session, id=transaction.id)

    await clean()
    yield
    await clean()


async def add_transaction(db_session, user_id, **overrides):
    values = {
        "user_id": user_id,
        "intent": "expense",
        "amount": 100.0,
        "currency": "INR",
        "category": "Food",
        "date": date(2026, 7, 5),
        "merchant": None,
    }
    values.update(overrides)
    return await expense_repo.create(db_session, obj_in=values)


async def test_build_insights_returns_fixed_month_and_week_buckets(
    db_session, test_user, clean_insight_data
):
    await add_transaction(db_session, test_user.id, amount=120, date=date(2026, 6, 10))
    await add_transaction(db_session, test_user.id, amount=180, date=date(2026, 7, 8))
    await add_transaction(
        db_session,
        test_user.id,
        intent="income",
        amount=1000,
        category="Salary",
        date=date(2026, 7, 1),
    )

    result = await FinanceInsightsService.build_insights(
        db_session, test_user.id, months=3, as_of=date(2026, 7, 10)
    )

    assert result["monthly_spending"] == [
        {"period": "2026-05", "expenses": 0.0, "income": 0.0},
        {"period": "2026-06", "expenses": 120.0, "income": 0.0},
        {"period": "2026-07", "expenses": 180.0, "income": 1000.0},
    ]
    assert len(result["weekly_spending"]) == 8
    assert result["weekly_spending"][-1] == {"week_start": "2026-07-06", "expenses": 180.0}


async def test_build_insights_detects_spike_income_share_and_recurring_expense(
    db_session, test_user, clean_insight_data
):
    await add_transaction(
        db_session, test_user.id, amount=100, category="Food", merchant="Cafe", date=date(2026, 6, 8)
    )
    await add_transaction(
        db_session, test_user.id, amount=105, category="Food", merchant="Cafe", date=date(2026, 7, 8)
    )
    await add_transaction(
        db_session, test_user.id, amount=95, category="Food", merchant="Cafe", date=date(2026, 7, 9)
    )
    await add_transaction(
        db_session,
        test_user.id,
        intent="income",
        amount=500,
        category="Salary",
        date=date(2026, 7, 1),
    )

    result = await FinanceInsightsService.build_insights(
        db_session, test_user.id, months=2, as_of=date(2026, 7, 10)
    )

    trend = result["category_trends"][0]
    assert trend == {
        "category": "Food",
        "current_month": 200.0,
        "previous_month": 100.0,
        "change_percent": 100.0,
    }
    assert {alert["code"] for alert in result["alerts"]} == {
        "CATEGORY_SPIKE",
        "CATEGORY_INCOME_SHARE",
    }
    assert result["recurring_expenses"] == [
        {
            "merchant": "Cafe",
            "category": "Food",
            "average_amount": 100.0,
            "occurrences": 3,
            "active_months": 2,
        }
    ]


async def test_build_insights_flags_total_monthly_overspend(db_session, test_user, clean_insight_data):
    await add_transaction(db_session, test_user.id, amount=600, date=date(2026, 7, 3))
    await add_transaction(
        db_session,
        test_user.id,
        intent="income",
        amount=500,
        category="Salary",
        date=date(2026, 7, 1),
    )

    result = await FinanceInsightsService.build_insights(
        db_session, test_user.id, months=2, as_of=date(2026, 7, 10)
    )

    assert result["alerts"][0]["code"] == "MONTHLY_OVERSPEND"
    assert result["alerts"][0]["severity"] == "critical"
