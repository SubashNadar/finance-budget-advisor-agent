# Personal Finance Budget Advisor Agent

An intelligent conversational agent that analyzes spending patterns, categorizes expenses, provides personalized budgeting recommendations, and offers financial insights—powered by real-time currency and geolocation data via LangChain and Gemini.

## Project Structure
- **`/backend`**: FastAPI and LangChain powered backend, utilizing Gemini for the AI conversational agent.
- **`/frontend`**: React + Vite frontend built with a custom premium Vanilla CSS design system.

## Setup Instructions

### 1. Backend (FastAPI + LangChain)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Set up the `.env` file with your credentials (see the `backend/.env` template):
   - `GEMINI_API_KEY`: Required for the LangChain agent.
   - `LANGFUSE_*`: (Optional) for observability.
   - `AUTH0_*`: (Optional) for authentication.
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the development server:
   ```bash
   uvicorn app.main:app --reload
   ```
   The backend API will run on `http://localhost:8000`. You can access the Swagger UI at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Set up the `.env` file:
   - `VITE_API_URL`: Should point to the backend (default is `http://localhost:8000/api/v1`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the frontend:
   ```bash
   npm run dev
   ```
   The frontend will run on `http://localhost:5173`.

## Features
- **Conversational Agent**: Interact with the AI to ask about budgets and spending.
- **Tools Integrations**: The agent is equipped with tools to fetch real-time exchange rates (ExchangeRate API) and geolocations (Open-Meteo API).
- **Dashboard**: View mocked financial insights and top expense categories.
- **Premium UI**: Uses a responsive glassmorphic aesthetic built purely with CSS.
