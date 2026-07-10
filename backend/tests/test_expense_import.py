from datetime import date

import pytest

from app.repositories.expense import expense_repo
from app.schemas.finance import BulkExpenseRow
from app.services.expense_import import ExpenseImportService


@pytest.fixture
async def clean_import_data(db_session, test_user):
    async def clean():
        for transaction in await expense_repo.get_by_user(db_session, test_user.id, limit=1000):
            await expense_repo.remove(db_session, id=transaction.id)

    await clean()
    yield
    await clean()


def test_parse_csv_returns_preview_rows_and_errors():
    content = (
        b"intent,amount,currency,category,date,merchant,notes\n"
        b"expense,250,INR,Food,2026-07-10,Cafe,Lunch\n"
        b"expense,-5,INR,Food,not-a-date,Cafe,Bad row\n"
    )

    result = ExpenseImportService.parse_csv(content)

    assert len(result["valid_rows"]) == 1
    assert result["valid_rows"][0]["source_row"] == 2
    assert result["valid_rows"][0]["amount"] == 250
    assert result["errors"][0]["row"] == 3
    assert "amount" in result["errors"][0]["message"]
    assert "date" in result["errors"][0]["message"]


def test_parse_csv_rejects_missing_columns_and_in_file_duplicates():
    missing = ExpenseImportService.parse_csv(b"amount,date\n10,2026-07-10\n")
    assert missing["valid_rows"] == []
    assert "Missing required columns" in missing["errors"][0]["message"]

    duplicate = ExpenseImportService.parse_csv(
        
            b"intent,amount,currency,category,date,merchant\n"
            b"expense,100,INR,Food,2026-07-10,Cafe\n"
            b"expense,100,INR,Food,2026-07-10,Cafe\n"
        
    )
    assert len(duplicate["valid_rows"]) == 1
    assert duplicate["errors"] == [{"row": 3, "message": "Duplicate of another row in this CSV."}]


async def test_import_rows_converts_currency_and_commits_batch(
    db_session, test_user, clean_import_data, monkeypatch
):
    async def fake_convert(source, target, amount):
        assert (source, target) == ("USD", "INR")
        return {"exchange_rate": 80, "converted_amount": amount * 80}

    monkeypatch.setattr("app.services.expense_import.ExchangeRateService.convert", fake_convert)
    rows = [
        BulkExpenseRow(
            source_row=2,
            intent="expense",
            amount=10,
            currency="USD",
            category="Food",
            date=date(2026, 7, 10),
            merchant="Cafe",
        ),
        BulkExpenseRow(
            source_row=3,
            intent="income",
            amount=1000,
            currency="INR",
            category="Salary",
            date=date(2026, 7, 10),
        ),
    ]

    result = await ExpenseImportService.import_rows(db_session, test_user.id, "INR", rows)

    assert result == {"imported": 2, "errors": []}
    saved = await expense_repo.get_by_date_range(
        db_session, test_user.id, date(2026, 7, 10), date(2026, 7, 10)
    )
    converted = next(item for item in saved if item.category == "Food")
    assert converted.amount == 800
    assert converted.original_amount == 10
    assert converted.original_currency == "USD"


async def test_import_rows_rejects_existing_duplicate(db_session, test_user, clean_import_data):
    await expense_repo.create(
        db_session,
        obj_in={
            "user_id": test_user.id,
            "intent": "expense",
            "amount": 100,
            "currency": "INR",
            "category": "Food",
            "date": date(2026, 7, 10),
            "merchant": "Cafe",
        },
    )
    row = BulkExpenseRow(
        source_row=2,
        intent="expense",
        amount=100,
        currency="INR",
        category="Food",
        date=date(2026, 7, 10),
        merchant="Cafe",
    )

    result = await ExpenseImportService.import_rows(db_session, test_user.id, "INR", [row])

    assert result["imported"] == 0
    assert result["errors"] == [{"row": 2, "message": "This transaction already exists."}]
