from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ChatMessageCreate(BaseModel):
    content: str

class ChatMessageOut(BaseModel):
    id: int
    project_id: int
    user_id: int
    content: str
    file_url: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[str] = None
    is_image: Optional[bool] = False
    created_at: datetime
    author_name: Optional[str]
    author_role: Optional[str]

    class Config:
        orm_mode = True
