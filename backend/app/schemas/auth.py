from pydantic import BaseModel, EmailStr
from typing import Optional

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenPayload(BaseModel):
    sub: str
    exp: int

class OAuthLogin(BaseModel):
    email: EmailStr
    full_name: Optional[str]
    avatar_url: Optional[str]
    provider: str
    provider_id: str

class AccountLink(BaseModel):
    provider: str
    provider_id: str
    email: EmailStr
    full_name: Optional[str]
    avatar_url: Optional[str]
