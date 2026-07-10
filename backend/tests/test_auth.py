import pytest
from fastapi.security import HTTPAuthorizationCredentials

from app.api.auth import verify_token
from app.core.config import settings


def _bearer(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


async def test_verify_token_mock_fallback_when_auth0_unset(monkeypatch):
    """
    If AUTH0_DOMAIN or AUTH0_AUDIENCE are unset, verify_token must skip real JWT
    validation and return the mock test-user payload - this is what makes local
    dev and the Swagger 'Authorize with any dummy token' flow work.
    """
    monkeypatch.setattr(settings, "AUTH0_DOMAIN", None)
    monkeypatch.setattr(settings, "AUTH0_AUDIENCE", None)

    payload = await verify_token(auth=_bearer("anything"))
    assert payload == {"sub": "auth0|test_user", "permissions": ["all:access"]}


async def test_verify_token_rejects_garbage_jwt_when_auth0_configured(monkeypatch):
    """
    With AUTH0_DOMAIN/AUTH0_AUDIENCE configured, a bogus token must be rejected
    rather than silently falling back to the mock user.
    """
    monkeypatch.setattr(settings, "AUTH0_DOMAIN", "example.us.auth0.com")
    monkeypatch.setattr(settings, "AUTH0_AUDIENCE", "https://example-api.com")

    with pytest.raises(Exception):
        await verify_token(auth=_bearer("not-a-real-jwt"))
