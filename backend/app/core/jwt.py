from datetime import datetime, timedelta
from typing import Any
from jose import jwt
from app.core.config import settings

ALGORITHM = 'HS256'

def create_access_token(subject: Any, expires_delta: timedelta | None = None) -> str:
    expires = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode = {'sub': str(subject), 'exp': expires}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> dict:
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
