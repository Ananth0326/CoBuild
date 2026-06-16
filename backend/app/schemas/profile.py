from pydantic import BaseModel
from typing import Optional

class ProfileUpdate(BaseModel):
    bio: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    preferred_roles: Optional[str] = None
    location: Optional[str] = None
    additional_skills: Optional[str] = None

class ProfileOut(BaseModel):
    bio: str
    location: str
    skills: str
    additional_skills: str
    interests: str
    preferred_roles: str
    completed_projects: int
    released_projects: int
    ghosted_projects: int
    reliability_percentage: int

    class Config:
        orm_mode = True
