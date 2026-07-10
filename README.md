# Personal Finance Budget Advisor Agent

A full-stack personal-finance application that records expenses, income, investments, and savings goals; presents a live dashboard; and provides conversational guidance through a LangGraph agent. The agent can persist financial data through tools, convert currencies, resolve locations, and fall back across multiple model providers.

## What is implemented

- Auth0 authentication with `visit:access` and `chat:access` permission gates
- React dashboard backed by real FastAPI endpoints
- Expense and income logging with category summaries
- Investment tracking and savings-goal contributions
- Weekly/monthly spending history, category trends, recurring candidates, and backend-generated alerts
- Historical-adjusted 50/30/20 budget recommendations with savings-goal pressure warnings
- Preview-and-confirm CSV transaction import with validation, duplicate detection, and currency conversion
- Natural-language data entry through LangGraph tools
- PostgreSQL persistence and short-term conversation history
- Currency conversion through ExchangeRate API
- Location lookup through Open-Meteo
- Model fallback chain: Gemini → Groq → NVIDIA NIM → Ollama
- Langfuse-managed production system prompt and agent execution tracing

The main product workflows are implemented; remaining work is documentation capture and technical cleanup.

Documentation guides:

- [Important Files and Project Execution Flow](docs/IMPORTANT_FILES_AND_FLOW.md)
- [Complete Project Flow and Manual Test Guide](docs/PROJECT_FLOW_TEST_GUIDE.md)

## Architecture

```mermaid
flowchart LR
    U[User] --> UI[React + Vite]
    UI --> A0[Auth0]
    UI -->|Bearer token| API[FastAPI API]
    API --> AUTH[JWT + RBAC]
    API --> FS[Finance services]
    API --> CHAT[Chat service]
    FS --> REPO[SQLAlchemy repositories]
    CHAT --> MEM[Conversation memory]
    CHAT --> AGENT[LangGraph finance agent]
    MEM --> REPO
    AGENT --> TOOLS[Finance tools]
    TOOLS --> REPO
    TOOLS --> FX[ExchangeRate API]
    TOOLS --> GEO[Open-Meteo API]
    REPO --> DB[(PostgreSQL)]
    AGENT --> GEMINI[Gemini]
    AGENT -. fallback .-> GROQ[Groq]
    AGENT -. fallback .-> NIM[NVIDIA NIM]
    AGENT -. fallback .-> OLLAMA[Ollama]
    AGENT --> LF[Langfuse prompts/traces]
```

## Chat workflow

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Agent as LangGraph agent
    participant Tool as Finance tool

    User->>UI: Send a financial message
    UI->>API: POST /api/v1/chat/
    API->>DB: Load user, summary, and recent history
    API->>Agent: Invoke with request context
    Agent->>Tool: Optional structured tool call
    Tool->>DB: Save expense/investment/goal
    Agent-->>API: Natural-language response
    API->>DB: Save conversation turn
    API-->>UI: Return response
    UI->>API: Refresh dashboard data
```

## Project structure

```text
backend/
  app/ai/             Agent, tools, prompts, and memory
  app/api/            Authentication and API endpoints
  app/models/         SQLAlchemy models
  app/repositories/   Persistence queries
  app/services/       Finance, chat, currency, and location services
  tests/              Backend tests
frontend/
  src/api/            Axios API client
  src/auth/           Auth0 provider integration
  src/components/     Dashboard, chat, forms, goals, and charts
  src/styles/         Design system and application styles
```

## Prerequisites

- Python 3.10
- [`uv`](https://docs.astral.sh/uv/)
- Node.js and npm
- PostgreSQL
- Gemini API key
- Auth0 application/API for authenticated use
- Optional Groq, NVIDIA NIM, Langfuse, and Ollama configuration

## Backend setup

From the repository root:

```bash
cd backend
uv sync
```

Create `backend/.env` without committing secrets:

```dotenv
DATABASE_URI=postgresql+asyncpg://postgres:postgres@localhost:5432/finance_advisor

GEMINI_API_KEY=your-key
GEMINI_MODEL_NAME=gemini-2.5-flash

# Optional cloud fallbacks
GROQ_API_KEY=
GROQ_MODEL_NAME=llama-3.3-70b-versatile
NVIDIA_API_KEY=
NVIDIA_MODEL_NAME=meta/llama-3.1-70b-instruct

# Local final fallback
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL_NAME=gemma3:1b

# Optional Langfuse prompt management and tracing
LANGFUSE_PUBLIC_KEY=
LANGFUSE_SECRET_KEY=
LANGFUSE_HOST=

# Leave domain or audience unset only for local mock-auth development
AUTH0_DOMAIN=
AUTH0_CLIENT_ID=
AUTH0_CLIENT_SECRET=
AUTH0_AUDIENCE=
```

Initialize the database and start the API:

```bash
uv run python init_db.py
uv run uvicorn app.main:app --reload
```

The API is served at `http://localhost:8000`; Swagger UI is available at `http://localhost:8000/docs`.

### Local mock authentication

When `AUTH0_DOMAIN` or `AUTH0_AUDIENCE` is unset, the backend accepts any bearer value as the local user `auth0|test_user` and grants local `all:access`. In Swagger UI, click **Authorize** and enter a dummy token before calling protected endpoints.

Do not use mock authentication in a deployed environment.

## Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:8000/api/v1
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-client-id
VITE_AUTH0_AUDIENCE=your-api-audience
VITE_AUTH0_REDIRECT_URI=http://localhost:5173
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Main API endpoints

| Method | Endpoint | Purpose | Required permission |
|---|---|---|---|
| `POST` | `/api/v1/chat/` | Process a conversational finance request | `chat:access` |
| `POST` | `/api/v1/chat/greeting` | Generate the session greeting | `chat:access` |
| `GET` | `/api/v1/finance/dashboard` | Return the financial summary | `visit:access` |
| `GET` | `/api/v1/finance/insights` | Return time-based trends, recurring expenses, and alerts | `visit:access` |
| `GET` | `/api/v1/finance/budget-recommendations` | Return an explainable monthly allocation plan | `visit:access` |
| `GET/POST` | `/api/v1/finance/expenses` | List or create expenses/income | `visit:access` |
| `POST` | `/api/v1/finance/expenses/import/preview` | Validate and preview an uploaded CSV | `visit:access` |
| `POST` | `/api/v1/finance/expenses/import/confirm` | Revalidate and atomically import previewed rows | `visit:access` |
| `GET/POST` | `/api/v1/finance/investments` | List or create investments | `visit:access` |
| `GET/POST` | `/api/v1/finance/savings` | List or create savings goals | `visit:access` |
| `POST` | `/api/v1/finance/savings/{id}/contribute` | Add a goal contribution | `visit:access` |
| `GET` | `/api/v1/finance/profile` | Return profile preferences | `visit:access` |
| `POST` | `/api/v1/finance/profile/location` | Confirm country/currency preference | `visit:access` |

The `all:access` permission bypasses the individual gates and is used by local mock authentication and tests.

## CSV transaction import

Use the **Import a CSV** panel under the Transactions tab. Start with
[`docs/expenses-import-template.csv`](docs/expenses-import-template.csv).

Required columns:

```text
intent,amount,currency,category,date
```

Optional columns:

```text
merchant,notes
```

Rules:

- `intent` must be `expense` or `income`.
- `amount` must be positive.
- `currency` must be a three-letter code such as `INR`, `USD`, or `EUR`.
- `date` must use ISO `YYYY-MM-DD` format.
- Files are limited to 1 MB and 500 data rows.
- Preview reports row-level validation errors and excludes invalid rows.
- Confirmation states how many valid rows will be imported and revalidates the payload.
- Duplicate rows within the submission or already stored are rejected before insertion.
- Foreign-currency rows are converted to the user's preferred currency while retaining original values.
- The confirmed valid batch is inserted atomically: all prepared rows save, or none do.

## Testing and validation

Run deterministic backend tests:

```bash
cd backend
uv run pytest -m "not external"
```

Run tests that call real model/API providers only when credentials, quota, and network access are available:

```bash
uv run pytest -m external
```

Validate the frontend:

```bash
cd frontend
npm run lint
npm test
npm run build
```

## Screenshots

### Dashboard

![Finance dashboard](docs/screenshots/dashboard.png)

The remaining documentation capture should be saved as:

- `docs/screenshots/advisor-chat.png` — open advisor drawer after a tool-backed chat turn

Screenshots are intentionally not fabricated from the decorative `frontend/src/assets/hero.png`; they should reflect the running application and contain only safe sample data.

## Current limitations

- Langfuse tracing requires both `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_SECRET_KEY`; without them, agent execution continues without observability callbacks.
- Database schema evolution uses `init_db.py`; a production migration workflow such as Alembic is not configured.
