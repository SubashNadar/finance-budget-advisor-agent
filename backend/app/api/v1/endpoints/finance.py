from datetime import date

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user_sub, require_visit_access
from app.core.database import get_db
from app.core.exceptions import DomainException, NotFoundException
from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo
from app.repositories.user import user_repo
from app.schemas.finance import (
    BulkExpenseConfirm,
    ExpenseCreate,
    InvestmentCreate,
    LocationDetect,
    SavingsGoalContribute,
    SavingsGoalCreate,
)
from app.services.budget_recommendation import BudgetRecommendationService
from app.services.expense_import import ExpenseImportService
from app.services.finance_insights import FinanceInsightsService
from app.services.finance_summary import FinanceSummaryService
from app.utils.country_currency import COUNTRY_TO_CURRENCY

router = APIRouter(dependencies=[Depends(require_visit_access)])

async def get_user_or_404(db: AsyncSession, auth0_sub: str):
    user = await user_repo.get_by_auth0_sub(db, auth0_sub)
    if not user:
        user = await user_repo.create(db, obj_in={"auth0_sub": auth0_sub})
    return user

@router.get("/dashboard")
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    return await FinanceSummaryService.build_summary(db, user.id)


@router.get("/insights")
async def get_insights(
    months: int = Query(default=6, ge=2, le=12),
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub),
):
    user = await get_user_or_404(db, auth0_sub)
    return await FinanceInsightsService.build_insights(db, user.id, months=months)


@router.get("/budget-recommendations")
async def get_budget_recommendations(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub),
):
    user = await get_user_or_404(db, auth0_sub)
    return await BudgetRecommendationService.build_recommendation(
        db,
        user.id,
        user.preferred_currency,
    )

@router.get("/expenses")
async def get_expenses(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    expenses = await expense_repo.get_by_user(db, user.id)
    return expenses


@router.post("/expenses/import/preview")
async def preview_expense_import(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub),
):
    # Resolve the user during preview as well, so this workflow has the same
    # ownership/authentication boundary as confirmation.
    await get_user_or_404(db, auth0_sub)
    if not (file.filename or "").lower().endswith(".csv"):
        raise DomainException("Only .csv files are supported.", status.HTTP_400_BAD_REQUEST)
    return ExpenseImportService.parse_csv(await file.read())


@router.post("/expenses/import/confirm")
async def confirm_expense_import(
    payload: BulkExpenseConfirm,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub),
):
    user = await get_user_or_404(db, auth0_sub)
    return await ExpenseImportService.import_rows(
        db,
        user.id,
        user.preferred_currency,
        payload.rows,
    )

@router.get("/investments")
async def get_investments(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    return await investment_repo.get_by_user(db, user.id)

@router.get("/savings")
async def get_savings(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    return await savings_goal_repo.get_by_user(db, user.id)

@router.get("/profile")
async def get_profile(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    return {
        "email": user.email,
        "name": user.name,
        "preferred_currency": user.preferred_currency,
        "preferred_country": user.preferred_country
    }

@router.post("/profile/location")
async def update_profile_location(
    payload: LocationDetect,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    """
    Applies a client-detected (browser GPS -> reverse geocode) country to the user's
    profile, only once the frontend has shown a confirmation prompt and the user agreed -
    this endpoint itself does not ask for confirmation, it just persists the choice.
    """
    user = await get_user_or_404(db, auth0_sub)
    country_code = payload.country_code.upper()
    currency = COUNTRY_TO_CURRENCY.get(country_code)
    if not currency:
        raise DomainException(
            detail=f"No known currency mapping for country code '{country_code}'",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    updated_user = await user_repo.update(
        db, db_obj=user, obj_in={"preferred_country": country_code, "preferred_currency": currency}
    )
    return {
        "preferred_country": updated_user.preferred_country,
        "preferred_currency": updated_user.preferred_currency,
    }


@router.post("/expenses")
async def create_expense(
    expense_data: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    new_expense = await expense_repo.create(db, obj_in={
        "user_id": user.id,
        "intent": expense_data.intent,
        "amount": expense_data.amount,
        "currency": expense_data.currency,
        "category": expense_data.category,
        "date": expense_data.date,
        "merchant": expense_data.merchant,
        "notes": expense_data.notes
    })
    return new_expense

@router.post("/investments")
async def create_investment(
    investment_data: InvestmentCreate,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    duplicate = await investment_repo.find_duplicate(
        db,
        user.id,
        investment_data.investment_type,
        investment_data.amount,
        investment_data.asset_name,
        date.today(),
    )
    if duplicate:
        raise DomainException(
            detail="An investment with the same type, amount, and asset already exists for today.",
            status_code=status.HTTP_409_CONFLICT,
        )
    new_investment = await investment_repo.create(db, obj_in={
        "user_id": user.id,
        "investment_type": investment_data.investment_type,
        "amount": investment_data.amount,
        "currency": investment_data.currency,
        "asset_name": investment_data.asset_name,
        "notes": investment_data.notes
    })
    return new_investment

@router.post("/savings")
async def create_savings_goal(
    savings_data: SavingsGoalCreate,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    duplicate = await savings_goal_repo.find_duplicate(
        db,
        user.id,
        savings_data.goal_amount,
        savings_data.target_date,
        savings_data.notes,
        date.today(),
    )
    if duplicate:
        raise DomainException(
            detail="A savings goal with the same amount, target date, and name already exists for today.",
            status_code=status.HTTP_409_CONFLICT,
        )
    new_goal = await savings_goal_repo.create(db, obj_in={
        "user_id": user.id,
        "goal_amount": savings_data.goal_amount,
        "currency": savings_data.currency,
        "target_date": savings_data.target_date,
        "monthly_required": savings_data.monthly_required,
        "priority": savings_data.priority,
        "notes": savings_data.notes
    })
    return new_goal

@router.post("/savings/{goal_id}/contribute")
async def contribute_to_savings_goal(
    goal_id: int,
    contribution: SavingsGoalContribute,
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    goal = await savings_goal_repo.get(db, id=goal_id)
    if not goal or goal.user_id != user.id:
        raise NotFoundException("Savings goal")
    updated_goal = await savings_goal_repo.update(
        db,
        db_obj=goal,
        obj_in={"current_amount": goal.current_amount + contribution.amount}
    )
    return updated_goal
