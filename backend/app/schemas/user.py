from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str]
    avatar_url: Optional[str]

class UserCreate(UserBase):
    password: str

class UserOut(UserBase):
    id: int
    github_username: Optional[str]
    github_repos: int
    github_languages: Optional[str]
    github_profile: Optional[str]
    created_at: datetime
    skills: Optional[str] = None
    preferred_roles: Optional[str] = None
    completed_projects: Optional[int] = None
    reliability_percentage: Optional[int] = None

    class Config:
        orm_mode = True
