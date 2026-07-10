from collections import defaultdict
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.expense import expense_repo
from app.repositories.savings_goal import savings_goal_repo

NEED_CATEGORIES = {
    "bills",
    "education",
    "food",
    "groceries",
    "health",
    "housing",
    "insurance",
    "medical",
    "rent",
    "transport",
    "transportation",
    "utilities",
}


def _month_start(value: date) -> date:
    return value.replace(day=1)


def _shift_month(value: date, offset: int) -> date:
    month_index = value.year * 12 + value.month - 1 + offset
    return date(month_index // 12, month_index % 12 + 1, 1)


def _build_group_allocations(
    category_averages: dict[str, float],
    group: str,
    budget: float,
) -> list[dict]:
    if budget <= 0:
        return []

    observed = sorted(category_averages.items(), key=lambda item: (-item[1], item[0]))
    buffered = {category: average * 1.1 for category, average in observed}
    buffered_total = sum(buffered.values())
    scale = min(budget / buffered_total, 1.0) if buffered_total else 0.0
    allocations = [
        {
            "category": category,
            "group": group,
            "recommended": round(buffered[category] * scale, 2),
            "historical_average": round(average, 2),
            "reason": "Recent monthly average plus a 10% buffer",
        }
        for category, average in observed
    ]

    allocated = sum(item["recommended"] for item in allocations)
    reserve = round(max(budget - allocated, 0.0), 2)
    if reserve > 0:
        allocations.append(
            {
                "category": "Other essentials" if group == "needs" else "Flexible spending",
                "group": group,
                "recommended": reserve,
                "historical_average": 0.0,
                "reason": "Unassigned room within the 50/30 guideline",
            }
        )
    return allocations


class BudgetRecommendationService:
    """Create an explainable monthly budget without relying on an LLM response."""

    @staticmethod
    async def build_recommendation(
        db: AsyncSession,
        user_id: int,
        currency: str,
        *,
        as_of: date | None = None,
        history_months: int = 3,
    ) -> dict:
        as_of = as_of or date.today()
        current_month = _month_start(as_of)
        history_start = _shift_month(current_month, -(history_months - 1))
        transactions = await expense_repo.get_by_date_range(db, user_id, history_start, as_of)
        goals = await savings_goal_repo.get_by_user(db, user_id)

        income_by_month: dict[date, float] = defaultdict(float)
        income_currency_by_month: dict[date, dict[str, float]] = defaultdict(lambda: defaultdict(float))
        expense_by_month: dict[date, float] = defaultdict(float)
        category_totals: dict[str, float] = defaultdict(float)
        for transaction in transactions:
            period = _month_start(transaction.date)
            amount = float(transaction.amount)
            if transaction.intent == "income":
                income_by_month[period] += amount
                income_currency_by_month[period][transaction.currency.upper()] += amount
            elif transaction.intent == "expense":
                expense_by_month[period] += amount
                category_totals[transaction.category or "Uncategorized"] += amount

        current_income = income_by_month[current_month]
        positive_income_months = [amount for amount in income_by_month.values() if amount > 0]
        if current_income > 0:
            monthly_income = current_income
            income_source = "current_month"
            currency_totals = income_currency_by_month[current_month]
        elif positive_income_months:
            monthly_income = sum(positive_income_months) / len(positive_income_months)
            income_source = "historical_average"
            currency_totals: dict[str, float] = defaultdict(float)
            for period_totals in income_currency_by_month.values():
                for transaction_currency, amount in period_totals.items():
                    currency_totals[transaction_currency] += amount
        else:
            return {
                "status": "insufficient_income_data",
                "method": "historical-adjusted-50-30-20",
                "currency": currency,
                "monthly_income": 0.0,
                "income_source": "none",
                "needs_budget": 0.0,
                "wants_budget": 0.0,
                "savings_target": 0.0,
                "goal_monthly_requirements": round(
                    sum(float(goal.monthly_required or 0) for goal in goals), 2
                ),
                "allocations": [],
                "unallocated": 0.0,
                "warnings": ["Record monthly income before generating a budget recommendation."],
            }

        # Recommendation amounts are calculated directly from stored income values.
        # Label them with the dominant currency of those same values; the profile
        # preference is only a fallback for users without a usable income currency.
        effective_currency = (
            max(currency_totals, key=currency_totals.get) if currency_totals else currency.upper()
        )

        category_averages = {
            category: total / history_months for category, total in category_totals.items()
        }
        needs_history = {
            category: average
            for category, average in category_averages.items()
            if category.strip().casefold() in NEED_CATEGORIES
        }
        wants_history = {
            category: average
            for category, average in category_averages.items()
            if category.strip().casefold() not in NEED_CATEGORIES
        }

        goal_requirements = sum(float(goal.monthly_required or 0) for goal in goals)
        baseline_savings = monthly_income * 0.2
        savings_target = max(baseline_savings, goal_requirements)
        available_for_spending = max(monthly_income - savings_target, 0.0)
        needs_budget = min(monthly_income * 0.5, available_for_spending)
        wants_budget = max(available_for_spending - needs_budget, 0.0)

        allocations = _build_group_allocations(needs_history, "needs", needs_budget)
        allocations += _build_group_allocations(wants_history, "wants", wants_budget)

        warnings = []
        current_expenses = expense_by_month[current_month]
        spending_budget = needs_budget + wants_budget
        if current_expenses > spending_budget:
            overspend = current_expenses - spending_budget
            warnings.append(
                f"Current-month expenses are {overspend:,.2f} above the suggested spending budget."
            )
        if goal_requirements > baseline_savings:
            warnings.append("Savings-goal requirements exceed the standard 20% savings allocation.")
        if goal_requirements > monthly_income:
            warnings.append("Savings-goal requirements exceed estimated monthly income; adjust goal dates or amounts.")

        recommended_total = savings_target + sum(item["recommended"] for item in allocations)
        return {
            "status": "goal_pressure" if goal_requirements > baseline_savings else "ready",
            "method": "historical-adjusted-50-30-20",
            "currency": effective_currency,
            "monthly_income": round(monthly_income, 2),
            "income_source": income_source,
            "needs_budget": round(needs_budget, 2),
            "wants_budget": round(wants_budget, 2),
            "savings_target": round(savings_target, 2),
            "goal_monthly_requirements": round(goal_requirements, 2),
            "allocations": allocations,
            "unallocated": round(monthly_income - recommended_total, 2),
            "warnings": warnings,
        }
