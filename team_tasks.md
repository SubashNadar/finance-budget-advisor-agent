# Project Status

Updated 2026-07-10. The previous unchecked master template was retired because it no longer represented the codebase.

## Completed

- Auth0 login, protected frontend routes, JWT validation, and RBAC gates
- React dashboard connected to FastAPI and PostgreSQL
- Expense/income, investment, and savings-goal entry and persistence
- LangGraph finance agent with Gemini, Groq, NVIDIA NIM, and Ollama fallback tiers
- Tool-backed conversational persistence and recent conversation history
- Currency conversion and geolocation integrations with retry behavior
- Langfuse prompt management and agent/provider/tool tracing
- Weekly/monthly spending insights, recurring-expense candidates, and backend alerts
- Historical-adjusted budget recommendations
- Preview-and-confirm CSV transaction import
- Backend and frontend automated test coverage
- Architecture/workflow documentation and dashboard screenshot

## Remaining verification and cleanup

- [ ] Add `docs/screenshots/advisor-chat.png` and embed it in the README
- [ ] Verify one real Langfuse trace in the hosted dashboard
- [ ] Run tests marked `external` with configured credentials and available quota
- [ ] Manually test Auth0 permission combinations in a non-local tenant
- [ ] Introduce Alembic before future destructive schema changes
- [ ] Remove the legacy `session_memories` database table through a reviewed migration if it exists in deployed databases
- [ ] Consider frontend route-level code splitting to reduce the current bundle-size warning
