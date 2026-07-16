# Deployment Plan — Personal Finance & Budget Advisor Agent

Written 2026-07-11 from a direct read of the code. This replaces any generic/templated deployment
plan — the stack below is what's actually in this repo.

---

## 1. Repository Reality Check

**Actual stack** (not Flask/Tailwind/OpenAI — that was a different project's template):

- **Backend**: FastAPI (ASGI, served by `uvicorn`), Python `>=3.10,<3.11` (pinned in
  `backend/pyproject.toml`), dependencies managed by `uv`, async SQLAlchemy + `asyncpg` against
  PostgreSQL, no ORM migrations (`init_db.py` runs `Base.metadata.create_all`).
- **AI layer**: LangGraph ReAct agent on Gemini, with a fallback chain to Groq → NVIDIA NIM.
  Langfuse for prompt management + execution tracing.
- **Frontend**: React 19 + Vite 8, plain CSS (no Tailwind), `oxlint` for linting, Vitest for tests.
- **Auth**: Auth0 (JWKS/RS256 validation on the backend, `@auth0/auth0-react` on the frontend).

**Already in good shape — no code changes needed for these:**

- CORS is already middleware-driven off `settings.BACKEND_CORS_ORIGINS`
  ([main.py](backend/app/main.py)), not hardcoded.
- A health check endpoint already exists: `GET /api/v1/auth/health` (unauthenticated) —
  [auth.py](backend/app/api/auth.py). No need to add a new one.
- The frontend already reads the API base URL from `VITE_API_URL` at build time
  ([client.js](frontend/src/api/client.js)) — nothing hardcoded to `localhost`.
- Auth0's mock-bypass for local dev (`AUTH0_DOMAIN`/`AUTH0_AUDIENCE` unset → every request treated
  as `auth0|test_user`) is intentional per `CLAUDE.md` — just make sure both are set in production.

---

## 2. Platform Recommendation

### Backend: Render (native Python runtime, no Dockerfile required)

Render's native Python environment runs arbitrary build/start commands, so `uv` works directly —
you don't need to containerize this to deploy it.

- Build command: `pip install uv && uv sync --frozen`
- Start command: `uv run uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check path: `/api/v1/auth/health`

### Database: Render PostgreSQL or Neon (free tier)

Either works with `asyncpg`. Neon's free tier is a good fit for a portfolio project if you want to
keep Render's free hours for the web service only.

### Frontend: Vercel

- Root directory: `frontend`
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

### Cost

| Component | Platform | Cost |
|---|---|---|
| Backend | Render free/starter | $0–7/mo |
| Database | Render Postgres or Neon free tier | $0–7/mo |
| Frontend | Vercel Hobby | $0 |
| **Total** | | **$0–14/mo** |

---

## 3. Pre-Deployment Checklist

### Critical

- [ ] **Commit `uv.lock`.** It's currently listed in [.gitignore](.gitignore). Without it, `uv
  sync` on Render resolves dependency versions fresh at deploy time instead of using what you
  tested locally — a real reproducibility risk, not a style nit. Remove the `uv.lock` line from
  `.gitignore` and commit the file.
- [ ] **Set `BACKEND_CORS_ORIGINS` in Render's env vars** to include your Vercel URL. The default
  in [config.py](backend/app/core/config.py) is localhost-only. Note: `pydantic-settings` parses
  `List[str]` env vars as JSON by default, so the value must look like
  `["https://your-app.vercel.app"]`, not a bare comma-separated string.
- [ ] **Set `VITE_API_URL` on Vercel** to your Render backend URL (e.g.
  `https://your-api.onrender.com/api/v1`). Vite bakes env vars in at build time, so this must be
  set *before* the Vercel build runs, not adjusted after.
- [ ] **Update Auth0 Application settings** (dashboard → your app → Settings) with the production
  frontend URL in Allowed Callback URLs, Allowed Logout URLs, and Allowed Web Origins. Also add the
  Vercel URL to Allowed Origins (CORS) if using Auth0's own CORS list.
- [ ] **Set `AUTH0_DOMAIN` and `AUTH0_AUDIENCE` on the backend.** If either is unset, every request
  is silently treated as a fixed mock user with full access — fine for local dev, unacceptable in
  production.

### High priority

- [ ] **Run `init_db.py` once against the production database** after the first deploy (Render
  Shell: `uv run python init_db.py`). There's no migration tool — schema changes later mean
  re-running this manually or adding Alembic.
- [ ] **Resolve the Python version mismatch.** `backend/pyproject.toml` pins
  `requires-python = ">=3.10,<3.11"` (Python 3.10.x only), but `CLAUDE.md` describes the project as
  "Python ≥3.14" and `ruff` is configured with `target-version = "py314"`. Confirm which is actually
  correct before picking Render's Python runtime version — deploying against the wrong one can
  produce confusing dependency-resolution errors.

### Nice to have

- [ ] Add a `.github/workflows/ci.yml` that runs `uv run pytest -m "not external"` and
  `uv run ruff check` on the backend, and `npm run lint`, `npm test`, `npm run build` on the
  frontend, on every push — there's currently no CI at all.
- [ ] Add a `.env.example` for both `backend/` and `frontend/` listing variable names only (README
  already documents them well, but a copy-pasteable template speeds up onboarding).

---

## 4. Step-by-Step Deployment Guide

### Step 1 — Prepare the repo

```bash
# un-ignore and commit the lockfile
git rm --cached uv.lock 2>/dev/null || true
# edit .gitignore to remove the "uv.lock" line, then:
cd backend && uv lock
git add uv.lock ../.gitignore
git commit -m "chore: commit uv.lock for reproducible deploys"
git push origin main
```

### Step 2 — Provision the database

1. Create a Postgres instance on Render (or Neon).
2. Copy the connection string and rewrite it for the async driver:
   `postgresql+asyncpg://user:pass@host:5432/dbname`.

### Step 3 — Deploy the backend to Render

1. New → Web Service → connect the GitHub repo, root directory `backend`.
2. Build command: `pip install uv && uv sync --frozen`
3. Start command: `uv run uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Health check path: `/api/v1/auth/health`
5. Add environment variables (see inventory below).
6. Deploy, then open the Render Shell and run: `uv run python init_db.py`
7. Verify: `curl https://your-api.onrender.com/api/v1/auth/health` → `{"status": "ok"}`

### Step 4 — Deploy the frontend to Vercel

1. New Project → import the repo → root directory `frontend`.
2. Framework preset: Vite. Build command `npm run build`, output `dist`.
3. Add environment variables (`VITE_API_URL`, `VITE_AUTH0_*`).
4. Deploy → note the resulting URL (e.g. `https://your-app.vercel.app`).

### Step 5 — Wire Auth0 and CORS to the real URLs

1. Auth0 dashboard → update Callback/Logout/Web Origins with the Vercel URL.
2. Render → update `BACKEND_CORS_ORIGINS` to `["https://your-app.vercel.app"]`, redeploy.

### Step 6 — End-to-end test

- Log in via Auth0 on the deployed frontend.
- Load the dashboard (`GET /api/v1/finance/dashboard`) — confirms DB connectivity + JWT validation.
- Send a chat message that should trigger a tool call (e.g. "I spent $20 on coffee") — confirms the
  LangGraph agent, Gemini/Groq keys, and DB writes all work end-to-end.
- Check the Langfuse dashboard for a trace of that call.

---

## 5. Environment Variable Inventory

### Backend (Render)

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URI` | Yes | `postgresql+asyncpg://...` |
| `GEMINI_API_KEY` | Yes | |
| `GEMINI_MODEL_NAME` | Yes | e.g. `gemini-2.5-flash` |
| `GEMINI_BASE_URL` | No | |
| `GROQ_API_KEY` / `GROQ_MODEL_NAME` | No | Fallback tier 1; skipped if key unset |
| `NVIDIA_API_KEY` / `NVIDIA_MODEL_NAME` | No | Fallback tier 2; skipped if key unset |
| `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY` / `LANGFUSE_HOST` | No | No tracing without both keys |
| `AUTH0_DOMAIN` / `AUTH0_AUDIENCE` | **Yes in prod** | Unset = mock auth, all requests are one fake user |
| `AUTH0_CLIENT_ID` / `AUTH0_CLIENT_SECRET` | Situational | Only needed if the backend itself calls Auth0's Management/Token API |
| `BACKEND_CORS_ORIGINS` | Yes | JSON array string, e.g. `["https://your-app.vercel.app"]` |

### Frontend (Vercel)

| Variable | Required |
|---|---|
| `VITE_API_URL` | Yes — e.g. `https://your-api.onrender.com/api/v1` |
| `VITE_AUTH0_DOMAIN` | Yes |
| `VITE_AUTH0_CLIENT_ID` | Yes |
| `VITE_AUTH0_AUDIENCE` | Yes |
| `VITE_AUTH0_REDIRECT_URI` | Yes — the deployed frontend URL |

---

## 6. What This Plan Deliberately Skips

- **Dockerfile / containerization**: not required for Render's native Python runtime. Add one only
  if you later move to a platform that requires it (e.g. AWS ECS, Fly.io with a custom image).
- **CI/CD pipeline**: listed as "nice to have" above, not required to go live.
- **Alembic migrations**: out of scope for a capstone deploy; `init_db.py` is sufficient as long as
  you're comfortable re-running it manually on schema changes.
