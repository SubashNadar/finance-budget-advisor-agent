from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.auth import get_current_user_sub
from app.repositories.user import user_repo
from app.repositories.expense import expense_repo
from app.repositories.investment import investment_repo
from app.repositories.savings_goal import savings_goal_repo

router = APIRouter()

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
    expenses = await expense_repo.get_by_user(db, user.id)
    investments = await investment_repo.get_by_user(db, user.id)
    
    total_expenses = sum(e.amount for e in expenses if e.intent == "expense")
    total_income = sum(e.amount for e in expenses if e.intent == "income")
    total_investments = sum(i.amount for i in investments)
    
    # Group and sum expenses by category
    categories_dict = {}
    for e in expenses:
        if e.intent == "expense" and e.category:
            categories_dict[e.category] = categories_dict.get(e.category, 0.0) + float(e.amount)
    
    categories = [{"name": cat, "amount": amt} for cat, amt in categories_dict.items()]
    
    return {
        "balance": total_income - total_expenses,
        "expenses": total_expenses,
        "income": total_income,
        "investments": total_investments,
        "categories": categories
    }

@router.get("/expenses")
async def get_expenses(
    db: AsyncSession = Depends(get_db),
    auth0_sub: str = Depends(get_current_user_sub)
):
    user = await get_user_or_404(db, auth0_sub)
    expenses = await expense_repo.get_by_user(db, user.id)
    return expenses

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

from app.schemas.finance import ExpenseCreate, InvestmentCreate, SavingsGoalCreate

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
