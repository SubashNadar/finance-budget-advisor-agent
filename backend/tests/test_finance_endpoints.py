def test_dashboard_returns_expected_shape(client):
    r = client.get("/api/v1/finance/dashboard")
    assert r.status_code == 200
    assert set(r.json().keys()) == {
        "balance", "expenses", "income", "investments", "savings_contributions",
        "categories", "savings_goals",
    }


def test_insights_returns_expected_shape(client):
    response = client.get("/api/v1/finance/insights?months=3")
    assert response.status_code == 200
    assert set(response.json()) == {
        "as_of",
        "months_analyzed",
        "monthly_spending",
        "weekly_spending",
        "category_trends",
        "recurring_expenses",
        "alerts",
    }
    assert response.json()["months_analyzed"] == 3


def test_insights_rejects_invalid_history_window(client):
    response = client.get("/api/v1/finance/insights?months=1")
    assert response.status_code == 422


def test_budget_recommendations_returns_expected_shape(client):
    response = client.get("/api/v1/finance/budget-recommendations")
    assert response.status_code == 200
    assert set(response.json()) == {
        "status",
        "method",
        "currency",
        "monthly_income",
        "income_source",
        "needs_budget",
        "wants_budget",
        "savings_target",
        "goal_monthly_requirements",
        "allocations",
        "unallocated",
        "warnings",
    }


def test_expense_import_preview_rejects_non_csv(client):
    response = client.post(
        "/api/v1/finance/expenses/import/preview",
        files={"file": ("expenses.txt", b"not csv", "text/plain")},
    )
    assert response.status_code == 400


def test_expense_import_preview_returns_validated_rows(client):
    content = (
        b"intent,amount,currency,category,date,merchant\n"
        b"expense,250,INR,Food,2026-07-10,Cafe\n"
    )
    response = client.post(
        "/api/v1/finance/expenses/import/preview",
        files={"file": ("expenses.csv", content, "text/csv")},
    )
    assert response.status_code == 200
    assert len(response.json()["valid_rows"]) == 1
    assert response.json()["errors"] == []


def test_create_and_list_expense(client):
    r = client.post("/api/v1/finance/expenses", json={
        "intent": "expense", "amount": 42.5, "currency": "USD", "category": "Test",
        "date": "2026-01-15", "merchant": "PyTest Cafe", "notes": None,
    })
    assert r.status_code == 200
    created = r.json()
    assert created["category"] == "Test"
    assert created["amount"] == 42.5

    listed = client.get("/api/v1/finance/expenses")
    assert listed.status_code == 200
    assert any(e["id"] == created["id"] for e in listed.json())


def test_create_investment(client):
    r = client.post("/api/v1/finance/investments", json={
        "investment_type": "Stock", "amount": 100.0, "currency": "USD",
        "asset_name": "TestCo", "notes": None,
    })
    assert r.status_code == 200
    assert r.json()["asset_name"] == "TestCo"

    listed = client.get("/api/v1/finance/investments")
    assert listed.status_code == 200
    assert any(i["asset_name"] == "TestCo" for i in listed.json())


def test_create_savings_goal(client):
    r = client.post("/api/v1/finance/savings", json={
        "goal_amount": 2000.0, "currency": "USD", "target_date": "2027-01-01",
        "monthly_required": 100.0, "priority": "medium", "notes": "PyTest Goal",
    })
    assert r.status_code == 200
    assert r.json()["notes"] == "PyTest Goal"

    listed = client.get("/api/v1/finance/savings")
    assert listed.status_code == 200
    assert any(g["notes"] == "PyTest Goal" for g in listed.json())


def test_expense_rejects_non_positive_amount(client):
    r = client.post("/api/v1/finance/expenses", json={
        "intent": "expense", "amount": -5, "currency": "USD", "category": "Test",
        "date": "2026-01-15",
    })
    assert r.status_code == 422


def test_expense_rejects_missing_required_field(client):
    r = client.post("/api/v1/finance/expenses", json={
        "amount": 5, "currency": "USD", "category": "Test", "date": "2026-01-15",
    })
    assert r.status_code == 422  # "intent" is required


def test_profile_returns_currency_and_country(client):
    r = client.get("/api/v1/finance/profile")
    assert r.status_code == 200
    body = r.json()
    assert "preferred_currency" in body
    assert "preferred_country" in body
