import json
from urllib.request import urlopen
from fastapi import Depends, HTTPException, status
from fastapi import APIRouter
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from app.core.config import settings
from typing import Dict, Any

router = APIRouter()

@router.get("/health")
async def health():
    return {"status": "ok"}

auth_scheme = HTTPBearer()

def get_auth0_public_key(token: str) -> Dict[str, Any]:
    try:
        url = f"https://{settings.AUTH0_DOMAIN}/.well-known/jwks.json"
        jwks = json.loads(urlopen(url).read())
        unverified_header = jwt.get_unverified_header(token)
        rsa_key = {}
        for key in jwks["keys"]:
            if key["kid"] == unverified_header["kid"]:
                rsa_key = {
                    "kty": key["kty"],
                    "kid": key["kid"],
                    "use": key["use"],
                    "n": key["n"],
                    "e": key["e"]
                }
                break
        return rsa_key
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to fetch Auth0 public key.",
            headers={"WWW-Authenticate": "Bearer"},
        )

async def verify_token(auth: HTTPAuthorizationCredentials = Depends(auth_scheme)) -> dict:
    """
    Validates the token against Auth0.
    """
    token = auth.credentials
    if not settings.AUTH0_DOMAIN or not settings.AUTH0_AUDIENCE:
        # For local development if Auth0 isn't fully configured - grant full access
        # so the mock-auth dev path isn't blocked by the permission gates below.
        return {"sub": "auth0|test_user", "permissions": ["all:access"]}

    try:
        rsa_key = get_auth0_public_key(token)
        if rsa_key:
            payload = jwt.decode(
                token,
                rsa_key,
                algorithms=["RS256"],
                audience=settings.AUTH0_AUDIENCE,
                issuer=f"https://{settings.AUTH0_DOMAIN}/"
            )
            return payload
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unable to find appropriate key.",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token validation failed: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )

async def get_current_user_sub(token_payload: dict = Depends(verify_token)) -> str:
    """
    Returns the Auth0 sub representing the user.
    """
    sub = token_payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload: missing sub.",
        )
    return sub


ACCESS_DENIED_MESSAGE = (
    "You don't have access for this feature. Please email admin@finplanner.com to request access, "
    "and wait for a response."
)


async def get_current_user_permissions(token_payload: dict = Depends(verify_token)) -> set:
    """
    Returns the RBAC permissions embedded in the Auth0 access token (the `permissions`
    claim, populated when RBAC + "Add Permissions in the Access Token" are enabled on
    the Auth0 API). Empty set if the token carries none.
    """
    return set(token_payload.get("permissions") or [])


async def require_visit_access(permissions: set = Depends(get_current_user_permissions)) -> None:
    """
    Gates login/dashboard/log-entry access. Requires `visit:access` (or the `all:access`
    super-permission, which bypasses every gate).
    """
    if not (permissions & {"visit:access", "all:access"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ACCESS_DENIED_MESSAGE)


async def require_chat_access(permissions: set = Depends(get_current_user_permissions)) -> None:
    """
    Gates the AI chat assistant. Requires the `chat:access` permission (or the `all:access`
    super-permission). If neither is present, chat is denied.
    """
    if not (permissions & {"chat:access", "all:access"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ACCESS_DENIED_MESSAGE)

@router.get("/validate")
async def validate(token_payload: dict = Depends(verify_token)):
    """
    Validates token and returns user details.
    """
    return {
        "status": "success",
        "message": "Token is valid!",
        "user_payload": token_payload
    }

