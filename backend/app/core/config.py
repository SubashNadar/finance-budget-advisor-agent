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

    # Groq (first cloud fallback used when Gemini errors out, e.g. rate limits)
    GROQ_API_KEY: str | None = None
    GROQ_MODEL_NAME: str = "llama-3.3-70b-versatile"

    # Nvidia NIM (second cloud fallback, tried when Gemini and Groq both fail)
    NVIDIA_API_KEY: str | None = None
    NVIDIA_MODEL_NAME: str = "meta/llama-3.1-70b-instruct"

    # Ollama (last-resort local fallback, tried when Gemini and all cloud fallbacks fail)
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