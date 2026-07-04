from fastapi import HTTPException, status

class DomainException(HTTPException):
    def __init__(self, detail: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(status_code=status_code, detail=detail)

class NotFoundException(DomainException):
    def __init__(self, entity_name: str):
        super().__init__(detail=f"{entity_name} not found", status_code=status.HTTP_404_NOT_FOUND)

class DatabaseException(DomainException):
    def __init__(self, detail: str = "A database error occurred"):
        super().__init__(detail=detail, status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AuthenticationException(DomainException):
    def __init__(self, detail: str = "Authentication failed"):
        super().__init__(detail=detail, status_code=status.HTTP_401_UNAUTHORIZED)
