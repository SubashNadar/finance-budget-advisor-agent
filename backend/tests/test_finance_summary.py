from datetime import date

import pytest

from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo
from app.services.finance_summary import FinanceSummaryService


@pytest.fixture
async def clean_finance_data(db_session, test_user):
    """Wipe this test user's expense/investment/goal rows so totals are deterministic."""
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


async def test_build_summary_empty(db_session, test_user, clean_finance_data):
    summary = await FinanceSummaryService.build_summary(db_session, test_user.id)
    assert summary == {
        "balance": 0,
        "expenses": 0,
        "income": 0,
        "investments": 0,
        "savings_contributions": 0,
        "categories": [],
        "savings_goals": [],
    }


async def test_build_summary_aggregates_correctly(db_session, test_user, clean_finance_data):
    await expense_repo.create(db_session, obj_in={
        "user_id": test_user.id, "intent": "expense", "amount": 100.0, "currency": "USD",
        "category": "Food", "date": date(2026, 1, 1),
    })
    await expense_repo.create(db_session, obj_in={
        "user_id": test_user.id, "intent": "expense", "amount": 50.0, "currency": "USD",
        "category": "Food", "date": date(2026, 1, 2),
    })
    await expense_repo.create(db_session, obj_in={
        "user_id": test_user.id, "intent": "income", "amount": 2000.0, "currency": "USD",
        "category": "Salary", "date": date(2026, 1, 1),
    })
    await investment_repo.create(db_session, obj_in={
        "user_id": test_user.id, "investment_type": "Stock", "amount": 300.0, "currency": "USD",
    })
    await savings_goal_repo.create(db_session, obj_in={
        "user_id": test_user.id, "goal_amount": 1000.0, "currency": "USD",
        "target_date": date(2027, 1, 1), "notes": "Trip",
    })

    summary = await FinanceSummaryService.build_summary(db_session, test_user.id)

    assert summary["income"] == 2000.0
    assert summary["expenses"] == 150.0
    assert summary["balance"] == 1550.0
    assert summary["investments"] == 300.0
    assert summary["savings_contributions"] == 0.0
    assert summary["categories"] == [{"name": "Food", "amount": 150.0}]
    assert len(summary["savings_goals"]) == 1
    assert summary["savings_goals"][0]["name"] == "Trip"
    assert summary["savings_goals"][0]["goal_amount"] == 1000.0


def test_to_prompt_text_includes_key_figures():
    summary = {
        "balance": 1550.0, "income": 2000.0, "expenses": 150.0, "investments": 300.0,
        "savings_contributions": 0.0,
        "categories": [{"name": "Food", "amount": 150.0}],
        "savings_goals": [{
            "name": "Trip", "goal_amount": 1000.0, "currency": "USD", "target_date": "2027-01-01",
        }],
    }
    text = FinanceSummaryService.to_prompt_text(summary)
    assert "1550.00" in text
    assert "Food: 150.00" in text
    assert "Trip" in text


def test_to_prompt_text_handles_empty_data():
    summary = {
        "balance": 0, "income": 0, "expenses": 0, "investments": 0,
        "savings_contributions": 0,
        "categories": [], "savings_goals": [],
    }
    text = FinanceSummaryService.to_prompt_text(summary)
    assert "none recorded yet" in text
    assert "none set yet" in text
