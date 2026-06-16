import asyncio
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException, Depends
from jose import JWTError
from sqlalchemy.orm import Session
from app.core.websockets import manager
from app.core.jwt import decode_access_token
from app.models.user import User
from app.models.chat_message import ChatMessage
from app.models.project import Project
from app.models.team_membership import TeamMembership
from app.db.session import SessionLocal
from app.api.deps import get_db, get_current_user
from app.schemas.chat import ChatMessageOut

router = APIRouter()

async def get_user_from_token(token: str, db: Session) -> User:
    try:
        payload = decode_access_token(token)
    except JWTError:
        raise HTTPException(status_code=401, detail='Invalid token')
    user_id = int(payload.get('sub'))
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=401, detail='Invalid token')
    return user

import os
import shutil
import uuid
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException, Depends, UploadFile, File
from app.models.chat_message import ChatMessage

@router.get('/{project_id}/messages', response_model=list[ChatMessageOut])
def get_messages(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')
        
    is_lead = project.lead_id == current_user.id
    is_active_member = db.query(TeamMembership).filter(
        TeamMembership.project_id == project_id,
        TeamMembership.user_id == current_user.id,
        TeamMembership.status.in_(['working', 'release_requested'])
    ).first() is not None
    
    if not is_lead and not is_active_member:
        raise HTTPException(status_code=403, detail='Access denied to team workspace')

    messages = db.query(ChatMessage).filter(ChatMessage.project_id == project_id).order_by(ChatMessage.created_at.asc()).limit(100).all()
    return [
        {
            'id': msg.id,
            'project_id': msg.project_id,
            'user_id': msg.user_id,
            'content': msg.content,
            'file_url': msg.file_url,
            'file_name': msg.file_name,
            'file_size': msg.file_size,
            'is_image': msg.is_image,
            'created_at': msg.created_at,
            'author_name': msg.author.full_name or msg.author.email,
            'author_role': next((membership.assigned_role for membership in msg.author.memberships if membership.project_id == project_id), 'Member'),
        }
        for msg in messages
    ]

@router.websocket('/ws/global')
async def global_websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    db = SessionLocal()
    try:
        user = await get_user_from_token(token, db)
    except HTTPException:
        await websocket.close(code=1008)
        return
    await manager.connect_global(str(user.id), websocket)
    try:
        while True:
            # Keep socket alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_global(str(user.id), websocket)
    finally:
        db.close()

@router.websocket('/ws/{project_id}')
async def websocket_endpoint(websocket: WebSocket, project_id: int, token: str = Query(...)):
    db = SessionLocal()
    try:
        user = await get_user_from_token(token, db)
    except HTTPException:
        await websocket.close(code=1008)
        return
    project = db.get(Project, project_id)
    if not project:
        await websocket.close(code=1008)
        return
        
    is_lead = project.lead_id == user.id
    is_active_member = db.query(TeamMembership).filter(
        TeamMembership.project_id == project_id,
        TeamMembership.user_id == user.id,
        TeamMembership.status.in_(['working', 'release_requested'])
    ).first() is not None
    
    if not is_lead and not is_active_member:
        await websocket.close(code=1008)
        return
        
    await manager.connect(str(project_id), websocket, user.full_name or user.email)
    try:
        await manager.broadcast(str(project_id), {'type': 'status', 'message': f'{user.full_name or user.email} joined the room'})
        while True:
            data = await websocket.receive_json()
            if data.get('type') == 'message':
                content = data.get('content', '').strip()
                if not content:
                    continue
                user.last_active_at = datetime.utcnow()
                db.query(TeamMembership).filter_by(project_id=project_id, user_id=user.id).update({"last_interaction_at": datetime.utcnow()})
                message = ChatMessage(project_id=project_id, user_id=user.id, content=content, created_at=datetime.utcnow())
                db.add(message)
                db.commit()
                await manager.broadcast(str(project_id), {
                    'type': 'message',
                    'id': message.id,
                    'project_id': project_id,
                    'user_id': user.id,
                    'content': message.content,
                    'file_url': None,
                    'file_name': None,
                    'file_size': None,
                    'is_image': False,
                    'created_at': message.created_at.isoformat(),
                    'author_name': user.full_name or user.email,
                    'author_role': next((membership.assigned_role for membership in user.memberships if membership.project_id == project_id), 'Member'),
                })
            elif data.get('type') == 'typing':
                is_typing = data.get('is_typing', False)
                await manager.broadcast(str(project_id), {
                    'type': 'typing',
                    'user_id': user.id,
                    'username': user.full_name or user.email,
                    'is_typing': is_typing
                })
            elif data.get('type') == 'read':
                await manager.broadcast(str(project_id), {
                    'type': 'read',
                    'user_id': user.id,
                    'username': user.full_name or user.email
                })
    except WebSocketDisconnect:
        manager.disconnect(str(project_id), user.full_name or user.email)
        await manager.broadcast(str(project_id), {'type': 'status', 'message': f'{user.full_name or user.email} left the room'})
    finally:
        db.close()

@router.post('/{project_id}/upload')
async def upload_file(project_id: int, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')
        
    is_lead = project.lead_id == current_user.id
    is_active_member = db.query(TeamMembership).filter(
        TeamMembership.project_id == project_id,
        TeamMembership.user_id == current_user.id,
        TeamMembership.status.in_(['working', 'release_requested'])
    ).first() is not None
    
    if not is_lead and not is_active_member:
        raise HTTPException(status_code=403, detail='Access denied to upload files')

    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    file_ext = os.path.splitext(file.filename)[1]
    new_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(upload_dir, new_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    size_in_bytes = os.path.getsize(file_path)
    if size_in_bytes < 1024:
        size_str = f"{size_in_bytes} B"
    elif size_in_bytes < 1024 * 1024:
        size_str = f"{round(size_in_bytes / 1024, 1)} KB"
    else:
        size_str = f"{round(size_in_bytes / (1024 * 1024), 1)} MB"
        
    is_img = file.content_type.startswith("image/") if file.content_type else False
    if not is_img and file_ext.lower() in ['.png', '.jpg', '.jpeg', '.gif', '.webp']:
        is_img = True
        
    file_url = f"/api/v1/chat/{project_id}/files/{new_filename}"
    
    db.query(TeamMembership).filter_by(project_id=project_id, user_id=current_user.id).update({"last_interaction_at": datetime.utcnow()})
    message = ChatMessage(
        project_id=project_id,
        user_id=current_user.id,
        content=f"Uploaded file: {file.filename}",
        file_url=file_url,
        file_name=file.filename,
        file_size=size_str,
        is_image=is_img
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    
    await manager.broadcast(str(project_id), {
        'type': 'message',
        'id': message.id,
        'project_id': project_id,
        'user_id': current_user.id,
        'content': message.content,
        'file_url': message.file_url,
        'file_name': message.file_name,
        'file_size': message.file_size,
        'is_image': message.is_image,
        'created_at': message.created_at.isoformat(),
        'author_name': current_user.full_name or current_user.email,
        'author_role': next((membership.assigned_role for membership in current_user.memberships if membership.project_id == project_id), 'Member'),
    })
    
    return {
        'id': message.id,
        'file_url': file_url,
        'file_name': file.filename,
        'file_size': size_str,
        'is_image': is_img
    }

from fastapi.responses import FileResponse

@router.get('/{project_id}/files/{filename}')
def get_project_file(project_id: int, filename: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')
        
    is_lead = project.lead_id == current_user.id
    is_active_member = db.query(TeamMembership).filter(
        TeamMembership.project_id == project_id,
        TeamMembership.user_id == current_user.id,
        TeamMembership.status.in_(['working', 'release_requested'])
    ).first() is not None
    
    if not is_lead and not is_active_member:
        raise HTTPException(status_code=403, detail='Access denied to project files')
        
    file_path = os.path.join("uploads", filename)
    if not os.path.exists(file_path):
        file_path = os.path.join("static/uploads", filename)
        
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail='File not found')
        
    return FileResponse(file_path)
