# Personal Finance Budget Advisor Agent

An intelligent conversational agent that analyzes spending patterns, categorizes expenses, provides personalized budgeting recommendations, and offers financial insights—powered by real-time currency and geolocation data via LangChain and Gemini.

## Project Structure
- **`/backend`**: FastAPI and LangChain powered backend, utilizing Gemini for the AI conversational agent.
- **`/frontend`**: React + Vite frontend built with a custom premium Vanilla CSS design system.

## Setup Instructions

### 1. Backend Configuration & Setup

We use `uv` (a fast Python package installer) for managing the backend dependencies.

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Set up your environment variables (`.env`)**:
   Create a `.env` file in the `backend` folder.
   - `GEMINI_API_KEY`: **(Required)** Your Google Gemini API Key.
   - `AUTH0_DOMAIN`, `AUTH0_AUDIENCE`: (Optional) Leave these empty for local testing. The system will automatically use a mock user (`auth0|test_user`) if these are missing.
   - `DATABASE_URI`: PostgreSQL connection.

3. **Install Dependencies**:
   ```bash
   uv sync
   ```

4. **Initialize the Database**:
   We built a script to automatically generate the PostgreSQL schema (users, expenses, investments, memory, etc.).
   ```bash
   uv run python init_db.py
   ```

5. **Start the API Server**:
   ```bash
   uv run uvicorn app.main:app --reload
   ```
   The backend API is now running on `http://localhost:8000`.

### 2. Validating the API with Swagger UI

FastAPI provides an interactive Swagger dashboard to test your endpoints without the frontend.

1. **Open Swagger UI**: Go to [http://localhost:8000/docs](http://localhost:8000/docs).
2. **Authorize (Mock Login)**: 
   - Click the **"Authorize"** button at the top right.
   - Since we left the Auth0 env vars empty for local testing, strict JWT validation is bypassed. 
   - Type any dummy text (e.g., `12345`) into the `Value` field and click **Authorize**, then **Close**.
3. **Test the `/chat` endpoint**:
   - Scroll down to `POST /api/v1/chat/`.
   - Click **"Try it out"**.
   - Enter a natural language request in the request body (e.g., `{"message": "I spent 400 on groceries today"}`).
   - Click **Execute**. The AI will classify it, extract entities, and the backend will save it to your user's database profile.
4. **Test the `/dashboard` endpoint**:
   - Scroll down to `GET /api/v1/finance/dashboard`.
   - Click **"Try it out"**, then **Execute**.
   - You will see the structured financial data (the 400 expense) fetched directly from the database for your active user session!

### 3. Frontend Configuration & Setup (React + Vite)

1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   ```

2. **Set up the `.env` file**:
   Create a `.env` or `.env.local` file in the `frontend` folder with the following:
   - `VITE_API_URL`: Should point to the backend (e.g., `http://localhost:8000/api/v1`).
   - `VITE_AUTH0_DOMAIN`: Your Auth0 Domain (if testing authentication).
   - `VITE_AUTH0_CLIENT_ID`: Your Auth0 Client ID.
   - `VITE_AUTH0_AUDIENCE`: Your Auth0 API Audience.

3. **Install Dependencies**:
   ```bash
   npm install
   ```
   *(Note: If you use `yarn` or `pnpm`, run the respective install command).*

4. **Start the Frontend Development Server**:
   ```bash
   npm run dev
   ```
   The frontend will run on `http://localhost:5173`. Open this URL in your browser to interact with the beautifully designed UI and your newly intelligent Agent!

## Features
- **Conversational Agent**: Interact with the AI to ask about budgets and spending.
- **Tools Integrations**: The agent is equipped with tools to fetch real-time exchange rates (ExchangeRate API) and geolocations (Open-Meteo API).
- **Dashboard**: View mocked financial insights and top expense categories.
- **Premium UI**: Uses a responsive glassmorphic aesthetic built purely with CSS.
