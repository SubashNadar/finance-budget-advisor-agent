import csv
import io
from collections import Counter

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.expense import Expense
from app.repositories.expense import expense_repo
from app.schemas.finance import BulkExpenseRow
from app.services.exchange_tool import ExchangeRateService

REQUIRED_COLUMNS = {"intent", "amount", "currency", "category", "date"}
OPTIONAL_COLUMNS = {"merchant", "notes"}
MAX_FILE_BYTES = 1_000_000
MAX_ROWS = 500


def _signature(row: BulkExpenseRow) -> tuple:
    return (
        row.intent,
        row.date,
        round(row.amount, 2),
        row.currency,
        row.category.casefold(),
        (row.merchant or "").strip().casefold(),
    )


def _existing_signature(expense: Expense) -> tuple:
    amount = expense.original_amount if expense.original_amount is not None else expense.amount
    currency = expense.original_currency or expense.currency
    return (
        expense.intent,
        expense.date,
        round(float(amount), 2),
        currency.upper(),
        (expense.category or "").casefold(),
        (expense.merchant or "").strip().casefold(),
    )


class ExpenseImportService:
    @staticmethod
    def parse_csv(content: bytes) -> dict:
        if len(content) > MAX_FILE_BYTES:
            return {"valid_rows": [], "errors": [{"row": None, "message": "File exceeds the 1 MB limit."}]}

        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            return {"valid_rows": [], "errors": [{"row": None, "message": "CSV must use UTF-8 encoding."}]}

        reader = csv.DictReader(io.StringIO(text))
        headers = {header.strip().casefold() for header in (reader.fieldnames or []) if header}
        missing = sorted(REQUIRED_COLUMNS - headers)
        if missing:
            return {
                "valid_rows": [],
                "errors": [{"row": 1, "message": f"Missing required columns: {', '.join(missing)}"}],
            }

        valid_rows = []
        errors = []
        signatures = set()
        for index, raw_row in enumerate(reader, start=2):
            if index - 1 > MAX_ROWS:
                errors.append({"row": index, "message": f"CSV cannot contain more than {MAX_ROWS} rows."})
                break
            normalized = {(key or "").strip().casefold(): (value or "").strip() for key, value in raw_row.items()}
            try:
                row = BulkExpenseRow(
                    source_row=index,
                    intent=normalized.get("intent", "").casefold(),
                    amount=normalized.get("amount", ""),
                    currency=normalized.get("currency", ""),
                    category=normalized.get("category", ""),
                    date=normalized.get("date", ""),
                    merchant=normalized.get("merchant") or None,
                    notes=normalized.get("notes") or None,
                )
            except ValidationError as error:
                message = "; ".join(
                    f"{item['loc'][-1]}: {item['msg'].removeprefix('Value error, ')}" for item in error.errors()
                )
                errors.append({"row": index, "message": message})
                continue

            signature = _signature(row)
            if signature in signatures:
                errors.append({"row": index, "message": "Duplicate of another row in this CSV."})
                continue
            signatures.add(signature)
            valid_rows.append(row.model_dump(mode="json"))

        return {"valid_rows": valid_rows, "errors": errors}

    @staticmethod
    async def import_rows(
        db: AsyncSession,
        user_id: int,
        preferred_currency: str,
        rows: list[BulkExpenseRow],
    ) -> dict:
        signature_counts = Counter(_signature(row) for row in rows)
        duplicate_rows = [row.source_row for row in rows if signature_counts[_signature(row)] > 1]
        if duplicate_rows:
            return {
                "imported": 0,
                "errors": [
                    {"row": row, "message": "Duplicate of another submitted row."}
                    for row in sorted(set(duplicate_rows))
                ],
            }

        start_date = min(row.date for row in rows)
        end_date = max(row.date for row in rows)
        existing = await expense_repo.get_by_date_range(db, user_id, start_date, end_date)
        existing_signatures = {_existing_signature(expense) for expense in existing}
        conflicts = [row.source_row for row in rows if _signature(row) in existing_signatures]
        if conflicts:
            return {
                "imported": 0,
                "errors": [
                    {"row": row, "message": "This transaction already exists."} for row in conflicts
                ],
            }

        prepared = []
        preferred_currency = preferred_currency.upper()
        for row in rows:
            amount = row.amount
            original_amount = None
            original_currency = None
            if row.currency != preferred_currency:
                converted = await ExchangeRateService.convert(row.currency, preferred_currency, row.amount)
                amount = converted["converted_amount"]
                original_amount = row.amount
                original_currency = row.currency
            prepared.append(
                Expense(
                    user_id=user_id,
                    intent=row.intent,
                    amount=amount,
                    currency=preferred_currency,
                    original_amount=original_amount,
                    original_currency=original_currency,
                    category=row.category,
                    date=row.date,
                    merchant=row.merchant,
                    notes=row.notes,
                )
            )

        try:
            db.add_all(prepared)
            await db.commit()
        except Exception:
            await db.rollback()
            raise

        return {"imported": len(prepared), "errors": []}
