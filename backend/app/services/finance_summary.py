from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo


class FinanceSummaryService:
    @staticmethod
    async def build_summary(db: AsyncSession, user_id: int) -> dict:
        """
        Aggregate a user's current financial picture: income/expense/investment totals,
        expense-by-category breakdown, and active savings goals.
        """
        expenses = await expense_repo.get_by_user(db, user_id)
        investments = await investment_repo.get_by_user(db, user_id)
        savings_goals = await savings_goal_repo.get_by_user(db, user_id)

        total_expenses = sum(e.amount for e in expenses if e.intent == "expense")
        total_income = sum(e.amount for e in expenses if e.intent == "income")
        total_investments = sum(i.amount for i in investments)
        total_savings_contributions = sum(g.current_amount for g in savings_goals)

        categories_dict = {}
        for e in expenses:
            if e.intent == "expense" and e.category:
                categories_dict[e.category] = categories_dict.get(e.category, 0.0) + float(e.amount)

        categories = [{"name": cat, "amount": amt} for cat, amt in categories_dict.items()]

        goals = [
            {
                "id": g.id,
                "name": g.notes,
                "goal_amount": g.goal_amount,
                "current_amount": g.current_amount,
                "currency": g.currency,
                "target_date": g.target_date.isoformat(),
                "monthly_required": g.monthly_required,
                "priority": g.priority,
            }
            for g in savings_goals
        ]

        return {
            "balance": total_income - total_expenses - total_investments - total_savings_contributions,
            "expenses": total_expenses,
            "income": total_income,
            "investments": total_investments,
            "savings_contributions": total_savings_contributions,
            "categories": categories,
            "savings_goals": goals,
        }

    @staticmethod
    def to_prompt_text(summary: dict) -> str:
        """Render a financial summary dict as plain text suitable for injection into an LLM prompt."""
        lines = [
            f"Balance: {summary['balance']:.2f}",
            f"Total income: {summary['income']:.2f}",
            f"Total expenses: {summary['expenses']:.2f}",
            f"Total investments: {summary['investments']:.2f}",
            f"Total saved toward goals: {summary['savings_contributions']:.2f}",
        ]

        if summary["categories"]:
            cat_str = ", ".join(f"{c['name']}: {c['amount']:.2f}" for c in summary["categories"])
            lines.append(f"Expenses by category: {cat_str}")
        else:
            lines.append("Expenses by category: none recorded yet")

        if summary["savings_goals"]:
            goals_str = "; ".join(
                f"{g['name'] or 'Unnamed goal'} (target {g['goal_amount']} {g['currency']} by {g['target_date']})"
                for g in summary["savings_goals"]
            )
            lines.append(f"Savings goals: {goals_str}")
        else:
            lines.append("Savings goals: none set yet")

        return "\n".join(lines)
