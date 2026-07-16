---
name: start-dev
description: Launch both the backend FastAPI server and the frontend Vite dev server for local development. Use when the user asks to run/start the app, start dev servers, or spin up the project locally.
---

Start both halves of this project for local development, each as a background process so the conversation isn't blocked:

1. **Backend** — from `backend/`:
   ```bash
   uv run uvicorn app.main:app --reload
   ```
   Serves the API at `http://localhost:8000` (Swagger UI at `/docs`). Requires `backend/.env` with at least `GEMINI_API_KEY` and `DATABASE_URI` set (see root `CLAUDE.md` for the full env var list). If the DB tables don't exist yet, run `uv run python init_db.py` first.

2. **Frontend** — from `frontend/`:
   ```bash
   npm run dev
   ```
   Serves the UI at `http://localhost:5173`. Requires `frontend/.env` with at least `VITE_API_URL` set.

Launch both as background commands (e.g. `run_in_background: true`) so you can monitor their output without blocking on either. Report the two URLs back once both are up, and surface any startup errors (missing env vars, port conflicts, DB connection failures) rather than letting them fail silently in the background.
