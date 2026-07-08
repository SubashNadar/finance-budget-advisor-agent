from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Personal Finance Budget Advisor"
    API_V1_STR: str = "/api/v1"

    # Database
    DATABASE_URI: str

    SQLITE_DB_URL: str = "sqlite:///./app.db"

    # Gemini
    GEMINI_API_KEY: str
    GEMINI_MODEL_NAME: str
    GEMINI_BASE_URL: str | None = None

    # Ollama (local fallback used when Gemini errors out, e.g. rate limits)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL_NAME: str = "llama3.1:8b"

    # Langfuse
    LANGFUSE_PUBLIC_KEY: str | None = None
    LANGFUSE_SECRET_KEY: str | None = None
    LANGFUSE_HOST: str | None = None

    # Auth0
    AUTH0_DOMAIN: str | None = None
    AUTH0_CLIENT_ID: str | None = None
    AUTH0_CLIENT_SECRET: str | None = None
    AUTH0_AUDIENCE: str | None = None

    # JWT
    ALGORITHMS: str = "RS256"

    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()