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
        # For local development if Auth0 isn't fully configured
        return {"sub": "auth0|test_user"}
        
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

