from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProjectCreate(BaseModel):
    title: str
    description: str
    problem_statement: str
    tech_stack: str
    required_roles: str
    team_size: int
    project_type: str

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    problem_statement: Optional[str] = None
    tech_stack: Optional[str] = None
    required_roles: Optional[str] = None
    team_size: Optional[int] = None
    project_type: Optional[str] = None
    status: Optional[str] = None
    applications_open: Optional[bool] = None
    progress: Optional[int] = None

class ProjectOut(BaseModel):
    id: int
    title: str
    description: str
    problem_statement: str
    tech_stack: str
    required_roles: str
    team_size: int
    project_type: str
    status: str
    lead_id: Optional[int]
    created_at: datetime
    updated_at: datetime
    lead_name: Optional[str]
    lead_avatar: Optional[str]
    lead_reliability: Optional[int] = None
    current_size: Optional[int] = None
    applications_open: Optional[bool] = None
    progress: Optional[int] = None

    class Config:
        orm_mode = True
