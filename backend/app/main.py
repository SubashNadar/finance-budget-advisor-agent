from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.ai.prompts import langfuse
from app.api.v1.endpoints.api import api_router
from app.core.config import settings


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    # Langfuse exports traces in the background. Flush once during graceful
    # shutdown so the final agent/tool events are not left in memory.
    langfuse.flush()


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {"message": "Welcome to AI Personal Finance Budget Advisor API"}
