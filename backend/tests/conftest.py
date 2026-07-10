import asyncio
import sys

import pytest
from fastapi.testclient import TestClient

from app.api.auth import get_current_user_sub, verify_token
from app.core.database import AsyncSessionLocal, engine
from app.main import app
from app.repositories.user import user_repo

# asyncpg is not fully compatible with Windows' default ProactorEventLoop under
# the rapid loop-churn of a test suite (TestClient spins up a fresh loop per
# instantiation) - connections can get closed against a proactor that's already
# gone. SelectorEventLoop is the documented workaround for asyncpg on Windows.
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

TEST_AUTH0_SUB = "auth0|pytest_user"


@pytest.fixture(autouse=True)
def _fresh_engine_pool():
    """
    Each test may run on a different event loop (pytest-asyncio's per-test loop
    for async tests, or TestClient's own anyio-portal loop for client tests).
    asyncpg connections are bound to the loop they were opened on, so a pooled
    connection left over from a previous test's loop is unusable here - drop
    the whole pool before every test so a fresh connection opens on whichever
    loop this test actually runs on.
    """
    asyncio.run(engine.dispose())
    yield
    asyncio.run(engine.dispose())


@pytest.fixture
def client():
    """
    A TestClient overriding auth with a fixed test user. Runs against the real
    configured Postgres database (this project has no separate test DB) - tests
    use a dedicated auth0_sub so they don't collide with real usage.
    """
    app.dependency_overrides[verify_token] = lambda: {
        "sub": TEST_AUTH0_SUB,
        "permissions": ["all:access"],
    }
    app.dependency_overrides[get_current_user_sub] = lambda: TEST_AUTH0_SUB
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.pop(get_current_user_sub, None)
    app.dependency_overrides.pop(verify_token, None)


@pytest.fixture
async def db_session():
    async with AsyncSessionLocal() as session:
        yield session


@pytest.fixture
async def test_user(db_session):
    user = await user_repo.get_by_auth0_sub(db_session, TEST_AUTH0_SUB)
    if not user:
        user = await user_repo.create(db_session, obj_in={"auth0_sub": TEST_AUTH0_SUB})
    return user
