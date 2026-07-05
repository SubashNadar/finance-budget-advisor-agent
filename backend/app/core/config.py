from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Personal Finance Budget Advisor"
    API_V1_STR: str = "/api/v1"
    # Database
    SQLALCHEMY_DATABASE_URI: Optional[PostgresDsn] = None
    SQLITE_DB_URL: str = "sqlite:///./app.db"
    
    # Backend CORS
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173", "http://localhost:5173"]

    # Database
    DATABASE_URI: str

    SQLITE_DB_URL: str = "sqlite:///./app.db"

    # Gemini
    GEMINI_API_KEY: str
    GEMINI_MODEL_NAME: str
    GEMINI_BASE_URL: str | None = None

    # Langfuse
    LANGFUSE_PUBLIC_KEY: str | None = None
    LANGFUSE_SECRET_KEY: str | None = None
    LANGFUSE_HOST: str = "https://cloud.langfuse.com"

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