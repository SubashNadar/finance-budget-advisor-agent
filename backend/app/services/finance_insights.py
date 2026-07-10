from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.expense import expense_repo


def _month_start(value: date) -> date:
    return value.replace(day=1)


def _shift_month(value: date, offset: int) -> date:
    month_index = value.year * 12 + value.month - 1 + offset
    return date(month_index // 12, month_index % 12 + 1, 1)


class FinanceInsightsService:
    """Build deterministic, time-based insights from persisted transactions."""

    @staticmethod
    async def build_insights(
        db: AsyncSession,
        user_id: int,
        *,
        months: int = 6,
        as_of: date | None = None,
    ) -> dict:
        as_of = as_of or date.today()
        current_month = _month_start(as_of)
        history_start = _shift_month(current_month, -(months - 1))
        transactions = await expense_repo.get_by_date_range(db, user_id, history_start, as_of)

        monthly_totals: dict[date, dict[str, float]] = defaultdict(
            lambda: {"expenses": 0.0, "income": 0.0}
        )
        weekly_totals: dict[date, float] = defaultdict(float)
        category_monthly: dict[str, dict[date, float]] = defaultdict(lambda: defaultdict(float))
        recurring_groups: dict[tuple[str, str], list] = defaultdict(list)

        for transaction in transactions:
            period = _month_start(transaction.date)
            amount = float(transaction.amount)
            if transaction.intent == "income":
                monthly_totals[period]["income"] += amount
                continue
            if transaction.intent != "expense":
                continue

            monthly_totals[period]["expenses"] += amount
            week_start = transaction.date - timedelta(days=transaction.date.weekday())
            weekly_totals[week_start] += amount
            category = transaction.category or "Uncategorized"
            category_monthly[category][period] += amount
            if transaction.merchant:
                recurring_groups[(transaction.merchant.strip().casefold(), category)].append(transaction)

        monthly_spending = []
        for offset in range(-(months - 1), 1):
            period = _shift_month(current_month, offset)
            totals = monthly_totals[period]
            monthly_spending.append(
                {
                    "period": period.strftime("%Y-%m"),
                    "expenses": round(totals["expenses"], 2),
                    "income": round(totals["income"], 2),
                }
            )

        current_week = as_of - timedelta(days=as_of.weekday())
        weekly_spending = []
        for offset in range(-7, 1):
            week_start = current_week + timedelta(weeks=offset)
            weekly_spending.append(
                {
                    "week_start": week_start.isoformat(),
                    "expenses": round(weekly_totals[week_start], 2),
                }
            )

        previous_month = _shift_month(current_month, -1)
        category_trends = []
        for category in sorted(category_monthly):
            current_amount = category_monthly[category][current_month]
            previous_amount = category_monthly[category][previous_month]
            change_percent = None
            if previous_amount > 0:
                change_percent = round(((current_amount - previous_amount) / previous_amount) * 100, 1)
            category_trends.append(
                {
                    "category": category,
                    "current_month": round(current_amount, 2),
                    "previous_month": round(previous_amount, 2),
                    "change_percent": change_percent,
                }
            )

        recurring_expenses = []
        for (_, category), group in recurring_groups.items():
            active_months = {_month_start(item.date) for item in group}
            amounts = [float(item.amount) for item in group]
            average = sum(amounts) / len(amounts)
            amount_is_stable = average > 0 and max(abs(amount - average) / average for amount in amounts) <= 0.1
            if len(active_months) >= 2 and amount_is_stable:
                recurring_expenses.append(
                    {
                        "merchant": group[0].merchant,
                        "category": category,
                        "average_amount": round(average, 2),
                        "occurrences": len(group),
                        "active_months": len(active_months),
                    }
                )
        recurring_expenses.sort(key=lambda item: (-item["average_amount"], item["merchant"].casefold()))

        current_expenses = monthly_totals[current_month]["expenses"]
        current_income = monthly_totals[current_month]["income"]
        alerts = []
        if current_income > 0 and current_expenses > current_income:
            alerts.append(
                {
                    "code": "MONTHLY_OVERSPEND",
                    "severity": "critical",
                    "category": None,
                    "message": (
                        f"This month's expenses are {current_expenses - current_income:,.2f} above income."
                    ),
                }
            )

        for trend in category_trends:
            category = trend["category"]
            current_amount = trend["current_month"]
            change_percent = trend["change_percent"]
            if change_percent is not None and change_percent >= 25 and current_amount > 0:
                alerts.append(
                    {
                        "code": "CATEGORY_SPIKE",
                        "severity": "warning",
                        "category": category,
                        "message": f"{category} spending is {change_percent:.0f}% above last month.",
                    }
                )
            if current_income > 0 and current_amount / current_income > 0.3:
                share = current_amount / current_income * 100
                alerts.append(
                    {
                        "code": "CATEGORY_INCOME_SHARE",
                        "severity": "warning",
                        "category": category,
                        "message": f"{category} is {share:.0f}% of this month's income.",
                    }
                )

        return {
            "as_of": as_of.isoformat(),
            "months_analyzed": months,
            "monthly_spending": monthly_spending,
            "weekly_spending": weekly_spending,
            "category_trends": category_trends,
            "recurring_expenses": recurring_expenses,
            "alerts": alerts,
        }
