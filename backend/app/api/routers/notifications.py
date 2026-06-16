from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.notification import Notification
from app.schemas.notification import NotificationOut
from app.models.user import User

router = APIRouter()

@router.get('/', response_model=list[NotificationOut])
def list_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notifications = db.query(Notification).filter(Notification.recipient_id == current_user.id).order_by(Notification.created_at.desc()).limit(50).all()
    return notifications

@router.put('/{notification_id}/read', response_model=NotificationOut)
def mark_read(notification_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notification = db.get(Notification, notification_id)
    if not notification or notification.recipient_id != current_user.id:
        raise HTTPException(status_code=404, detail='Notification not found')
    notification.is_read = 'true'
    db.commit()
    db.refresh(notification)
    return notification
