from pydantic_settings import BaseSettings
from pydantic import PostgresDsn
from typing import List, Any, Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Personal Finance Budget Advisor"
    GEMINI_BASE_URL: Optional[str] = None
    LANGFUSE_BASE_URL: Optional[str] = None
    API_AUDIENCE: Optional[str] = None
    ALGORITHMS: Optional[str] = None
    API_V1_STR: str = "/api/v1"
    # Database
    SQLALCHEMY_DATABASE_URI: Optional[PostgresDsn] = None
    SQLITE_DB_URL: str = "sqlite:///./app.db"
    
    # Backend CORS
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174"]

    # LLM Integrations
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL_NAME: str = "gemini-1.5-flash"
    
    # Observability
    LANGFUSE_SECRET_KEY: Optional[str] = None
    LANGFUSE_PUBLIC_KEY: Optional[str] = None
    LANGFUSE_HOST: str = "https://cloud.langfuse.com"

    # Authentication (Auth0)
    AUTH0_DOMAIN: Optional[str] = None
    AUTH0_CLIENT_ID: Optional[str] = None
    AUTH0_CLIENT_SECRET: Optional[str] = None
    AUTH0_AUDIENCE: Optional[str] = None

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()