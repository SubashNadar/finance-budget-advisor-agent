from datetime import date

import pytest

from app.repositories.expense import expense_repo
from app.repositories.savings_goal import savings_goal_repo
from app.services.budget_recommendation import BudgetRecommendationService


@pytest.fixture
async def clean_budget_data(db_session, test_user):
    async def clean():
        for transaction in await expense_repo.get_by_user(db_session, test_user.id, limit=1000):
            await expense_repo.remove(db_session, id=transaction.id)
        for goal in await savings_goal_repo.get_by_user(db_session, test_user.id, limit=1000):
            await savings_goal_repo.remove(db_session, id=goal.id)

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
    }
    values.update(overrides)
    return await expense_repo.create(db_session, obj_in=values)


async def test_recommendation_requires_income(db_session, test_user, clean_budget_data):
    await add_transaction(db_session, test_user.id)

    result = await BudgetRecommendationService.build_recommendation(
        db_session, test_user.id, "INR", as_of=date(2026, 7, 10)
    )

    assert result["status"] == "insufficient_income_data"
    assert result["allocations"] == []
    assert "Record monthly income" in result["warnings"][0]


async def test_recommendation_uses_income_history_and_category_spending(
    db_session, test_user, clean_budget_data
):
    await add_transaction(
        db_session,
        test_user.id,
        intent="income",
        amount=10000,
        category="Salary",
        date=date(2026, 7, 1),
    )
    await add_transaction(
        db_session, test_user.id, amount=3000, category="Rent", date=date(2026, 7, 2)
    )
    await add_transaction(
        db_session, test_user.id, amount=900, category="Entertainment", date=date(2026, 7, 3)
    )

    result = await BudgetRecommendationService.build_recommendation(
        db_session, test_user.id, "USD", as_of=date(2026, 7, 10)
    )

    assert result["status"] == "ready"
    assert result["monthly_income"] == 10000
    assert result["currency"] == "INR"
    assert result["needs_budget"] == 5000
    assert result["wants_budget"] == 3000
    assert result["savings_target"] == 2000
    assert sum(item["recommended"] for item in result["allocations"]) == 8000
    assert {item["group"] for item in result["allocations"]} == {"needs", "wants"}


async def test_goal_requirements_squeeze_wants_before_needs(db_session, test_user, clean_budget_data):
    await add_transaction(
        db_session,
        test_user.id,
        intent="income",
        amount=10000,
        category="Salary",
        date=date(2026, 7, 1),
    )
    await savings_goal_repo.create(
        db_session,
        obj_in={
            "user_id": test_user.id,
            "goal_amount": 50000,
            "currency": "INR",
            "target_date": date(2027, 7, 1),
            "monthly_required": 4000,
            "notes": "Emergency fund",
        },
    )

    result = await BudgetRecommendationService.build_recommendation(
        db_session, test_user.id, "INR", as_of=date(2026, 7, 10)
    )

    assert result["status"] == "goal_pressure"
    assert result["savings_target"] == 4000
    assert result["needs_budget"] == 5000
    assert result["wants_budget"] == 1000
    assert any("exceed the standard 20%" in warning for warning in result["warnings"])
