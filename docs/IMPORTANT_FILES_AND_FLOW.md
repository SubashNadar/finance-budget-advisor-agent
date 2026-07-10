# Important Files and Project Execution Flow

This document identifies the files worth explaining in a project presentation, review, or viva. It intentionally excludes generated files, repetitive model definitions, and low-level styling unless they materially affect the application flow.

## Recommended explanation order

Explain the project in this order:

```text
Application startup
→ authentication
→ frontend dashboard
→ API request
→ backend route
→ service/business rules
→ repository/model/database
→ refreshed UI
→ agent and external integrations
→ observability and tests
```

## 1. Entry points and configuration

### [`frontend/src/main.jsx`](../frontend/src/main.jsx)

The frontend entry point. It mounts React and wraps the application with:

1. `BrowserRouter`
2. Auth0 provider
3. Axios token interceptor
4. Main `App`

This file answers: “How does the frontend start, and which global providers are active?”

### [`frontend/src/App.jsx`](../frontend/src/App.jsx)

Defines the application routes:

- `/` decides whether to go to login or dashboard.
- `/login` displays the Auth0 sign-in screen.
- `/callback` handles the Auth0 redirect.
- `/dashboard` is protected and renders `Layout`.

### [`backend/app/main.py`](../backend/app/main.py)

The FastAPI entry point. It:

- Creates the FastAPI application.
- Configures CORS.
- Registers the versioned API router.
- Flushes pending Langfuse events during graceful shutdown.

### [`backend/app/core/config.py`](../backend/app/core/config.py)

Loads configuration from environment variables, including:

- PostgreSQL connection
- Gemini, Groq, NVIDIA, and Ollama models
- Langfuse credentials
- Auth0 settings
- CORS origins

Never show the contents of `.env` in a presentation or commit it to source control.

### [`backend/app/core/database.py`](../backend/app/core/database.py)

Creates the asynchronous SQLAlchemy engine and session factory. `get_db()` supplies one database session to each FastAPI request.

## 2. Authentication flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React
    participant Auth0
    participant Axios
    participant API as FastAPI
    participant Guard as JWT/RBAC guard

    User->>UI: Open dashboard
    UI->>Auth0: Redirect if unauthenticated
    Auth0-->>UI: Return authenticated session
    UI->>Axios: Make API request
    Axios->>Auth0: getAccessTokenSilently()
    Axios->>API: Request with Bearer token
    API->>Guard: Verify JWT and permissions
    Guard-->>API: Auth0 subject + permission set
```

### [`frontend/src/auth/auth0-provider-with-navigate.jsx`](../frontend/src/auth/auth0-provider-with-navigate.jsx)

Configures the Auth0 React SDK, audience, redirect URI, and post-login navigation.

### [`frontend/src/components/ProtectedRoute.jsx`](../frontend/src/components/ProtectedRoute.jsx)

Protects the dashboard route using Auth0’s `withAuthenticationRequired` wrapper.

### [`frontend/src/components/AxiosInterceptor.jsx`](../frontend/src/components/AxiosInterceptor.jsx)

Gets an Auth0 access token silently and attaches it to API calls:

```http
Authorization: Bearer <token>
```

### [`backend/app/api/auth.py`](../backend/app/api/auth.py)

The backend security boundary. It:

- Downloads Auth0 JWKS public keys.
- Validates RS256 tokens, issuer, and audience.
- Extracts the Auth0 user subject.
- Enforces `visit:access` and `chat:access`.
- Provides an `all:access` local-development path when Auth0 is not configured.

## 3. Frontend dashboard flow

### [`frontend/src/components/Layout.jsx`](../frontend/src/components/Layout.jsx)

The main dashboard coordinator and most important frontend file. It:

- Loads dashboard totals, insights, budget recommendations, transactions, investments, goals, and profile data.
- Maintains independent loading states.
- Refreshes all financial views after a form, chat tool call, goal contribution, or CSV import.
- Opens the advisor drawer.
- Connects the smaller presentation components.

Avoid describing `Layout` as the place where financial calculations happen. Calculations belong to backend services; `Layout` only fetches and presents their results.

### [`frontend/src/api/client.js`](../frontend/src/api/client.js)

Defines the shared Axios client and backend base URL.

### [`frontend/src/api/financeApi.js`](../frontend/src/api/financeApi.js)

Contains the frontend functions corresponding to backend endpoints. This keeps HTTP details out of UI components.

### Key presentation components

| File | Responsibility |
|---|---|
| [`TransactionForm.jsx`](../frontend/src/components/TransactionForm.jsx) | Manual expense, income, investment, and goal input |
| [`TransactionsList.jsx`](../frontend/src/components/TransactionsList.jsx) | Displays persisted ledger entries |
| [`IncomeBreakdownChart.jsx`](../frontend/src/components/IncomeBreakdownChart.jsx) | Shows where income is allocated |
| [`InsightsPanel.jsx`](../frontend/src/components/InsightsPanel.jsx) | Displays backend-generated alerts |
| [`SpendingTrends.jsx`](../frontend/src/components/SpendingTrends.jsx) | Displays monthly history and recurring candidates |
| [`BudgetRecommendations.jsx`](../frontend/src/components/BudgetRecommendations.jsx) | Displays needs/wants/savings pools and category allocations |
| [`GoalTracker.jsx`](../frontend/src/components/GoalTracker.jsx) | Shows savings progress and accepts contributions |
| [`ExpenseImport.jsx`](../frontend/src/components/ExpenseImport.jsx) | CSV selection, preview, removal, error display, and confirmation |
| [`ChatPanel.jsx`](../frontend/src/components/ChatPanel.jsx) | Sends chat messages and requests a dashboard refresh after tool activity |

## 4. Backend API routing

### [`backend/app/api/v1/endpoints/api.py`](../backend/app/api/v1/endpoints/api.py)

Combines the three route groups under `/api/v1`:

```text
/auth
/chat
/finance
```

### [`backend/app/api/v1/endpoints/finance.py`](../backend/app/api/v1/endpoints/finance.py)

The main finance controller. It contains endpoints for:

- Dashboard summary
- Time-based insights
- Budget recommendations
- Expenses and income
- CSV preview and confirmation
- Investments
- Savings goals and contributions
- Profile and location preference

The route layer should remain thin: authenticate, validate input, call a service/repository, and return the result.

### [`backend/app/api/v1/endpoints/chat.py`](../backend/app/api/v1/endpoints/chat.py)

Exposes the chat and greeting endpoints. Both are protected with `chat:access`.

### [`backend/app/schemas/finance.py`](../backend/app/schemas/finance.py)

Defines and validates API request bodies:

- Positive amounts
- Allowed transaction intents
- Required dates and categories
- CSV row structure
- Maximum 500 confirmation rows
- Three-letter currency codes

## 5. Standard finance request flow

Example: manually adding an expense.

```mermaid
sequenceDiagram
    actor User
    participant Form as TransactionForm
    participant APIClient as financeApi
    participant Route as finance.py
    participant Repo as expense_repo
    participant DB as PostgreSQL
    participant Layout

    User->>Form: Enter amount/category/date
    Form->>APIClient: addExpense(payload)
    APIClient->>Route: POST /finance/expenses
    Route->>Route: Resolve authenticated user
    Route->>Repo: create(validated values)
    Repo->>DB: INSERT + COMMIT
    DB-->>Repo: Persisted expense
    Repo-->>Form: Created object
    Form->>Layout: refresh()
    Layout->>Route: Reload summary/insights/budget/list
```

### [`backend/app/repositories/expense.py`](../backend/app/repositories/expense.py)

Contains expense-specific database queries, including user listing and unrestricted date-range retrieval for analytics.

### [`backend/app/repositories/base.py`](../backend/app/repositories/base.py)

Provides shared CRUD behavior and commit/rollback handling for repositories.

### Core models

| File | Table purpose |
|---|---|
| [`user.py`](../backend/app/models/user.py) | Auth0 identity and country/currency preferences |
| [`expense.py`](../backend/app/models/expense.py) | Expenses and income, including original/converted currency values |
| [`investment.py`](../backend/app/models/investment.py) | Investment entries |
| [`savings_goal.py`](../backend/app/models/savings_goal.py) | Goal targets, progress, dates, and monthly requirements |
| [`conversation_history.py`](../backend/app/models/conversation_history.py) | Recent user/assistant messages |

## 6. Financial calculation services

These services contain deterministic business logic and are central to explaining why the system is more than a chat wrapper.

### [`backend/app/services/finance_summary.py`](../backend/app/services/finance_summary.py)

Calculates all-time totals:

```text
balance = income - expenses - investments - savings contributions
```

It also returns category totals and active savings goals and formats the financial snapshot injected into the agent prompt.

### [`backend/app/services/finance_insights.py`](../backend/app/services/finance_insights.py)

Calculates:

- Monthly income and expenses
- Eight weekly expense buckets
- Month-over-month category changes
- Stable recurring merchant/category transactions
- Monthly overspending alerts
- Category-spike alerts
- Category-to-income-share alerts

This logic is deterministic and does not depend on an LLM.

### [`backend/app/services/budget_recommendation.py`](../backend/app/services/budget_recommendation.py)

Builds the historical-adjusted 50/30/20 plan:

- Current or average historical monthly income
- Needs, wants, and savings pools
- Historical category averages plus a 10% buffer
- Savings-goal monthly pressure
- Warnings for overspending or unrealistic goal requirements

### [`backend/app/services/expense_import.py`](../backend/app/services/expense_import.py)

Implements the CSV workflow:

```text
decode → validate headers → validate rows → detect in-file duplicates
→ preview → revalidate confirmation → detect stored duplicates
→ convert currencies → atomic insert
```

## 7. Agent and tool flow

```mermaid
sequenceDiagram
    actor User
    participant Chat as ChatPanel
    participant Service as ChatService
    participant Memory as AIMemoryManager
    participant Summary as FinanceSummaryService
    participant Agent as FinanceAgent
    participant Tool as Tool registry
    participant DB as PostgreSQL
    participant LF as Langfuse

    User->>Chat: "I spent ₹250 on Food"
    Chat->>Service: POST /chat
    Service->>Memory: Load last 10 messages
    Service->>Summary: Build current snapshot
    Service->>Agent: Message + memory + summary + user context
    Agent->>LF: Start request/provider observations
    Agent->>Tool: save_expense_tool(...)
    Tool->>DB: Persist expense
    Agent-->>Service: Natural-language response
    Service->>Memory: Save user and assistant turn
    Service-->>Chat: Response
    Chat->>Chat: Trigger dashboard refresh
```

### [`backend/app/services/chat_service.py`](../backend/app/services/chat_service.py)

Orchestrates one chat turn: resolves the user, loads memory, builds a summary, invokes the agent, and stores the conversation.

### [`backend/app/ai/finance_agent.py`](../backend/app/ai/finance_agent.py)

The central AI file. It:

- Creates the Gemini agent.
- Adds configured Groq and NVIDIA fallbacks.
- Adds Ollama as the final local fallback.
- Passes per-request user/database context to tools.
- Records Langfuse request and provider observations.
- Returns a natural-language answer.

Fallback order:

```text
Gemini → Groq → NVIDIA NIM → Ollama
```

### [`backend/app/ai/tool_registry.py`](../backend/app/ai/tool_registry.py)

Defines tools the agent can call:

- Currency conversion
- City geolocation
- Save expense/income
- Save investment
- Save savings goal
- Update home location and preferred currency

Tool persistence is what turns a chat statement into structured database data.

### [`backend/app/ai/memory.py`](../backend/app/ai/memory.py)

Loads the last 10 conversation messages and saves each user/assistant interaction.

### [`backend/app/ai/prompts.py`](../backend/app/ai/prompts.py)

Fetches and compiles the production finance-agent system prompt from Langfuse.

### External service files

| File | Purpose |
|---|---|
| [`exchange_tool.py`](../backend/app/services/exchange_tool.py) | Live currency rates with retry/backoff |
| [`geocoding_tool.py`](../backend/app/services/geocoding_tool.py) | City/country lookup with retry/backoff |
| [`country_currency.py`](../backend/app/utils/country_currency.py) | Maps country codes to preferred currencies |

## 8. CSV upload flow

```mermaid
flowchart LR
    A[Select CSV] --> B[Preview endpoint]
    B --> C{Rows valid?}
    C -->|No| D[Show row errors]
    C -->|Some valid| E[Display valid count]
    D --> E
    E --> F{User action}
    F -->|Remove| G[Clear file and preview]
    F -->|Confirm| H[Revalidate all submitted rows]
    H --> I[Check existing duplicates]
    I --> J[Convert foreign currencies]
    J --> K[Atomic database insert]
    K --> L[Refresh dashboard, insights, budget]
```

Important files for this flow:

```text
ExpenseImport.jsx
→ financeApi.js
→ finance.py
→ schemas/finance.py
→ expense_import.py
→ expense.py repository/model
→ Layout.refresh()
```

## 9. Tests worth explaining

### Backend

| File | What it proves |
|---|---|
| [`test_auth.py`](../backend/tests/test_auth.py) | Local fallback and invalid configured JWT behavior |
| [`test_finance_endpoints.py`](../backend/tests/test_finance_endpoints.py) | Protected API contracts and validation |
| [`test_finance_summary.py`](../backend/tests/test_finance_summary.py) | Balance and category aggregation |
| [`test_finance_insights.py`](../backend/tests/test_finance_insights.py) | Monthly/weekly buckets, recurring detection, alerts |
| [`test_budget_recommendation.py`](../backend/tests/test_budget_recommendation.py) | No-income, standard allocation, and goal-pressure cases |
| [`test_expense_import.py`](../backend/tests/test_expense_import.py) | CSV errors, duplicates, currency conversion, atomic persistence |
| [`test_finance_agent.py`](../backend/tests/test_finance_agent.py) | Provider success, fallback, and all-tier failure |
| [`test_tool_registry.py`](../backend/tests/test_tool_registry.py) | Agent tools persist correct structured data |
| [`test_chat_endpoints.py`](../backend/tests/test_chat_endpoints.py) | Real chat/greeting/memory integration; marked external |

### Frontend

| File | What it proves |
|---|---|
| [`ExpenseImport.test.jsx`](../frontend/src/components/ExpenseImport.test.jsx) | Preview, confirmation, refresh, and remove behavior |
| [`BudgetRecommendations.test.jsx`](../frontend/src/components/BudgetRecommendations.test.jsx) | Empty-income and allocation rendering |
| [`SpendingTrends.test.jsx`](../frontend/src/components/SpendingTrends.test.jsx) | Trend and recurring-candidate rendering |
| [`InsightsPanel.test.jsx`](../frontend/src/components/InsightsPanel.test.jsx) | Structured backend alert rendering |
| [`ChatPanel.test.jsx`](../frontend/src/components/ChatPanel.test.jsx) | Chat request and dashboard refresh |
| [`TransactionForm.test.jsx`](../frontend/src/components/TransactionForm.test.jsx) | Form validation and payload construction |

## 10. The shortest presentation path

If time is limited, explain these 12 files:

1. `frontend/src/main.jsx`
2. `frontend/src/App.jsx`
3. `frontend/src/components/Layout.jsx`
4. `frontend/src/components/AxiosInterceptor.jsx`
5. `frontend/src/api/financeApi.js`
6. `backend/app/main.py`
7. `backend/app/api/auth.py`
8. `backend/app/api/v1/endpoints/finance.py`
9. `backend/app/services/finance_insights.py`
10. `backend/app/services/budget_recommendation.py`
11. `backend/app/ai/finance_agent.py`
12. `backend/app/ai/tool_registry.py`

Then demonstrate:

```text
Login → add/import expense → dashboard refresh → insights/budget
→ chat saves expense → transaction appears → Langfuse trace
```

For exact demonstration inputs and expected outputs, use the [Project Flow and Manual Test Guide](PROJECT_FLOW_TEST_GUIDE.md).
