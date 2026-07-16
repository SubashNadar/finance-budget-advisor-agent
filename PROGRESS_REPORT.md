# Progress Report — Personal Finance & Budget Advisor Agent

Compares the current codebase against `context/personal_finance_budget_agent.md` (the capstone spec).
Written 2026-07-10 from a direct read of the code (not from `team_tasks.md`, which is stale — see note at the bottom).

**Overall: ~80-85% of the spec is done.** Core agent, both external APIs, Auth0, persistence, and a real React UI are solid. The gaps are concentrated in observability, time-based insights, and budget recommendations.

---

## ✅ Completed

| Area | What's done | Where |
|---|---|---|
| FastAPI + LangChain/LangGraph agent | LangGraph ReAct agent on Gemini, with a 4-tier fallback chain (Gemini → Groq → Nvidia NIM → Ollama) | `backend/app/ai/finance_agent.py` |
| ExchangeRate API | Real integration, retry/backoff via `tenacity` | `backend/app/services/exchange_tool.py` |
| Open-Meteo Geolocation API | Real integration, same retry pattern | `backend/app/services/geocoding_tool.py` |
| Auth0 (backend, mandatory) | JWKS-based RS256 JWT validation + RBAC permission gates (`visit:access`, `chat:access`); bypassed for local dev when env vars unset, as spec allows | `backend/app/api/auth.py` |
| Chat → DB persistence | `save_expense_tool`, `save_investment_tool`, `save_savings_goal_tool`, `update_location_tool` are real LangGraph tools that write to Postgres and auto-convert currency to the user's preferred currency | `backend/app/ai/tool_registry.py` |
| Goal-based planning | Savings goal CRUD + contribution endpoint, `GoalTracker.jsx` UI (progress %, months-to-target, required $/month) | `backend/app/repositories/savings_goal.py`, `frontend/src/components/GoalTracker.jsx` |
| React frontend | Chat panel, transaction form/list, category pie chart (Recharts), goal tracker, location prompt, Auth0 login/logout | `frontend/src/components/*` |
| Short-term session memory | Last 10 conversation turns persisted to DB and injected into the prompt | `backend/app/ai/memory.py` |
| Langfuse — prompt management | System prompt is fetched live from Langfuse's prompt registry (`FINANCE_AGENT_SYSTEM_PROMPT`, label `production`) | `backend/app/ai/prompts.py` |
| Currency-aware expense/investment logging | Tool layer converts foreign-currency amounts to the user's preferred currency and stores both original and converted values | `backend/app/ai/tool_registry.py` |

---

## ⚠️ Partially done (needs finishing)

### 1. Langfuse observability — biggest gap
Only prompt-fetching is wired up. There's **no tracing** of reasoning steps, tool calls, retries, or latency.
- **To do:** Wire a `langfuse.langchain.CallbackHandler` (or `@observe`) into `FinanceAgent._invoke()` in `backend/app/ai/finance_agent.py` so every `agent.ainvoke(...)` call is traced, including which LLM tier was used and any fallback that occurred.
- Spec requirement #9 explicitly asks for this — it's marked "Required" in Final Deliverables.

### 2. Expense categorization & insights — no time dimension
`finance_summary.py` only returns **all-time totals** and a flat category breakdown. There's a naive overspending alert (`Layout.jsx:28`, flags a category if it's >30% of total income) but nothing time-bucketed.
- **To do:**
  - Add weekly/monthly aggregation to `backend/app/services/finance_summary.py` (group `Expense` rows by week/month).
  - Add trend/pattern detection (e.g. category spend increasing month-over-month, recurring-expense detection).
  - Move the overspending-alert logic from the frontend (`Layout.jsx`) into the backend so it's based on real thresholds/history, not just a static 30%-of-income rule computed client-side.

### 3. Budget recommendations — not built
No "suggested category budget allocation" feature exists at all — nothing structured, only whatever the LLM happens to say conversationally.
- **To do:**
  - Decide on a simple allocation rule (e.g. 50/30/20, or % of historical spend per category) and implement it as a new endpoint (`GET /api/v1/finance/budget-recommendations` or similar) plus a small service.
  - Surface it in a frontend panel (currently nothing renders this).

### 4. README — missing diagram/screenshot deliverable
Setup instructions are solid but there's no architecture diagram, workflow diagram, or screenshots (spec deliverable #6 explicitly asks for these).
- **To do:** Add a simple architecture diagram (frontend → FastAPI → LangGraph agent → tools/DB) and a couple of UI screenshots to `README.md`.

---

## ❌ Not implemented

### 5. Multi-step bulk upload workflow
Spec example: "User uploads monthly expenses → agent categorizes → generates insights → suggests budgets." Currently expenses can only be entered one at a time (via chat or the form) — there's no CSV/bulk upload path at all.
- **To do:** Add an upload endpoint (CSV or pasted list) that batches multiple expenses through categorization in one pass, then triggers the insights/budget flow above once #2 and #3 exist.

### 6. Dead code to clean up or finish
- `backend/app/ai/output_parser.py` defines `AgentOutput`/`ExpenseIntent`/`SavingsIntent`/`InvestmentIntent`/`QueryIntent` and `finance_agent.py` even instantiates a `PydanticOutputParser` for it, but it's **never applied** to the agent's actual output. Either wire it in (if you want structured intent extraction) or remove it to avoid confusion.
- `backend/app/models/session_memory.py` (`SessionMemory` table) is defined but unused — superseded by `ConversationHistory`. Safe to delete once confirmed no one depends on it.

---

## Suggested order of work for 100%

1. **Langfuse tracing** (#1) — required deliverable, currently the clearest gap, and relatively self-contained (one wrapper around `_invoke`).
2. **Weekly/monthly breakdown + backend-driven overspending detection** (#2) — unlocks real insights instead of the current flat totals.
3. **Budget recommendation feature** (#3) — depends on #2's category history to be meaningful.
4. **Bulk upload workflow** (#5) — depends on #2/#3 being in place so the "categorize → insights → budget" chain has something to call.
5. **README diagram + screenshots** (#4) — can be done any time, no code dependencies.
6. Clean up dead code (#6) — low priority, do whenever touching those files.

---

## Note on `team_tasks.md`

`team_tasks.md` (dated 2026-07-08) is now **out of date** — it describes `Layout.jsx` as showing mock data with the real backend-wired pages unreachable, and says the chat agent never persists structured data. Neither is true anymore: `Layout.jsx` calls the real `financeApi` endpoints, and `tool_registry.py` now has working `save_expense_tool`/`save_investment_tool`/`save_savings_goal_tool`. Treat this report as the current source of truth; `team_tasks.md` should be refreshed or retired to avoid confusing whoever picks this up next.
