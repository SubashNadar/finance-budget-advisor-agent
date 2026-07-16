# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal Finance & Budget Advisor Agent — a conversational AI agent (FastAPI + LangChain/LangGraph + Gemini backend, React + Vite frontend) that categorizes expenses, tracks savings goals, and gives budgeting advice, with currency conversion and geolocation tools, Auth0 auth, and Langfuse observability. This is a capstone course project.

## Commands

### Backend (`/backend`, Python ≥3.14, managed with `uv`)
```bash
uv sync                              # install dependencies
uv run python init_db.py             # create all DB tables (see Database note below)
uv run uvicorn app.main:app --reload # start API on http://localhost:8000
uv run ruff check app/ init_db.py    # lint (configured in pyproject.toml [tool.ruff])
```
No test tooling is set up for the backend (no pytest dependency, no test directory).

### Frontend (`/frontend`)
```bash
npm install
npm run dev      # http://localhost:5173
npm run lint      # oxlint (not ESLint)
npm run build
```
No frontend test runner is configured (no `test` script, no Vitest/RTL installed yet, though referenced in `team_tasks.md` as planned).

### Required env vars
- Backend `.env`: `GEMINI_API_KEY`, `GEMINI_MODEL_NAME`, `GEMINI_BASE_URL`, `DATABASE_URI` (Postgres), `LANGFUSE_PUBLIC_KEY`/`LANGFUSE_SECRET_KEY`/`LANGFUSE_HOST`, `AUTH0_DOMAIN`/`AUTH0_CLIENT_ID`/`AUTH0_CLIENT_SECRET`/`AUTH0_AUDIENCE`.
- Backend `.env` (optional LLM fallback chain, tried in order after Gemini errors out): `GROQ_API_KEY`/`GROQ_MODEL_NAME`, `NVIDIA_API_KEY`/`NVIDIA_MODEL_NAME`. Each tier is skipped if its API key is unset.
- Frontend `.env`: `VITE_API_URL`, `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`.
- If `AUTH0_DOMAIN`/`AUTH0_AUDIENCE` are unset on the backend, JWT validation is bypassed entirely and every request is treated as user `auth0|test_user` — this is the intended local-dev path (also what makes the Swagger UI "Authorize with any dummy token" flow work).

## Architecture

### Backend request flow
`api/v1/endpoints/{chat,finance}.py` → `Depends(get_current_user_sub)` (Auth0 JWT → `auth0_sub`) → service layer (`services/chat_service.py`) or, for `finance.py`, directly to the repository layer (no separate finance service) → `repositories/*.py` (each subclasses the generic async CRUD in `repositories/base.py`) → SQLAlchemy async models (`models/*.py`, `asyncpg` driver) → Postgres.

- Repositories raise `DatabaseException`/etc. from `core/exceptions.py` (a small `HTTPException` subclass hierarchy); there's no global exception-handler middleware, only per-repository try/except and one ad hoc try/except in `chat.py`.
- `core/database.py`'s `Base` adds shared `created_at`/`updated_at`/`created_by`/`modified_by` columns to every model.
- **No Alembic/migrations** — `init_db.py` just imports every model and calls `Base.metadata.create_all`. Schema changes require dropping/recreating tables manually.

### AI agent layer (`backend/app/ai/`)
- `finance_agent.py`: `FinanceAgent` wraps `ChatGoogleGenerativeAI` (Gemini, temperature 0) in a **LangGraph** ReAct agent (`langgraph.prebuilt.create_react_agent`), not a plain LangChain chain. `langgraph` itself isn't a direct `pyproject.toml` dependency — it comes in transitively via `langchain`. On failure it falls through a tiered chain of separately-built ReAct agents, tried in order: Gemini → Groq (`ChatGroq`, only added if `GROQ_API_KEY` is set) → Nvidia NIM (`ChatNVIDIA`, only added if `NVIDIA_API_KEY` is set). `_invoke()` is the single choke point that walks `self._tiers` and both `process_message()`/`generate_greeting()` call through it.
- `prompts.py`: the agent's system prompt is **not stored in this repo**. `PromptService.get_finance_system_prompt` fetches it live from Langfuse's prompt management (`langfuse.get_prompt("FINANCE_AGENT_SYSTEM_PROMPT", label="production")`) and compiles `{{variables}}` via the Langfuse SDK. To change the system prompt, edit it in the Langfuse dashboard, not in code.
- `tool_registry.py`: `FINANCE_TOOLS` (currency conversion via `services/exchange_tool.py`, geolocation via `services/geocoding_tool.py`) bridge the underlying async services into sync LangChain `@tool` functions using a `nest_asyncio`/event-loop workaround — expect this pattern if adding new tools.
- `memory.py`: short-term memory is DB-backed (`ConversationHistory` table via `AIMemoryManager`), not an in-process LangChain memory object — the last 10 turns are formatted as `User:`/`Assistant:` lines and injected into the prompt. Note: `models/session_memory.py` (`SessionMemory`) exists but is currently unused/not wired into `AIMemoryManager`.
- `output_parser.py` defines `AgentOutput`/`ExpenseIntent`/`SavingsIntent`/`InvestmentIntent`/`QueryIntent` for structured intent extraction, and `finance_agent.py` instantiates a `PydanticOutputParser` for it — but the parser is never actually applied to the agent's output; `process_message()` just returns the raw agent text. **The chat endpoint does not persist structured expenses/savings/investments to the DB** — despite the README's Swagger walkthrough suggesting otherwise, expense/investment/savings-goal creation only happens through the separate `POST /api/v1/finance/{expenses,investments,savings}` endpoints, not automatically from a chat message.

### Frontend
- Auth: `@auth0/auth0-react` (SPA/PKCE), wired in `main.jsx` as `Auth0ProviderWithNavigate` → `AxiosInterceptor` → `App`. `AxiosInterceptor.jsx` is what actually attaches the bearer token to every request (via `getAccessTokenSilently`) — the commented-out interceptor stub in `api/client.js` is dead code, not the real mechanism.
- `auth/auth0-provider-with-navigate.jsx` falls back to a hardcoded dev Auth0 domain/client ID if `VITE_AUTH0_DOMAIN`/`VITE_AUTH0_CLIENT_ID` are unset — so a missing `.env` silently connects to that tenant rather than failing loudly.
- Routing (`App.jsx`): unauthenticated → `/login`; authenticated routes (`/dashboard`, `/expenses`, `/investments`, `/savings`, `/profile`, `/chat`) are wrapped once in `<ProtectedRoute component={Layout}>`.
- No proxy is configured in `vite.config.js` — the frontend always calls the backend via the absolute `VITE_API_URL`.
- Two stylesheet systems exist (`styles/design-system.css` and `styles/styles.css`); only `styles.css` is currently imported/active.

## Notes
- `context/` holds the original course/capstone spec docs; it's gitignored (untracked, local-only reference material) even though it exists in the working tree.
- `team_tasks.md` is an aspirational master checklist for the whole project (auth, dashboard, agent, testing, DevOps, etc.) — most items are unchecked and not yet implemented; don't assume something exists there is actually built.
