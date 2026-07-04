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
        raise HTTPException(status_code=404, detail="User not found")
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
    
    return {
        "balance": total_income - total_expenses,
        "expenses": total_expenses,
        "income": total_income,
        "investments": total_investments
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

