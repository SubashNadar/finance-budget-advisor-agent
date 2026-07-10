# Complete Project Flow and Manual Test Guide

This guide exercises the full application from authentication through persistence, analytics, recommendations, chat tools, and CSV import. Exact totals assume a fresh database or a new Auth0 test user with no existing finance records.

## Test files

| File | Purpose | Expected preview |
|---|---|---|
| [`01-complete-happy-path.csv`](test-data/01-complete-happy-path.csv) | Three months of income and expenses | 13 valid, 0 invalid |
| [`02-invalid-rows.csv`](test-data/02-invalid-rows.csv) | Row-level validation | 1 valid, 5 invalid |
| [`03-duplicate-rows.csv`](test-data/03-duplicate-rows.csv) | Duplicate detection inside one file | 1 valid, 1 invalid |
| [`04-mixed-currencies.csv`](test-data/04-mixed-currencies.csv) | Live USD/EUR conversion | 3 valid, 0 invalid |

The reusable blank/example template is [`expenses-import-template.csv`](expenses-import-template.csv).

## 1. Start the system

Backend:

```bash
cd backend
uv sync
uv run python init_db.py
uv run uvicorn app.main:app --reload
```

Frontend in another terminal:

```bash
cd frontend
npm install
npm run dev
```

Expected results:

- API root: `http://localhost:8000/`
- Swagger: `http://localhost:8000/docs`
- Frontend: `http://localhost:5173`
- `GET /api/v1/auth/health` returns HTTP 200 and `{"status":"ok"}`.

For local mock authentication, leave `AUTH0_DOMAIN` or `AUTH0_AUDIENCE` unset. Protected Swagger calls still require clicking **Authorize** and entering any dummy bearer value.

## 2. Authentication and permissions

### Full-access user

Required token permission:

```text
all:access
```

or both:

```text
visit:access
chat:access
```

Expected:

- `/dashboard` opens.
- Finance endpoints return HTTP 200.
- Chat endpoints return HTTP 200.

### Visit-only user

Token permission:

```text
visit:access
```

Expected:

- Dashboard and finance entry work.
- `POST /api/v1/chat/` returns HTTP 403.
- Response `detail` asks the user to contact the administrator.

### Missing visit permission

Expected:

- Finance routes return HTTP 403.
- The frontend displays the access-restricted screen.

## 3. Import the complete baseline dataset

Open **Transactions → Import a CSV** and select:

```text
docs/test-data/01-complete-happy-path.csv
```

Expected preview:

```text
13 valid · 0 invalid
```

Click **Import 13 valid rows**.

Expected confirmation:

```text
Imported 13 transactions.
```

### Expected dashboard totals

On a fresh user with no investments or savings contributions:

| Field | Expected |
|---|---:|
| Income | ₹305,000 |
| Expenses | ₹106,447 |
| Investments | ₹0 |
| Savings contributions | ₹0 |
| Balance | ₹198,553 |

Expected category totals:

| Category | Expected |
|---|---:|
| Rent | ₹75,000 |
| Groceries | ₹23,500 |
| Entertainment | ₹1,947 |
| Dining | ₹6,000 |

Expected monthly history:

| Month | Income | Expenses |
|---|---:|---:|
| 2026-05 | ₹100,000 | ₹32,649 |
| 2026-06 | ₹100,000 | ₹33,149 |
| 2026-07 | ₹105,000 | ₹40,649 |

Expected recurring candidates:

- Landlord / Rent: average ₹25,000, 3 occurrences, 3 active months.
- Netflix / Entertainment: average ₹649, 3 occurrences, 3 active months.

Groceries are not marked recurring because their amounts vary by more than the service's 10% stability threshold.

## 4. Verify the insights endpoint

Request:

```http
GET /api/v1/finance/insights?months=3
```

Expected response shape:

```json
{
  "as_of": "<today>",
  "months_analyzed": 3,
  "monthly_spending": [],
  "weekly_spending": [],
  "category_trends": [],
  "recurring_expenses": [],
  "alerts": []
}
```

The arrays contain structured objects. Exact visible months depend on the server date; the supplied dataset is designed for July 2026.

### Trigger a category-spike alert

Add this transaction through the form:

```json
{
  "intent": "expense",
  "amount": 5000,
  "currency": "INR",
  "category": "Groceries",
  "date": "2026-07-10",
  "merchant": "Supermarket"
}
```

Expected July Groceries total:

```text
₹14,000
```

Expected alert code:

```text
CATEGORY_SPIKE
```

Expected change compared with June:

```text
86.7% (displayed as 87% in the alert message)
```

### Trigger an income-share alert

Add:

```json
{
  "intent": "expense",
  "amount": 35000,
  "currency": "INR",
  "category": "Shopping",
  "date": "2026-07-10",
  "merchant": "Electronics Store"
}
```

Expected alert code:

```text
CATEGORY_INCOME_SHARE
```

Shopping represents approximately 33% of July income.

## 5. Verify budget recommendations

Request:

```http
GET /api/v1/finance/budget-recommendations
```

Before adding a savings goal, expected pool values based on July income of ₹105,000:

| Pool | Expected |
|---|---:|
| Needs | ₹52,500 |
| Wants | ₹31,500 |
| Savings | ₹21,000 |

Expected fields:

```json
{
  "status": "ready",
  "method": "historical-adjusted-50-30-20",
  "currency": "INR",
  "monthly_income": 105000.0,
  "income_source": "current_month",
  "needs_budget": 52500.0,
  "wants_budget": 31500.0,
  "savings_target": 21000.0,
  "allocations": [],
  "warnings": []
}
```

`allocations` is not empty after the baseline import; it contains observed categories plus reserve categories. Recommendations use each three-month category average with a 10% buffer, constrained by its needs/wants pool.

## 6. Verify investments

Submit in the Investments tab:

```json
{
  "investment_type": "Mutual Fund",
  "amount": 10000,
  "currency": "INR",
  "asset_name": "Nifty Index Fund",
  "notes": "Monthly SIP"
}
```

Expected:

- Investment appears in the Investments list.
- Dashboard Investments becomes ₹10,000.
- Following this guide in order, Balance becomes ₹148,553 because the two alert-test expenses added ₹40,000.
- If the alert-test transactions were skipped, Balance is ₹188,553.
- Submitting the same type, amount, and asset again on the same day returns HTTP 409.

## 7. Verify savings goals

Create:

```json
{
  "goal_amount": 120000,
  "currency": "INR",
  "target_date": "2027-07-01",
  "monthly_required": 10000,
  "priority": "high",
  "notes": "Emergency fund"
}
```

Expected:

- Goal appears with 0% progress.
- Budget savings remains ₹21,000 because the required ₹10,000 is below 20% of income.

Contribute:

```http
POST /api/v1/finance/savings/{goal_id}/contribute
```

```json
{"amount": 5000}
```

Expected:

- Current goal amount becomes ₹5,000.
- Progress is approximately 4.17%.
- Dashboard savings contributions becomes ₹5,000.
- Following this guide in order, Balance becomes ₹143,553.
- With only the baseline CSV plus the ₹10,000 investment, Balance would be ₹183,553.

## 8. Verify chat and tool persistence

Open the advisor and enter:

```text
I spent ₹250 at a cafe today. Save it under Food.
```

Expected stable behavior:

- The response is natural language, not raw JSON.
- A new Food expense of ₹250 is stored.
- The dashboard refreshes after the response.
- The transaction appears without manually reloading the page.
- Conversation history stores both the user and assistant messages.
- Langfuse records the request, selected provider, latency, model/tool activity, and any fallback.

The exact assistant wording is intentionally not fixed because it depends on the active model and prompt version.

Follow with:

```text
What did I just spend money on?
```

Expected: the response references the cafe/Food expense using recent conversation memory.

## 9. Verify invalid CSV handling

Upload [`02-invalid-rows.csv`](test-data/02-invalid-rows.csv).

Expected:

```text
1 valid · 5 invalid
```

Expected errors identify:

- Negative amount
- Invalid intent
- Invalid two-letter currency
- Missing category
- Invalid date

The button reads **Import 1 valid rows**. Only the first row is submitted if confirmed.

## 10. Verify duplicate handling

Upload [`03-duplicate-rows.csv`](test-data/03-duplicate-rows.csv).

Expected preview:

```text
1 valid · 1 invalid
```

The second row reports:

```text
Duplicate of another row in this CSV.
```

After importing the valid row, upload the same file again. Confirmation should import nothing and report that the transaction already exists.

## 11. Verify mixed currencies

Ensure the user's preferred currency is INR, then upload [`04-mixed-currencies.csv`](test-data/04-mixed-currencies.csv).

Expected preview:

```text
3 valid · 0 invalid
```

Expected persistence:

- USD 10 and EUR 20 are converted using live ExchangeRate API rates.
- Both converted rows store `currency = INR`.
- Their original amount/currency fields remain USD 10 and EUR 20.
- INR 1,000 is stored without conversion or original-value fields.

Exact INR results vary with live exchange rates. Assert that converted values are positive and that original values are retained.

## 12. Verify location preference

Confirm country code India:

```http
POST /api/v1/finance/profile/location
```

```json
{"country_code":"IN"}
```

Expected:

```json
{
  "preferred_country": "IN",
  "preferred_currency": "INR"
}
```

An unsupported country code returns HTTP 400.

## 13. Automated test commands

Deterministic backend suite:

```bash
cd backend
uv run pytest -m "not external"
```

Current expected result:

```text
34 passed, 5 deselected
```

External tests, only with credentials/network/quota:

```bash
uv run pytest -m external
```

Frontend validation:

```bash
cd frontend
npm test
npm run lint
npm run build
```

Current expected test result:

```text
25 passed
```

## 14. Final acceptance checklist

- [ ] Login and logout complete without redirect loops
- [ ] Dashboard routes require `visit:access`
- [ ] Chat requires `chat:access`
- [ ] Form entry persists and refreshes totals
- [ ] CSV preview reports valid/invalid rows accurately
- [ ] CSV confirmation rejects stored duplicates
- [ ] Foreign currency retains original values
- [ ] Monthly and weekly histories render
- [ ] Recurring candidates render
- [ ] Backend alerts render in the dashboard
- [ ] Budget pools and category recommendations render
- [ ] Savings contribution updates progress and balance
- [ ] Chat tool call persists a transaction
- [ ] Recent chat memory works
- [ ] Langfuse shows request/provider/tool spans
- [ ] Backend deterministic tests pass
- [ ] Frontend tests, lint, and build pass
