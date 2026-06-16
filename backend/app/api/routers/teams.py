from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.project import Project
from app.models.join_request import JoinRequest
from app.models.team_membership import TeamMembership
from app.models.notification import Notification
from app.schemas.project import ProjectOut
from app.models.user import User
from app.core.websockets import manager

router = APIRouter()

@router.post('/{project_id}/request', response_model=dict)
async def request_join(project_id: int, role_requested: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')
    existing = db.query(JoinRequest).filter_by(project_id=project_id, user_id=current_user.id, status='pending').first()
    if existing:
        raise HTTPException(status_code=400, detail='Request already pending')
    join_request = JoinRequest(project_id=project_id, user_id=current_user.id, role_requested=role_requested)
    db.add(join_request)
    db.add(Notification(recipient_id=project.lead_id, title='New join request', message=f'{current_user.full_name or current_user.email} requested to join {project.title}', category='join_request'))
    db.commit()
    # Real-time WebSocket notify project lead
    await manager.send_to_user(str(project.lead_id), {
        "type": "notification",
        "title": "New Join Request",
        "message": f"{current_user.full_name or current_user.email} applied for {role_requested}"
    })
    return {'status': 'requested'}

@router.get('/applications', response_model=list[dict])
def list_user_applications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    requests = db.query(JoinRequest).filter(JoinRequest.user_id == current_user.id).order_by(JoinRequest.created_at.desc()).all()
    return [
        {
            'id': req.id,
            'project_id': req.project_id,
            'project_title': req.project.title if req.project else 'Unknown Project',
            'project_type': req.project.project_type if req.project else '',
            'lead_name': req.project.lead_name if req.project else '',
            'lead_avatar': req.project.lead_avatar if req.project else '',
            'tech_stack': req.project.tech_stack if req.project else '',
            'team_size': req.project.team_size if req.project else 0,
            'current_size': req.project.current_size if req.project else 0,
            'role_requested': req.role_requested,
            'status': req.status,
            'feedback': req.feedback,
            'created_at': req.created_at.isoformat()
        }
        for req in requests
    ]

@router.get('/requests', response_model=list[dict])
def list_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    projects = db.query(Project).filter(Project.lead_id == current_user.id).all()
    project_ids = [project.id for project in projects]
    return [
        {
            'id': req.id,
            'project_id': req.project_id,
            'user_id': req.user_id,
            'role_requested': req.role_requested,
            'status': req.status,
            'feedback': req.feedback,
            'applicant_name': req.applicant.full_name or req.applicant.email,
            'applicant_avatar': req.applicant.avatar_url,
            'applicant_reliability': req.applicant.reliability_percentage
        }
        for req in db.query(JoinRequest).filter(JoinRequest.project_id.in_(project_ids)).all()
    ]

@router.post('/requests/{request_id}/accept', response_model=dict)
async def accept_request(request_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    join_request = db.get(JoinRequest, request_id)
    if not join_request:
        raise HTTPException(status_code=404, detail='Join request not found')
    project = db.get(Project, join_request.project_id)
    if project.lead_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Unauthorized')
    join_request.status = 'accepted'
    membership = TeamMembership(
        project_id=project.id,
        user_id=join_request.user_id,
        assigned_role=join_request.role_requested,
        status='working',
        last_interaction_at=datetime.utcnow()
    )
    db.add(membership)
    db.add(Notification(recipient_id=join_request.user_id, title='Request accepted', message=f'Your join request for {project.title} was accepted', category='accepted_request'))
    db.commit()
    # WebSocket notify candidate
    await manager.send_to_user(str(join_request.user_id), {
        "type": "application_status",
        "project_id": project.id,
        "status": "accepted"
    })
    # Broadcast team update to all workspace viewers
    await manager.broadcast(str(project.id), {"type": "team_update"})
    return {'status': 'accepted'}

@router.post('/requests/{request_id}/reject', response_model=dict)
async def reject_request(request_id: int, feedback: str = "", current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    join_request = db.get(JoinRequest, request_id)
    if not join_request:
        raise HTTPException(status_code=404, detail='Join request not found')
    project = db.get(Project, join_request.project_id)
    if project.lead_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Unauthorized')
    join_request.status = 'rejected'
    join_request.feedback = feedback
    db.add(Notification(recipient_id=join_request.user_id, title='Request rejected', message=f'Your join request for {project.title} was rejected', category='rejected_request'))
    db.commit()
    # WebSocket notify candidate
    await manager.send_to_user(str(join_request.user_id), {
        "type": "application_status",
        "project_id": project.id,
        "status": "rejected",
        "feedback": feedback
    })
    return {'status': 'rejected'}

@router.post('/requests/{request_id}/withdraw', response_model=dict)
async def withdraw_request(request_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    join_request = db.get(JoinRequest, request_id)
    if not join_request:
        raise HTTPException(status_code=404, detail='Join request not found')
    if join_request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail='Unauthorized')
    join_request.status = 'withdrawn'
    db.commit()
    # WebSocket notify project lead
    project = join_request.project
    await manager.send_to_user(str(project.lead_id), {
        "type": "application_withdrawn",
        "project_id": project.id,
        "user_id": current_user.id
    })
    return {'status': 'withdrawn'}

@router.post('/{project_id}/release', response_model=dict)
async def request_release(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=current_user.id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Membership not found')
    project = db.get(Project, project_id)
    membership.status = 'release_requested'
    membership.last_interaction_at = datetime.utcnow()
    db.add(Notification(recipient_id=project.lead_id, title='Release request', message=f'{current_user.full_name or current_user.email} requested release from {project.title}', category='release_request'))
    db.commit()
    await manager.send_to_user(str(project.lead_id), {
        "type": "release_request",
        "project_id": project_id,
        "user_id": current_user.id,
        "username": current_user.full_name or current_user.email
    })
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'release_requested'}

@router.post('/{project_id}/release/withdraw', response_model=dict)
async def withdraw_release_request(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=current_user.id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Membership not found')
    if membership.status != 'release_requested':
        raise HTTPException(status_code=400, detail='No release request pending')
    
    project = db.get(Project, project_id)
    membership.status = 'working'
    membership.last_interaction_at = datetime.utcnow()
    
    db.add(Notification(
        recipient_id=project.lead_id,
        title='Release request withdrawn',
        message=f'{current_user.full_name or current_user.email} withdrew their release request from {project.title}',
        category='release_request_withdrawn'
    ))
    db.commit()
    
    await manager.send_to_user(str(project.lead_id), {
        "type": "release_withdrawn",
        "project_id": project_id,
        "user_id": current_user.id,
        "username": current_user.full_name or current_user.email
    })
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'working'}

@router.post('/{project_id}/ghost/{member_id}', response_model=dict)
async def mark_ghosted(project_id: int, member_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project or project.lead_id != current_user.id:
        raise HTTPException(status_code=403, detail='Unauthorized')
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=member_id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Member not found')
        
    if membership.status == 'release_requested':
        raise HTTPException(status_code=400, detail='Cannot mark ghosted: pending release request')
    if membership.status in ['ghosted', 'released']:
        raise HTTPException(status_code=400, detail='Member is already ghosted or released')
        
    user = db.get(User, member_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
        
    from datetime import timedelta
    if user.last_active_at and (datetime.utcnow() - user.last_active_at) < timedelta(days=7):
        raise HTTPException(status_code=400, detail='Cannot mark ghosted: member was active within the last 7 days')

    membership.status = 'ghosted'
    if user.profile:
        user.profile.ghosted_projects += 1
    db.add(Notification(recipient_id=member_id, title='Marked ghosted', message=f'You were marked ghosted on {project.title}', category='ghosted'))
    db.commit()
    # Notify member via WS
    await manager.send_to_user(str(member_id), {
        "type": "membership_update",
        "project_id": project_id,
        "status": "ghosted"
    })
    # Broadcast sidebars to update reliability and counts
    await manager.send_to_user(str(member_id), {"type": "sidebar_update"})
    await manager.send_to_user(str(current_user.id), {"type": "sidebar_update"})
    # Broadcast to room
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'ghosted'}

@router.post('/{project_id}/remove/{member_id}', response_model=dict)
async def remove_member(project_id: int, member_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project or project.lead_id != current_user.id:
        raise HTTPException(status_code=403, detail='Unauthorized')
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=member_id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Member not found')
    db.delete(membership)
    db.commit()
    # Notify member via WS
    await manager.send_to_user(str(member_id), {
        "type": "membership_update",
        "project_id": project_id,
        "status": "removed"
    })
    # Broadcast to room
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'removed'}

@router.post('/{project_id}/release-confirm/{member_id}', response_model=dict)
async def release_member(project_id: int, member_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project or project.lead_id != current_user.id:
        raise HTTPException(status_code=403, detail='Unauthorized')
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=member_id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Member not found')
    membership.status = 'released'
    user = db.get(User, member_id)
    if user and user.profile:
        user.profile.released_projects += 1
    db.commit()
    # Notify member via WS
    await manager.send_to_user(str(member_id), {
        "type": "membership_update",
        "project_id": project_id,
        "status": "released"
    })
    # Broadcast sidebars to update reliability and counts
    await manager.send_to_user(str(member_id), {"type": "sidebar_update"})
    await manager.send_to_user(str(current_user.id), {"type": "sidebar_update"})
    # Broadcast to room
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'released'}

@router.post('/{project_id}/leave', response_model=dict)
async def leave_project(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(TeamMembership).filter_by(project_id=project_id, user_id=current_user.id).first()
    if not membership:
        raise HTTPException(status_code=404, detail='Membership not found')
    project = db.get(Project, project_id)
    db.delete(membership)
    db.add(Notification(recipient_id=project.lead_id, title='Member left', message=f'{current_user.full_name or current_user.email} left {project.title}', category='leave'))
    db.commit()
    # Notify lead via WS
    await manager.send_to_user(str(project.lead_id), {
        "type": "team_update",
        "project_id": project_id
    })
    # Broadcast to room
    await manager.broadcast(str(project_id), {"type": "team_update"})
    return {'status': 'left'}

@router.get('/{project_id}/members', response_model=list[dict])
def list_project_members(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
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
        
    members_list = []
    # Add lead
    if project.lead:
        members_list.append({
            'id': project.lead.id,
            'name': project.lead.full_name or project.lead.email.split('@')[0].capitalize(),
            'avatar': project.lead.avatar_url or 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80',
            'role': 'Project Lead',
            'status': 'working',
            'last_interaction_at': None,
            'last_active_at': project.lead.last_active_at.isoformat() if project.lead.last_active_at else None,
            'onlineStatus': 'online' if str(project.lead.id) in manager.global_connections else 'offline',
            'onlineText': 'Online' if str(project.lead.id) in manager.global_connections else 'Offline'
        })
        
    # Add other members
    memberships = db.query(TeamMembership).filter_by(project_id=project_id).all()
    for m in memberships:
        if project.lead_id == m.user_id:
            continue
        user = m.member
        if not user:
            continue
        
        is_online = str(user.id) in manager.global_connections
        members_list.append({
            'id': user.id,
            'name': user.full_name or user.email.split('@')[0].capitalize(),
            'avatar': user.avatar_url or 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80',
            'role': m.assigned_role,
            'status': m.status,
            'last_interaction_at': m.last_interaction_at.isoformat() if m.last_interaction_at else None,
            'last_active_at': user.last_active_at.isoformat() if user.last_active_at else None,
            'onlineStatus': 'online' if is_online else 'offline',
            'onlineText': 'Online' if is_online else 'Offline'
        })
        
    return members_list
