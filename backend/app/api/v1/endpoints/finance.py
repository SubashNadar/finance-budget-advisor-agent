from fastapi import APIRouter, HTTPException
from typing import List

router = APIRouter()

@router.get("/dashboard")
async def get_dashboard_data():
    # TODO: Fetch actual data from database
    return {
        "balance": 5000.0,
        "expenses": 1200.0,
        "income": 6200.0,
        "categories": [
            {"name": "Food", "amount": 400},
            {"name": "Rent", "amount": 800}
        ]
    }
