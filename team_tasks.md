# Capstone Project: Master Task Checklist

You can use this checklist in GitLab Issues, Trello, or Jira to assign and track the remaining configuration and testing work for your team.

## 🎨 Frontend & Authentication
- [ ] **Assignee: [__________]** | Set up `@auth0/auth0-react` provider in `frontend/src/App.jsx`.
- [ ] **Assignee: [__________]** | Create secure Login and Logout components.
- [ ] **Assignee: [__________]** | Protect the `Dashboard` and `Chat` routes so only logged-in users can access them.
- [ ] **Assignee: [__________]** | Configure the Axios client (`api/client.js`) to attach the Auth0 JWT Bearer token to all backend requests.
- [ ] **Assignee: [__________]** | Connect the mocked frontend dashboard metrics to real backend API endpoints.
- [ ] **Assignee: [__________]** | Implement form validation and loading state UI for the Chat Interface.
- [ ] **Assignee: [__________]** | Test and ensure the custom glassmorphism design system is fully responsive on mobile devices.
- [ ] **Assignee: [__________]** | Set up a frontend testing framework (e.g., Vitest + React Testing Library).
- [ ] **Assignee: [__________]** | Write unit tests for the Dashboard rendering logic and Chat Interface.

## 🧠 AI Engineering & Observability
- [ ] **Assignee: [__________]** | Upgrade backend session memory from basic windowed memory to a persistent, database-backed session (using SQLite/Postgres).
- [ ] **Assignee: [__________]** | Ensure the agent can remember user preferences (e.g., target savings goals) across different chat sessions.
- [ ] **Assignee: [__________]** | Implement the Langfuse callback handler in `backend/app/services/agent.py`.
- [ ] **Assignee: [__________]** | Verify that traces, latency metrics, and tool executions are properly logged to the Langfuse dashboard.
- [ ] **Assignee: [__________]** | Add robust error handling in `tools.py` for API failures (e.g., if Open-Meteo or ExchangeRate APIs are down).
- [ ] **Assignee: [__________]** | Write backend unit tests using `pytest` for the `get_exchange_rate` and `get_geolocation` tools.
- [ ] **Assignee: [__________]** | Create mock tests to verify the LLM's structured responses and tool-calling decisions without hitting the real Gemini API.

## 🗄️ Backend Data & DevOps
- [ ] **Assignee: [__________]** | Transition the backend from the local `app.db` (SQLite) to a robust PostgreSQL database using SQLAlchemy.
- [ ] **Assignee: [__________]** | Finalize Pydantic schemas (`backend/app/schemas/`) and database models for storing User profiles, Expenses, and Goals.
- [ ] **Assignee: [__________]** | Implement JWT validation in FastAPI using `python-jose` to securely verify the Auth0 tokens sent by the frontend.
- [ ] **Assignee: [__________]** | Secure the `/chat` and `/finance` backend routes to reject requests lacking a valid Auth0 token.
- [ ] **Assignee: [__________]** | Write a `Dockerfile` for the FastAPI backend.
- [ ] **Assignee: [__________]** | Write a `Dockerfile` for the Vite frontend.
- [ ] **Assignee: [__________]** | Set up a `docker-compose.yml` to run the frontend, backend, and a PostgreSQL database simultaneously.
- [ ] **Assignee: [__________]** | Update the GitLab CI/CD pipeline (`.gitlab-ci.yml`) to automatically run `pytest` and Vitest on every merge request.

## 🤝 Collaborative Team Milestones
- [ ] **Assignee: [ Entire Team ]** | **Integration Day**: Test the end-to-end flow. Ensure frontend JWT successfully authenticates against the backend, and user-specific chat histories load properly from the database.
- [ ] **Assignee: [ Entire Team ]** | **Code Review**: Review open merge requests. Ensure every pull request requires at least 1 approval from another team member before merging.
- [ ] **Assignee: [ Entire Team ]** | **Demo Prep**: Prepare the architecture presentation and record the 3-minute live demo required for the Capstone project.
