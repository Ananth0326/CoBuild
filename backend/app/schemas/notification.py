from pydantic import BaseModel
from datetime import datetime

class NotificationOut(BaseModel):
    id: int
    title: str
    message: str
    category: str
    is_read: str
    created_at: datetime

    class Config:
        orm_mode = True
